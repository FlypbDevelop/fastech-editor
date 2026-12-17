@echo off
chcp 65001 >nul
title Atualizar VolktraEditor
cd /d "%~dp0"
rem Duas formas de usar:
rem  - no pacote NOVO que você extraiu: pergunta onde está o VolktraEditor que você já usa e atualiza ele (seus vídeos ficam);
rem  - na pasta do VolktraEditor instalado: busca a versão nova no GitHub (git, se a pasta foi clonada; senão o .zip) e atualiza.
rem tudo dentro de ( ) : o cmd lê o bloco inteiro antes de rodar, então a atualização pode trocar este arquivo sem quebrar nada
(
  where node >nul 2>nul || (
    echo.
    echo  O Node.js não está instalado. Rode primeiro o "Instalar VolktraEditor.bat" da pasta do VolktraEditor.
    pause
    exit /b 1
  )
  node motor\atualizar.mjs --assistente
  echo.
  pause
  exit /b 0
)
