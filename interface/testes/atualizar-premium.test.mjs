import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';

// importar atualizar.mjs mexe na pasta de dados (pasta-app): aponta para uma temporária antes
process.env.APPDATA = fs.mkdtempSync(path.join(os.tmpdir(), 'fastech-teste-appdata-'));
const { planejar, kitProtegido, protegido } = await import('../../motor/atualizar.mjs');
const { gerarPrevias } = await import('../../motor/gerar-previas.mjs');

const hash = (texto) => crypto.createHash('sha256').update(texto).digest('hex');
function pasta(arquivos) {
  const raiz = fs.mkdtempSync(path.join(os.tmpdir(), 'fastech-teste-'));
  for (const [r, conteudo] of Object.entries(arquivos)) {
    const f = path.join(raiz, r);
    fs.mkdirSync(path.dirname(f), { recursive: true });
    fs.writeFileSync(f, conteudo);
  }
  return raiz;
}
const KIT_BIBLIOTECA = JSON.stringify({ nome: 'Biblioteca Fastech', versao: '0.1.0' });
const KIT_OUTRO = JSON.stringify({ nome: 'Kit Premium VolktraEditor', versao: '9.9.9' });
// pacote novo: traz a Biblioteca Fastech em premium\ (e até uma prévia, que não deve entrar)
const novo = () => pasta({
  'package.json': JSON.stringify({ name: 'fastech-editor', version: '1.5.1' }),
  'premium/kit.json': KIT_BIBLIOTECA,
  'premium/visuais.mjs': 'visuais novos',
  'premium/publico/estilos/curiosidade.jpg': 'previa do pacote',
});
const caminhosDoPlano = (plano) => [...plano.adicionar, ...plano.trocar, ...plano.conflitos, ...plano.apagar, ...plano.mantidos];

test('atualização: instalação sem premium recebe a Biblioteca Fastech', () => {
  const instalacao = pasta({ 'package.json': JSON.stringify({ name: 'fastech-editor', version: '1.3.1' }) });
  const plano = planejar(instalacao, novo());
  assert.ok(plano.adicionar.includes('premium/kit.json'));
  assert.ok(plano.adicionar.includes('premium/visuais.mjs'));
  assert.ok(!caminhosDoPlano(plano).some((r) => r.startsWith('premium/publico/')), 'prévia do pacote não entra no plano');
});

test('atualização: premium sem kit.json também recebe a Biblioteca', () => {
  const instalacao = pasta({ 'premium/solto.txt': 'resto de alguma coisa' });
  assert.equal(kitProtegido(instalacao), false);
  const plano = planejar(instalacao, novo());
  assert.ok(plano.adicionar.includes('premium/kit.json'));
});

test('atualização: Biblioteca Fastech instalada é atualizada e a prévia gerada fica', () => {
  const instalacao = pasta({
    'premium/kit.json': KIT_BIBLIOTECA,
    'premium/visuais.mjs': 'visuais antigos',
    'premium/velho.mjs': 'saiu do programa',
    'premium/publico/estilos/curiosidade.jpg': 'previa gerada neste computador',
    // base da versão instalada: visuais e velho vieram assim; a prévia consta por engano e mesmo assim não apaga
    'motor/arquivos.json': JSON.stringify({ arquivos: {
      'premium/visuais.mjs': hash('visuais antigos'),
      'premium/velho.mjs': hash('saiu do programa'),
      'premium/publico/estilos/curiosidade.jpg': hash('previa gerada neste computador'),
    } }),
  });
  assert.equal(kitProtegido(instalacao), false);
  const plano = planejar(instalacao, novo());
  assert.ok(plano.trocar.includes('premium/visuais.mjs'), 'arquivo da Biblioteca troca pelo novo');
  assert.ok(plano.apagar.includes('premium/velho.mjs'), 'arquivo que saiu da Biblioteca é apagado');
  assert.ok(!caminhosDoPlano(plano).some((r) => r.startsWith('premium/publico/')), 'prévia gerada não é tocada nem apagada');
});

test('atualização: kit que não é a Biblioteca Fastech fica intocado', () => {
  const instalacao = pasta({
    'premium/kit.json': KIT_OUTRO,
    'premium/visuais.mjs': 'visuais do kit comprado',
    'premium/segredo.mjs': 'conteúdo do kit comprado',
  });
  assert.equal(kitProtegido(instalacao), true);
  const plano = planejar(instalacao, novo());
  assert.ok(!caminhosDoPlano(plano).some((r) => r.startsWith('premium/')), 'nenhum arquivo premium entra no plano');
});

test('protegido: premium só com kit de outro dono; publico sempre', () => {
  assert.equal(protegido('premium/kit.json'), true);
  assert.equal(protegido('premium/kit.json', { protegerPremium: false }), false);
  assert.equal(protegido('premium/publico/estilos/curiosidade.jpg', { protegerPremium: false }), true);
  assert.equal(protegido('projetos/x/video.mp4', { protegerPremium: false }), true);
});

test('gerarPrevias: sem premium ou com outro kit, não faz nada nem falha', () => {
  const semPremium = pasta({});
  assert.deepEqual(gerarPrevias({ RAIZ: semPremium, ffmpeg: null }), { geradas: 0, falhas: [] });
  const outroKit = pasta({ 'premium/kit.json': KIT_OUTRO });
  assert.deepEqual(gerarPrevias({ RAIZ: outroKit, ffmpeg: null }), { geradas: 0, falhas: [] });
  assert.ok(!fs.existsSync(path.join(outroKit, 'premium', 'publico')));
  // com a Biblioteca ele tentaria gerar (aqui só falta o ffmpeg)
  const biblioteca = pasta({ 'premium/kit.json': KIT_BIBLIOTECA });
  assert.deepEqual(gerarPrevias({ RAIZ: biblioteca, ffmpeg: null }), { geradas: 0, falhas: ['ffmpeg indisponível'] });
});
