// =====================================================================================
// Biblioteca Fastech — prévias dos estilos e das transições, geradas por código.
// Os binários (JPG/MP4) NÃO vão no repositório: nascem aqui, na instalação ou na
// primeira abertura, usando só o ffmpeg que o programa já exige. Sem baixar nada.
// Se algo falhar, devolve a falha para quem chamou avisar — nunca trava o programa.
//
// Este arquivo é do PROGRAMA (motor\), não do kit: a pasta premium\ pode não existir
// (instalação antiga, atualização que ainda não trouxe a Biblioteca) ou ter o Kit
// Premium original — nesses casos gerarPrevias só não faz nada, sem derrubar nada.
// =====================================================================================
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const AQUI = path.dirname(fileURLToPath(import.meta.url)); // motor\

// arte de cada estilo: fundo, textos e caixas (tudo desenhado pelo ffmpeg)
const ESTILOS = {
  curiosidade: {
    fundo: '0x0B0B0B',
    textos: [
      ['VOCE SABIA?', 64, '0xFFD400', 56],
      ['3 TRUQUES', 96, 'white', 140],
      ['1   2   3', 72, '0xFFD400', 268],
    ],
    caixas: [[60, 250, 600, 110, '0xFFD400']],
  },
  'lista-fastech': {
    fundo: '0x141B4D',
    textos: [
      ['TOP 5', 110, 'white', 48],
      ['UM POR UM', 64, '0x00D4F5', 178],
      ['5  4  3  2  1', 72, '0xFF6A00', 272],
    ],
    caixas: [[60, 252, 600, 110, '0x00D4F5']],
  },
};

// transição da biblioteca -> efeito xfade do ffmpeg (o segundo é reserva)
const TRANSICOES = {
  deslizar: ['slideleft', 'fade'],
  subir: ['slideup', 'fade'],
  zoom: ['zoomin', 'fade'],
  flash: ['fadewhite', 'fade'],
  circulo: ['circleopen', 'fade'],
  desfoque: ['fade', 'fade'],
};

const fonte = (RAIZ) => ['montserrat-900.ttf', 'ariblk.ttf', 'impact.ttf']
  .map((f) => path.join(RAIZ, 'fontes', f)).find((f) => fs.existsSync(f));
const escFonte = (f) => f.replace(/\\/g, '/').replace(/:/g, '\\:').replace(/'/g, "\\'");

function rodar(ffmpeg, args, destino) {
  const parcial = destino + '.parcial' + path.extname(destino);
  const r = spawnSync(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-y', ...args, parcial],
    { windowsHide: true, timeout: 60000 });
  if (r.status === 0 && fs.existsSync(parcial) && fs.statSync(parcial).size > 0) {
    fs.renameSync(parcial, destino);
    return true;
  }
  try { fs.rmSync(parcial, { force: true }); } catch {}
  return false;
}

function gerarEstilo(ffmpeg, RAIZ, id, arte, destino) {
  const f = fonte(RAIZ);
  if (!f) return false;
  const partes = [`color=c=${arte.fundo}:s=720x405`];
  for (const [x, y, w, h, cor] of arte.caixas) partes.push(`drawbox=x=${x}:y=${y}:w=${w}:h=${h}:color=${cor}@0.18:t=fill`);
  for (const [texto, tam, cor, y] of arte.textos) {
    partes.push(`drawtext=fontfile='${escFonte(f)}':text='${texto}':fontsize=${tam}:fontcolor=${cor}:x=(w-tw)/2:y=${y}`);
  }
  return rodar(ffmpeg, ['-f', 'lavfi', '-i', partes.join(','), '-frames:v', '1', '-q:v', '3'], destino);
}

function gerarTransicao(ffmpeg, RAIZ, efeitos, destino) {
  const f = fonte(RAIZ);
  const cena = (cor, texto) => `color=c=${cor}:s=270x480:d=1.2:r=30`
    + (f ? `,drawtext=fontfile='${escFonte(f)}':text='${texto}':fontsize=72:fontcolor=white:x=(w-tw)/2:y=(h-th)/2` : '');
  for (const efeito of [...new Set(efeitos)]) {
    const filtro = `[0][1]xfade=transition=${efeito}:duration=0.5:offset=0.5,format=yuv420p`;
    if (rodar(ffmpeg, ['-f', 'lavfi', '-i', cena('0x141B4D', 'A'), '-f', 'lavfi', '-i', cena('0xFF6A00', 'B'),
      '-filter_complex', filtro, '-t', '1.2', '-c:v', 'libx264', '-preset', 'veryfast', '-movflags', '+faststart'], destino)) return true;
  }
  return false;
}

/** gera as prévias que faltarem em premium\publico\. Devolve { geradas, falhas }.
 *  Só age na Biblioteca Fastech (o Kit Premium original já traz as prévias dele).
 *  Sem premium\, sem kit.json ou com outro kit: não faz nada e não é falha. */
export function gerarPrevias({ RAIZ, ffmpeg, log = () => {} } = {}) {
  const resultado = { geradas: 0, falhas: [] };
  const PREMIUM = RAIZ ? path.join(RAIZ, 'premium') : path.resolve(AQUI, '..', 'premium');
  let kit = null;
  try { kit = JSON.parse(fs.readFileSync(path.join(PREMIUM, 'kit.json'), 'utf8').replace(/^﻿/, '')); } catch {}
  if (!kit || !/biblioteca fastech/i.test(kit.nome || '')) return resultado;
  try {
    if (!ffmpeg) { resultado.falhas.push('ffmpeg indisponível'); return resultado; }
    const tarefas = [
      ...Object.entries(ESTILOS).map(([id, arte]) => ({
        destino: path.join(PREMIUM, 'publico', 'estilos', `${id}.jpg`),
        gerar: (d) => gerarEstilo(ffmpeg, RAIZ, id, arte, d),
      })),
      ...Object.entries(TRANSICOES).map(([id, efeitos]) => ({
        destino: path.join(PREMIUM, 'publico', 'transicoes', `${id}.mp4`),
        gerar: (d) => gerarTransicao(ffmpeg, RAIZ, efeitos, d),
      })),
    ];
    for (const t of tarefas) {
      if (fs.existsSync(t.destino) && fs.statSync(t.destino).size > 0) continue;
      try {
        fs.mkdirSync(path.dirname(t.destino), { recursive: true });
        if (t.gerar(t.destino)) resultado.geradas++;
        else resultado.falhas.push(path.basename(t.destino));
      } catch { resultado.falhas.push(path.basename(t.destino)); }
    }
    if (resultado.geradas) log(`Biblioteca Fastech: ${resultado.geradas} prévias geradas.`);
    if (resultado.falhas.length) log(`Aviso: não consegui gerar ${resultado.falhas.length} prévia(s) da Biblioteca Fastech (${resultado.falhas.join(', ')}). O programa funciona sem elas; rode o instalador de novo para tentar outra vez.`);
  } catch (e) {
    resultado.falhas.push(e.message);
    log(`Aviso: prévias da Biblioteca Fastech não geradas (${e.message}). O programa funciona sem elas.`);
  }
  return resultado;
}

// terminal: node motor\gerar-previas.mjs
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const RAIZ = path.resolve(AQUI, '..');
  let ffmpeg = null;
  try { ffmpeg = (await import('./dependencias.mjs')).ffmpeg(); } catch {}
  const r = gerarPrevias({ RAIZ, ffmpeg, log: console.log });
  console.log(`Prévias: ${r.geradas} geradas${r.falhas.length ? `, falhas: ${r.falhas.join(', ')}` : ''}.`);
}
