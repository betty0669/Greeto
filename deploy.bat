@echo off
REM Greeto 快速部署脚本 (Windows)
REM 使用方法: deploy.bat [vercel|railway|render]

setlocal enabledelayedexpansion

set DEPLOY_TARGET=%1
if "%DEPLOY_TARGET%"=="" set DEPLOY_TARGET=vercel

echo ========================================
echo   Greeto 快速部署脚本
echo ========================================
echo.
echo 部署目标: %DEPLOY_TARGET%
echo.

REM 检查 Node.js
where node >nul 2>nul
if %errorlevel% neq 0 (
    echo [错误] Node.js 未安装，请先安装 Node.js
    echo 下载地址: https://nodejs.org/
    pause
    exit /b 1
)

REM 检查 Git
where git >nul 2>nul
if %errorlevel% neq 0 (
    echo [错误] Git 未安装，请先安装 Git
    echo 下载地址: https://git-scm.com/downloads
    pause
    exit /b 1
)

echo [检查] 依赖检查完成
echo.

REM 部署到 Vercel
if "%DEPLOY_TARGET%"=="vercel" (
    echo [部署] 部署到 Vercel...
    echo.
    
    REM 检查 Vercel CLI
    where vercel >nul 2>nul
    if %errorlevel% neq 0 (
        echo [安装] 安装 Vercel CLI...
        call npm install -g vercel
    )
    
    REM 部署前端
    echo [前端] 部署前端...
    cd frontend
    call vercel --prod --yes
    cd ..
    
    echo.
    echo [完成] Vercel 部署完成
    goto :end
)

REM 部署到 Railway
if "%DEPLOY_TARGET%"=="railway" (
    echo [部署] 部署到 Railway...
    echo.
    
    REM 检查 Railway CLI
    where railway >nul 2>nul
    if %errorlevel% neq 0 (
        echo [安装] 安装 Railway CLI...
        call npm install -g @railway/cli
    )
    
    REM 部署后端
    echo [后端] 部署后端...
    cd backend
    call railway login
    call railway init
    call railway up
    cd ..
    
    echo.
    echo [完成] Railway 部署完成
    goto :end
)

REM 部署到 Render
if "%DEPLOY_TARGET%"=="render" (
    echo [部署] 部署到 Render...
    echo.
    echo [提示] Render 需要通过控制台手动部署
    echo [提示] 请访问 https://render.com 并按照 DEPLOYMENT.md 中的步骤操作
    goto :end
)

echo [错误] 不支持的部署目标: %DEPLOY_TARGET%
echo [提示] 支持的目标: vercel, railway, render
pause
exit /b 1

:end
echo.
echo ========================================
echo   部署完成！
echo ========================================
echo.
echo [提示] 请查看 DEPLOYMENT.md 获取更多详细信息
echo.
pause
