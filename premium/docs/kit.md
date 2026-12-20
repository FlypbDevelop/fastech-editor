# Biblioteca Fastech 0.1 — como usar

Biblioteca própria deste fork do Fastech-Editor, foco em curiosidade, listas e
Shorts. Não é o Kit Premium do VolktraEditor; o conteúdo aqui foi criado neste
projeto e os sons/músicas são gerados por código.

## O que existe

- Paletas (`visual`): `curiosidade`, `misterio`, `neon`, `alerta`, `clara`, `tv`
  (além da `fastech` do programa).
- Estilos (`estilo`): `curiosidade` (paleta curiosidade, transição deslizar,
  música tensao) e `lista-fastech` (paleta fastech, transição flash, música
  alegre). Exemplos em `premium/exemplos/animado-curiosidade` e
  `premium/exemplos/animado-lista-fastech`.
- Transições (`transicao`): `deslizar`, `subir`, `zoom`, `flash`, `circulo`,
  `desfoque` (além do `corte` do programa).
- Temas de legenda (`legenda.tema`): `fastech-caixa`, `curiosidade`,
  `neon-roxo`, `alerta`, `clara`, `tutorial` (além do `classico`).
- Músicas (`musica`): `tensao`, `misterio`, `alegre`, `lofi`, `suave`,
  `eletronica`.
- Efeitos (`som`/`sons`): `clique`, `pop`, `whoosh-curto`, `whoosh-longo`,
  `ding`, `erro`, `sucesso`, `tique`, `pagina`, `zoom`, `impacto`, `boom`,
  `notificacao`. `whoosh` e `brilho` também funcionam (apoio interno).
- Modelos (`premium/modelos/`): `lista-animada`, `curiosidade-rapida`,
  `quiz-simples`, `aviso-importante`.
- Ganchos: `premium/ganchos.json` (30 ganchos + 8 chamadas finais).

## Regras rápidas

- Curiosidade/lista: estilo `curiosidade` ou `lista-fastech`, música `tensao`
  ou `alegre`, um item por cena e pergunta no final.
- Não invente fatos: número, data ou afirmação forte precisa de conferência do
  usuário antes de publicar.
- Sem esta pasta, o programa continua funcionando só com os recursos do motor.

As prévias dos estilos e das transições (premium/publico/) são geradas por código
na instalação ou na primeira abertura (premium/gerar-previas.mjs, só com o ffmpeg
do programa). Elas não vão no repositório; se faltarem, rode o instalador de novo
ou `node premium/gerar-previas.mjs`.
