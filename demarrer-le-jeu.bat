@echo off
cd /d "%~dp0"
echo Installation des composants du jeu (la premiere fois seulement)...
call npm install
if errorlevel 1 (
  echo.
  echo Impossible de lancer le jeu. Verifie que Node.js est installe : https://nodejs.org/
  pause
  exit /b 1
)
echo.
echo Le jeu est pret. Garde cette fenetre ouverte et ouvre http://localhost:3000 dans ton navigateur.
echo Pour fermer le serveur, appuie sur Ctrl+C.
call npm start
pause
