import test from 'node:test';
import assert from 'node:assert/strict';
await import('../publico/janelas.js'); // script clássico do navegador: publica em globalThis
const J = globalThis.__janelasFastech;

test('janelas: ação destrutiva é reconhecida pelo texto', () => {
  assert.equal(J.ehPerigo('Apagar a marca "X"?'), true);
  assert.equal(J.ehPerigo('Remover o canal "Y" do Fastech-Editor?'), true);
  assert.equal(J.ehPerigo('Tirar "som" da biblioteca?'), true);
  assert.equal(J.ehPerigo('Descartar todas as mudanças?'), true);
  assert.equal(J.ehPerigo('Atualizar agora?'), false);
  assert.equal(J.ehPerigo('Fechar sem aplicar as mudanças?'), false);
  assert.equal(J.ehPerigo(''), false);
});

test('janelas: primeira linha vira título e o resto é o corpo', () => {
  assert.deepEqual(J.partir('Atualizar agora?\n\nO Fastech-Editor vai fechar.'),
    { titulo: 'Atualizar agora?', corpo: 'O Fastech-Editor vai fechar.' });
  assert.deepEqual(J.partir('Fechar sem aplicar as mudanças?'),
    { titulo: 'Fastech-Editor', corpo: 'Fechar sem aplicar as mudanças?' });
  assert.deepEqual(J.partir(''), { titulo: 'Fastech-Editor', corpo: '' });
});
