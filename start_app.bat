@echo off
chcp 65001 >nul
set PATH=%LOCALAPPDATA%\Programs\nodejs;%PATH%
cd /d "%~dp0"
echo ========================================================
echo   HomeFinder Live (100%% 무료 실시간 아파트 탐색기)
echo   브라우저에서 http://localhost:3000 이 자동으로 열립니다.
echo   종료하려면 이 창을 닫거나 Ctrl+C 를 누르세요.
echo ========================================================
start "" http://localhost:3000
npm.cmd run dev
