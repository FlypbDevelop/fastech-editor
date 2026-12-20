// Biblioteca Fastech 0.1 — desenho das transições próprias.
// Contrato da página (motor/animado.html): window.TRANS = { cobre, cobreLista, mov, zoomEntrada, gira }.
// - mov[id].entra(e, cena): e = progresso de entrada já suavizado (0..1); o contexto já está
//   transladado para o centro da área útil. sai(s, cena): s = progresso de saída suavizado.
// - cobre[id](t, ini, indice, paleta, cena): efeito desenhado por cima na troca de cena.
// Globais da página usados: g, W, H, S, clamp, alfa.
window.TRANS = {
  cobreLista: ['flash', 'circulo'],
  gira: [],
  mov: {
    deslizar: {
      entra: (e) => g.translate((1 - e) * W * 0.55, 0),
      sai: (s) => g.translate(-s * W * 0.55, 0),
    },
    subir: {
      entra: (e) => g.translate(0, (1 - e) * H * 0.32),
      sai: (s) => g.translate(0, -s * H * 0.32),
    },
    zoom: {
      entra: (e) => { const z = 0.7 + 0.3 * e; g.scale(z, z); },
      sai: (s) => { const z = 1 + 0.28 * s; g.scale(z, z); },
    },
    desfoque: {
      entra: (e) => { g.filter = `blur(${((1 - e) * 16 * S).toFixed(1)}px)`; const z = 1.04 - 0.04 * e; g.scale(z, z); },
      sai: (s) => { g.filter = `blur(${(s * 16 * S).toFixed(1)}px)`; const z = 1 + 0.04 * s; g.scale(z, z); },
    },
  },
  zoomEntrada: {},
  cobre: {
    flash: (t, ini, i, paleta) => {
      const dt = t - ini;
      if (dt < -0.16 || dt > 0.3) return;
      const a = dt < 0 ? (dt + 0.16) / 0.16 : 1 - dt / 0.3;
      g.save();
      g.fillStyle = alfa(paleta.acento, 0.55 * clamp(a));
      g.fillRect(0, 0, W, H);
      g.fillStyle = `rgba(255,255,255,${(0.5 * clamp(a)).toFixed(3)})`;
      g.fillRect(0, 0, W, H);
      g.restore();
    },
    circulo: (t, ini, i, paleta) => {
      const dt = t - ini;
      if (dt < -0.25 || dt > 0.35) return;
      const u = dt < 0 ? (dt + 0.25) / 0.25 : 1 - dt / 0.35;
      const r = Math.hypot(W, H) * 0.55 * clamp(u);
      if (r <= 1) return;
      g.save();
      g.fillStyle = paleta.fundo[1];
      g.beginPath(); g.arc(W / 2, H / 2, r, 0, 7); g.fill();
      g.lineWidth = 10 * S; g.strokeStyle = paleta.acento;
      g.beginPath(); g.arc(W / 2, H / 2, r, 0, 7); g.stroke();
      g.restore();
    },
  },
};
