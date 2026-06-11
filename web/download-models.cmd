@echo off
cd /d "%~dp0"
node scripts\download-models.mjs
echo Models saved to public\models\
pause
