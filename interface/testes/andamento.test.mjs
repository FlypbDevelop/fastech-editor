import { test } from 'node:test';
import assert from 'node:assert/strict';
import { andamento, faseDaEtapa, FASES } from '../andamento.mjs';

const AGORA = 1_000_000_000;
const et = (texto, tipo = 'acao') => ({ t: AGORA, tipo, texto });

test('fases na ordem combinada', () => {
  assert.deepEqual(FASES.map((f) => f.nome), ['Preparar', 'IA montando', 'Gerar', 'Conferir']);
});

test('classifica as frases que o programa grava', () => {
  assert.equal(faseDaEtapa('Reconhecendo a fala (Whisper, no seu computador)'), 'preparar');
  assert.equal(faseDaEtapa('Gerando o vídeo editado (legenda, efeitos, áudio)'), 'gerar');
  assert.equal(faseDaEtapa('Desenhando o vídeo animado'), 'gerar');
  assert.equal(faseDaEtapa('Conferindo formato e volume do vídeo'), 'conferir');
  assert.equal(faseDaEtapa('Olhando os quadros do vídeo'), 'conferir');
  assert.equal(faseDaEtapa('Vou montar as cenas agora'), null);
});

test('porcentagem real do motor entra na faixa Preparar', () => {
  const a = andamento({ status: 'editando', inicio: AGORA - 60_000, etapas: [et('Reconhecendo a fala (Whisper)')], progresso: { etapa: 'fala', pct: 50, restante: 42 } }, { segundos: 600, n: 3 }, AGORA);
  assert.equal(a.fase, 'preparar');
  assert.equal(a.pct, 10); // metade da faixa 0–20
  assert.equal(a.fonte, 'motor');
  assert.equal(a.restanteSegundos, 42);
});

test('estimativa pelo histórico respeita piso e teto da etapa', () => {
  // metade do tempo previsto, mas ainda na IA montando (teto 55)
  const a = andamento({ status: 'editando', inicio: AGORA - 300_000, etapas: [et('Escrevendo edicao.json')] }, { segundos: 600, n: 2 }, AGORA);
  assert.equal(a.fase, 'ia');
  assert.equal(a.pct, 50);
  assert.equal(a.fonte, 'historico');
  assert.equal(a.restanteSegundos, 300);
  // tempo estourado gerando: não passa de 90 nem finge 100
  const b = andamento({ status: 'editando', inicio: AGORA - 900_000, etapas: [et('Gerando o vídeo editado (legenda, efeitos, áudio)')] }, { segundos: 600, n: 2 }, AGORA);
  assert.equal(b.fase, 'gerar');
  assert.equal(b.pct, 90);
  assert.equal(b.restanteSegundos, 0);
});

test('sem histórico mostra só o piso da etapa, sem inventar tempo', () => {
  const a = andamento({ status: 'editando', inicio: AGORA - 60_000, etapas: [et('Conferindo formato e volume do vídeo')] }, null, AGORA);
  assert.equal(a.fase, 'conferir');
  assert.equal(a.pct, 92);
  assert.equal(a.fonte, 'etapa');
  assert.equal(a.restanteSegundos, null);
});

test('fase não volta atrás quando a IA fala depois de gerar', () => {
  const a = andamento({ status: 'editando', inicio: AGORA - 60_000, etapas: [et('Gerando o vídeo editado (legenda, efeitos, áudio)'), et('Quase lá!', 'claude')] }, null, AGORA);
  assert.equal(a.fase, 'gerar');
});

test('fila, pronto e erro', () => {
  assert.equal(andamento({ status: 'na-fila', etapas: [] }, { segundos: 300, n: 1 }, AGORA).pct, 0);
  assert.equal(andamento({ status: 'pronto', inicio: AGORA - 60_000, fim: AGORA, etapas: [] }, null, AGORA).pct, 100);
  const erro = andamento({ status: 'erro', inicio: AGORA - 60_000, fim: AGORA, etapas: [et('Gerando os cortes')] }, { segundos: 600, n: 1 }, AGORA);
  assert.equal(erro.fonte, 'erro');
  assert.ok(erro.pct < 100);
  assert.equal(andamento(null), null);
  assert.equal(andamento({ etapas: [] }), null);
});
