# Editor de linha do tempo (🎬 Editor)

> Parte do CLAUDE.md do VolktraEditor (as regras gerais continuam lá). Ler antes de mexer nesta área.

## EDITOR DE LINHA DO TEMPO (na tela, sem o Claude)
Botão **🎬 Editor** em Meus vídeos (vídeos `somente-video` e `video-narracao` já editados). Código: `interface\editor-tela.mjs` (rotas
`/api/projetos/<id>/editor[/fonte|/aplicar]`) + `interface\publico\editor.js`/`editor.css`.
- **Prévia na hora**: o navegador toca o vídeo-FONTE (original, ou `trabalho\enxuto.mp4` se tem pausas/trechos cortados) e desenha por cima
  legenda (blocos, tema, palavra falada), textos que pulam (tamanho, giro, pulo), zoom e logo da marca, imitando o editar.mjs.
  Trecho marcado para cortar é pulado na prévia. Nada muda no vídeo pronto até **Aplicar e gerar vídeo**.
- Linha do tempo: faixas Fala (palavras), Textos (arrastar = mover; puxar a ponta = duração) e Cortes. Painel do item: texto, cor, zoom,
  som, final; palavra (trocar / tirar da legenda); geral (zoom do começo, altura e tamanho da legenda). Atalhos: espaço, I/O/X (cortar
  trecho), T (texto novo), Delete, Ctrl+Z, setas (1 quadro; Shift = 1 s). Enter/Esc saem do campo.
- Aplicar (`POST .../editor/aplicar`): grava no edicao.json — `carimbos`, `sons`, `correcoes` (pelo índice do palavras.json),
  `zoomInicio`, `legenda.y`/`tamanho` e **`remover`** (cortes: a tela manda no tempo da fonte e o servidor converte para o tempo do
  original pelos trechos do `trabalho\enxugar.json`; textos e sons depois do corte andam para trás) — e roda `enxugar.mjs` (se tem pausas
  ou `remover`) + `editar.mjs`, sem IA. O `enxugar.mjs` aceita `remover` mesmo sem `enxugar` (aí só tira esses trechos) e guarda o
  índice `i` de cada palavra no `palavras_enxuto.json`.
- A tela solta o vídeo da prévia antes de aplicar e o servidor fecha o arquivo quando o player desiste (`enviarStream`): no Windows um
  arquivo aberto não pode ser trocado.
