// =====================================================================================
// Fastech-Editor — NARRAÇÃO POR IA (vozes Microsoft, grátis e sem chave)
// Usa o pacote npm `msedge-tts` (mesmo serviço de leitura em voz alta do Microsoft Edge).
// Por que Node e não edge-tts (Python): o programa é 100% Node, sem Python (CLAUDE.md), e o
// instalador/atualizador já roda `npm ci` quando as bibliotecas mudam — a dependência nova
// entra sozinha na atualização, sem etapa nova no instalador e sem quebrar quem já tem.
// Precisa de internet na hora de gerar. Se o serviço cair/mudar, o erro vira mensagem
// amigável e o usuário pode usar a própria voz (a narração IA é opcional, nunca obrigatória).
// =====================================================================================

export const VOZES_IA = [
  { id: 'pt-BR-FranciscaNeural', nome: 'Francisca', desc: 'feminina, natural e amigável' },
  { id: 'pt-BR-AntonioNeural', nome: 'Antonio', desc: 'masculina, natural e profissional' },
  { id: 'pt-BR-ThalitaMultilingualNeural', nome: 'Thalita', desc: 'feminina, multilíngue' },
];
export const VOZ_PADRAO = VOZES_IA[0].id;
export const FRASE_PREVIA = 'Olá! Eu sou a voz de inteligência artificial do Fastech Editor. É assim que o seu vídeo vai soar.';

const ERRO_SERVICO = 'Não consegui gerar a narração por IA agora: sem internet ou serviço de voz indisponível. Confira a conexão e tente de novo, ou use a sua própria voz.';

// palavras que marcam direção de cena (não são fala): [número grande, verde], (mostrar o gráfico) etc.
const DIRECAO = /\b(cena|t[ií]tulo|lista|n[uú]mero|gr[aá]fico|tabela|cards?|transi[cç][aã]o|zoom|giro|tela|aparece|aparecer|mostrar|mostra|efeito|m[uú]sica|pausa|cin[eé]tico|terminal|chat|3d|imagem|foto|print|logo|seta|bot[aã]o|clique|clicar|digitando|personagem|pose|fundo|cor|verde|vermelho|azul|amarelo|grande|pequeno|destaque|alerta|pergunta para o p[uú]blico|compara[cç][aã]o|passo a passo|exemplo visual|b-?roll|close|plano)\b/i;
// rótulos de linha que são estrutura do roteiro, não fala ("Gancho: ...", "Cena 2: ...")
const ROTULO = /^(assunto|tema|gancho|abertura|final|encerramento|chamada( final)?|cena\s*\d*|parte\s*\d*|trecho\s*\d*|roteiro|narra[cç][aã]o|fala|texto|visual|dura[cç][aã]o|objetivo|p[uú]blico)\s*[:\-–]\s*/i;
// linhas inteiras de instrução para a IA montar o vídeo (não narrar)
const LINHA_META = /^(assunto|tema|objetivo|p[uú]blico|dura[cç][aã]o|estilo|formato|plataformas?)\s*[:\-–]/i;
// formato do gerador de roteiro (roteiro-claude.mjs): TÍTULO:/ROTEIRO:/blocos com "Na tela:"/
// LEGENDA DO POST:/HASHTAGS: — só os blocos são fala; o resto é estrutura, não narração
const LINHA_TITULO = /^t[ií]tulo\s*[:\-–]/i;
const CABECALHO_ROTEIRO = /^roteiro\s*[:\-–]?\s*$/i;
const SECAO_DESCARTADA = /^(legenda do post|hashtags?)\s*[:\-–]/i;
// a seção descartada só termina se aparecer um cabeçalho conhecido ou um bloco com tempo
const FIM_SECAO_DESCARTADA = /^(t[ií]tulo\s*[:\-–]|roteiro\s*[:\-–]?\s*$|\[\s*\d{1,2}:\d{2})/i;
// rótulos de direção visual: a linha inteira é instrução de cena, não fala
const LINHA_DIRECAO = /^(na tela|texto na tela|visual|dire[cç][aã]o|imagem|[aá]udio|m[uú]sica|efeito|transi[cç][aã]o)\s*[:\-–]/i;
const LINHA_HASHTAGS = /^#[\p{L}\p{N}_]+(?:[\s,]+#[\p{L}\p{N}_]+)*[.!]?$/u;

/**
 * Limpa o roteiro para virar fala: tira marcações de tempo, direções de cena entre
 * colchetes/parênteses, markdown, rótulos de estrutura e emojis. Mantém o texto falado,
 * inclusive o que está entre aspas e parênteses de fala comum (ex.: "(de verdade!)").
 */
export function limparRoteiro(roteiro) {
  const linhas = String(roteiro || '').replace(/\r\n?/g, '\n').split('\n');
  const falas = [];
  let descartandoSecao = false; // dentro de LEGENDA DO POST:/HASHTAGS: (nada ali é fala)
  for (let linha of linhas) {
    linha = linha.trim();
    if (!linha) continue;
    const crua = linha.replace(/\*\*/g, ''); // cabeçalho pode vir em negrito markdown
    if (SECAO_DESCARTADA.test(crua)) { descartandoSecao = true; continue; }
    if (descartandoSecao) {
      if (!FIM_SECAO_DESCARTADA.test(crua)) continue;
      descartandoSecao = false;
    }
    if (LINHA_META.test(crua) || LINHA_TITULO.test(crua) || CABECALHO_ROTEIRO.test(crua)
      || LINHA_DIRECAO.test(crua) || LINHA_HASHTAGS.test(crua)) continue;
    linha = linha
      .replace(/\s+(?:texto\s+)?na tela\s*[:\-–].*$/i, '')   // "fala. Na tela: ..." inline: direção até o fim da linha
      .replace(/\[\s*conferir[^\]]*\]/gi, ' ');              // marcador [CONFERIR] do gerador de roteiro
    linha = linha
      .replace(/^\s*(?:[-*•]|\d{1,2}[.)])\s+/, '')            // marcador de lista / numeração
      .replace(/^#{1,6}\s+/, '')                               // título markdown (mantém o texto)
      .replace(/\[\s*\d{1,2}:\d{2}(?:\s*[–—-]\s*\d{1,2}:\d{2})?\s*\]/g, ' ') // [0:00–0:04]
      .replace(/\(\s*\d{1,2}:\d{2}(?:\s*[–—-]\s*\d{1,2}:\d{2})?\s*\)/g, ' ')
      .replace(/^\d{1,2}:\d{2}(?:\s*[–—-]\s*\d{1,2}:\d{2})?\s*[:\-–]?\s*/, '');
    // colchetes: quase sempre direção ([cena: ...], [risos]) — tira; só mantém se for fala curta sem cara de direção
    linha = linha.replace(/\[([^\]]{1,120})\]/g, (m, dentro) => (DIRECAO.test(dentro) || dentro.includes(':') || dentro.trim().split(/\s+/).length > 4 ? ' ' : dentro));
    // parênteses: tira os de direção/exemplo; mantém fala comum entre parênteses
    linha = linha.replace(/\(([^)]{1,120})\)/g, (m, dentro) => (DIRECAO.test(dentro) || /^\s*(ex\.?:|por exemplo|opcional)\b/i.test(dentro) ? ' ' : m));
    linha = linha.trim()
      .replace(ROTULO, '')
      .replace(/["“]([^"”]{2,})["”]/g, '$1')                  // aspas de fala: fica o texto, sai a aspa
      .replace(/\*\*([^*]+)\*\*/g, '$1').replace(/\*([^*]+)\*/g, '$1')
      .replace(/__([^_]+)__/g, '$1').replace(/`([^`]+)`/g, '$1')
      .replace(/https?:\/\/\S+/g, ' ')
      .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, ' ')
      .replace(/^["“”'](.+)["“”']$/, '$1')                    // linha toda entre aspas = a fala
      .replace(/\s+/g, ' ').trim();
    if (!linha || !/[\p{L}\p{N}]/u.test(linha)) continue;
    falas.push(/[.!?…:;]$/.test(linha) ? linha.replace(/[:;]$/, '.') : linha + '.');
  }
  return falas.join(' ').replace(/\s+([,.!?…])/g, '$1').trim();
}

/** Primeira frase do roteiro limpo (para a prévia); frase padrão se não houver roteiro. */
export function primeiraFrase(roteiro) {
  const limpo = limparRoteiro(roteiro);
  if (!limpo) return FRASE_PREVIA;
  const m = limpo.match(/^.{10,220}?[.!?…](?=\s|$)/);
  return (m ? m[0] : limpo.slice(0, 220)).trim();
}

/** Velocidade em % (-20 a +30) → formato do serviço ("+10%", "-20%", "+0%"). */
export function formatarVelocidade(v) {
  const n = Math.round(Math.min(30, Math.max(-20, Number(v) || 0)));
  return (n >= 0 ? '+' : '') + n + '%';
}

const escaparXml = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/**
 * Quebra o texto em pedaços por frase. O limite é pequeno de propósito (~220 caracteres,
 * umas 2-3 frases): em pedidos longos a voz acelera no meio de algumas frases e o ritmo
 * sai irregular; pedaços curtos mantêm a leitura estável e perto dos tempos do roteiro.
 */
export function pedacos(texto, max = 220) {
  const frases = String(texto).match(/[^.!?…]+[.!?…]+["”']?\s*|[^.!?…]+$/g) || [String(texto)];
  const out = [];
  let atual = '';
  for (const f of frases) {
    if (atual && (atual + f).length > max) { out.push(atual.trim()); atual = ''; }
    if (f.length > max) { // frase gigante: corta nas vírgulas/espaços
      let resto = f;
      while (resto.length > max) {
        let corte = resto.lastIndexOf(' ', max);
        if (corte < max / 2) corte = max;
        out.push((atual + resto.slice(0, corte)).trim()); atual = ''; resto = resto.slice(corte);
      }
      atual = resto;
    } else atual += f;
  }
  if (atual.trim()) out.push(atual.trim());
  return out.filter(Boolean);
}

async function gerarComMsEdge(texto, voz, velocidade) {
  let MsEdgeTTS, OUTPUT_FORMAT;
  try { ({ MsEdgeTTS, OUTPUT_FORMAT } = await import('msedge-tts')); }
  catch { throw new Error('A biblioteca de voz (msedge-tts) não está instalada. Rode o "Instalar Fastech-Editor.bat" de novo ou atualize o programa em Programa > Atualizações.'); }
  const tts = new MsEdgeTTS({ connectionTimeoutMs: 15000, synthesisTimeoutMs: 90000 });
  await tts.setMetadata(voz, OUTPUT_FORMAT.AUDIO_24KHZ_96KBITRATE_MONO_MP3);
  const { audioStream } = tts.toStream(escaparXml(texto), { rate: formatarVelocidade(velocidade) });
  const partes = [];
  for await (const parte of audioStream) partes.push(parte);
  return Buffer.concat(partes);
}

/**
 * Gera o MP3 da narração. `gerador` é injetável para teste (sem rede).
 * Qualquer falha de rede/serviço vira o erro amigável em pt-BR.
 */
export async function gerarNarracaoIA(texto, { voz = VOZ_PADRAO, velocidade = 0, gerador = gerarComMsEdge } = {}) {
  const limpo = String(texto || '').trim();
  if (!limpo) throw new Error('O roteiro está vazio: escreva o texto que a voz de IA vai narrar.');
  const vozOk = VOZES_IA.some((v) => v.id === voz) ? voz : VOZ_PADRAO;
  try {
    const buffers = [];
    for (const pedaco of pedacos(limpo)) {
      const b = await gerador(pedaco, vozOk, velocidade);
      if (!b || !b.length) throw new Error('áudio vazio');
      buffers.push(b);
    }
    return Buffer.concat(buffers);
  } catch (e) {
    if (/biblioteca de voz|roteiro está vazio/.test(e.message)) throw e;
    throw new Error(ERRO_SERVICO);
  }
}
