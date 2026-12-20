// Biblioteca Fastech 0.1 — efeitos sonoros gerados por código (próprios).
// Contrato: motor/efeitos.mjs soma EFEITOS (id -> descrição) e criarSons({ por, ruido, sinoFn }).
// por(t0, fn, dur, pan): fn(t) devolve a amostra t segundos depois do início do som.
// Além dos 13 da lista, whoosh/brilho entram como apoio interno (o motor pede esses ids sozinho).

export const EFEITOS = {
  clique: 'Clique curto de botão ou passo confirmado.',
  pop: 'Pop rápido para item que entra na tela.',
  'whoosh-curto': 'Passagem rápida de ar, troca de cena curta.',
  'whoosh-longo': 'Passagem longa de ar, troca de cena suave.',
  ding: 'Sino curto de destaque ou resposta certa.',
  erro: 'Dois tons graves de erro ou aviso.',
  sucesso: 'Três notas subindo, tarefa concluída.',
  tique: 'Tique de contagem ou relógio.',
  pagina: 'Virada de página suave.',
  zoom: 'Subida rápida de tom, aproximação.',
  impacto: 'Impacto grave curto, número ou revelação.',
  boom: 'Explosão grave de revelação ou número gigante.',
  notificacao: 'Dois sinos de notificação.',
};

export function criarSons({ por, ruido, sinoFn }) {
  const tom = (t0, f0, f1, dur, vol = 0.5, pan = 0) =>
    por(t0, (t) => {
      const u = Math.min(1, t / dur);
      const f = f0 * (f1 / f0) ** u;
      return Math.sin(2 * Math.PI * f * t) * Math.exp(-t * 4 / dur) * Math.min(1, t * 300) * vol;
    }, dur, pan);
  const ar = (t0, dur, vol = 0.5, pan = 0, abre = true) => {
    let a = 0;
    por(t0, (t) => {
      const u = Math.min(1, t / dur);
      const env = Math.sin(Math.PI * u) ** 1.5;
      const corte = abre ? 0.03 + 0.5 * u : 0.55 - 0.5 * u;
      a += corte * (ruido() - a);
      return (ruido() - a) * env * vol;
    }, dur, pan);
  };
  return {
    clique: (t0) => { tom(t0, 1600, 900, 0.07, 0.4); ar(t0, 0.04, 0.25); },
    pop: (t0) => tom(t0, 420, 980, 0.14, 0.55),
    'whoosh-curto': (t0) => ar(t0 - 0.08, 0.32, 0.55, 0.15),
    'whoosh-longo': (t0) => ar(t0 - 0.2, 0.75, 0.5, -0.1),
    whoosh: (t0) => ar(t0 - 0.12, 0.5, 0.55, 0.1),
    ding: (t0) => por(t0, sinoFn(1568, 0.7), 0.8),
    erro: (t0) => { tom(t0, 220, 196, 0.18, 0.5); tom(t0 + 0.16, 196, 147, 0.28, 0.5); },
    sucesso: (t0) => { [523, 659, 784].forEach((f, i) => por(t0 + i * 0.11, sinoFn(f, 0.6), 0.7)); },
    tique: (t0) => tom(t0, 2100, 1800, 0.05, 0.32),
    pagina: (t0) => ar(t0, 0.45, 0.4, -0.2, false),
    zoom: (t0) => tom(t0, 300, 1400, 0.35, 0.4),
    impacto: (t0) => { tom(t0, 130, 45, 0.5, 0.9); ar(t0, 0.18, 0.35); },
    boom: (t0) => { tom(t0, 110, 32, 0.9, 1.0); ar(t0, 0.55, 0.55, 0, false); tom(t0 + 0.03, 64, 28, 0.8, 0.7); },
    notificacao: (t0) => { por(t0, sinoFn(1046, 0.5), 0.55); por(t0 + 0.14, sinoFn(1568, 0.6), 0.65); },
    brilho: (t0) => { [1568, 2093, 2637].forEach((f, i) => por(t0 + i * 0.06, sinoFn(f, 0.5), 0.6, i % 2 ? 0.25 : -0.25)); },
  };
}

export const AJUSTE = { impacto: 0.8, boom: 0.75, 'whoosh-longo': 0.9 };
