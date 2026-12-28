// =====================================================================================
// Fastech-Editor — VOZ LOCAL (offline), reserva da narração por IA
// Modelo Supertonic 3 (Supertone Inc.): texto → voz 100% no computador, sem conta, sem
// API e sem internet depois de baixar. As vozes Microsoft (narracao-ia.mjs) continuam
// principais; esta é a reserva para quando não há internet ou o serviço da Microsoft
// falha. São 10 vozes universais (F1–F5, M1–M5) que falam português, não vozes pt-BR
// dedicadas. Roda no onnxruntime-node que o programa já tem para o Whisper. Sem Python.
//
// O modelo (~400 MB) NÃO vem no programa: baixa sob demanda na primeira escolha da voz
// local, com barra de andamento, conferência de tamanho e SHA-256 de cada arquivo, e
// fica em modelos-voz\supertonic-3\ — pasta que o atualizador nunca toca. O LICENSE
// (pesos sob OpenRAIL-M: uso comercial permitido, conteúdo gerado deve ser identificado
// como feito por máquina) baixa junto e fica ao lado do modelo.
// A Supertone encerrou o projeto em 2026: funciona como está, sem vozes novas.
// =====================================================================================
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { pedacos } from './narracao-ia.mjs';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// FASTECH_VOZ_LOCAL_PASTA só para teste (apontar para um modelo já baixado)
export const PASTA_MODELO_LOCAL = process.env.FASTECH_VOZ_LOCAL_PASTA
  || path.join(RAIZ, 'modelos-voz', 'supertonic-3');

export const VOZES_LOCAIS = [
  ...['F1', 'F2', 'F3', 'F4', 'F5'].map((id) => ({ id, nome: id, desc: 'feminina, voz local (offline)' })),
  ...['M1', 'M2', 'M3', 'M4', 'M5'].map((id) => ({ id, nome: id, desc: 'masculina, voz local (offline)' })),
];
export const VOZ_LOCAL_PADRAO = 'F1';

const BASE = 'https://huggingface.co/supertone-oss-archive/supertonic-3/resolve/main';
// tamanho e SHA-256 conferidos na fonte oficial arquivada (o oid LFS é o próprio SHA-256)
export const ARQUIVOS_MODELO = [
  { rel: 'onnx/duration_predictor.onnx', tamanho: 3700147, sha256: 'c3eb91414d5ff8a7a239b7fe9e34e7e2bf8a8140d8375ffb14718b1c639325db' },
  { rel: 'onnx/text_encoder.onnx', tamanho: 36416150, sha256: 'c7befd5ea8c3119769e8a6c1486c4edc6a3bc8365c67621c881bbb774b9902ff' },
  { rel: 'onnx/vector_estimator.onnx', tamanho: 256534781, sha256: '883ac868ea0275ef0e991524dc64f16b3c0376efd7c320af6b53f5b780d7c61c' },
  { rel: 'onnx/vocoder.onnx', tamanho: 101424195, sha256: '085de76dd8e8d5836d6ca66826601f615939218f90e519f70ee8a36ed2a4c4ba' },
  { rel: 'onnx/tts.json', tamanho: 8253, sha256: '42078d3aef1cd43ab43021f3c54f47d2d75ceb4e75f627f118890128b06a0d09' },
  { rel: 'onnx/unicode_indexer.json', tamanho: 277676, sha256: '9bf7346e43883a81f8645c81224f786d43c5b57f3641f6e7671a7d6c493cb24f' },
  { rel: 'voice_styles/F1.json', tamanho: 292046, sha256: 'bbdec6ee00231c2c742ad05483df5334cab3b52fda3ba38e6a07059c4563dbc2' },
  { rel: 'voice_styles/F2.json', tamanho: 292423, sha256: '7c722c6a72707b1a77f035d67f0d1351ba187738e06f7683e8c72b1df3477fc6' },
  { rel: 'voice_styles/F3.json', tamanho: 290794, sha256: '12f6ef2573baa2defa1128069cb59f203e3ab67c92af77b42df8a0e3a2f7c6ab' },
  { rel: 'voice_styles/F4.json', tamanho: 291808, sha256: 'c2fa764c1225a76dfc3e2c73e8aa4f70d9ee48793860eb34c295fff01c2e032b' },
  { rel: 'voice_styles/F5.json', tamanho: 291479, sha256: '45966e73316415626cf41a7d1c6f3b4c70dbc1ba2bee5c1978ef0ce33244fc8d' },
  { rel: 'voice_styles/M1.json', tamanho: 291748, sha256: 'e35604687f5d23694b8e91593a93eec0e4eca6c0b02bb8ed69139ab2ea6b0a5b' },
  { rel: 'voice_styles/M2.json', tamanho: 292055, sha256: 'b76cbf62bac707c710cf0ae5aba5e31eea1a6339a9734bfae33ab98499534a50' },
  { rel: 'voice_styles/M3.json', tamanho: 290198, sha256: 'ea1ac35ccb91b0d7ecad533a2fbd0eec10c91513d8951e3b25fbba99954e159b' },
  { rel: 'voice_styles/M4.json', tamanho: 291522, sha256: 'ca8eefad4fcd989c9379032ff3e50738adc547eeb5e221b82593a6d7b3bac303' },
  { rel: 'voice_styles/M5.json', tamanho: 291469, sha256: 'dd22b92740314321f8ae11c5e87f8dd60d060f15dd3a632b5adf77f471f77af2' },
  { rel: 'LICENSE', tamanho: 15007, sha256: '0d944a9110fed9a9602d60e0423a272903e7bd21ab060490774efc77c2275e9f' },
];
export const TAMANHO_MODELO = ARQUIVOS_MODELO.reduce((s, a) => s + a.tamanho, 0);
export const TAMANHO_MODELO_MB = Math.round(TAMANHO_MODELO / 1048576);

const ERRO_DOWNLOAD = `Não consegui baixar a voz local (são cerca de ${TAMANHO_MODELO_MB} MB, só na primeira vez). Confira a internet e tente de novo — o que já baixou fica guardado e não baixa outra vez. Enquanto isso, dá para usar as vozes da Microsoft ou a sua própria voz.`;
const ERRO_GERAR = 'Não consegui gerar a narração com a voz local agora. Tente de novo; se continuar, use uma voz da Microsoft ou a sua própria voz.';

const destinoDe = (pasta, rel) => path.join(pasta, ...rel.split('/'));
const tamanhoOk = (pasta, a) => {
  try { return fs.statSync(destinoDe(pasta, a.rel)).size === a.tamanho; } catch { return false; }
};

/** O modelo já está completo no computador? (conferência rápida, só tamanho) */
export function modeloLocalInstalado(pasta = PASTA_MODELO_LOCAL, arquivos = ARQUIVOS_MODELO) {
  return arquivos.every((a) => tamanhoOk(pasta, a));
}

// andamento do download em curso (a tela consulta em /api/voz-local/estado)
let downloadAtual = null; // { feito, total, percentual, arquivo } | null
let promessaDownload = null;
export const andamentoDownloadLocal = () => downloadAtual;

/**
 * Baixa o que falta do modelo, arquivo por arquivo: grava em .parcial, confere tamanho
 * e SHA-256 e só então ganha o nome certo — arquivo pela metade nunca fica valendo, e
 * repetir o download reaproveita o que já está inteiro. `aoProgredir` recebe
 * { feito, total, percentual, arquivo } em bytes do modelo inteiro.
 */
export async function baixarModeloLocal({ pasta = PASTA_MODELO_LOCAL, arquivos = ARQUIVOS_MODELO, buscar = fetch, aoProgredir = null } = {}) {
  const total = arquivos.reduce((s, a) => s + a.tamanho, 0);
  let feito = arquivos.filter((a) => tamanhoOk(pasta, a)).reduce((s, a) => s + a.tamanho, 0);
  const avisar = (arquivo) => aoProgredir?.({ feito, total, percentual: total ? Math.floor((feito / total) * 100) : 100, arquivo });
  avisar(null);
  for (const a of arquivos) {
    if (tamanhoOk(pasta, a)) continue;
    const destino = destinoDe(pasta, a.rel);
    await fsp.mkdir(path.dirname(destino), { recursive: true });
    const parcial = `${destino}.${process.pid}.parcial`;
    try {
      const resp = await buscar(`${BASE}/${a.rel}`, { headers: { 'User-Agent': 'Fastech-Editor' } });
      if (!resp.ok || !resp.body) throw new Error(`o servidor respondeu ${resp.status}`);
      const hash = crypto.createHash('sha256');
      let gravado = 0;
      const saida = fs.createWriteStream(parcial);
      try {
        for await (const pedaco of resp.body) {
          const buf = Buffer.from(pedaco);
          hash.update(buf); gravado += buf.length; feito += buf.length;
          if (!saida.write(buf)) await new Promise((ok) => saida.once('drain', ok));
          avisar(a.rel);
        }
      } finally { await new Promise((ok) => saida.end(ok)); }
      if (gravado !== a.tamanho) throw new Error(`veio incompleto (${gravado} de ${a.tamanho} bytes)`);
      if (hash.digest('hex') !== a.sha256) throw new Error('o arquivo baixado não confere (SHA-256 diferente)');
      await fsp.rename(parcial, destino);
    } catch (e) {
      await fsp.rm(parcial, { force: true }).catch(() => {});
      throw new Error(ERRO_DOWNLOAD, { cause: e });
    }
    avisar(a.rel);
  }
  return { instalado: true, total };
}

/** Download único por vez: chamadas repetidas esperam o mesmo download. */
export function garantirModeloLocal(opcoes = {}) {
  if (modeloLocalInstalado(opcoes.pasta, opcoes.arquivos)) return Promise.resolve({ instalado: true });
  if (!promessaDownload) {
    downloadAtual = { feito: 0, total: TAMANHO_MODELO, percentual: 0, arquivo: null };
    promessaDownload = baixarModeloLocal({
      ...opcoes,
      aoProgredir: (p) => { downloadAtual = p; opcoes.aoProgredir?.(p); },
    }).finally(() => { promessaDownload = null; downloadAtual = null; });
  }
  return promessaDownload;
}

// ---------- geração (implementação própria, a mesma do teste aprovado das amostras) ----------
let sessoes = null;
async function carregarSessoes(pasta) {
  if (sessoes?.pasta === pasta) return sessoes;
  let ort;
  try { ort = createRequire(path.join(RAIZ, 'package.json'))('onnxruntime-node'); }
  catch { throw new Error('A biblioteca da voz local (onnxruntime-node) não está instalada. Rode o "Instalar Fastech-Editor.bat" de novo ou atualize o programa em Programa > Atualizações.'); }
  const abrir = (nome) => ort.InferenceSession.create(destinoDe(pasta, `onnx/${nome}`), { logSeverityLevel: 3 });
  const [dp, enc, ve, voc] = await Promise.all([
    abrir('duration_predictor.onnx'), abrir('text_encoder.onnx'),
    abrir('vector_estimator.onnx'), abrir('vocoder.onnx'),
  ]);
  const cfg = JSON.parse(fs.readFileSync(destinoDe(pasta, 'onnx/tts.json'), 'utf8'));
  const indexer = JSON.parse(fs.readFileSync(destinoDe(pasta, 'onnx/unicode_indexer.json'), 'utf8'));
  sessoes = { pasta, ort, dp, enc, ve, voc, cfg, indexer };
  return sessoes;
}

const achatar = (aninhado) => {
  const saida = [];
  const andar = (x) => (Array.isArray(x) ? x.forEach(andar) : saida.push(x));
  andar(aninhado);
  return Float32Array.from(saida);
};

function gaussiano() {
  let u = 0;
  while (u === 0) u = Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * Math.random());
}

/** Um pedaço de texto → amostras de áudio (Float32Array) e taxa. */
async function sintetizarPedaco(texto, voz, velocidade, pasta) {
  const { ort, dp, enc, ve, voc, cfg, indexer } = await carregarSessoes(pasta);
  const taxa = cfg.ae.sample_rate; // 44100
  const chunk = cfg.ae.base_chunk_size * cfg.ttl.chunk_compress_factor;
  const dimLatente = cfg.ttl.latent_dim * cfg.ttl.chunk_compress_factor;
  const tensor = (dados, dims, tipo = 'float32') => new ort.Tensor(tipo, dados, dims);

  let t = texto.normalize('NFKD').replace(/\s+/g, ' ').trim();
  if (!/[.!?…]$/.test(t)) t += '.';
  const preparado = `<pt>${t}</pt>`;
  const ids = BigInt64Array.from([...preparado].map((c) => BigInt(indexer[c.codePointAt(0)] ?? -1)));
  const mascaraTexto = tensor(new Float32Array(ids.length).fill(1), [1, 1, ids.length]);
  const idsTensor = tensor(ids, [1, ids.length], 'int64');

  const estilo = JSON.parse(fs.readFileSync(destinoDe(pasta, `voice_styles/${voz}.json`), 'utf8'));
  const styleTtl = tensor(achatar(estilo.style_ttl.data), estilo.style_ttl.dims);
  const styleDp = tensor(achatar(estilo.style_dp.data), estilo.style_dp.dims);

  const { duration } = await dp.run({ text_ids: idsTensor, style_dp: styleDp, text_mask: mascaraTexto });
  // 1.05 = velocidade padrão do modelo; o controle da tela (-20% a +30%) ajusta a duração
  const duracao = duration.data[0] / (1.05 * (1 + velocidade / 100));
  const { text_emb } = await enc.run({ text_ids: idsTensor, style_ttl: styleTtl, text_mask: mascaraTexto });

  const quadros = Math.ceil((duracao * taxa) / chunk);
  let latente = new Float32Array(dimLatente * quadros);
  for (let i = 0; i < latente.length; i++) latente[i] = gaussiano();
  const mascaraLatente = tensor(new Float32Array(quadros).fill(1), [1, 1, quadros]);

  const PASSOS = 8;
  for (let passo = 0; passo < PASSOS; passo++) {
    const r = await ve.run({
      noisy_latent: tensor(latente, [1, dimLatente, quadros]),
      text_emb, style_ttl: styleTtl, text_mask: mascaraTexto, latent_mask: mascaraLatente,
      current_step: tensor(Float32Array.from([passo]), [1]),
      total_step: tensor(Float32Array.from([PASSOS]), [1]),
    });
    latente = Float32Array.from(r.denoised_latent.data);
  }
  const { wav_tts } = await voc.run({ latent: tensor(latente, [1, dimLatente, quadros]) });
  return { amostras: Float32Array.from(wav_tts.data).slice(0, Math.floor(duracao * taxa)), taxa };
}

function wavBuffer(amostras, taxa) {
  const dados = Buffer.alloc(44 + amostras.length * 2);
  dados.write('RIFF', 0);
  dados.writeUInt32LE(36 + amostras.length * 2, 4);
  dados.write('WAVEfmt ', 8);
  dados.writeUInt32LE(16, 16);
  dados.writeUInt16LE(1, 20); // PCM
  dados.writeUInt16LE(1, 22); // mono
  dados.writeUInt32LE(taxa, 24);
  dados.writeUInt32LE(taxa * 2, 28);
  dados.writeUInt16LE(2, 32);
  dados.writeUInt16LE(16, 34);
  dados.write('data', 36);
  dados.writeUInt32LE(amostras.length * 2, 40);
  amostras.forEach((s, i) => dados.writeInt16LE(Math.round(Math.max(-1, Math.min(1, s)) * 32767), 44 + i * 2));
  return dados;
}

/** WAV → MP3 pelo ffmpeg que o programa já tem (o resto do fluxo espera narracao-ia.mp3). */
async function wavParaMp3(wav) {
  const { ffmpeg } = await import('../motor/dependencias.mjs');
  return new Promise((ok, falha) => {
    const p = spawn(ffmpeg(), ['-v', 'error', '-f', 'wav', '-i', 'pipe:0', '-codec:a', 'libmp3lame', '-b:a', '128k', '-f', 'mp3', 'pipe:1'], { windowsHide: true });
    const partes = [];
    p.stdout.on('data', (d) => partes.push(d));
    p.on('error', falha);
    p.on('close', (codigo) => (codigo === 0 && partes.length ? ok(Buffer.concat(partes)) : falha(new Error(`ffmpeg saiu com código ${codigo}`))));
    p.stdin.end(wav);
  });
}

/**
 * Gera o MP3 da narração com a voz local. Baixa o modelo antes se faltar (com
 * `aoProgredir` para a barra de andamento). `sintetizar`/`codificar` injetáveis
 * para teste. Qualquer falha vira erro amigável em pt-BR, sem projeto quebrado:
 * quem chama gera o áudio antes de criar a pasta, igual ao fluxo Microsoft.
 */
export async function gerarVozLocal(texto, {
  voz = VOZ_LOCAL_PADRAO, velocidade = 0, pasta = PASTA_MODELO_LOCAL,
  aoProgredir = null, sintetizar = null, codificar = wavParaMp3, baixar = garantirModeloLocal,
} = {}) {
  const limpo = String(texto || '').trim();
  if (!limpo) throw new Error('O roteiro está vazio: escreva o texto que a voz vai narrar.');
  const vozOk = VOZES_LOCAIS.some((v) => v.id === voz) ? voz : VOZ_LOCAL_PADRAO;
  const vel = Math.round(Math.min(30, Math.max(-20, Number(velocidade) || 0)));
  await baixar({ pasta, aoProgredir }); // erro de download já vem amigável
  try {
    const partes = [];
    let taxa = 44100;
    for (const pedaco of pedacos(limpo)) {
      const r = sintetizar
        ? await sintetizar(pedaco, vozOk, vel)
        : await sintetizarPedaco(pedaco, vozOk, vel, pasta);
      if (!r?.amostras?.length) throw new Error('áudio vazio');
      taxa = r.taxa || taxa;
      if (partes.length) partes.push(new Float32Array(Math.round(taxa * 0.15))); // respiro entre pedaços
      partes.push(r.amostras);
    }
    const total = partes.reduce((s, p) => s + p.length, 0);
    const todas = new Float32Array(total);
    let pos = 0;
    for (const p of partes) { todas.set(p, pos); pos += p.length; }
    const mp3 = await codificar(wavBuffer(todas, taxa));
    if (!mp3?.length) throw new Error('áudio vazio');
    return mp3;
  } catch (e) {
    if (/biblioteca da voz local|roteiro está vazio/.test(e.message)) throw e;
    throw new Error(ERRO_GERAR, { cause: e });
  }
}
