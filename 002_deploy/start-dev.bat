@echo off
cd /d "C:\Users\daiki\Desktop\000_Uematsu\003_事業\04_てくてくlog\app"
echo === npm install ===
call npm install --legacy-peer-deps
echo === starting dev server ===
start http://localhost:3000
npm run dev
