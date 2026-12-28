// =====================================================================================
// Fastech-Editor — MEUS VÍDEOS COM BUSCA E MINIATURAS (1.9.0)
// Busca pelo nome/título do projeto (sem acento, palavra por palavra) e miniatura de
// cada vídeo no cartão: um quadro do vídeo editado (ou do 1º corte, ou do vídeo-fonte)
// extraído com o ffmpeg que o programa já exige, guardado em trabalho\miniatura.jpg e
// refeito só quando o vídeo muda. Tudo local, sem conta nem assinatura; se a miniatura
// falhar, o cartão aparece sem imagem — nunca trava a tela.
// Ideia inspirada no "Meus vídeos com busca e miniaturas" do VolktraEditor 2.3.0
// (AGPL-3.0, ver LICENSE); implementação própria, adaptada ao Fastech-Editor.
// =====================================================================================
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { spawn } from 'node:child_process';

export const ARQ_MINIATURA = path.join('trabalho', 'miniatura.jpg');

/** "Vídeo do Abacate!" → "video do abacate" (sem acento, minúsculo, só letras/números/espaço) */
export function normalizarTexto(txt) {
  return String(txt || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

/** o projeto combina com o termo buscado? Cada palavra do termo precisa aparecer no
 *  título, no id ou no nome da pasta (sem acento: "abacate" acha "Vídeo do Abacate"). */
export function combinaBusca(projeto, termo) {
  const palavras = normalizarTexto(termo).split(' ').filter(Boolean);
  if (!palavras.length) return true;
  const onde = normalizarTexto(`${projeto?.titulo || ''} ${projeto?.id || ''} ${projeto?.pasta || ''}`);
  return palavras.every((p) => onde.includes(p));
}

const EXT_VIDEO = ['.mp4', '.mov', '.mkv', '.webm', '.avi', '.m4v'];
const EXT_IMAGEM = ['.png', '.jpg', '.jpeg', '.webp'];

/** de onde sai a miniatura do cartão → { arquivo (relativo à pasta), tipo: 'imagem'|'video' } ou null.
 *  Ordem: thumbnail que o usuário já fez → vídeo editado → 1º corte → 1º slide do carrossel → vídeo-fonte. */
export function escolherFonteMiniatura({ arquivos = [], pecas = [], videos = [] } = {}) {
  if (arquivos.includes('thumb.jpg')) return { arquivo: 'thumb.jpg', tipo: 'imagem' };
  if (arquivos.includes('video_editado.mp4')) return { arquivo: 'video_editado.mp4', tipo: 'video' };
  const peca = pecas.find((p) => p?.arquivo && EXT_VIDEO.includes(path.extname(p.arquivo).toLowerCase()));
  if (peca) return { arquivo: peca.arquivo, tipo: 'video' };
  const slide = pecas.find((p) => p?.arquivo && EXT_IMAGEM.includes(path.extname(p.arquivo).toLowerCase()));
  if (slide) return { arquivo: slide.arquivo, tipo: 'imagem' };
  const fonte = videos.find((v) => EXT_VIDEO.includes(path.extname(String(v)).toLowerCase()));
  if (fonte) return { arquivo: fonte, tipo: 'video' };
  return null;
}

/** a miniatura guardada ainda serve? (existe e é mais nova que o vídeo de onde saiu) */
export function miniaturaAtualizada(mtimeMiniatura, mtimeFonte) {
  return Number.isFinite(mtimeMiniatura) && Number.isFinite(mtimeFonte) && mtimeMiniatura >= mtimeFonte;
}

function rodarFfmpeg(ffmpegPath, args, spawnFn) {
  return new Promise((ok) => {
    let p;
    try { p = spawnFn(ffmpegPath, args, { windowsHide: true }); } catch { return ok(false); }
    const relogio = setTimeout(() => { try { p.kill(); } catch {} }, 20_000);
    p.on('error', () => { clearTimeout(relogio); ok(false); });
    p.on('close', (codigo) => { clearTimeout(relogio); ok(codigo === 0); });
  });
}

/** extrai um quadro do vídeo para destino (jpg 480px de largura). Tenta em 1 s (pula tela
 *  preta/abertura) e, se o vídeo for curtinho, no começo. Nunca lança: false = sem miniatura. */
export async function gerarMiniatura({ ffmpegPath, fonte, destino, spawnFn = spawn }) {
  try {
    await fsp.mkdir(path.dirname(destino), { recursive: true });
    const temporario = destino + '.tmp.jpg';
    for (const segundo of ['1', '0']) {
      const deu = await rodarFfmpeg(ffmpegPath, ['-hide_banner', '-loglevel', 'error', '-y',
        '-ss', segundo, '-i', fonte, '-frames:v', '1', '-vf', 'scale=480:-2', '-q:v', '4', temporario], spawnFn);
      if (deu && fs.existsSync(temporario) && fs.statSync(temporario).size > 0) {
        await fsp.rename(temporario, destino);
        return true;
      }
      await fsp.rm(temporario, { force: true }).catch(() => {});
    }
  } catch {}
  return false;
}

/** garante a miniatura de um projeto: devolve o caminho do jpg (ou null se não deu).
 *  Pedidos repetidos do mesmo projeto dividem a mesma geração, e no máximo 2 ffmpeg
 *  rodam ao mesmo tempo (abrir Meus vídeos com muitos projetos não trava o PC). */
export function criarGeradorMiniaturas({ ffmpegPath, spawnFn = spawn, maxSimultaneas = 2 } = {}) {
  const emAndamento = new Map(); // destino → Promise
  let rodando = 0;
  const fila = [];
  const liberar = () => { rodando--; fila.shift()?.(); };
  async function garantir(pasta, fonteRelativa) {
    const fonte = path.join(pasta, fonteRelativa);
    const destino = path.join(pasta, ARQ_MINIATURA);
    try {
      const mFonte = fs.statSync(fonte).mtimeMs;
      if (miniaturaAtualizada(fs.statSync(destino).mtimeMs, mFonte)) return destino;
    } catch { /* sem miniatura ainda (ou sem fonte): tenta gerar abaixo */ }
    if (!fs.existsSync(fonte)) return null;
    if (emAndamento.has(destino)) return emAndamento.get(destino);
    const tarefa = (async () => {
      if (rodando >= maxSimultaneas) await new Promise((ok) => fila.push(ok));
      rodando++;
      try { return (await gerarMiniatura({ ffmpegPath: typeof ffmpegPath === 'function' ? ffmpegPath() : ffmpegPath, fonte, destino, spawnFn })) ? destino : null; }
      catch { return null; } // sem ffmpeg/sem permissão: cartão sem imagem, tela segue
      finally { emAndamento.delete(destino); liberar(); }
    })();
    emAndamento.set(destino, tarefa);
    return tarefa;
  }
  return { garantir };
}
