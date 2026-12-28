// =====================================================================================
// Fastech-Editor — CONFERE A INSTALAÇÃO (roda no fim do "Instalar Fastech-Editor.bat")
// Também serve para diagnosticar: node motor\instalar.mjs
//   --sem-modelos   não baixa os modelos do Whisper (só confere)
// Confere: Node, bibliotecas, ffmpeg, placa de vídeo (codificador), navegador, fontes do Windows,
// modelos do Whisper (baixa se faltar) e o motor de IA (OpenCode principal; Claude Code opcional).
// Sai com erro se faltar algo obrigatório (motor de IA ausente é só aviso: as ferramentas locais funcionam).
// =====================================================================================
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawnSync } from 'node:child_process';
import { RAIZ, PASTA_CLAUDE, ffmpeg, playwright, carregarWhisper, temWhisper, apagarModelo, ERRO_MODELO_QUEBRADO } from './dependencias.mjs';
import { PASTA_FONTES, FONTE_PADRAO } from './fontes.mjs';
import { sincronizarFontes } from './premium.mjs';
import { gerarPrevias } from './gerar-previas.mjs';

const ok = (t) => console.log(`  [OK]    ${t}`);
const aviso = (t) => { console.log(`  [AVISO] ${t}`); avisos.push(t); };
const falha = (t) => { console.log(`  [ERRO]  ${t}`); erros.push(t); };
const erros = [], avisos = [];
const etapa = (t) => console.log(`\n${t}`);

// ------------------------------------------------------------------ 1. Node
etapa('1. Node.js');
const maior = +process.versions.node.split('.')[0];
if (maior >= 20) ok(`Node ${process.versions.node}`); else falha(`Node ${process.versions.node} é antigo: instale o Node.js LTS (20 ou mais novo) em nodejs.org`);
// área YouTube: banco local no SQLite que vem dentro do Node (node:sqlite, Node 22.13+)
try { await import('node:sqlite'); ok('SQLite do Node (área YouTube)'); }
catch { aviso(`A área YouTube precisa do Node 22.13 ou mais novo (este é o ${process.versions.node}). O resto funciona. Para atualizar: winget upgrade OpenJS.NodeJS.LTS`); }
if (process.platform !== 'win32') aviso('O Fastech-Editor foi feito para Windows 10/11. Em outro sistema algumas partes podem não funcionar.');

// ------------------------------------------------------------------ 2. ffmpeg + codificador da placa de vídeo
etapa('2. ffmpeg e placa de vídeo');
let FF = null;
try {
  FF = ffmpeg();
  const v = spawnSync(FF, ['-version']);
  if (v.status === 0) ok(`ffmpeg ${String(v.stdout).match(/version (\S+?)(-|\s)/)?.[1] || ''}`.trim()); else { falha('O ffmpeg não abriu.'); FF = null; }
} catch (e) { falha(e.message); }
if (FF) {
  const nomes = { h264_nvenc: 'NVIDIA (NVENC)', h264_qsv: 'Intel (Quick Sync)', h264_amf: 'AMD (AMF)' };
  const achou = Object.keys(nomes).find((c) => spawnSync(FF, ['-hide_banner', '-loglevel', 'error', '-f', 'lavfi', '-i', 'color=c=black:s=1080x1920:d=0.2:r=30', '-c:v', c, '-f', 'null', '-']).status === 0);
  if (achou) ok(`Vídeo será codificado pela placa: ${nomes[achou]}`);
  else aviso('Nenhuma placa de vídeo compatível: os vídeos saem pelo processador (x264). Funciona, mas é mais lento.');
}

// ------------------------------------------------------------------ 3. navegador (Edge ou Chrome) para os vídeos tutorial
etapa('3. Navegador (para o vídeo tutorial)');
{
  const pw = playwright();
  let aberto = null;
  for (const channel of ['msedge', 'chrome']) {
    try { const b = await pw.chromium.launch({ channel, headless: true }); await b.close(); aberto = channel; break; } catch {}
  }
  if (aberto) ok(aberto === 'msedge' ? 'Microsoft Edge' : 'Google Chrome');
  else aviso('Não achei o Edge nem o Chrome. O formato "vídeo tutorial" precisa de um deles (o Edge já vem no Windows).');
  // three.js (elementos 3D do vídeo animado)
  if (fs.existsSync(path.join(RAIZ, 'node_modules', 'three', 'build', 'three.module.js'))) ok('three.js (elementos 3D)');
  else aviso('Falta o three.js: os vídeos animados com 3D não vão funcionar. Rode de novo o "Instalar Fastech-Editor.bat".');
}

// ------------------------------------------------------------------ 4. fontes do Windows (não vêm no pacote: são da Microsoft)
etapa('4. Fontes');
fs.mkdirSync(PASTA_FONTES, { recursive: true });
const WIN_FONTES = path.join(process.env.WINDIR || 'C:\\Windows', 'Fonts');
for (const [arq, nome] of [['ariblk.ttf', 'Arial Black'], ['impact.ttf', 'Impact']]) {
  const destino = path.join(PASTA_FONTES, arq);
  if (fs.existsSync(destino)) { ok(`${nome} na biblioteca`); continue; }
  const origem = path.join(WIN_FONTES, arq);
  if (fs.existsSync(origem)) { fs.copyFileSync(origem, destino); ok(`${nome} copiada do Windows`); }
  else if (arq === FONTE_PADRAO) falha(`Falta a fonte ${nome} (${arq}), que é a padrão da legenda. Ela vem com o Windows: confira C:\\Windows\\Fonts.`);
  else aviso(`Falta a fonte ${nome} (${arq}). Não é obrigatória.`);
}
const doKit = sincronizarFontes(); // Kit Premium instalado: as fontes dele vão para fontes\\
if (doKit) ok(`${doKit} fontes do Kit Premium copiadas`);
// Biblioteca Fastech: as prévias dos estilos/transições são geradas aqui (não vão no repositório)
try {
  const previas = gerarPrevias({ RAIZ, ffmpeg: FF });
  if (previas.geradas) ok(`${previas.geradas} prévias da Biblioteca Fastech geradas`);
  if (previas.falhas.length) aviso(`Não consegui gerar ${previas.falhas.length} prévia(s) da Biblioteca Fastech (${previas.falhas.join(', ')}). O programa funciona sem elas.`);
} catch (e) { aviso('Prévias da Biblioteca Fastech: ' + e.message); }
const qtd = fs.readdirSync(PASTA_FONTES).filter((f) => /\.(ttf|otf)$/i.test(f)).length;
ok(`${qtd} fontes na biblioteca`);

// ------------------------------------------------------------------ 5. modelos do Whisper (legenda automática)
etapa('5. Reconhecimento de fala (Whisper local)');
const MODELOS = ['Xenova/whisper-small', 'Xenova/whisper-base'];
if (process.argv.includes('--sem-modelos')) MODELOS.forEach((m) => (temWhisper(m) ? ok(m) : aviso(`${m} ainda não baixado (baixa no primeiro uso)`)));
else {
  for (const m of MODELOS) {
    const ja = temWhisper(m);
    if (!ja) console.log(`  Baixando ${m} (só na primeira vez; ${m.endsWith('small') ? '~240' : '~75'} MB)...`);
    try {
      // arquivo estragado (download interrompido antes) → carregarWhisper apaga e baixa de novo sozinho
      const asr = await carregarWhisper(m);
      try { await asr(new Float32Array(16000), { language: 'portuguese', task: 'transcribe' }); } // 1 s de silêncio: confere se roda
      finally { await asr.dispose?.(); }
      ok(`${m}${ja ? '' : ' (baixado)'}`);
    } catch (e) {
      const quebrado = ERRO_MODELO_QUEBRADO.test(String(e?.message || e));
      if (quebrado) apagarModelo(m); // não deixa o arquivo ruim para a próxima vez
      falha(`${m}: ${e.message}. ${quebrado
        ? 'O download chegou incompleto duas vezes (internet instável, antivírus ou firewall bloqueando huggingface.co). O arquivo ruim foi apagado: rode o instalador de novo, de preferência noutra internet.'
        : 'Confira a internet e rode o instalador de novo.'}`);
    }
  }
}

// ------------------------------------------------------------------ 6. Motor de IA (OpenCode principal; Claude opcional)
etapa('6. Motor de IA (OpenCode)');
// o instalador oficial às vezes não põe %USERPROFILE%\.local\bin no PATH do Windows: aí o claude fica instalado mas
// "não é reconhecido como comando". Acrescenta a pasta no PATH do usuário (de vez, sem precisar de administrador).
if (process.platform === 'win32' && PASTA_CLAUDE && fs.existsSync(path.join(PASTA_CLAUDE, 'claude.exe'))) {
  const ps = [
    '$d = $env:VE_PASTA_CLAUDE.TrimEnd([char]92)',
    "$k = [Microsoft.Win32.Registry]::CurrentUser.CreateSubKey('Environment')",
    "$p = [string]$k.GetValue('Path', '', 'DoNotExpandEnvironmentNames')",
    "$lista = $p -split ';' | Where-Object { $_ } | ForEach-Object { [Environment]::ExpandEnvironmentVariables($_).TrimEnd([char]92) }",
    "if ($lista -contains $d) { 'JA' } else {",
    "  $novo = if ($p) { $p.TrimEnd(';') + ';' + $d } else { $d }",
    "  $k.SetValue('Path', $novo, 'ExpandString')",
    // avisa o Windows que o PATH mudou (terminais abertos depois já enxergam o claude)
    "  [Environment]::SetEnvironmentVariable('FASTECH_PATH', '1', 'User'); [Environment]::SetEnvironmentVariable('FASTECH_PATH', $null, 'User')",
    "  'OK' }",
  ].join('\n');
  const r = spawnSync('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-EncodedCommand', Buffer.from(ps, 'utf16le').toString('base64')],
    { encoding: 'utf8', windowsHide: true, env: { ...process.env, VE_PASTA_CLAUDE: PASTA_CLAUDE } });
  const saida = String(r.stdout || '').trim();
  if (saida.endsWith('OK')) ok('Pasta do Claude Code acrescentada ao PATH do Windows (o comando "claude" passa a funcionar em qualquer terminal novo)');
  else if (!saida.endsWith('JA')) aviso(`Não consegui pôr a pasta do Claude Code no PATH do Windows. Se o comando "claude" não for reconhecido, acrescente ${PASTA_CLAUDE} ao PATH do usuário.`);
}
const oc = spawnSync(process.env.FASTECH_OPENCODE_BIN || 'opencode', ['--version'], { shell: true, encoding: 'utf8', timeout: 15000 });
const temOpenCode = oc.status === 0 && /\d+\.\d+/.test(oc.stdout || '');
if (temOpenCode) {
  ok(`OpenCode ${(oc.stdout || '').trim()} (motor de IA principal, sem assinatura)`);
  const modelos = spawnSync(process.env.FASTECH_OPENCODE_BIN || 'opencode', ['models'], { shell: true, encoding: 'utf8', timeout: 30000 });
  if (modelos.status === 0 && /deepseek-v4\.1-flash-free/.test(modelos.stdout || '')) ok('Modelo gratuito opencode/deepseek-v4.1-flash-free disponível (pré-selecionado no programa)');
  else aviso('Modelo gratuito opencode/deepseek-v4.1-flash-free não apareceu no OpenCode. Escolha outro modelo no menu lateral ou configure um provedor (DeepSeek, Ollama, LM Studio).');
}
const cl = spawnSync('claude', ['--version'], { shell: true, encoding: 'utf8', timeout: 15000 });
const temClaude = cl.status === 0 && /\d+\.\d+/.test(cl.stdout || '');
if (temClaude) ok(`Claude Code ${(cl.stdout || '').trim()} (opcional, para quem já tem assinatura)`);
if (!temOpenCode && temClaude) aviso('OpenCode não encontrado: o Claude Code pode ser o motor de IA (opcional). Para usar sem assinatura, instale o OpenCode (opencode.ai ou: npm install -g @opencode/cli) e rode o instalador de novo.');
else if (!temOpenCode && !temClaude) aviso('Nenhum motor de IA encontrado. O editor de linha do tempo, o editor de cenas, a thumbnail e o aprimorador de voz funcionam; para editar com IA, instale o OpenCode (opencode.ai ou: npm install -g @opencode/cli) e rode o instalador de novo.');

// ------------------------------------------------------------------ 7. Atalho (abre como programa, em janela própria)
etapa('7. Atalho na Área de Trabalho');
try {
  const { garantirIcone, criarAtalho, acharNavegador } = await import('../interface/janela.mjs');
  const icone = garantirIcone({ RAIZ, ffmpeg: ffmpeg() });
  const lnk = criarAtalho({ RAIZ, ico: icone?.ico });
  if (lnk) ok('Atalho "Fastech-Editor" criado na Área de Trabalho (abre em janela própria, como programa)');
  else aviso('Não consegui criar o atalho na Área de Trabalho. Use o "Abrir Fastech-Editor.bat".');
  if (!acharNavegador()) aviso('Edge/Chrome não encontrado: o Fastech-Editor vai abrir no navegador padrão, numa aba.');
} catch (e) { aviso('Atalho: ' + e.message); }

// ------------------------------------------------------------------ resumo
console.log('\n' + '='.repeat(60));
if (erros.length) {
  console.log(`  Faltou ${erros.length} coisa(s) obrigatória(s):`);
  erros.forEach((e) => console.log('   - ' + e));
} else console.log('  Tudo certo! O Fastech-Editor está pronto para usar.');
if (avisos.length) { console.log('  Avisos:'); avisos.forEach((a) => console.log('   - ' + a)); }
console.log('='.repeat(60));
fs.writeFileSync(path.join(RAIZ, 'motor', 'instalacao.json'), JSON.stringify({
  em: new Date().toISOString(), node: process.versions.node, sistema: `${os.type()} ${os.release()}`, erros, avisos,
}, null, 1));
process.exit(erros.length ? 1 : 0);
