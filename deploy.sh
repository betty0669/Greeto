#!/bin/bash

# Greeto 快速部署脚本
# 使用方法: ./deploy.sh [vercel|railway|render]

set -e

DEPLOY_TARGET=${1:-vercel}

echo "🚀 开始部署 Greeto 项目..."
echo "📦 部署目标: $DEPLOY_TARGET"

# 检查是否安装了必要的工具
check_dependencies() {
    echo "🔍 检查依赖..."
    
    if ! command -v git &> /dev/null; then
        echo "❌ Git 未安装，请先安装 Git"
        exit 1
    fi
    
    if ! command -v node &> /dev/null; then
        echo "❌ Node.js 未安装，请先安装 Node.js"
        exit 1
    fi
    
    echo "✅ 依赖检查完成"
}

# 部署到 Vercel
deploy_vercel() {
    echo "🌐 部署到 Vercel..."
    
    # 检查是否安装了 Vercel CLI
    if ! command -v vercel &> /dev/null; then
        echo "📥 安装 Vercel CLI..."
        npm install -g vercel
    fi
    
    # 部署前端
    echo "📦 部署前端..."
    cd frontend
    vercel --prod --yes
    cd ..
    
    echo "✅ Vercel 部署完成"
}

# 部署到 Railway
deploy_railway() {
    echo "🚂 部署到 Railway..."
    
    # 检查是否安装了 Railway CLI
    if ! command -v railway &> /dev/null; then
        echo "📥 安装 Railway CLI..."
        npm install -g @railway/cli
    fi
    
    # 部署后端
    echo "📦 部署后端..."
    cd backend
    railway login
    railway init
    railway up
    cd ..
    
    echo "✅ Railway 部署完成"
}

# 部署到 Render
deploy_render() {
    echo "🎨 部署到 Render..."
    echo "⚠️  Render 需要通过控制台手动部署"
    echo "📝 请访问 https://render.com 并按照 DEPLOYMENT.md 中的步骤操作"
}

# 主函数
main() {
    check_dependencies
    
    case $DEPLOY_TARGET in
        vercel)
            deploy_vercel
            ;;
        railway)
            deploy_railway
            ;;
        render)
            deploy_render
            ;;
        *)
            echo "❌ 不支持的部署目标: $DEPLOY_TARGET"
            echo "📋 支持的目标: vercel, railway, render"
            exit 1
            ;;
    esac
    
    echo ""
    echo "🎉 部署完成！"
    echo "📖 请查看 DEPLOYMENT.md 获取更多详细信息"
}

main
