@echo off
rem Ouvre le jeu dans le navigateur par defaut. Aucune installation, aucun serveur.
if not exist "%~dp0dist\index.html" (
  echo Le fichier dist\index.html est introuvable.
  echo Voir README.md, section "Reconstruire le jeu".
  pause
  exit /b 1
)
start "" "%~dp0dist\index.html"
