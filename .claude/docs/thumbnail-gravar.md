# Thumbnail e Gravar narração

> Parte do CLAUDE.md do VolktraEditor (as regras gerais continuam lá). Ler antes de mexer nesta área.

## THUMBNAIL
Menu **Thumbnail** (não usa o Claude): editor na janela (`interface\publico\ferramentas.js`, canvas). Imagem de 3 origens:
quadro de um vídeo de um **projeto** (editado, original ou corte; rota `/projetos/<id>/arq/<arquivo>`), quadro de um **vídeo
anexado** (qualquer arquivo do PC, lido na hora, sem copiar) ou **imagem anexada**. Quadro: tira com 10 miniaturas do vídeo
inteiro (clicar), passos de 1 quadro e de 1 s, barra de tempo. **Imagem por cima** (PNG do usuário: rosto recortado, logo,
produto): arrastável, tamanho, giro, contorno branco tipo adesivo, sombra e brilho colorido em volta.
Modelos Impacto, Faixas, Centro, Dividido e Limpo; 2 linhas de texto (`*destaque*`), fonte da biblioteca, contorno, giro;
**estilo do texto**: Clássico, Contorno duplo, 3D (extrusão), Neon, Metálico, Sombra longa, Etiqueta;
extras seta, seta desenhada (curva), círculo, selo, emoji e brilho; tudo arrastável na imagem; prévia pequena (como aparece na lista do YouTube) e
guias das áreas cobertas (duração no 16:9, safe zones no 9:16).
- **Efeitos** (bloco 3, tudo no canvas, sem IA): look da imagem (Vívido, Cinema, Dramático, Quente, Frio, Neon, P&B), nitidez (unsharp mask),
  vinheta, desfoque fora do foco e granulado; luzes (raios de luz, brilho atrás, luz colorida de lado) e borda, na "cor das luzes".
  Raios/brilho/desfoque saem da **mira ⊕** (arrastável; só aparece com as guias, não sai na imagem) ou de trás da imagem por cima.
  **Estilos prontos** (Explosivo, Mistério, Tech, Cinema, Choque, Sem efeitos) e **🎲 Surpreenda-me** ajustam tudo de uma vez.
  A foto com look + nitidez é calculada uma vez (cache em `fotoProcessada`): arrastar texto/foto não refaz.
- Salvar (`PUT /api/thumbs`): com projeto → `projetos\video-X\thumb.jpg` (16:9) ou `capa.jpg` (9:16); sem projeto →
  `projetos\thumbs\<nome>.jpg`. Sempre JPG ≤ 2 MB (limite do YouTube). O `thumb.jpg` entra sozinho na fila do Upload do YouTube.
- Em Meus vídeos, botão "Thumbnail" abre o editor já com o vídeo.
- **📸 Foto do motor** (projeto de vídeo ANIMADO com o "Vídeo pronto" escolhido): o motor desenha de novo o quadro do momento
  escolhido, limpo (sem legenda nem textos por cima), com expressão do personagem, olhar para a câmera e aproximar
  (`GET /api/animados/<id>/foto`, `interface\animado-rotas.mjs` → `animado.mjs --foto`). Leva ~10 s; a abertura da marca é descontada.

## GRAVAR NARRAÇÃO
Menu **Gravar narração** (seção Áudio, não usa o Claude): teleprompter + microfone no navegador. O texto (colado ou o
`roteiro.txt` de um projeto; "Só a fala" tira "Na tela:", tempos e títulos) rola na velocidade escolhida; contagem 3-2-1,
espelhar, tela cheia, medidor de nível; atalhos: espaço pausa o texto, ↑↓ velocidade, R grava/para, roda do mouse volta.
- Grava em `.webm` (Opus) **sem** os filtros do navegador (eco/ruído/ganho desligados: quem limpa é o Aprimorar voz).
- "Aprimorar esta voz" leva o arquivo para o menu Aprimorar voz (o servidor aceita `.webm`). A voz continua sendo do usuário.
