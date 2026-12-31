// =====================================================================================
// Fastech-Editor — TROCAR O NARRADOR de um projeto (sem pedir nada à IA)
// Fluxo combinado com o usuário: a troca fica na área de Áudio ("Aprimorar voz") —
// escolher a voz nova (Microsoft online ou local offline), ouvir a prévia, gerar,
// comparar narração atual × nova e SALVAR o novo áudio no projeto, sem mexer no vídeo.
// Depois, no Editor de Cenas, "Aplicar narração salva" ajusta cenas/legenda aos tempos
// da fala nova (interface\editor-cenas.mjs + cenas-logica.js) e re-renderiza pelo Conferir.
//
// Arquivos no projeto:
//   trabalho\narracao-candidata.mp3 (+ .json)  gerada para ouvir/comparar (ainda não salva)
//   narracao-nova.mp3 (+ narracao-nova.json)   salva pelo usuário, esperando aplicar no Editor
//   palavras-nova.json                         tempos da fala nova (gerado ao preparar a aplicação)
// A narração atual e o palavras.json só são trocados na aplicação, com backup em trabalho\.
//   GET  /api/projetos/<id>/narrador                 estado (atual, candidata, salva, tem texto?)
//   POST /api/projetos/<id>/narrador/gerar           { motor, voz, velocidade } → candidata
//   POST /api/projetos/<id>/narrador/salvar          candidata → narracao-nova.mp3
//   POST /api/projetos/<id>/narrador/preparar        transcreve a salva → palavras em tempo de vídeo
//   GET  /projetos/<id>/narrador-audio?n=atual|candidata|salva
// =====================================================================================
import fs from 'node:fs';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { VOZES_IA, limparRoteiro, gerarNarracaoIA } from './narracao-ia.mjs';
import { VOZES_LOCAIS, TAMANHO_MODELO_MB, modeloLocalInstalado, gerarVozLocal } from './voz-local.mjs';

const lerJson = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8').replace(/^﻿/, '')); } catch { return null; } };
export const ARQ_NOVA = 'narracao-nova.mp3';
export const ARQ_NOVA_META = 'narracao-nova.json';
export const ARQ_PALAVRAS_NOVA = 'palavras-nova.json';
const ARQ_CANDIDATA = 'trabalho/narracao-candidata.mp3';
const ARQ_CANDIDATA_META = 'trabalho/narracao-candidata.json';

export function nomeDaVoz(motor, voz) {
  const lista = motor === 'local' ? VOZES_LOCAIS : VOZES_IA;
  const v = lista.find((x) => x.id === voz);
  return v ? `${v.nome} (${motor === 'local' ? 'voz local offline' : 'Microsoft'})` : voz;
}

/** narração salva esperando aplicação (null se não há ou se já é a narração do vídeo) */
export function narracaoSalva(P, cfg) {
  const meta = lerJson(path.join(P, ARQ_NOVA_META));
  if (!meta || !fs.existsSync(path.join(P, ARQ_NOVA))) return null;
  if (cfg?.narracao === ARQ_NOVA) return null; // já aplicada
  return { arquivo: ARQ_NOVA, ...meta };
}

export function criarTrocarVoz({ RAIZ, pastaDoProjeto, ffmpeg, enviarArquivo, editorClaude, log = () => {} }) {
  const ocupados = new Set();
  const durDe = (f) => {
    try {
      const m = String(spawnSync(ffmpeg(), ['-hide_banner', '-i', f], { windowsHide: true }).stderr).match(/Duration: (\d+):(\d+):([\d.]+)/);
      return m ? +( +m[1] * 3600 + +m[2] * 60 + +m[3]).toFixed(2) : 0;
    } catch { return 0; }
  };

  function abrir(id) {
    const P = pastaDoProjeto(id);
    if (!P || !fs.existsSync(P)) throw Object.assign(new Error('Projeto não encontrado.'), { status: 404 });
    const pedido = lerJson(path.join(P, 'pedido.json')) || {};
    const cfg = lerJson(path.join(P, 'edicao.json')) || {};
    return { P, pedido, cfg };
  }
  /** texto falado do projeto: roteiro limpo; sem roteiro, o texto reconhecido da narração atual */
  function textoFalado(P, pedido) {
    let roteiro = pedido.roteiro || '';
    if (!roteiro) { try { roteiro = fs.readFileSync(path.join(P, 'roteiro.txt'), 'utf8'); } catch {} }
    const limpo = limparRoteiro(roteiro);
    if (limpo) return limpo;
    const pal = lerJson(path.join(P, 'palavras.json'));
    return String(pal?.texto || '').trim();
  }
  function estado(id) {
    const { P, pedido, cfg } = abrir(id);
    const atualArq = cfg.narracao || pedido.narracao || null;
    const atual = atualArq && fs.existsSync(path.join(P, atualArq))
      ? { arquivo: atualArq, duracao: durDe(path.join(P, atualArq)),
          voz: pedido.narracaoIA ? nomeDaVoz(pedido.narracaoIA.motor, pedido.narracaoIA.voz) : 'sua narração gravada',
          url: `/projetos/${id}/narrador-audio?n=atual&v=${Math.round(fs.statSync(path.join(P, atualArq)).mtimeMs)}` }
      : null;
    const candMeta = lerJson(path.join(P, ARQ_CANDIDATA_META));
    const candidata = candMeta && fs.existsSync(path.join(P, ARQ_CANDIDATA))
      ? { ...candMeta, url: `/projetos/${id}/narrador-audio?n=candidata&v=${Math.round(fs.statSync(path.join(P, ARQ_CANDIDATA)).mtimeMs)}` } : null;
    const salva = narracaoSalva(P, cfg);
    return {
      titulo: pedido.titulo || id, formato: pedido.formato || null,
      temTexto: !!textoFalado(P, pedido), atual, candidata,
      salva: salva ? { ...salva, url: `/projetos/${id}/narrador-audio?n=salva&v=${Math.round(fs.statSync(path.join(P, ARQ_NOVA)).mtimeMs)}` } : null,
      vozAtual: pedido.narracaoIA || null,
    };
  }

  async function gerar(id, d) {
    if (ocupados.has(id)) throw new Error('Já estou gerando a narração nova desse projeto. Espere terminar.');
    if (['editando', 'na-fila'].includes(editorClaude?.status?.(id))) throw new Error('Esse vídeo está sendo editado agora. Espere terminar para trocar o narrador.');
    const { P, pedido } = abrir(id);
    const texto = textoFalado(P, pedido);
    if (!texto) throw new Error('Esse projeto não tem o texto falado guardado (sem roteiro e sem fala reconhecida), então não dá para gerar outra narração dele. Crie o vídeo com o roteiro escrito ou grave a narração pelo teleprompter.');
    const motor = d.motor === 'local' ? 'local' : 'microsoft';
    const voz = motor === 'local'
      ? (VOZES_LOCAIS.some((v) => v.id === d.voz) ? d.voz : VOZES_LOCAIS[0].id)
      : (VOZES_IA.some((v) => v.id === d.voz) ? d.voz : VOZES_IA[0].id);
    const velocidade = Math.round(Math.min(30, Math.max(-20, Number(d.velocidade) || 0)));
    if (motor === 'local' && !modeloLocalInstalado())
      throw Object.assign(new Error(`A voz local ainda não foi baixada (são cerca de ${TAMANHO_MODELO_MB} MB, só na primeira vez). Baixe na tela do Vídeo animado ou escolha a Microsoft.`), { status: 409 });
    ocupados.add(id);
    try {
      const audio = motor === 'local' ? await gerarVozLocal(texto, { voz, velocidade }) : await gerarNarracaoIA(texto, { voz, velocidade });
      fs.mkdirSync(path.join(P, 'trabalho'), { recursive: true });
      fs.writeFileSync(path.join(P, ARQ_CANDIDATA), audio);
      const meta = { motor, voz, velocidade, nome: nomeDaVoz(motor, voz), duracao: durDe(path.join(P, ARQ_CANDIDATA)), geradaEm: new Date().toISOString() };
      fs.writeFileSync(path.join(P, ARQ_CANDIDATA_META), JSON.stringify(meta, null, 1));
      log(`Trocar narrador ${id}: candidata gerada (${meta.nome}, ${meta.duracao} s)`);
      return estado(id);
    } finally { ocupados.delete(id); }
  }

  function salvar(id) {
    const { P } = abrir(id);
    const meta = lerJson(path.join(P, ARQ_CANDIDATA_META));
    if (!meta || !fs.existsSync(path.join(P, ARQ_CANDIDATA)))
      throw new Error('Gere a narração nova e ouça antes de salvar.');
    fs.copyFileSync(path.join(P, ARQ_CANDIDATA), path.join(P, ARQ_NOVA));
    fs.writeFileSync(path.join(P, ARQ_NOVA_META), JSON.stringify({ ...meta, salvaEm: new Date().toISOString() }, null, 1));
    try { fs.rmSync(path.join(P, ARQ_CANDIDATA), { force: true }); fs.rmSync(path.join(P, ARQ_CANDIDATA_META), { force: true }); } catch {}
    // palavras da candidata antiga não valem para a nova salva
    try { fs.rmSync(path.join(P, ARQ_PALAVRAS_NOVA), { force: true }); } catch {}
    log(`Trocar narrador ${id}: narração nova salva no projeto (${meta.nome})`);
    return estado(id);
  }

  /** transcreve a narração salva (Whisper local) sem tocar no palavras.json atual */
  async function preparar(id) {
    if (ocupados.has(id)) throw new Error('Já estou preparando esse projeto. Espere terminar.');
    const { P, cfg } = abrir(id);
    const salva = narracaoSalva(P, cfg);
    if (!salva) throw new Error('Não há narração nova salva nesse projeto. Gere e salve na área de Áudio (Aprimorar voz) primeiro.');
    const narrIni = cfg.narracao ? (cfg.narracaoInicio ?? 0.25) : 0.25;
    const st = fs.statSync(path.join(P, ARQ_NOVA));
    const chave = [st.size, Math.round(st.mtimeMs)].join('|');
    let pal = lerJson(path.join(P, ARQ_PALAVRAS_NOVA));
    if (pal?.chave !== chave || !Array.isArray(pal.palavras)) {
      ocupados.add(id);
      try {
        // o transcrever.mjs grava palavras.json: guarda o atual e devolve depois
        const arqPal = path.join(P, 'palavras.json'), backup = path.join(P, 'trabalho', 'palavras-antes-da-troca.json');
        const tinha = fs.existsSync(arqPal);
        if (tinha) { fs.mkdirSync(path.join(P, 'trabalho'), { recursive: true }); fs.copyFileSync(arqPal, backup); }
        try {
          const r = await new Promise((ok) => {
            const p = spawn(process.execPath, [path.join(RAIZ, 'motor', 'transcrever.mjs'), '--pasta', P, '--video', ARQ_NOVA], { cwd: RAIZ, windowsHide: true });
            let saida = '';
            p.stdout.on('data', (b) => { saida = (saida + b).slice(-8000); });
            p.stderr.on('data', (b) => { saida = (saida + b).slice(-8000); });
            p.on('close', (codigo) => ok({ codigo, saida }));
            p.on('error', (e) => ok({ codigo: -1, saida: e.message }));
          });
          if (r.codigo !== 0 || !fs.existsSync(arqPal))
            throw new Error('Não consegui reconhecer a fala da narração nova. ' + r.saida.trim().split('\n').filter(Boolean).slice(-2).join(' ').slice(0, 300));
          pal = lerJson(arqPal);
          fs.writeFileSync(path.join(P, ARQ_PALAVRAS_NOVA), JSON.stringify({ chave, duracao: pal.duracao, texto: pal.texto, palavras: pal.palavras }, null, 1));
        } finally {
          if (tinha) fs.copyFileSync(backup, arqPal); else try { fs.rmSync(arqPal, { force: true }); } catch {}
        }
      } finally { ocupados.delete(id); }
    }
    const duracaoAudio = pal.duracao || salva.duracao || durDe(path.join(P, ARQ_NOVA));
    if (!(duracaoAudio > 0) || !(pal.palavras || []).length)
      throw new Error('A narração salva está sem duração ou sem fala reconhecida, então não dá para aplicar. Gere e salve de novo na área de Áudio (Aprimorar voz).');
    return {
      salva, narracaoInicio: narrIni, duracaoAudio,
      palavras: (pal.palavras || []).map((w) => ({ w: w.w, t0: +(w.t0 + narrIni).toFixed(3), t1: +((w.t1 ?? w.t0 + 0.3) + narrIni).toFixed(3) })).filter((w) => w.w),
    };
  }

  async function rotas(req, res, rota, url, { json, lerCorpo, slug }) {
    let m = rota.match(/^\/api\/projetos\/([a-z0-9-]+)\/narrador(?:\/(gerar|salvar|preparar))?$/);
    if (m) {
      const id = slug(m[1]);
      try {
        if (!m[2] && req.method === 'GET') { json(res, 200, estado(id)); return true; }
        if (m[2] === 'gerar' && req.method === 'POST') { json(res, 200, await gerar(id, JSON.parse((await lerCorpo(req, 100_000)) || '{}'))); return true; }
        if (m[2] === 'salvar' && req.method === 'POST') { json(res, 200, salvar(id)); return true; }
        if (m[2] === 'preparar' && req.method === 'POST') { json(res, 200, await preparar(id)); return true; }
      } catch (e) { json(res, e.status || 400, { erro: e.message }); return true; }
      return false;
    }
    m = rota.match(/^\/projetos\/([a-z0-9-]+)\/narrador-audio$/);
    if (m && req.method === 'GET') {
      const id = slug(m[1]), { P, pedido, cfg } = abrir(id);
      const n = url.searchParams.get('n');
      const arq = n === 'candidata' ? ARQ_CANDIDATA : n === 'salva' ? ARQ_NOVA : (cfg.narracao || pedido.narracao || '');
      const f = arq && path.join(P, arq);
      if (!f || !fs.existsSync(f)) { res.writeHead(404); res.end(); return true; }
      await enviarArquivo(req, res, f);
      return true;
    }
    return false;
  }
  return { rotas, ocupado: () => ocupados.size > 0 };
}
