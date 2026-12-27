import test from 'node:test';
import assert from 'node:assert/strict';
await import('../publico/cenas-logica.js'); // script clássico do navegador: publica em globalThis.CE_LOGICA
const L = globalThis.CE_LOGICA;
const pal = (w, t0, t1) => ({ w, t0, t1 });

test('frases: quebra em pontuação e em pausa, mantém tempos', () => {
  const frases = L.agruparFrases([
    pal('Você', 0.25, 0.5), pal('sabia?', 0.55, 0.95),
    pal('Ele', 1.1, 1.3), pal('é', 1.32, 1.45), pal('nutritivo,', 1.5, 2.0), pal('mas', 2.05, 2.25), pal('calórico.', 2.3, 2.9),
    pal('Depois', 4.0, 4.4), pal('disso', 4.45, 4.8),
  ]);
  assert.equal(frases.length, 3);
  assert.equal(frases[0].texto, 'Você sabia?');
  assert.equal(frases[1].texto, 'Ele é nutritivo, mas calórico.');
  assert.equal(frases[1].t0, 1.1); assert.equal(frases[1].t1, 2.9);
  assert.equal(frases[2].t0, 4.0); // pausa > 0,45 s separou mesmo sem pontuação
  assert.deepEqual(L.agruparFrases([]), []);
  assert.deepEqual(L.agruparFrases(null), []);
});

test('frases: frase longa demais quebra sem perder palavras', () => {
  const muitas = Array.from({ length: 40 }, (_, i) => pal('p' + i, i * 0.3, i * 0.3 + 0.25));
  const frases = L.agruparFrases(muitas);
  assert.ok(frases.length >= 3);
  assert.equal(frases.flatMap((f) => f.palavras).length, 40);
});

test('ímã: encaixa no início de palavra mais perto dentro do limiar', () => {
  const inicios = L.iniciosFala([pal('a', 15.7, 16), pal('b', 15.7, 16), pal('c', 17.2, 17.5)]);
  assert.deepEqual(inicios, [15.7, 17.2]);
  assert.deepEqual(L.encaixar(15.55, inicios), { t: 15.7, encaixou: true, alvo: 15.7 });
  assert.deepEqual(L.encaixar(16.4, inicios), { t: 16.4, encaixou: false, alvo: null });
  assert.equal(L.encaixar(15.7, []).encaixou, false);
});

test('zoom ancorado: o tempo sob o cursor fica no lugar', () => {
  const z = L.zoomAncorado({ ppsAtual: 20, ppsNovo: 80, scrollLeft: 100, xCursor: 200 });
  assert.equal(z.pps, 80);
  assert.equal((z.scrollLeft + 200) / 80, (100 + 200) / 20); // mesmo tempo (15 s) sob o cursor
  assert.equal(L.zoomAncorado({ ppsAtual: 20, ppsNovo: 9999, scrollLeft: 0, xCursor: 0 }).pps, 240);
  assert.equal(L.zoomAncorado({ ppsAtual: 20, ppsNovo: 1, scrollLeft: 0, xCursor: 0 }).pps, 4);
  assert.ok(L.zoomAncorado({ ppsAtual: 80, ppsNovo: 20, scrollLeft: 10, xCursor: 500 }).scrollLeft >= 0);
});

test('régua: passos menores conforme o zoom', () => {
  assert.deepEqual(L.passoRegua(200), { maior: 0.5, menor: 0.1 });
  assert.deepEqual(L.passoRegua(20), { maior: 5, menor: 1 });
  assert.deepEqual(L.passoRegua(4), { maior: 30, menor: 10 });
});

test('lerTempo: aceita vírgula, ponto e m:ss', () => {
  assert.equal(L.lerTempo('15,7'), 15.7);
  assert.equal(L.lerTempo('0:15,7'), 15.7);
  assert.equal(L.lerTempo('1:02'), 62);
  assert.equal(L.lerTempo(''), null);
  assert.equal(L.lerTempo('abc'), null);
  assert.equal(L.lerTempo('-3'), null);
});
