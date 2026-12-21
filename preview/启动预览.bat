@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo.
echo   AI 面试实时预览启动中...
echo   浏览器将自动打开 http://localhost:5173
echo   关闭此窗口即可停止预览服务
echo.
node server.js
pause
