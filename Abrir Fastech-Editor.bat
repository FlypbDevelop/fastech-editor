@echo off
chcp 65001 >nul
title Fastech-Editor
cd /d "%~dp0"
rem tudo dentro de ( ) : o cmd lê o bloco inteiro antes de rodar, então a atualização pode trocar este arquivo sem quebrar nada
(
  rem confere RODANDO o node; se não rodar, procura onde o instalador do Node coloca ele
  node -v >nul 2>nul || if exist "%ProgramFiles%\nodejs\node.exe" set "PATH=%ProgramFiles%\nodejs;%PATH%"
  node -v >nul 2>nul || if exist "%LOCALAPPDATA%\Programs\nodejs\node.exe" set "PATH=%LOCALAPPDATA%\Programs\nodejs;%PATH%"
  node -v >nul 2>nul || goto instalar
  if not exist "node_modules\ffmpeg-static" goto instalar
  rem atualização confirmada na tela que ainda não foi aplicada (ou que parou no meio): aplica antes de abrir
  if exist "%APPDATA%\Fastech-Editor\atualizacao\aplicar.json" node motor\atualizar.mjs --aplicar
  if exist "%APPDATA%\Fastech-Editor\atualizacao\aplicando.json" node motor\atualizar.mjs --aplicar
  rem abre como programa: o servidor roda escondido e fecha junto com a janela (registro em %APPDATA%\Fastech-Editor\servidor.log)
  node interface\servidor.mjs --janela
  if errorlevel 1 pause
  exit /b 0
)

:instalar
echo.
echo  O Fastech-Editor ainda não foi instalado neste computador.
echo  Dê dois cliques em "Instalar Fastech-Editor.bat" e depois abra de novo.
echo.
pause
exit /b 1
