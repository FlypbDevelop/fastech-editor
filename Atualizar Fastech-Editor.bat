@echo off
chcp 65001 >nul
title Atualizar Fastech-Editor
cd /d "%~dp0"
rem Duas formas de usar:
rem  - no pacote NOVO que você extraiu: pergunta onde está o Fastech-Editor que você já usa e atualiza ele (seus vídeos ficam);
rem  - na pasta do Fastech-Editor instalado: busca a versão nova no GitHub (git, se a pasta foi clonada; senão o .zip) e atualiza.
rem tudo dentro de ( ) : o cmd lê o bloco inteiro antes de rodar, então a atualização pode trocar este arquivo sem quebrar nada
(
  rem confere RODANDO o node; se não rodar, procura onde o instalador do Node coloca ele
  node -v >nul 2>nul || if exist "%ProgramFiles%\nodejs\node.exe" set "PATH=%ProgramFiles%\nodejs;%PATH%"
  node -v >nul 2>nul || if exist "%LOCALAPPDATA%\Programs\nodejs\node.exe" set "PATH=%LOCALAPPDATA%\Programs\nodejs;%PATH%"
  node -v >nul 2>nul || (
    echo.
    echo  O Node.js não está instalado. Rode primeiro o "Instalar Fastech-Editor.bat" da pasta do Fastech-Editor.
    pause
    exit /b 1
  )
  node motor\atualizar.mjs --assistente
  echo.
  pause
  exit /b 0
)
