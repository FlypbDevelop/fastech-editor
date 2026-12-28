import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import {
  VOZES_LOCAIS, ARQUIVOS_MODELO, TAMANHO_MODELO_MB,
  modeloLocalInstalado, baixarModeloLocal, gerarVozLocal,
} from '../voz-local.mjs';

const pastaTemp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'voz-local-'));
const sha = (buf) => crypto.createHash('sha256').update(buf).digest('hex');

test('10 vozes universais F1–F5 e M1–M5, modelo de cerca de 400 MB com LICENSE', () => {
  assert.deepEqual(VOZES_LOCAIS.map((v) => v.id), ['F1', 'F2', 'F3', 'F4', 'F5', 'M1', 'M2', 'M3', 'M4', 'M5']);
  assert.ok(TAMANHO_MODELO_MB >= 380 && TAMANHO_MODELO_MB <= 420, `tamanho ${TAMANHO_MODELO_MB} MB`);
  assert.ok(ARQUIVOS_MODELO.some((a) => a.rel === 'LICENSE'));
  for (const v of VOZES_LOCAIS) assert.ok(ARQUIVOS_MODELO.some((a) => a.rel === `voice_styles/${v.id}.json`));
  assert.ok(ARQUIVOS_MODELO.every((a) => a.tamanho > 0 && /^[0-9a-f]{64}$/.test(a.sha256)));
});

test('instalado só quando todos os arquivos estão com o tamanho certo', () => {
  const pasta = pastaTemp();
  const arquivos = [{ rel: 'onnx/a.onnx', tamanho: 3, sha256: sha(Buffer.from('abc')) }];
  assert.equal(modeloLocalInstalado(pasta, arquivos), false);
  fs.mkdirSync(path.join(pasta, 'onnx'), { recursive: true });
  fs.writeFileSync(path.join(pasta, 'onnx/a.onnx'), 'ab'); // cortado
  assert.equal(modeloLocalInstalado(pasta, arquivos), false);
  fs.writeFileSync(path.join(pasta, 'onnx/a.onnx'), 'abc');
  assert.equal(modeloLocalInstalado(pasta, arquivos), true);
});

test('download grava conferindo tamanho e SHA-256, com andamento e reaproveitamento', async () => {
  const pasta = pastaTemp();
  const conteudos = { 'onnx/a.onnx': Buffer.from('abc'), 'LICENSE': Buffer.from('licenca') };
  const arquivos = Object.entries(conteudos).map(([rel, buf]) => ({ rel, tamanho: buf.length, sha256: sha(buf) }));
  const pedidos = [];
  const buscar = async (url) => {
    const rel = Object.keys(conteudos).find((r) => url.endsWith(r));
    pedidos.push(rel);
    return { ok: true, status: 200, body: [conteudos[rel]] };
  };
  const andamentos = [];
  await baixarModeloLocal({ pasta, arquivos, buscar, aoProgredir: (p) => andamentos.push(p) });
  assert.equal(modeloLocalInstalado(pasta, arquivos), true);
  assert.equal(fs.readFileSync(path.join(pasta, 'LICENSE'), 'utf8'), 'licenca');
  assert.equal(andamentos.at(-1).percentual, 100);
  // de novo: nada baixa outra vez
  pedidos.length = 0;
  await baixarModeloLocal({ pasta, arquivos, buscar });
  assert.deepEqual(pedidos, []);
});

test('download que não confere vira erro amigável e não deixa arquivo valendo', async () => {
  const pasta = pastaTemp();
  const arquivos = [{ rel: 'onnx/a.onnx', tamanho: 3, sha256: sha(Buffer.from('abc')) }];
  const buscar = async () => ({ ok: true, status: 200, body: [Buffer.from('xyz')] }); // tamanho certo, conteúdo errado
  await assert.rejects(baixarModeloLocal({ pasta, arquivos, buscar }), /Não consegui baixar a voz local.*Microsoft/);
  assert.equal(modeloLocalInstalado(pasta, arquivos), false);
  assert.equal(fs.existsSync(path.join(pasta, 'onnx/a.onnx')), false);
  const semRede = async () => { throw new Error('fetch failed'); };
  await assert.rejects(baixarModeloLocal({ pasta, arquivos, buscar: semRede }), /Não consegui baixar a voz local/);
});

test('geração junta pedaços com respiro, valida a voz e limita a velocidade', async () => {
  const chamadas = [];
  const sintetizar = async (texto, voz, velocidade) => {
    chamadas.push({ texto, voz, velocidade });
    return { amostras: new Float32Array(4410).fill(0.1), taxa: 44100 };
  };
  let wavRecebido = null;
  const codificar = async (wav) => { wavRecebido = wav; return Buffer.from('MP3'); };
  const texto = Array.from({ length: 12 }, (_, i) => `Esta é a frase número ${i} da narração de teste.`).join(' ');
  const mp3 = await gerarVozLocal(texto, {
    voz: 'voz-inventada', velocidade: 99, sintetizar, codificar, baixar: async () => {},
  });
  assert.equal(mp3.toString(), 'MP3');
  assert.ok(chamadas.length > 1 && chamadas.every((c) => c.texto.length <= 220));
  assert.equal(chamadas[0].voz, 'F1'); // voz desconhecida cai na padrão
  assert.equal(chamadas[0].velocidade, 30);
  // WAV com os pedaços + respiros de 0,15 s entre eles
  const amostras = (wavRecebido.length - 44) / 2;
  assert.equal(amostras, chamadas.length * 4410 + (chamadas.length - 1) * Math.round(44100 * 0.15));
});

test('falha de geração vira erro amigável; roteiro vazio é recusado', async () => {
  await assert.rejects(
    gerarVozLocal('Olá.', { sintetizar: async () => { throw new Error('onnx explodiu'); }, baixar: async () => {} }),
    /Não consegui gerar a narração com a voz local.*Microsoft/);
  await assert.rejects(gerarVozLocal('  ', { baixar: async () => {} }), /roteiro está vazio/);
});
