@echo off
chcp 65001 >nul
title Binian Pet Memorial - Dev Server
cls

echo.
echo ==========================================================
echo.
echo     彼念 - 宠物纪念平台 (CyberCemetery)
echo     Tech: Node.js + Express + MongoDB
echo.
echo ==========================================================
echo.

:: Set working directory
cd /d "%~dp0"

:: Check Node.js
echo [1/4] 检查 Node.js...
node --version >nul 2>&1
if errorlevel 1 (
    echo [ERROR] 未找到 Node.js，请先安装。
    echo 下载地址: https://nodejs.org/
    pause
    exit /b 1
)
echo [OK] Node.js 版本:
node --version
echo.

:: Check MongoDB
echo [2/4] 检查 MongoDB...
tasklist | findstr mongod >nul 2>&1
if errorlevel 1 (
    echo [WARNING] 未检测到 MongoDB 服务
    echo 请确保 MongoDB 已安装并启动。
    echo.
    echo 选项:
    echo 1. 手动启动 MongoDB 服务
    echo 2. 使用 MongoDB Compass 本地数据库
    echo 3. 使用 MongoDB Atlas 云数据库
    echo.
    choice /C YN /M "仍要继续吗（未连接数据库将使用 localStorage 降级模式）"
    if errorlevel 2 (
        echo.
        echo 已取消启动。
        pause
        exit /b 1
    )
) else (
    echo [OK] MongoDB 正在运行
)
echo.

:: Check / install dependencies
echo [3/4] 检查后端依赖...
cd /d "%~dp0server"
if not exist "node_modules" (
    echo 正在安装依赖...
    call npm install
) else (
    echo [OK] 依赖已安装
)
echo.

:: Check .env
if not exist ".env" (
    echo [WARNING] 未找到 .env 文件
    echo 正在从 .env.example 复制...
    copy /Y ".env.example" ".env"
    echo [提示] 请编辑 .env 并修改 JWT_SECRET 为强随机值
    echo.
    pause
)

:: Start server
echo [4/4] 启动服务器...
echo.
start "Binian Server" cmd /k "echo 启动中... && npm start"

timeout /t 3 /nobreak >nul

cls
echo.
echo ==========================================================
echo.
echo     彼念 - 服务器已启动！
echo ==========================================================
echo.
echo     访问地址:  http://localhost:3000
echo     API 地址:  http://localhost:3000/api/*
echo.
echo     主要页面:
echo       首页:       http://localhost:3000/
echo       登录:       http://localhost:3000/login.html
echo       注册:       http://localhost:3000/register.html
echo       纪念墓园:   http://localhost:3000/memorial.html
echo       创建纪念:   http://localhost:3000/pet-create.html
echo       通知中心:   http://localhost:3000/notifications.html
echo       个人中心:   http://localhost:3000/profile.html
echo.
echo ==========================================================
echo.
echo     控制台窗口:
echo       [Binian Server]  - 服务器日志
echo.
echo     停止服务: 关闭控制台窗口或 Ctrl+C
echo.
echo ==========================================================
echo.

:: Open browser
echo 正在打开浏览器...
timeout /t 1 /nobreak >nul
start http://localhost:3000

echo.
echo 完成！按任意键关闭此窗口（服务器将保持运行）
pause >nul
