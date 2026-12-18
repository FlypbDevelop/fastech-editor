// Fastech-Editor — OpenCode como motor de IA (alternativa sem assinatura do Claude Code).
// O OpenCode pode usar modelos gratuitos dele, DeepSeek por créditos/API ou provedores
// locais configurados nele (Ollama/LM Studio). Aqui só chamamos o CLI já instalado.
import { spawn, spawnSync } from 'node:child_process';
import { modeloOpenCodeValido } from './ia-escolha.mjs';

const bin = () => process.env.FASTECH_OPENCODE_BIN || 'opencode';

// Permissões restritivas no formato v1; o OpenCode v2 normaliza esse formato.
// --auto aprova apenas o que não estiver negado aqui. Nunca usamos
// --dangerously-skip-permissions.
const comandosLeitura = {
  '*': 'deny',
  node: 'allow',
  'node *': 'allow',
  'Get-ChildItem': 'allow',
  'Get-ChildItem *': 'allow',
  'Get-Content': 'allow',
  'Get-Content *': 'allow',
  ls: 'allow',
  'ls *': 'allow',
  cat: 'allow',
  'cat *': 'allow',
};
export const PERMISSOES_EDICAO = {
  '*': 'deny',
  read: 'allow',
  edit: 'allow',
  glob: 'allow',
  grep: 'allow',
  list: 'allow',
  skill: 'allow',
  todowrite: 'allow',
  bash: comandosLeitura,
  shell: comandosLeitura,
  external_directory: 'deny',
  webfetch: 'deny',
  websearch: 'deny',
  task: 'deny',
  question: 'deny',
  doom_loop: 'deny',
};
export const PERMISSOES_TEXTO = { '*': 'deny' };

let cache = null;
export function limparCacheOpenCode() { cache = null; }

export function infoOpenCode({ forcar = false } = {}) {
  if (!forcar && cache && Date.now() - cache.em < 60_000) return { ...cache.info, modelos: [...cache.info.modelos] };
  const opcoes = { shell: true, encoding: 'utf8', windowsHide: true, timeout: 8_000 };
  let versao = '';
  let modelos = [];
  let erro = '';
  try {
    const v = spawnSync(bin(), ['--version'], opcoes);
    versao = String(v.stdout || v.stderr || '').trim().split(/\r?\n/)[0] || '';
    if (v.status !== 0 || !/\d+\.\d+/.test(versao)) {
      erro = String(v.stderr || v.stdout || '').trim();
      versao = '';
    } else {
      const m = spawnSync(bin(), ['models'], opcoes);
      if (m.status === 0) {
        modelos = [...new Set(String(m.stdout || '').split(/\r?\n/)
          .map((l) => l.trim())
          .filter((l) => modeloOpenCodeValido(l)))];
      } else erro = String(m.stderr || m.stdout || '').trim();
    }
  } catch (e) { erro = e.message; }
  const info = { instalado: !!versao, versao, modelos, erro: erro.slice(0, 300) };
  cache = { em: Date.now(), info };
  return { ...info, modelos: [...modelos] };
}

function textoDoEvento(j) {
  if (!j || typeof j !== 'object') return null;
  if (j.type === 'text') {
    const texto = j.part?.text ?? j.text ?? j.delta ?? '';
    return typeof texto === 'string' && texto ? { id: j.part?.id || j.id || '', texto } : null;
  }
  if (j.type === 'message' || j.type === 'assistant') {
    const partes = j.message?.content || j.content || j.parts || [];
    const texto = Array.isArray(partes)
      ? partes.filter((p) => p?.type === 'text' && typeof p.text === 'string').map((p) => p.text).join('')
      : '';
    return texto ? { id: j.message?.id || j.id || '', texto } : null;
  }
  return null;
}

function ferramentaDoEvento(j) {
  if (!j || typeof j !== 'object') return null;
  if (j.type === 'tool_use' || j.type === 'tool') {
    const p = j.part || j;
    const nome = p.tool || p.name || j.tool || j.name || 'ferramenta';
    const input = p.state?.input || p.input || j.input || {};
    return { nome: String(nome), input: input && typeof input === 'object' ? input : {} };
  }
  return null;
}

function erroDoEvento(j) {
  if (!j || typeof j !== 'object') return '';
  if (j.type !== 'error' && !j.error) return '';
  const e = j.error || j;
  return String(e?.data?.message || e?.message || e?.name || j.message || 'O OpenCode retornou um erro.');
}

export function traduzirErroOpenCode(txt, codigo = null) {
  const t = String(txt || '');
  if (/ENOENT|not recognized|não é reconhecido|command not found/i.test(t)) {
    return 'Não encontrei o OpenCode neste computador. Instale o OpenCode ou troque o motor de IA para Claude Code.';
  }
  if (/model.*not found|provider.*not found|unknown model|invalid model/i.test(t)) {
    return 'O modelo escolhido não está disponível no OpenCode. Escolha outro modelo no menu lateral.';
  }
  if (/api key|authentication|unauthorized|not logged in|login/i.test(t)) {
    return 'O OpenCode não está conectado ao provedor desse modelo. Abra o OpenCode e conecte o provedor, ou escolha um modelo gratuito.';
  }
  if (/rate limit|quota|usage limit|too many requests|429/i.test(t)) {
    return 'O limite do modelo/provedor do OpenCode acabou por agora. Espere um pouco ou escolha outro modelo.';
  }
  if (/permission|denied|not allowed/i.test(t)) {
    return 'O OpenCode tentou fazer algo fora das permissões do Fastech-Editor e foi bloqueado. Tente de novo; se repetir, escolha outro modelo.';
  }
  return t.trim().slice(0, 600) || `O OpenCode parou sem responder${codigo === null ? '' : ` (código ${codigo})`}.`;
}

/**
 * Roda `opencode run --format json`, com o prompt por stdin.
 * ferramentas=false: texto/roteiro, tudo negado. ferramentas=true: edição na raiz,
 * com --auto + permissões restritivas acima e em opencode.json.
 */
export function rodarOpenCode({
  prompt,
  cwd,
  modelo = '',
  ferramentas = false,
  timeoutMs = 5 * 60_000,
  aoEvento = () => {},
  aoCancelar,
  aoProcesso,
} = {}) {
  return new Promise((ok, falha) => {
    const modeloOk = modeloOpenCodeValido(modelo);
    const args = ['run', '--format', 'json', ...(ferramentas ? ['--auto'] : []),
      ...(modeloOk ? ['--model', modeloOk] : [])];
    const env = {
      ...process.env,
      OPENCODE_CONFIG_CONTENT: JSON.stringify({
        permission: ferramentas ? PERMISSOES_EDICAO : PERMISSOES_TEXTO,
      }),
    };
    let proc;
    try {
      proc = spawn(bin(), args, { cwd, shell: true, windowsHide: true, env });
    } catch (e) { return falha(new Error(traduzirErroOpenCode(e.message))); }
    aoProcesso?.(proc);

    let resto = '';
    let stderr = '';
    let texto = '';
    let ultimoTexto = '';
    let erroEvento = '';
    let custo = 0;
    let temCusto = false;
    let turnos = 0;
    let acabou = false;
    const textosPorParte = new Map();

    const matar = () => {
      if (acabou || !proc.pid) return;
      if (process.platform === 'win32') spawnSync('taskkill', ['/pid', String(proc.pid), '/T', '/F'], { windowsHide: true });
      else proc.kill('SIGTERM');
    };
    const limite = timeoutMs > 0 ? setTimeout(() => {
      matar();
      if (!acabou) { acabou = true; falha(new Error('O OpenCode demorou demais para responder. Tente de novo ou escolha outro modelo.')); }
    }, timeoutMs) : null;
    aoCancelar?.(matar);

    const tratarLinha = (linha) => {
      let j;
      try { j = JSON.parse(linha); } catch {
        // Algumas versões podem imprimir avisos antes do JSON; guarda só para erro.
        if (linha.trim()) stderr += `${linha}\n`;
        return;
      }
      const erro = erroDoEvento(j);
      if (erro) erroEvento = erro;
      const t = textoDoEvento(j);
      if (t) {
        let delta = t.texto;
        if (t.id && textosPorParte.has(t.id)) {
          const anterior = textosPorParte.get(t.id);
          if (t.texto.startsWith(anterior)) delta = t.texto.slice(anterior.length);
          else if (anterior.endsWith(t.texto)) delta = '';
        }
        if (t.id) textosPorParte.set(t.id, (textosPorParte.get(t.id) || '') + delta);
        if (delta) {
          texto += delta;
          ultimoTexto = delta.trim() || ultimoTexto;
          aoEvento({ tipo: 'texto', delta, texto });
        }
      }
      const f = ferramentaDoEvento(j);
      if (f) aoEvento({ tipo: 'ferramenta', nome: f.nome, input: f.input });
      if (j.type === 'step_finish') {
        turnos += 1;
        const c = j.part?.cost ?? j.cost;
        if (typeof c === 'number') { custo += c; temCusto = true; }
        if (j.part?.reason === 'error') erroEvento ||= 'O OpenCode terminou com erro.';
      }
      if (j.type === 'step_start') aoEvento({ tipo: 'etapa', txt: 'OpenCode trabalhando...' });
    };

    proc.stdout.on('data', (b) => {
      resto += b.toString('utf8');
      const linhas = resto.split(/\r?\n/);
      resto = linhas.pop();
      linhas.forEach(tratarLinha);
    });
    proc.stderr.on('data', (b) => {
      stderr += b.toString('utf8');
      if (stderr.length > 20_000) stderr = stderr.slice(-20_000);
    });
    proc.on('error', (e) => {
      if (acabou) return;
      acabou = true;
      if (limite) clearTimeout(limite);
      falha(new Error(traduzirErroOpenCode(e.message)));
    });
    proc.on('close', (codigo) => {
      if (resto.trim()) tratarLinha(resto);
      if (acabou) return;
      acabou = true;
      if (limite) clearTimeout(limite);
      const resultado = {
        ok: codigo === 0 && !erroEvento,
        codigo,
        texto: texto.trim(),
        ultimoTexto: ultimoTexto.trim(),
        custo: temCusto ? custo : null,
        turnos: turnos || null,
        erro: erroEvento || stderr.trim(),
      };
      if (resultado.ok) ok(resultado);
      else falha(Object.assign(new Error(traduzirErroOpenCode(resultado.erro, codigo)), { resultado }));
    });
    proc.stdin.on('error', () => {});
    proc.stdin.end(prompt);
  });
}
