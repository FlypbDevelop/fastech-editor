// Biblioteca Fastech 0.1 — paletas, estilos e transições próprios (curiosidade primeiro).
// Contrato: motor/visuais.mjs soma PALETAS, ESTILOS, TRANSICOES e TRANSICOES_MISTURA daqui.
// O desenho das transições fica em premium/motor/animado-premium.js (window.TRANS).

export const PALETAS = {
  curiosidade: { nome: 'Curiosidade (preto e amarelo)', fundo: ['#0A0A0F', '#17171F'], acento: '#FFD400', acento2: '#FF6A00', texto: '#FFFFFF', fraco: '#C9C9D4', card: 'rgba(255,255,255,0.07)', borda: 'rgba(255,212,0,0.55)', grade: 'rgba(255,212,0,0.06)' },
  misterio:    { nome: 'Mistério (roxo e ouro)', fundo: ['#12081F', '#241040'], acento: '#FFC400', acento2: '#B15CFF', texto: '#F7F2FF', fraco: '#B9A8D9', card: 'rgba(255,255,255,0.06)', borda: 'rgba(255,196,0,0.5)', grade: 'rgba(177,92,255,0.08)' },
  neon:        { nome: 'Neon roxo (rosa e ciano)', fundo: ['#0D0221', '#1D0640'], acento: '#FF5FA8', acento2: '#00D4F5', texto: '#FFFFFF', fraco: '#C4B5E8', card: 'rgba(255,255,255,0.06)', borda: 'rgba(255,95,168,0.55)', grade: 'rgba(0,212,245,0.07)' },
  alerta:      { nome: 'Alerta (vermelho e branco)', fundo: ['#160607', '#2B0A0C'], acento: '#FF4545', acento2: '#FFC400', texto: '#FFFFFF', fraco: '#E3B7B7', card: 'rgba(255,255,255,0.07)', borda: 'rgba(255,69,69,0.6)', grade: 'rgba(255,69,69,0.07)' },
  clara:       { nome: 'Limpa clara (branco e azul)', fundo: ['#F7F9FF', '#E7EDF9'], acento: '#1450C8', acento2: '#FF6A00', texto: '#101828', fraco: '#52607A', card: 'rgba(16,24,40,0.05)', borda: 'rgba(20,80,200,0.4)', grade: 'rgba(20,80,200,0.07)', claro: true },
  tv:          { nome: 'TV (contraste alto)', fundo: ['#05070D', '#0D1424'], acento: '#00D4F5', acento2: '#2BE36B', texto: '#FFFFFF', fraco: '#A8B0D1', card: 'rgba(255,255,255,0.08)', borda: 'rgba(0,212,245,0.65)', grade: 'rgba(0,212,245,0.08)' },
};

export const ESTILOS = {
  curiosidade: {
    nome: 'Curiosidade Fastech', desc: 'Fundo escuro, amarelo forte, lista e pergunta. Para curiosidades e listas rápidas.',
    paleta: 'curiosidade', fonteTitulo: 'ariblk.ttf', fonteTexto: null, fundo: 'padrao', transicao: 'deslizar', musica: 'tensao',
  },
  'lista-fastech': {
    nome: 'Lista Fastech', desc: 'Azul Fastech com ciano e laranja, contagem e itens um a um. Para rankings e top listas.',
    paleta: 'fastech', fonteTitulo: 'ariblk.ttf', fonteTexto: null, fundo: 'padrao', transicao: 'flash', musica: 'alegre',
  },
};

export const TRANSICOES = {
  deslizar: { nome: 'Deslize rápido', desc: 'A cena nova entra deslizando da direita.', tipo: 'movimento' },
  subir:    { nome: 'Subir', desc: 'A cena nova sobe e a anterior sai por cima.', tipo: 'movimento' },
  zoom:     { nome: 'Zoom de impacto', desc: 'A cena nova cresce até encaixar.', tipo: 'movimento' },
  flash:    { nome: 'Flash ciano', desc: 'Clarão rápido na cor de destaque na troca.', tipo: 'cobre' },
  circulo:  { nome: 'Círculo abrindo', desc: 'Um círculo cobre a tela e revela a cena nova.', tipo: 'cobre' },
  desfoque: { nome: 'Desfoque curto', desc: 'A troca passa por um desfoque rápido.', tipo: 'movimento' },
};

export const TRANSICOES_MISTURA = ['deslizar', 'flash', 'zoom', 'subir', 'circulo', 'desfoque'];
