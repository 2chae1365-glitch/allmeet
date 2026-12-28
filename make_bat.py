content = """@echo off
title AllMeet Server
cd /d "%~dp0"

echo ========================================================
echo       AllMeet (올밋) 웹 서버 실행기
echo ========================================================
echo.

echo [1] 기존 5000번 포트 점검 및 정리 중...
powershell -Command "Get-NetTCPConnection -LocalPort 5000 -ErrorAction SilentlyContinue | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue }" >nul 2>&1

echo [2] 웹 브라우저 접속 준비 (http://127.0.0.1:5000)
start http://127.0.0.1:5000

echo [3] AllMeet 서버를 가동합니다...
echo.
echo    * 접속 주소: http://127.0.0.1:5000
echo    * 서버를 종료하려면 이 창을 닫거나 Ctrl+C 를 누르세요.
echo ========================================================
echo.

python app.py
if errorlevel 1 (
    py app.py
)

echo.
echo 서버가 종료되었습니다.
pause
"""

with open('run.bat', 'w', encoding='cp949') as f:
    f.write(content.replace('\n', '\r\n'))

print('run.bat generated successfully in cp949')
