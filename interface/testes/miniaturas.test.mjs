import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { EventEmitter } from 'node:events';
import { normalizarTexto, combinaBusca, escolherFonteMiniatura, miniaturaAtualizada, gerarMiniatura, criarGeradorMiniaturas } from '../miniaturas.mjs';

test('busca sem acento, palavra por palavra, no título/id/pasta', () => {
  const p = { titulo: 'Vídeo do Abacate', id: 'video-do-abacate', pasta: 'video-video-do-abacate' };
  assert.equal(normalizarTexto('Vídeo do Abacate!'), 'video do abacate');
  assert.equal(combinaBusca(p, ''), true);
  assert.equal(combinaBusca(p, 'abacate'), true);
  assert.equal(combinaBusca(p, 'VIDEO abacate'), true);
  assert.equal(combinaBusca(p, 'vídeo'), true);
  assert.equal(combinaBusca(p, 'hulk'), false);
  assert.equal(combinaBusca(p, 'video hulk'), false);
  assert.equal(combinaBusca({ titulo: 'Inverter vs comum', id: 'inverter-vs-comum', pasta: 'video-inverter-vs-comum' }, 'inverter comum'), true);
});

test('fonte da miniatura: thumb do usuário, editado, corte, slide, fonte', () => {
  assert.deepEqual(escolherFonteMiniatura({ arquivos: ['thumb.jpg', 'video_editado.mp4'] }), { arquivo: 'thumb.jpg', tipo: 'imagem' });
  assert.deepEqual(escolherFonteMiniatura({ arquivos: ['video_editado.mp4'], videos: ['original.mp4'] }), { arquivo: 'video_editado.mp4', tipo: 'video' });
  assert.deepEqual(escolherFonteMiniatura({ arquivos: [], pecas: [{ arquivo: 'cortes/01-titulo.mp4' }], videos: ['longo.mp4'] }), { arquivo: 'cortes/01-titulo.mp4', tipo: 'video' });
  assert.deepEqual(escolherFonteMiniatura({ arquivos: [], pecas: [{ arquivo: 'carrossel/slide-1.png' }] }), { arquivo: 'carrossel/slide-1.png', tipo: 'imagem' });
  assert.deepEqual(escolherFonteMiniatura({ arquivos: [], videos: ['gravacao.mov'] }), { arquivo: 'gravacao.mov', tipo: 'video' });
  assert.equal(escolherFonteMiniatura({ arquivos: ['pedido.json'] }), null);
  assert.equal(escolherFonteMiniatura(), null);
});

test('miniatura guardada só serve se for mais nova que o vídeo', () => {
  assert.equal(miniaturaAtualizada(2000, 1000), true);
  assert.equal(miniaturaAtualizada(1000, 2000), false);
  assert.equal(miniaturaAtualizada(NaN, 1000), false);
});

// ffmpeg de mentira: grava o arquivo de saída (último argumento) e fecha com o código combinado
function ffmpegFalso({ falhaNaPrimeira = false, sempreFalha = false } = {}) {
  const chamadas = [];
  const spawnFn = (cmd, args) => {
    chamadas.push(args);
    const p = new EventEmitter();
    p.kill = () => {};
    setImmediate(() => {
      const falhar = sempreFalha || (falhaNaPrimeira && chamadas.length === 1);
      if (!falhar) fs.writeFileSync(args.at(-1), 'jpg-de-mentira');
      p.emit('close', falhar ? 1 : 0);
    });
    return p;
  };
  return { spawnFn, chamadas };
}

test('gera a miniatura com ffmpeg (quadro em 1 s, 480px) e renomeia o temporário', async () => {
  const pasta = fs.mkdtempSync(path.join(os.tmpdir(), 'fastech-mini-'));
  const fonte = path.join(pasta, 'video_editado.mp4'); fs.writeFileSync(fonte, 'video');
  const destino = path.join(pasta, 'trabalho', 'miniatura.jpg');
  const { spawnFn, chamadas } = ffmpegFalso();
  assert.equal(await gerarMiniatura({ ffmpegPath: 'ffmpeg', fonte, destino, spawnFn }), true);
  assert.equal(fs.readFileSync(destino, 'utf8'), 'jpg-de-mentira');
  assert.equal(fs.existsSync(destino + '.tmp.jpg'), false);
  assert.ok(chamadas[0].includes('scale=480:-2'));
  assert.equal(chamadas[0][chamadas[0].indexOf('-ss') + 1], '1');
});

test('vídeo curtinho: se falhar em 1 s, tenta no começo; falha total não lança', async () => {
  const pasta = fs.mkdtempSync(path.join(os.tmpdir(), 'fastech-mini-'));
  const fonte = path.join(pasta, 'curto.mp4'); fs.writeFileSync(fonte, 'video');
  const destino = path.join(pasta, 'trabalho', 'miniatura.jpg');
  const curto = ffmpegFalso({ falhaNaPrimeira: true });
  assert.equal(await gerarMiniatura({ ffmpegPath: 'ffmpeg', fonte, destino, spawnFn: curto.spawnFn }), true);
  assert.equal(curto.chamadas.length, 2);
  assert.equal(curto.chamadas[1][curto.chamadas[1].indexOf('-ss') + 1], '0');
  const quebrado = ffmpegFalso({ sempreFalha: true });
  assert.equal(await gerarMiniatura({ ffmpegPath: 'ffmpeg', fonte, destino: path.join(pasta, 'trabalho', 'outra.jpg'), spawnFn: quebrado.spawnFn }), false);
});

test('gerador reaproveita miniatura nova, refaz a velha e junta pedidos repetidos', async () => {
  const pasta = fs.mkdtempSync(path.join(os.tmpdir(), 'fastech-mini-'));
  fs.writeFileSync(path.join(pasta, 'video_editado.mp4'), 'video');
  const { spawnFn, chamadas } = ffmpegFalso();
  const gerador = criarGeradorMiniaturas({ ffmpegPath: 'ffmpeg', spawnFn });
  const [a, b] = await Promise.all([gerador.garantir(pasta, 'video_editado.mp4'), gerador.garantir(pasta, 'video_editado.mp4')]);
  assert.equal(a, b);
  assert.equal(chamadas.length, 1); // dois pedidos, uma geração só
  await gerador.garantir(pasta, 'video_editado.mp4');
  assert.equal(chamadas.length, 1); // miniatura mais nova que o vídeo: não refaz
  const futuro = new Date(Date.now() + 60_000);
  fs.utimesSync(path.join(pasta, 'video_editado.mp4'), futuro, futuro); // vídeo mudou depois
  await gerador.garantir(pasta, 'video_editado.mp4');
  assert.equal(chamadas.length, 2);
  assert.equal(await gerador.garantir(pasta, 'nao-existe.mp4'), null);
});
