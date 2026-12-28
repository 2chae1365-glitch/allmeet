@echo off
chcp 65001 > nul
title 올밋(AllMeet) 웹 서버 실행
echo ========================================================
echo       [올밋 (AllMeet)] 웹 애플리케이션 실행기
echo ========================================================
echo.
cd /d "%~dp0"

echo 1. 기존 5000번 포트 정리 중...
for /f "tokens=5" %%a in ('netstat -aon ^| findstr ":5000" ^| findstr "LISTENING"') do (
    taskkill /F /PID %%a > nul 2>&1
)

echo 2. 올밋(AllMeet) 웹 서버를 실행합니다...
echo    접속 주소: http://localhost:5000
echo.
timeout /t 1 > nul
start http://localhost:5000
python app.py
pause
