import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'fastech-opencode-'));
const fake = path.join(tmp, 'opencode-fake.mjs');
const log = path.join(tmp, 'fake-log.json');
fs.writeFileSync(fake, `#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
const args = process.argv.slice(2);
if (args[0] === '--version') { console.log('opencode v2.2.4'); process.exit(0); }
if (args[0] === 'models') {
  console.log(['opencode/big-pickle','opencode/deepseek-v4.1-flash-free','lixo sem barra'].join('\\n'));
  process.exit(0);
}
let prompt = '';
process.stdin.on('data', (d) => { prompt += d; });
process.stdin.on('end', () => {
  fs.writeFileSync(process.env.FAKE_LOG, JSON.stringify({ args, prompt, config: process.env.OPENCODE_CONFIG_CONTENT || '' }));
  if (prompt.includes('FORCAR_ERRO')) {
    console.log(JSON.stringify({ type: 'error', error: { message: 'model not found: x/y' } }));
    process.exit(1);
  }
  if (args.includes('--auto')) {
    const destino = path.join(process.cwd(), 'projetos', 'video-teste', 'video_editado.mp4');
    fs.mkdirSync(path.dirname(destino), { recursive: true });
    fs.writeFileSync(destino, 'fake-mp4');
    console.log(JSON.stringify({ type: 'tool_use', part: { tool: 'bash', state: { input: { command: 'node motor/editar.mjs --pasta video-teste' } } } }));
    console.log(JSON.stringify({ type: 'text', part: { id: 'p1', text: 'Vídeo pronto pelo OpenCode.' } }));
  } else {
    console.log(JSON.stringify({ type: 'text', part: { id: 'p1', text: 'TÍTULO: Teste\\n' } }));
    console.log(JSON.stringify({ type: 'text', part: { id: 'p1', text: 'TÍTULO: Teste\\nROTEIRO: olá' } }));
  }
  console.log(JSON.stringify({ type: 'step_finish', part: { reason: 'stop', cost: 0 } }));
});
`);
fs.chmodSync(fake, 0o755);
process.env.FASTECH_OPENCODE_BIN = fake;
process.env.FASTECH_IA_ESCOLHA = path.join(tmp, 'ia-escolha.json');
process.env.FAKE_LOG = log;

const { infoOpenCode, rodarOpenCode } = await import('../opencode.mjs');
const { resolverMotor, resolverModeloOpenCode, salvarEscolhaIA } = await import('../ia-escolha.mjs');
const { perguntarIA } = await import('../roteiro-claude.mjs');
const { criarEditor } = await import('../edicao-claude.mjs');

test('detecta OpenCode, modelos e prefere DeepSeek gratuito sem escolha', () => {
  const info = infoOpenCode({ forcar: true });
  assert.equal(info.instalado, true);
  assert.match(info.versao, /2\.2\.4/);
  assert.deepEqual(info.modelos, ['opencode/big-pickle', 'opencode/deepseek-v4.1-flash-free']);
  assert.equal(resolverMotor(info), 'opencode');
  assert.equal(resolverModeloOpenCode('', info), 'opencode/deepseek-v4.1-flash-free');
});

test('roteiro por OpenCode sem ferramentas e parse de texto repetido por parte', async () => {
  salvarEscolhaIA({ motor: 'opencode', modeloOpenCode: 'opencode/deepseek-v4.1-flash-free' });
  const pedacos = [];
  const texto = await perguntarIA('Escreva um roteiro curto', {
    chave: 'teste-roteiro',
    aoEvento: (ev) => { if (ev.tipo === 'texto') pedacos.push(ev.delta); },
  });
  assert.equal(texto, 'TÍTULO: Teste\nROTEIRO: olá');
  assert.equal(pedacos.join(''), texto);
  const registro = JSON.parse(fs.readFileSync(log, 'utf8'));
  assert.deepEqual(registro.args, ['run', '--format', 'json', '--model', 'opencode/deepseek-v4.1-flash-free']);
  assert.equal(JSON.parse(registro.config).permission['*'], 'deny');
  assert.ok(!registro.args.includes('--dangerously-skip-permissions'));
});

test('erro do OpenCode vira mensagem em pt-BR', async () => {
  await assert.rejects(
    rodarOpenCode({ prompt: 'FORCAR_ERRO', cwd: tmp, modelo: 'opencode/deepseek-v4.1-flash-free' }),
    /modelo escolhido não está disponível/i,
  );
});

test('edição por OpenCode usa --auto com permissões restritivas e conclui pela saída', async () => {
  const raiz = path.join(tmp, 'app');
  const projetos = path.join(raiz, 'projetos');
  fs.mkdirSync(path.join(projetos, 'video-teste'), { recursive: true });
  fs.writeFileSync(path.join(projetos, 'video-teste', 'pedido.json'), JSON.stringify({ tipo: 'video' }));
  const editor = criarEditor(raiz, projetos);
  editor.iniciar('teste');
  let estado = null;
  for (let i = 0; i < 100; i++) {
    estado = editor.estado('teste');
    if (estado?.status === 'pronto' || estado?.status === 'erro') break;
    await new Promise((ok) => setTimeout(ok, 50));
  }
  assert.equal(estado.status, 'pronto', JSON.stringify(estado, null, 1));
  assert.equal(estado.motor, 'opencode');
  assert.ok(estado.etapas.some((e) => /Gerando o vídeo editado/.test(e.texto)));
  const registro = JSON.parse(fs.readFileSync(log, 'utf8'));
  assert.ok(registro.args.includes('--auto'));
  assert.ok(!registro.args.includes('--dangerously-skip-permissions'));
  const permissao = JSON.parse(registro.config).permission;
  assert.equal(permissao.external_directory, 'deny');
  assert.equal(permissao.webfetch, 'deny');
  assert.equal(permissao.bash['*'], 'deny');
  assert.equal(permissao.bash['node *'], 'allow');
});
