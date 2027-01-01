@echo off
cd /d "%~dp0"
set "runtime="
for /f "delims=" %%i in ('where node 2^>nul') do set "runtime=%%i"
if not defined runtime for /d %%i in ("C:\Program Files\WindowsApps\OpenAI.CodexPrimaryRuntime*") do if exist "%%i\dependencies\node\bin\node.exe" set "runtime=%%i\dependencies\node\bin\node.exe"
if not defined runtime for /f "delims=" %%i in ('powershell -NoProfile -Command "(Get-AppxPackage OpenAI.CodexPrimaryRuntime*).InstallLocation"') do set "runtime=%%i\dependencies\node\bin\node.exe"
if not exist "%runtime%" (
 start "" "public\index.html"
 exit /b
)
start "BriefReady" /min "%runtime%" server.js
timeout /t 2 /nobreak >nul
start "" http://127.0.0.1:4173
