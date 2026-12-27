import test from 'node:test';
import assert from 'node:assert/strict';
import { limparRoteiro, primeiraFrase, formatarVelocidade, pedacos, gerarNarracaoIA, FRASE_PREVIA } from '../narracao-ia.mjs';

test('limpeza: tira tempos, direções e rótulos, mantém a fala', () => {
  const roteiro = [
    'Assunto: curiosidades de Natal',
    '[0:00–0:04] Gancho: "Você sabia que o Papai Noel nem sempre vestiu vermelho?"',
    '2. Quem ganha até R$ 5 mil por mês fica isento (número grande, verde)',
    '- [cena: gráfico com as faixas] As alíquotas sobem conforme a renda.',
    'Final: "Segue pra mais dicas!"',
  ].join('\n');
  assert.equal(limparRoteiro(roteiro),
    'Você sabia que o Papai Noel nem sempre vestiu vermelho? Quem ganha até R$ 5 mil por mês fica isento. As alíquotas sobem conforme a renda. Segue pra mais dicas!');
});

test('limpeza: markdown, emoji, link e parêntese de fala comum', () => {
  assert.equal(limparRoteiro('## **Atenção** 🎄 isso é `muito` importante (de verdade!) https://exemplo.com/x'),
    'Atenção isso é muito importante (de verdade!).');
  assert.equal(limparRoteiro(''), '');
  assert.equal(limparRoteiro('[0:00–0:05] (mostrar a tela)'), '');
});

test('limpeza: formato do gerador de roteiro (abacate) só deixa as falas', () => {
  // mesmo formato que roteiro-claude.mjs pede: TÍTULO/ROTEIRO/blocos com "Na tela:"/
  // LEGENDA DO POST/HASHTAGS — antes a narração lia o roteiro inteiro, direções incluídas
  const roteiro = [
    'TÍTULO: O Segredo do Abacate',
    '',
    'ROTEIRO:',
    '[0:00–0:04] Você sabia que o abacate é saudável, mas pede moderação?',
    'Na tela: texto grande, abacate dividido ao meio com um ponto de interrogação pulsando.',
    '[0:04–0:09] Ele é nutritivo, mas também é calórico. Comer sem exageros é o que faz diferença.',
    'Na tela: ícones de coração e energia ao lado do abacate, medidor de exagero para equilíbrio.',
    '[0:09–0:14] E no México, ele não fica só no prato: vira guacamole. Na tela: mapa do México se desenhando.',
    '[0:14–0:19] A parte curiosa? O guacamole é muito mais antigo que a moda fitness [CONFERIR].',
    'Visual: linha do tempo animada com a tigela de guacamole.',
    '[0:19–0:24] É cremoso, cheio de sabor e, do jeito certo, equilibrado. Essa é a verdadeira receita.',
    'Texto na tela: sabor mais equilíbrio.',
    '[0:24–0:30] Você prefere abacate puro ou guacamole? Comenta aqui e segue para mais curiosidades como essa.',
    'Na tela: enquete puro ou guacamole, seta apontando para comentar.',
    '',
    'LEGENDA DO POST:',
    'O abacate é nutritivo, mas o segredo é não exagerar.',
    'Você prefere puro ou guacamole? Conta nos comentários.',
    '',
    'HASHTAGS:',
    '#abacate #guacamole #curiosidades #saude #mexico #shorts',
  ].join('\n');
  assert.equal(limparRoteiro(roteiro), [
    'Você sabia que o abacate é saudável, mas pede moderação?',
    'Ele é nutritivo, mas também é calórico. Comer sem exageros é o que faz diferença.',
    'E no México, ele não fica só no prato: vira guacamole.',
    'A parte curiosa? O guacamole é muito mais antigo que a moda fitness.',
    'É cremoso, cheio de sabor e, do jeito certo, equilibrado. Essa é a verdadeira receita.',
    'Você prefere abacate puro ou guacamole? Comenta aqui e segue para mais curiosidades como essa.',
  ].join(' '));
});

test('limpeza: rótulos de direção somem inteiros, rótulo de fala mantém a fala', () => {
  const roteiro = [
    'TITULO: Sem acento também sai',
    'Direção: câmera lenta no produto',
    'Música: trilha animada de fundo',
    'Transição: corte seco',
    'Cena 2: A fala da cena continua aqui.',
    'Gancho: E o gancho também.',
    '#sozinha #nalinha',
  ].join('\n');
  assert.equal(limparRoteiro(roteiro), 'A fala da cena continua aqui. E o gancho também.');
});

test('primeira frase para a prévia, com frase padrão sem roteiro', () => {
  assert.equal(primeiraFrase('[0:00–0:03] Gancho: "Primeira frase aqui." Segunda frase depois.'), 'Primeira frase aqui.');
  assert.equal(primeiraFrase(''), FRASE_PREVIA);
  assert.equal(primeiraFrase('Assunto: só o tema'), FRASE_PREVIA);
});

test('velocidade limitada a -20%..+30%', () => {
  assert.equal(formatarVelocidade(0), '+0%');
  assert.equal(formatarVelocidade(10), '+10%');
  assert.equal(formatarVelocidade(-50), '-20%');
  assert.equal(formatarVelocidade(99), '+30%');
  assert.equal(formatarVelocidade('x'), '+0%');
});

test('pedaços respeitam o limite e não perdem texto', () => {
  const texto = Array.from({ length: 40 }, (_, i) => `Frase número ${i} do roteiro de teste.`).join(' ');
  const ps = pedacos(texto, 200);
  assert.ok(ps.length > 1 && ps.every((p) => p.length <= 200));
  assert.equal(ps.join(' '), texto);
});

test('geração pede pedaços curtos por frase (ritmo estável, sem acelerar)', async () => {
  const chamadas = [];
  const gerador = async (texto) => { chamadas.push(texto); return Buffer.from('x'); };
  const texto = Array.from({ length: 12 }, (_, i) => `Esta é a frase número ${i} da narração de teste.`).join(' ');
  await gerarNarracaoIA(texto, { gerador });
  assert.ok(chamadas.length > 1, 'texto longo vira vários pedidos');
  assert.ok(chamadas.every((c) => c.length <= 220), 'cada pedido fica curto');
  assert.equal(chamadas.join(' '), texto);
});

test('geração junta os pedaços e valida a voz', async () => {
  const chamadas = [];
  const gerador = async (texto, voz, velocidade) => { chamadas.push({ texto, voz, velocidade }); return Buffer.from('MP3:' + texto.slice(0, 5)); };
  const audio = await gerarNarracaoIA('Olá mundo. Tudo bem?', { voz: 'voz-inventada', velocidade: 10, gerador });
  assert.match(audio.toString(), /^MP3:/);
  assert.equal(chamadas[0].voz, 'pt-BR-FranciscaNeural'); // voz desconhecida cai na padrão
  assert.equal(chamadas[0].velocidade, 10);
});

test('falha de rede/serviço vira erro amigável em pt-BR', async () => {
  await assert.rejects(
    gerarNarracaoIA('Olá.', { gerador: async () => { throw new Error('WebSocket error: EPROTO'); } }),
    /sem internet ou serviço de voz indisponível.*use a sua própria voz/);
  await assert.rejects(gerarNarracaoIA('  ', { gerador: async () => Buffer.from('x') }), /roteiro está vazio/);
});
