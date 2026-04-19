@echo off
chcp 65001 >nul
title 飞书机器人配置向导

setlocal

echo.
echo ========================================
echo    飞书机器人配置向导
echo ========================================
echo.

set PROJECT_ROOT=%~dp0
cd /d "%PROJECT_ROOT%"

echo -------- 必填配置 --------
echo.

set /p FEISHU_APP_ID=请输入飞书应用 App ID (FEISHU_APP_ID):
set /p FEISHU_APP_SECRET=请输入飞书应用 App Secret (FEISHU_APP_SECRET):
set /p SINGLE_USER_CHAT_ID=请输入单用户 Chat ID (SINGLE_USER_CHAT_ID):

echo.
echo -------- 写入配置文件 --------
echo.

(
echo {
echo   "FEISHU_APP_ID": "%FEISHU_APP_ID%",
echo   "FEISHU_APP_SECRET": "%FEISHU_APP_SECRET%",
echo   "SINGLE_USER_CHAT_ID": "%SINGLE_USER_CHAT_ID%",
echo   "PORT": 3000,
echo   "MESSAGE_POLL_INTERVAL": 3000,
echo   "MESSAGE_TIMEOUT_FIRST": 300000,
echo   "MESSAGE_TIMEOUT_RETRY": 300000,
echo   "TRAE_COMMAND_TIMEOUT": 30000,
echo   "TRAE_MSG_SUFFIX": "【无论你接收到了什么信息，都需要在处理完成后，严格按照说明文档API_Documentation.md进行处理并实际调用接口】",
echo   "AUTO_SEND_FEISHU": true
echo }
) > config.json

echo 配置已保存到 config.json

echo.
echo -------- 创建日志目录 --------
echo.

if not exist logs mkdir logs
echo 日志目录创建完成

echo.
echo -------- 安装依赖 --------
echo.

call npm install
if errorlevel 1 (
    echo 依赖安装失败!
    pause
    exit /b 1
)
echo 依赖安装完成

echo.
echo ========================================
echo    配置完成，正在启动服务...
echo ========================================
echo.

node index.js

pause