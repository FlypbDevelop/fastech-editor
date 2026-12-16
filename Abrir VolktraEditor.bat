@echo off
chcp 65001 >nul
title VolktraEditor
cd /d "%~dp0"
rem tudo dentro de ( ) : o cmd lê o bloco inteiro antes de rodar, então a atualização pode trocar este arquivo sem quebrar nada
(
  where node >nul 2>nul || goto instalar
  if not exist "node_modules\ffmpeg-static" goto instalar
  rem atualização confirmada na tela que ainda não foi aplicada (ou que parou no meio): aplica antes de abrir
  if exist "%APPDATA%\VolktraEditor\atualizacao\aplicar.json" node motor\atualizar.mjs --aplicar
  if exist "%APPDATA%\VolktraEditor\atualizacao\aplicando.json" node motor\atualizar.mjs --aplicar
  rem abre como programa: o servidor roda escondido e fecha junto com a janela (registro em %APPDATA%\VolktraEditor\servidor.log)
  node interface\servidor.mjs --janela
  if errorlevel 1 pause
  exit /b 0
)

:instalar
echo.
echo  O VolktraEditor ainda não foi instalado neste computador.
echo  Dê dois cliques em "Instalar VolktraEditor.bat" e depois abra de novo.
echo.
pause
exit /b 1
