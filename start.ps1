#!/usr/bin/env pwsh

$ErrorActionPreference = "Stop"

$ProjectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $ProjectRoot

Write-Host "正在创建日志目录..." -ForegroundColor Cyan
if (-not (Test-Path "logs")) {
    New-Item -ItemType Directory -Path "logs" -Force | Out-Null
    Write-Host "日志目录创建完成" -ForegroundColor Green
} else {
    Write-Host "日志目录已存在" -ForegroundColor Green
}

Write-Host "正在安装依赖..." -ForegroundColor Cyan
npm install
if ($LASTEXITCODE -ne 0) {
    Write-Host "依赖安装失败!" -ForegroundColor Red
    exit 1
}
Write-Host "依赖安装完成" -ForegroundColor Green

Write-Host "正在启动服务..." -ForegroundColor Cyan
node index.js