# Aprimorador de voz

> Parte do CLAUDE.md do Fastech-Editor (as regras gerais continuam lá). Ler antes de mexer nesta área.

## APRIMORADOR DE VOZ
Menu **Aprimorar voz** (seção "Áudio"): o usuário envia a narração (.mp3/.wav/.m4a…) e o servidor processa
na hora (não precisa do Claude). Código: `motor\voz.mjs` (só ffmpeg + o modelo local RNNoise `motor\modelos\voz-std.rnnn`).
- Cada narração vira uma pasta `projetos\voz-<nome>\`: o original, `voz.json` (ajustes + resultado), `voz_aprimorada.mp3`
  (256k) e `voz_aprimorada.wav` (24 bits); `trabalho\sala-*.wav` = eco gerado por código.
- Ajustes: `ruido` auto|nenhum|leve|medio|forte · `estalos` · `estilo` natural|microfone|podcast|cinema|radio|telefone ·
  `ambiente` 0–100 (eco; cinema = 22) · `tom` -4..+2 semitons e `velocidade` 0.8–1.4 (rubberband, mantém o timbre) ·
  `pausas` manter|encurtar|curtas · `aparar` (silêncio das pontas) · `graves`/`presenca`/`brilho` ±6 dB.
- Diagnóstico da gravação (ruído de fundo por janelas de 50 ms → limpeza `auto`; estouro → adeclip automático), corte de
  pausas no próprio Node (silencedetect na voz limpa + corte nas amostras com fade de 8 ms; o `silenceremove` do ffmpeg 6.0
  corta errado), fade nas pontas, "Salvar como meu padrão" (navegador).
  Com corte sai `original_cortado.mp3` e o comparador usa ele (mesmo tempo); com velocidade o comparador converte o tempo.
- Volume final sempre -14 LUFS, pico -1,5 dB. Tela tem comparador antes × depois (tecla A troca sem parar).
- Terminal: `node motor\voz.mjs --pasta voz-<nome> --estilo cinema --ruido forte`.
- Para usar a voz aprimorada num vídeo "vídeo + narração": usar o `voz_aprimorada.wav` como `narracao`.

## NARRAÇÃO POR IA (vozes Microsoft)
No Vídeo animado, a opção "Voz de IA" gera a narração do roteiro com vozes Microsoft pt-BR
(online, principais) ou com a voz local offline (Supertonic 3, reserva sem internet;
modelo de ~400 MB baixado uma vez para `modelos-voz\supertonic-3\`)
(Francisca/Antonio/Thalita) via `msedge-tts` (Node, grátis, sem chave, precisa de internet).
Código e regras: `interface\narracao-ia.mjs` e `.claude\docs\interface.md` ("Narração por IA").
O áudio gerado (`narracao-ia.mp3`) já sai limpo: **não** passar pelo Aprimorar voz.
