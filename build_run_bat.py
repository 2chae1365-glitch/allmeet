lines = [
    "@echo off",
    "title AllMeet Web Server",
    "cd /d \"%~dp0\"",
    "",
    "echo ========================================================",
    "echo                 AllMeet Web Server",
    "echo ========================================================",
    "echo.",
    "echo [1] Checking and releasing port 5000...",
    "powershell -Command \"Get-NetTCPConnection -LocalPort 5000 -ErrorAction SilentlyContinue | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue }\" >nul 2>&1",
    "",
    "echo [2] Opening web browser: http://127.0.0.1:5000",
    "start http://127.0.0.1:5000",
    "",
    "echo [3] Starting AllMeet Flask Server...",
    "echo.",
    "echo     Local URL: http://127.0.0.1:5000",
    "echo     To stop the server, press Ctrl+C or close this window.",
    "echo ========================================================",
    "echo.",
    "",
    "python app.py",
    "if errorlevel 1 (",
    "    py app.py",
    ")",
    "",
    "echo.",
    "echo Server stopped.",
    "pause"
]

content = "\r\n".join(lines) + "\r\n"

with open("run.bat", "wb") as f:
    f.write(content.encode("ascii"))

print("run.bat generated cleanly in pure ASCII!")
