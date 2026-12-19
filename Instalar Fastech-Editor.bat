@echo off
chcp 65001 >nul
title Instalar Fastech-Editor
cd /d "%~dp0"
echo.
echo  ==========================================================
echo     Fastech-Editor - instalação
echo  ==========================================================
echo   Pode rodar de novo quando quiser: só instala o que faltar.
echo.

rem ---------------------------------------------------------------- Node.js
rem confere RODANDO o node (o "where" acha restos de instalações antigas que não funcionam)
call :achar_node
if errorlevel 1 goto sem_node
:node_ok
set "NODE_MAIOR=0"
for /f "tokens=1 delims=." %%v in ('node -p "process.versions.node" 2^>nul') do set "NODE_MAIOR=%%v"
if %NODE_MAIOR% LSS 20 (
  echo  O Node.js deste computador é antigo. Instale a versão LTS em https://nodejs.org e rode este instalador de novo.
  goto erro
)

rem ---------------------------------------------------------------- bibliotecas
echo  [1/3] Instalando as bibliotecas (ffmpeg, Whisper, Playwright)...
if exist package-lock.json (
  call npm.cmd ci --no-audit --no-fund --loglevel=error
) else (
  call npm.cmd install --no-audit --no-fund --loglevel=error
)
if errorlevel 1 (
  echo.
  echo  Não consegui instalar as bibliotecas. Confira a internet e tente de novo.
  goto erro
)

rem ---------------------------------------------------------------- Motor de IA (OpenCode)
echo.
echo  [2/3] Conferindo o motor de IA (OpenCode)...
rem Claude instalado mas fora do PATH: usa a pasta do instalador oficial; o instalar.mjs grava no PATH de vez
where claude >nul 2>nul || if exist "%USERPROFILE%\.local\bin\claude.exe" set "PATH=%PATH%;%USERPROFILE%\.local\bin"
where opencode >nul 2>nul
if not errorlevel 1 (
  echo  OpenCode encontrado: é ele o motor de IA principal ^(sem assinatura^).
  goto conferir
)
echo  O OpenCode não está instalado. E ele o motor de IA principal do
echo  Fastech-Editor: monta a edição dos videos sem assinatura do Claude.
echo  A instalação oficial no Windows e pelo npm ^(pacote @opencode/cli^).
choice /c SN /m " Instalar o OpenCode agora pelo npm"
if errorlevel 2 goto sem_opencode
call npm.cmd install -g @opencode/cli
where opencode >nul 2>nul
if not errorlevel 1 goto conferir
echo.
echo  Não consegui confirmar o OpenCode depois da instalacao.
goto sem_opencode

:sem_opencode
echo  Sem problema: a instalação do Fastech-Editor continua.
where claude >nul 2>nul
if not errorlevel 1 (
  echo  Você já tem o Claude Code: ele pode ser o motor de IA opcional
  echo  ^(precisa de conta Claude com assinatura^).
) else (
  echo  Sem motor de IA, o editor de linha do tempo, o editor de cenas,
  echo  a thumbnail e o aprimorador de voz funcionam normalmente.
  echo  Para editar com IA depois, instale o OpenCode ^(opencode.ai^) e
  echo  rode este instalador de novo.
)

:conferir
rem ---------------------------------------------------------------- conferência final + modelos do Whisper
echo.
echo  [3/3] Conferindo tudo e baixando os modelos de reconhecimento de fala...
node motor\instalar.mjs
if errorlevel 1 goto erro

echo.
echo  Pronto! Para abrir: dois cliques em "Abrir Fastech-Editor.bat".
where opencode >nul 2>nul
if not errorlevel 1 (
  echo  No menu lateral do programa, o Motor de IA já vem em OpenCode.
  echo  Se o modelo gratuito aparecer na lista, ele é pré-selecionado.
) else (
  where claude >nul 2>nul
  if not errorlevel 1 echo  Sem OpenCode, você pode escolher o Claude Code ^(opcional^) no menu lateral.
)
echo.
pause
exit /b 0

:achar_node
node -v >nul 2>nul
if not errorlevel 1 exit /b 0
rem não rodou: procura nas pastas onde o instalador do Node coloca ele (vale também logo depois de instalar, sem reabrir)
for %%d in ("%ProgramFiles%\nodejs" "%LOCALAPPDATA%\Programs\nodejs") do (
  if exist "%%~d\node.exe" (
    set "PATH=%%~d;%PATH%"
    exit /b 0
  )
)
exit /b 1

:sem_node
echo  Falta o Node.js (o programa que roda o Fastech-Editor).
where node >nul 2>nul
if not errorlevel 1 (
  echo  Achei um "node" que não funciona neste computador ^(resto de uma instalação antiga^):
  where node
  echo  Instalar o Node.js de novo resolve.
)
where winget >nul 2>nul
if errorlevel 1 goto sem_winget
choice /c SN /m " Instalar o Node.js LTS agora pelo winget"
if errorlevel 2 goto sem_winget
winget install -e --id OpenJS.NodeJS.LTS --accept-source-agreements --accept-package-agreements
echo.
call :achar_node
if not errorlevel 1 (
  echo  Node.js instalado. Continuando a instalação...
  echo.
  goto node_ok
)
echo  Terminou a instalação do Node.js. FECHE esta janela e rode o "Instalar Fastech-Editor.bat" de novo.
echo  Se aparecer este mesmo aviso, reinicie o computador e rode de novo.
pause
exit /b 0

:sem_winget
echo  Baixe e instale a versão LTS em https://nodejs.org e depois rode este instalador de novo.
goto erro

:erro
echo.
echo  A instalação não terminou. Veja a mensagem acima.
pause
exit /b 1
