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

test('troca de narrador: cenas acompanham a fala nova (voz mais rápida encurta)', () => {
  // fala antiga: 10 palavras de 0,25 a 10,25 (1 s cada); cenas em 0, 3,1 e 6,1
  const velhas = Array.from({ length: 10 }, (_, i) => pal('p' + i, 0.25 + i, 1.1 + i));
  // fala nova: mesma contagem, 30% mais rápida
  const novas = Array.from({ length: 10 }, (_, i) => pal('p' + i, 0.25 + i * 0.7, 0.85 + i * 0.7));
  const tempos = [{ ini: 0, fim: 3.1 }, { ini: 3.1, fim: 6.1 }, { ini: 6.1, fim: 11 }];
  const r = L.remapearCenas({ tempos, palavrasAntigas: velhas, palavrasNovas: novas, duracaoNova: 8 });
  assert.equal(r[0].ini, 0);
  // cena 2 entra 0,15 antes da 4ª palavra nova (0,25+3*0,7=2,35 → 2,2)
  assert.equal(r[1].ini, 2.2);
  // cena 3 entra antes da 7ª palavra nova (0,25+6*0,7=4,45 → 4,3)
  assert.equal(r[2].ini, 4.3);
  assert.equal(r[2].fim, 8);
  assert.ok(r.every((t, i) => i === 0 || t.ini > r[i - 1].ini));
});

test('troca de narrador: contagem de palavras diferente e cena mínima', () => {
  const velhas = Array.from({ length: 20 }, (_, i) => pal('p' + i, i * 0.5, i * 0.5 + 0.4));
  const novas = Array.from({ length: 17 }, (_, i) => pal('p' + i, i * 0.45, i * 0.45 + 0.35));
  const tempos = [{ ini: 0, fim: 0.4 }, { ini: 0.4, fim: 0.8 }, { ini: 0.8, fim: 10.5 }];
  const r = L.remapearCenas({ tempos, palavrasAntigas: velhas, palavrasNovas: novas, duracaoNova: 8.5 });
  assert.ok(r[1].fim - r[1].ini >= 0.6 - 1e-9, 'cena mínima de 0,6 s');
  assert.ok(r[2].ini >= r[1].fim - 1e-9 && r[2].fim === 8.5);
});

test('troca de narrador: sem palavras reconhecidas escala proporcional', () => {
  const r = L.remapearCenas({ tempos: [{ ini: 0, fim: 10 }, { ini: 10, fim: 20 }], palavrasAntigas: [], palavrasNovas: [], duracaoNova: 30 });
  assert.equal(r[1].ini, 15); assert.equal(r[1].fim, 30);
  assert.equal(L.escalarTempo(10, 20, 30), 15);
});

test('troca de narrador: faixa recebe o objeto da narração salva (não true)', () => {
  // formato real do meta salvo (M3 offline, 0:28) que a faixa mostrava como undefined/0:00,0
  const salva = { arquivo: 'narracao-nova.mp3', motor: 'local', voz: 'M3', nome: 'M3 (voz local offline)', duracao: 28 };
  const visivel = L.narracaoSalvaVisivel(salva, false);
  assert.equal(visivel.nome, 'M3 (voz local offline)');
  assert.equal(visivel.duracao, 28);
  assert.equal(L.narracaoSalvaVisivel(salva, true), null); // já aplicada: faixa some
  assert.equal(L.narracaoSalvaVisivel(null, false), null);
  assert.equal(L.narracaoSalvaVisivel(true, false), null); // nunca o booleano do bug
});
