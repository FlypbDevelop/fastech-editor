# Identidade visual do Fastech-Editor

Conceito escolhido em 18/12/2026: **F com linha do tempo**.

## Ideia

O F de Fastech funciona como a régua de uma linha do tempo de edição. Os cortes nas barras representam marcações de tempo e o triângulo laranja é o play, a ação principal do programa. A identidade troca o verde do VolktraEditor por azul-marinho, ciano e laranja, com leitura rápida em ícone pequeno.

## Cores

| Uso | Cor | Hex |
|---|---|---|
| Fundo principal | Azul noite | `#0B1026` |
| Marca e superfícies fortes | Azul Fastech | `#141B4D` |
| Superfície elevada | Azul superfície | `#171E3D` |
| Ação principal e links | Ciano corte | `#00D4F5` |
| Play, renderizar e destaque | Laranja play | `#FF6A00` |
| Texto principal | Branco gelo | `#F5F7FF` |
| Texto secundário | Cinza azulado | `#A8B0D1` |
| Sucesso | Verde confirmação | `#2ED573` |
| Alerta | Amarelo atenção | `#FFC312` |
| Erro | Vermelho erro | `#FF4757` |

Regra de uso: ciano para navegação e ações comuns; laranja com moderação, só para play, gerar/renderizar e pontos que precisam chamar atenção.

## Tipografia

- Títulos e marca: **Sora**, com fallback para Segoe UI.
- Interface e textos: **Inter**, com fallback para Segoe UI no Windows.
- Números de tempo e medidas: usar números tabulares quando a fonte permitir.

## Nome e assinatura

- Nome do produto: **Fastech-Editor**
- Assinatura curta: **Vídeo pronto, direto do seu PC.**
- Descrição curta: **Editor local de vídeos para redes sociais, com legenda, cortes, tutoriais e thumbnails.**

## Arquivos

- `fastech-editor-icone.svg`: símbolo vetorial principal.
- `fastech-editor-icone-1024.png`: ícone grande.
- `fastech-editor-icone-512.png`, `256`, `128`, `64`, `32`, `16`: tamanhos para interface e atalhos.
- `fastech-editor.ico`: ícone do Windows com vários tamanhos.
- `fastech-editor-logo-horizontal.svg`: logo horizontal transparente usado pela interface.
- PNG e ICO do kit local são arquivos gerados; no Windows, o instalador também gera `interface/icone.png` e `interface/icone.ico` se faltarem.

## Aplicação no fork

1. Trocar logo, ícone, favicon e cores da interface.
2. Trocar nome e textos visíveis de VolktraEditor para Fastech-Editor.
3. Renomear instalador, abertura, atualização, atalho e pasta de dados.
4. Atualizar README, LEIA-ME e exemplos, mantendo crédito e link do projeto original.
5. Apontar o atualizador para `FlypbDevelop/fastech-editor`.
6. Manter compatibilidade com a pasta `premium` e com projetos já criados.
