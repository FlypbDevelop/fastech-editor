// =====================================================================================
// Fastech-Editor — ANDAMENTO COM PORCENTAGEM (1.8.0)
// Transforma o estado da edição (status, etapas, progresso real do motor e previsão pelo
// histórico deste PC) em: etapa atual (Preparar → IA montando → Gerar → Conferir),
// porcentagem geral e estimativa de quanto falta. Tudo local, sem conta nem assinatura:
// a porcentagem real vem do motor (Whisper/fundo/imagem emitem PROGRESSO) e o resto é
// estimativa honesta pelo histórico — nunca chega a 100% antes de terminar de verdade.
// Ideia inspirada na tela de andamento do VolktraEditor 3.0.0 (AGPL-3.0, ver LICENSE);
// implementação própria, adaptada ao motor de IA do Fastech-Editor (OpenCode/Claude).
// =====================================================================================

export const FASES = [
  { id: 'preparar', nome: 'Preparar', de: 0, ate: 20 },
  { id: 'ia', nome: 'IA montando', de: 20, ate: 55 },
  { id: 'gerar', nome: 'Gerar', de: 55, ate: 90 },
  { id: 'conferir', nome: 'Conferir', de: 90, ate: 97 },
];

// frases que o descreverFerramenta()/preparação gravam em e.etapas → fase de cada uma
const RE_GERAR = /^(Gerando o vídeo|Desenhando o vídeo animado|Gerando os cortes|Desenhando os slides|Gerando o vídeo tutorial|Refazendo um corte|Refazendo um slide|Juntando a gravação)/;
const RE_CONFERIR = /^(Conferindo|Olhando os quadros|Olhando a prévia|Olhando um quadro|Testando o enquadramento|Calculando o tempo das cenas)/;
const RE_PREPARAR = /^(Reconhecendo a fala|Juntando os \d+ vídeos|Baixando o chat|Procurando os momentos fortes|Recortando a pessoa|Trocando o fundo|Escondendo o rosto|Montando o vídeo: \d+%|Preparando o vídeo animado|Olhando a imagem|Aprimorando a narração|Cortando pausas|Chamando o (Claude|OpenCode)|Edição pedida|Ajuste pedido)/;

/** fase de uma linha de etapa; null = não diz nada (texto livre da IA) */
export function faseDaEtapa(texto) {
  const t = String(texto || '');
  if (RE_GERAR.test(t)) return 'gerar';
  if (RE_CONFERIR.test(t)) return 'conferir';
  if (RE_PREPARAR.test(t)) return 'preparar';
  return null;
}

/**
 * andamento(e, previsto, agora) → { fase, faseNome, fases, pct, fonte, restanteSegundos, decorridoSegundos }
 * e: estado da edição (status, inicio, fim, etapas, progresso)
 * previsto: { segundos, n } da previsão pelo histórico (ou null)
 * fonte: 'motor' (porcentagem real do motor), 'historico' (estimativa pelo tempo),
 *        'etapa' (só o piso da etapa, sem histórico), 'fila', 'pronto', 'erro'
 */
export function andamento(e, previsto = null, agora = Date.now()) {
  if (!e?.status) return null;
  const decorridoSegundos = e.inicio ? Math.max(0, Math.round(((e.fim || agora) - e.inicio) / 1000)) : 0;
  const previstoSegundos = previsto?.segundos > 0 ? previsto.segundos : null;
  const base = { fases: FASES.map((f) => f.id), decorridoSegundos, previstoSegundos };

  if (e.status === 'pronto') return { ...base, fase: 'conferir', faseNome: 'Pronto', pct: 100, fonte: 'pronto', restanteSegundos: 0 };
  if (e.status === 'na-fila') return { ...base, fase: 'preparar', faseNome: 'Preparar', pct: 0, fonte: 'fila', restanteSegundos: previstoSegundos };

  // fase atual = a mais avançada que alguma etapa já mostrou (não volta atrás num ajuste)
  let idx = 0;
  for (const et of e.etapas || []) {
    const f = faseDaEtapa(et.texto);
    if (f) idx = Math.max(idx, FASES.findIndex((x) => x.id === f));
    // texto/ação da IA depois da preparação = IA montando (a preparação roda antes do agente)
    else if (et.tipo === 'claude' || et.tipo === 'acao') idx = Math.max(idx, 1);
  }
  // progresso real do motor (fala/fundo/imagem) acontece na preparação
  const prog = e.progresso && typeof e.progresso.pct === 'number' ? e.progresso : null;
  if (prog) idx = 0;
  const fase = FASES[idx];

  let pct, fonte;
  if (prog) {
    // porcentagem REAL do motor, encaixada na faixa da etapa Preparar
    pct = Math.round(fase.de + Math.min(100, Math.max(0, prog.pct)) / 100 * (fase.ate - fase.de));
    fonte = 'motor';
  } else if (previstoSegundos) {
    // estimativa pelo histórico: tempo decorrido ÷ tempo que costuma levar,
    // sem sair da faixa da etapa atual (a etapa manda no piso e no teto)
    const peloTempo = decorridoSegundos / previstoSegundos * 100;
    pct = Math.round(Math.min(fase.ate, Math.max(fase.de + 2, peloTempo)));
    fonte = 'historico';
  } else {
    pct = fase.de + 2;
    fonte = 'etapa';
  }
  if (e.status === 'erro') return { ...base, fase: fase.id, faseNome: fase.nome, pct, fonte: 'erro', restanteSegundos: null };

  const restanteSegundos = prog?.restante > 0 ? Math.round(prog.restante)
    : previstoSegundos ? Math.max(0, previstoSegundos - decorridoSegundos) : null;
  return { ...base, fase: fase.id, faseNome: fase.nome, pct: Math.min(97, pct), fonte, restanteSegundos };
}
