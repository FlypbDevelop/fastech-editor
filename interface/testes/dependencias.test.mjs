// Correções trazidas do upstream (23/12): nome comprido repetido, celular em pé e modelo quebrado.
import test from 'node:test';
import assert from 'node:assert/strict';
import { idLivre, tamanhoVisto, ERRO_MODELO_QUEBRADO, comModeloSaudavel } from '../../motor/dependencias.mjs';

test('idLivre: livre devolve a base; ocupado ganha -2, -3 dentro do limite', () => {
  assert.equal(idLivre('marca', () => false), 'marca');
  const usados = new Set(['marca', 'marca-2']);
  assert.equal(idLivre('marca', (x) => usados.has(x)), 'marca-3');
  // nome comprido: o número entra dentro do limite (era o travamento do nome repetido)
  const longo = 'a'.repeat(60);
  const id = idLivre(longo, (x) => x === longo);
  assert.equal(id.length, 60);
  assert.ok(id.endsWith('-2'));
});

test('tamanhoVisto: celular em pé devolve o tamanho já girado', () => {
  const deitado = 'Stream #0:0: Video: h264, yuv420p, 1920x1080, 30 fps\n    rotate          : 90';
  assert.deepEqual(tamanhoVisto(deitado), [1080, 1920]);
  const normal = 'Stream #0:0: Video: h264, yuv420p, 1920x1080, 30 fps';
  assert.deepEqual(tamanhoVisto(normal), [1920, 1080]);
  const rotation = 'Stream #0:0: Video: h264, 1920x1080\n    Side data: displaymatrix: rotation of -90.00 degrees';
  assert.deepEqual(tamanhoVisto(rotation), [1080, 1920]);
  assert.equal(tamanhoVisto('sem vídeo'), null);
});

test('ERRO_MODELO_QUEBRADO reconhece arquivo estragado e ignora o resto', () => {
  for (const m of ['Protobuf parsing failed', 'No graph was found', 'Unexpected end of JSON input', 'model is corrupt'])
    assert.ok(ERRO_MODELO_QUEBRADO.test(m), m);
  assert.ok(!ERRO_MODELO_QUEBRADO.test('fetch failed: rede fora'));
});

test('comModeloSaudavel: erro de arquivo estragado apaga, baixa e tenta de novo; outro erro sobe', async () => {
  let tentativas = 0, baixou = 0;
  const r = await comModeloSaudavel('Teste/modelo-falso', async () => {
    if (++tentativas === 1) throw new Error('Protobuf parsing failed');
    return 'ok';
  }, () => {}, async () => { baixou++; });
  assert.equal(r, 'ok');
  assert.equal(baixou, 1);
  await assert.rejects(
    comModeloSaudavel('Teste/modelo-falso', async () => { throw new Error('rede fora'); }, () => {}, async () => { baixou++; }),
    /rede fora/);
  assert.equal(baixou, 1);
});

test('limparMarcadores: [CONFERIR] sai do texto da cena, colchete legítimo fica', async () => {
  const { limparMarcadores, limparMarcadoresProfundo } = await import('../../motor/dependencias.mjs');
  assert.equal(limparMarcadores('1962 [CONFERIR]'), '1962');
  assert.equal(limparMarcadores('Nasceu cinza [CONFERIR] em 1962'), 'Nasceu cinza em 1962');
  assert.equal(limparMarcadores('fato [ conferir ].'), 'fato.');
  assert.equal(limparMarcadores('[CONFERIR]'), '');
  assert.equal(limparMarcadores('Fonte [1] e [sic] ficam'), 'Fonte [1] e [sic] ficam');
  assert.equal(limparMarcadores('sem marcador'), 'sem marcador');
  const cenas = [{ tipo: 'numero', txt: '1962 [CONFERIR]', itens: [{ txt: 'a [CONFERIR]' }] }];
  limparMarcadoresProfundo(cenas);
  assert.equal(cenas[0].txt, '1962');
  assert.equal(cenas[0].itens[0].txt, 'a');
});
