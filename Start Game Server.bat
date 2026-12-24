@echo off
rem Double-click this to start the Soin & Moin game server on this PC.
rem Leave the window open while you play; close it to stop the server.
rem The window shows the address to open on the tablets ("on your wifi: ...").
title Soin and Moin game server
cd /d "%~dp0"
"%ProgramFiles%\nodejs\node.exe" server.js
echo.
echo The server stopped. If it says the address is already in use, it is already running.
pause
