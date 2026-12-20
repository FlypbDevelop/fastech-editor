// Biblioteca Fastech 0.1 — músicas geradas por código (receitas próprias).
// Contrato: motor/musica.mjs soma MUSICAS (nome/desc p/ tela) e RECEITAS (o motor gera o áudio).
// Receita: bpm, progs (3 sequências de 4 acordes), tr, pad {tipo, vol}, baixo, arp/mel {timbre, vol, dens}.

export const MUSICAS = {
  tensao:     { nome: 'Curiosidade tensa', desc: 'Menor com pulso, para gancho e revelação.' },
  misterio:   { nome: 'Mistério lento', desc: 'Pad escuro e notas espaçadas, para segredo e suspense leve.' },
  alegre:     { nome: 'Energia de lista', desc: 'Ritmo leve e melodia curta, para rankings e Shorts.' },
  lofi:       { nome: 'Lo-fi calmo', desc: 'Acordes quentes com chiado de vinil, para explicação tranquila.' },
  suave:      { nome: 'Tutorial neutro', desc: 'Fundo discreto que não briga com a voz.' },
  eletronica: { nome: 'Tech leve', desc: 'Pulso eletrônico limpo, para app, tecnologia e promo.' },
};

export const RECEITAS = {
  tensao: {
    bpm: 100, tr: -2,
    progs: ['Am Am F G', 'Am F Dm E', 'Dm Am Bb A'],
    pad: { tipo: 'escuro', vol: 0.9 }, baixo: 'pulso',
    bumbo: [0, 4], palma: [2, 6], chimbal: 0.5,
    arp: { timbre: 'pluck', vol: 0.7, esparso: true },
    mel: { timbre: 'sino', vol: 0.6, dens: 0.25 },
    crescer: true, ganho: 0.95,
  },
  misterio: {
    bpm: 72, tr: -4,
    progs: ['Am E F E', 'Dm Bb Gm A', 'Cm Ab Eb G'],
    pad: { tipo: 'cordas', vol: 0.8 }, baixo: 'drone',
    arp: { timbre: 'sino', vol: 0.55, esparso: true },
    mel: { timbre: 'flauta', vol: 0.5, dens: 0.18 },
    ganho: 0.9,
  },
  alegre: {
    bpm: 118, tr: 0,
    progs: ['C G Am F', 'F C G Am', 'G Em C D'],
    pad: { tipo: 'rhodes', vol: 0.7 }, baixo: 'saltitante',
    bumbo: [0, 4], caixa: [2, 6], chimbal: 0.8, shaker: true,
    arp: { timbre: 'marimba', vol: 0.9 },
    mel: { timbre: 'xilofone', vol: 0.8, dens: 0.4 },
  },
  lofi: {
    bpm: 78, tr: -1, swing: 0.12, vinil: true, abafado: true,
    progs: ['F Em7 Dm7 C', 'Dm7 G7 C Am7', 'Am7 Dm7 G7 C'],
    pad: { tipo: 'rhodes', vol: 0.85 }, baixo: 'longo',
    bumbo: [0, 3], caixa: [2, 6], caixaGrande: true, chimbal: 0.35,
    arp: { timbre: 'piano', vol: 0.6, esparso: true },
    mel: { timbre: 'rhodes', vol: 0.55, dens: 0.22 },
    ganho: 0.95,
  },
  suave: {
    bpm: 84, tr: 0,
    progs: ['C Am F G', 'F G Em Am', 'Am F C G'],
    pad: { tipo: 'cordas', vol: 0.55 }, baixo: 'longo',
    arp: { timbre: 'violao', vol: 0.55, batida: [0, 2, 4, 6] },
    mel: { timbre: 'flauta', vol: 0.4, dens: 0.15 },
    ganho: 0.85,
  },
  eletronica: {
    bpm: 122, tr: -2,
    progs: ['Am F C G', 'Dm Bb F C', 'Em C G D'],
    pad: { tipo: 'serra', vol: 0.55, bombear: true }, baixo: 'oitavas',
    bumbo: [0, 2, 4, 6], palma: [2, 6], chimbal: 0.9, chimbalAberto: true,
    arp: { timbre: 'pluck', vol: 0.8, semi: true },
    mel: { timbre: 'lead', vol: 0.55, dens: 0.3 },
    ganho: 0.9,
  },
};
