// Fastech-Editor — lógica pura do Editor de Cenas (sem DOM): ímã de sincronia,
// agrupamento da fala em frases, zoom ancorado e leitura de tempos.
// Carregado no navegador antes de cenas.js; os testes (interface/testes) importam via require.
globalThis.CE_LOGICA = (() => {
  const ZOOM_MIN = 4, ZOOM_MAX = 240;
  const limitarZoom = (pps) => Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, +pps || ZOOM_MIN));

  /** agrupa as palavras da fala em frases legíveis: quebra em pontuação final,
   *  pausa longa entre palavras, ou frase longa demais. Mantém os tempos reais. */
  function agruparFrases(palavras, { pausa = 0.45, maxDur = 7, maxPalavras = 16 } = {}) {
    const frases = [];
    let atual = null;
    for (const p of palavras || []) {
      if (!p || !Number.isFinite(p.t0) || !Number.isFinite(p.t1)) continue;
      if (atual && (p.t0 - atual.t1 > pausa || p.t1 - atual.t0 > maxDur || atual.palavras.length >= maxPalavras)) {
        frases.push(atual); atual = null;
      }
      if (!atual) atual = { t0: p.t0, t1: p.t1, palavras: [] };
      atual.palavras.push(p);
      atual.t1 = Math.max(atual.t1, p.t1);
      if (/[.!?…]["'”’)]?$/.test(String(p.w || '').trim())) { frases.push(atual); atual = null; }
    }
    if (atual) frases.push(atual);
    return frases.map((f) => ({ t0: f.t0, t1: f.t1, texto: f.palavras.map((p) => p.w).join(' '), palavras: f.palavras }));
  }

  /** inícios de palavra (onde a borda de cena pode encaixar), ordenados e sem repetir */
  const iniciosFala = (palavras) => [...new Set((palavras || []).map((p) => +(+p.t0).toFixed(3)).filter(Number.isFinite))].sort((a, b) => a - b);

  /** ímã: se houver um início de fala a até `limiar` s de t, devolve ele; senão devolve t */
  function encaixar(t, inicios, limiar = 0.25) {
    let alvo = null, dist = Infinity;
    for (const x of inicios || []) { const d = Math.abs(x - t); if (d < dist) { dist = d; alvo = x; } }
    return alvo != null && dist <= limiar ? { t: alvo, encaixou: true, alvo } : { t, encaixou: false, alvo: null };
  }

  /** zoom mantendo o tempo sob o cursor (xCursor px a partir da esquerda da área visível) no mesmo lugar */
  function zoomAncorado({ ppsAtual, ppsNovo, scrollLeft, xCursor }) {
    const novo = limitarZoom(ppsNovo);
    const tempo = (scrollLeft + xCursor) / ppsAtual;
    return { pps: novo, scrollLeft: Math.max(0, tempo * novo - xCursor) };
  }

  /** passo da régua conforme o zoom: marcas maiores com rótulo e menores entre elas */
  function passoRegua(pps) {
    if (pps >= 160) return { maior: 0.5, menor: 0.1 };
    if (pps >= 80) return { maior: 1, menor: 0.25 };
    if (pps >= 40) return { maior: 2, menor: 0.5 };
    if (pps >= 20) return { maior: 5, menor: 1 };
    if (pps >= 10) return { maior: 10, menor: 2 };
    if (pps >= 6) return { maior: 15, menor: 5 };
    return { maior: 30, menor: 10 };
  }

  /** lê um tempo digitado: "15,7", "15.7", "0:15,7" ou "1:02" → segundos (null se não der) */
  function lerTempo(txt) {
    const s = String(txt ?? '').trim().replace(',', '.');
    if (!s) return null;
    const partes = s.split(':');
    if (partes.length > 2 || partes.some((p) => p === '' || !Number.isFinite(+p))) return null;
    const seg = partes.length === 2 ? +partes[0] * 60 + +partes[1] : +partes[0];
    return seg >= 0 ? +seg.toFixed(3) : null;
  }

  /**
   * Troca de narrador: remapeia os inícios das cenas da fala antiga para a fala nova.
   * tempos = [{ini, fim}] das cenas (tempo de vídeo); palavrasAntigas/Novas = [{w,t0,t1}]
   * já em tempo de vídeo (narracaoInicio somado). Cada cena (da 2ª em diante) entra
   * `respiro` s antes da palavra correspondente na fala nova — a correspondência é pela
   * posição da palavra na fala (mesmo texto, outra voz: a contagem pode variar um pouco).
   * duracaoNova = duração total nova do vídeo (narracaoInicio + áudio novo + respiro final).
   * Garante ordem crescente e cena mínima de 0,6 s. Devolve [{ini, fim}] novos.
   */
  function remapearCenas({ tempos, palavrasAntigas, palavrasNovas, duracaoNova, respiro = 0.15 }) {
    const velhas = (palavrasAntigas || []).filter((p) => Number.isFinite(p.t0));
    const novas = (palavrasNovas || []).filter((p) => Number.isFinite(p.t0));
    const total = Math.max(0.6, +duracaoNova || 0);
    const inicios = (tempos || []).map((t, i) => {
      if (i === 0) return 0;
      if (!velhas.length || !novas.length) { // sem palavras: escala proporcional ao total antigo
        const totalVelho = Math.max(...tempos.map((x) => x.fim), 1);
        return t.ini * total / totalVelho;
      }
      // 1ª palavra antiga que começa junto/depois do início da cena (com tolerância do respiro)
      let k = velhas.findIndex((p) => p.t0 >= t.ini - respiro - 0.05);
      if (k < 0) k = velhas.length - 1;
      const j = Math.min(novas.length - 1, Math.round(k / Math.max(1, velhas.length - 1) * (novas.length - 1)));
      return novas[j].t0 - respiro;
    });
    // ordem crescente, cena mínima de 0,6 s, última cena até o fim novo
    for (let i = 1; i < inicios.length; i++) inicios[i] = Math.max(inicios[i], inicios[i - 1] + 0.6);
    const teto = total - 0.6;
    for (let i = inicios.length - 1; i >= 1; i--) inicios[i] = Math.min(inicios[i], teto - 0.6 * (inicios.length - 1 - i));
    return inicios.map((ini, i) => ({
      ini: +Math.max(0, ini).toFixed(3),
      fim: +(i + 1 < inicios.length ? inicios[i + 1] : total).toFixed(3),
    }));
  }

  /** narração salva esperando aplicar: devolve o OBJETO (voz/duração) ou null.
      (E.narracaoSalva && !aplicada devolveria true e a faixa mostrava undefined/0:00,0) */
  const narracaoSalvaVisivel = (salva, jaAplicada) => (!jaAplicada && salva && typeof salva === 'object' ? salva : null);

  /** escala tempos avulsos (carimbos/sons) do total antigo para o novo */
  const escalarTempo = (t, totalVelho, totalNovo) => +(t * (totalNovo / Math.max(1, totalVelho))).toFixed(3);

  return { ZOOM_MIN, ZOOM_MAX, limitarZoom, agruparFrases, iniciosFala, encaixar, zoomAncorado, passoRegua, lerTempo, remapearCenas, escalarTempo, narracaoSalvaVisivel };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = globalThis.CE_LOGICA;
