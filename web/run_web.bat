@echo off
cd /d "%~dp0"
if not exist "public\models\fox.glb" (
  echo Downloading 3D models...
  call npm run download-models
)
call npm run dev
