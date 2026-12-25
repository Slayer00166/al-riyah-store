@echo off
setlocal
cd /d "%~dp0"
set "PATH=%~dp0.tools\node-v24.24.0-win-x64;%PATH%"
if not exist "dist\index.html" (
  echo Building the storefront for the first time...
  call npm run build
)
echo.
echo Starting Al Riyah...
echo   Storefront: http://localhost:8787
echo   Studio:     http://localhost:8787/admin
echo.
node server/index.js
endlocal
pause
