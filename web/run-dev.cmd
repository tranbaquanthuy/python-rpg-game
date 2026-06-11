@echo off
cd /d "%~dp0"
if not exist "public\models\player.glb" (
  echo Downloading 3D models...
  node scripts\download-models.mjs
)
call npm run dev
