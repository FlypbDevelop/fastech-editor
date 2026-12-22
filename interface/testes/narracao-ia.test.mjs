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
