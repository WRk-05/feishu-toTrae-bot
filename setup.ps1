#!/usr/bin/env pwsh

$ErrorActionPreference = "Stop"

$ProjectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $ProjectRoot

function Write-Cyan($message) {
    Write-Host $message -ForegroundColor Cyan
}

function Write-Green($message) {
    Write-Host $message -ForegroundColor Green
}

function Write-Yellow($message) {
    Write-Host $message -ForegroundColor Yellow
}

function Get-Input($prompt, $default, $isPassword) {
    if ($default) {
        $prompt = "$prompt (默认: $default)"
    }
    Write-Cyan $prompt
    if ($isPassword) {
        $input = Read-Host -AsSecureString
        $input = [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($input))
    } else {
        $input = Read-Host
    }
    if ([string]::IsNullOrWhiteSpace($input)) {
        return $default
    }
    return $input
}

Write-Host ""
Write-Host "========================================" -ForegroundColor Magenta
Write-Host "   飞书机器人配置向导" -ForegroundColor Magenta
Write-Host "========================================" -ForegroundColor Magenta
Write-Host ""

$configPath = Join-Path $ProjectRoot "config.json"
$config = @{}

if (Test-Path $configPath) {
    Write-Yellow "检测到现有配置文件，是否要加载现有配置？"
    $loadExisting = Read-Host "输入 y 加载现有配置，或直接回车重新配置 (y/): "
    if ($loadExisting -eq "y") {
        $config = Get-Content $configPath | ConvertFrom-Json -AsHashtable
        Write-Green "已加载现有配置"
    }
}

Write-Host ""
Write-Host "-------- 必填配置 --------" -ForegroundColor Yellow
Write-Host ""

$FEISHU_APP_ID = Get-Input "请输入飞书应用 App ID (FEISHU_APP_ID)" $config.FEISHU_APP_ID $false
$FEISHU_APP_SECRET = Get-Input "请输入飞书应用 App Secret (FEISHU_APP_SECRET)" $config.FEISHU_APP_SECRET $true
$SINGLE_USER_CHAT_ID = Get-Input "请输入单用户 Chat ID (SINGLE_USER_CHAT_ID)" $config.SINGLE_USER_CHAT_ID $false

Write-Host ""

$newConfig = @{
    "FEISHU_APP_ID" = $FEISHU_APP_ID
    "FEISHU_APP_SECRET" = $FEISHU_APP_SECRET
    "SINGLE_USER_CHAT_ID" = $SINGLE_USER_CHAT_ID
    "PORT" = 3000
    "MESSAGE_POLL_INTERVAL" = 3000
    "MESSAGE_TIMEOUT_FIRST" = 300000
    "MESSAGE_TIMEOUT_RETRY" = 300000
    "TRAE_COMMAND_TIMEOUT" = 30000
    "TRAE_MSG_SUFFIX" = "【无论你接收到了什么信息，都需要在处理完成后，参考说明文档API_Documentation.md将结果分条分点整理成飞书消息格式进行处理】"
    "AUTO_SEND_FEISHU" = $true
}

$newConfig | ConvertTo-Json -Depth 10 | Set-Content $configPath -Encoding UTF8
Write-Green "配置已保存到 config.json"

Write-Host ""
Write-Host "-------- 创建日志目录 --------" -ForegroundColor Yellow
if (-not (Test-Path "logs")) {
    New-Item -ItemType Directory -Path "logs" -Force | Out-Null
    Write-Green "日志目录创建完成"
} else {
    Write-Green "日志目录已存在"
}

Write-Host ""
Write-Host "-------- 安装依赖 --------" -ForegroundColor Yellow
npm install
if ($LASTEXITCODE -ne 0) {
    Write-Host "依赖安装失败!" -ForegroundColor Red
    exit 1
}
Write-Green "依赖安装完成"

Write-Host ""
Write-Host "========================================" -ForegroundColor Magenta
Write-Host "   配置完成，正在启动服务..." -ForegroundColor Magenta
Write-Host "========================================" -ForegroundColor Magenta
Write-Host ""

node index.js