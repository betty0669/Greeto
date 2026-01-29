# Greeto 项目部署指南

## 方案一：Vercel + Railway（推荐，免费且简单）

### 前提条件
- GitHub 账号
- Vercel 账号（免费）
- Railway 或 Render 账号（免费额度）

---

## 后端部署（Railway）

### 1. 准备后端代码

确保后端有以下文件：
- `package.json`
- `tsconfig.json`
- `railway.json`（已创建）
- `.env.example`（已创建）

### 2. 部署步骤

#### 方法一：通过 Railway 控制台部署

1. 登录 [Railway](https://railway.app)
2. 点击 "New Project" → "Deploy from GitHub repo"
3. 选择你的 Greeto 仓库
4. 选择 `backend` 目录作为根目录
5. Railway 会自动检测 Node.js 项目

#### 方法二：通过 Railway CLI 部署

```bash
# 安装 Railway CLI
npm install -g @railway/cli

# 登录
railway login

# 初始化项目
cd backend
railway init

# 部署
railway up
```

### 3. 配置环境变量

在 Railway 控制台中添加以下环境变量：

```env
PORT=3000
NODE_ENV=production
JWT_SECRET=your-secure-random-jwt-secret-here
DATABASE_URL=/tmp/database.sqlite
UPLOAD_DIR=/tmp/uploads
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-specific-password
SMTP_FROM=noreply@yourdomain.com
```

**重要提示：**
- `JWT_SECRET` 必须是一个强随机字符串
- 如果使用 Gmail，需要创建应用专用密码
- Railway 的文件系统是临时的，数据库文件会丢失，建议使用 Railway 的 PostgreSQL

### 4. 配置持久化存储（可选但推荐）

Railway 提供免费的 PostgreSQL 数据库：

1. 在 Railway 项目中添加 "PostgreSQL" 服务
2. 修改环境变量：
   ```env
   DATABASE_URL=postgresql://postgres:password@host:5432/railway
   ```
3. 修改后端代码以支持 PostgreSQL（需要安装 `pg` 包）

### 5. 获取后端 URL

部署完成后，Railway 会提供一个 URL，例如：
```
https://greeto-backend.up.railway.app
```

---

## 前端部署（Vercel）

### 1. 准备前端代码

确保前端有以下文件：
- `package.json`
- `tsconfig.json`
- `vite.config.ts`
- `vercel.json`（已创建）

### 2. 修改 API 地址

修改 `frontend/src/utils/api.ts`，将 API 地址改为生产环境：

```typescript
const API_BASE_URL = import.meta.env.VITE_API_URL || 'https://greeto-backend.up.railway.app'
```

### 3. 部署步骤

#### 方法一：通过 Vercel 控制台部署

1. 登录 [Vercel](https://vercel.com)
2. 点击 "Add New" → "Project"
3. 导入你的 Greeto 仓库
4. 选择 `frontend` 目录作为根目录
5. 配置环境变量：
   - `VITE_API_URL`: 你的后端 URL
6. 点击 "Deploy"

#### 方法二：通过 Vercel CLI 部署

```bash
# 安装 Vercel CLI
npm install -g vercel

# 登录
vercel login

# 部署
cd frontend
vercel --prod
```

### 4. 配置环境变量

在 Vercel 控制台添加环境变量：
- `VITE_API_URL`: 你的后端 URL（如 `https://greeto-backend.up.railway.app`）

### 5. 获取前端 URL

部署完成后，Vercel 会提供一个 URL，例如：
```
https://greeto.vercel.app
```

---

## 方案二：Render（免费）

### 后端部署

1. 登录 [Render](https://render.com)
2. 点击 "New" → "Web Service"
3. 连接 GitHub 仓库
4. 配置：
   - Root Directory: `backend`
   - Build Command: `npm run build`
   - Start Command: `npm start`
   - Environment Variables: 添加所需的环境变量
5. 点击 "Deploy Web Service"

### 前端部署

1. 在 Render 中创建 "Static Site"
2. 连接 GitHub 仓库
3. 配置：
   - Root Directory: `frontend`
   - Build Command: `npm run build`
   - Publish Directory: `dist`
   - Environment Variables: 添加 `VITE_API_URL`
4. 点击 "Deploy Static Site"

---

## 方案三：自建服务器（VPS）

如果你有自己的服务器（如阿里云、腾讯云、AWS 等）：

### 1. 准备服务器

```bash
# 更新系统
sudo apt update && sudo apt upgrade -y

# 安装 Node.js
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs

# 安装 Nginx
sudo apt install -y nginx

# 安装 PM2（进程管理器）
sudo npm install -g pm2
```

### 2. 部署后端

```bash
# 克隆代码
git clone https://github.com/your-username/Greeto.git
cd Greeto/backend

# 安装依赖
npm install

# 构建
npm run build

# 配置环境变量
cp .env.example .env
nano .env  # 编辑配置

# 启动服务
pm2 start dist/index.js --name greeto-backend
pm2 save
pm2 startup
```

### 3. 部署前端

```bash
cd ../frontend

# 安装依赖
npm install

# 构建
npm run build

# 配置 Nginx
sudo nano /etc/nginx/sites-available/greeto
```

添加以下配置：

```nginx
server {
    listen 80;
    server_name yourdomain.com;

    # 前端静态文件
    location / {
        root /path/to/Greeto/frontend/dist;
        try_files $uri $uri/ /index.html;
    }

    # 后端 API 代理
    location /api {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

启用配置：

```bash
sudo ln -s /etc/nginx/sites-available/greeto /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

### 4. 配置 SSL（使用 Let's Encrypt）

```bash
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d yourdomain.com
```

---

## 方案四：Docker 部署

### 1. 创建 Dockerfile

**后端 Dockerfile** (`backend/Dockerfile`):

```dockerfile
FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --only=production

COPY . .
RUN npm run build

EXPOSE 3000

CMD ["node", "dist/index.js"]
```

**前端 Dockerfile** (`frontend/Dockerfile`):

```dockerfile
FROM node:18-alpine as builder

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build

FROM nginx:alpine

COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
```

### 2. 创建 docker-compose.yml

```yaml
version: '3.8'

services:
  backend:
    build: ./backend
    ports:
      - "3000:3000"
    environment:
      - NODE_ENV=production
      - PORT=3000
      - JWT_SECRET=${JWT_SECRET}
    volumes:
      - ./backend/uploads:/app/uploads
      - ./backend/database.sqlite:/app/database.sqlite
    restart: unless-stopped

  frontend:
    build: ./frontend
    ports:
      - "80:80"
    depends_on:
      - backend
    restart: unless-stopped
```

### 3. 部署

```bash
# 构建并启动
docker-compose up -d

# 查看日志
docker-compose logs -f

# 停止
docker-compose down
```

---

## 安全建议

1. **环境变量**
   - 永远不要将 `.env` 文件提交到 Git
   - 使用强密码和随机密钥
   - 定期更换敏感信息

2. **HTTPS**
   - 始终使用 HTTPS
   - 配置 SSL 证书
   - 强制 HTTPS 重定向

3. **数据库**
   - 使用生产级数据库（PostgreSQL、MySQL）
   - 定期备份数据
   - 限制数据库访问权限

4. **API 安全**
   - 实现 Rate Limiting
   - 添加 CORS 配置
   - 验证所有输入
   - 使用 Helmet.js 增强安全性

5. **监控**
   - 配置日志记录
   - 设置错误监控（如 Sentry）
   - 监控服务器资源使用

---

## 成本估算

### 免费方案
- **Vercel**: 100GB 带宽/月，无限项目
- **Railway**: $5 免费额度/月
- **Render**: 免费层（有限制）

### 付费方案
- **VPS**: $5-10/月（DigitalOcean、Linode）
- **云服务器**: $10-50/月（阿里云、腾讯云、AWS）

---

## 常见问题

### Q: Railway 数据库会丢失吗？
A: Railway 的免费层文件系统是临时的，重启后数据会丢失。建议使用 Railway 的 PostgreSQL 或外部数据库。

### Q: 如何配置域名？
A: 在 Vercel/Railway 控制台添加自定义域名，然后在域名注册商处配置 DNS。

### Q: 如何查看日志？
A:
- Vercel: 项目 → Logs
- Railway: 项目 → Logs
- Render: 项目 → Logs

### Q: 如何自动部署？
A: 连接 GitHub 后，每次 push 到主分支会自动触发部署。

---

## 推荐方案

对于个人项目或小团队：
1. **开发/测试**: Vercel + Railway（免费）
2. **生产环境**: Vercel + Render 或自建 VPS

对于企业项目：
1. 使用云服务提供商（阿里云、腾讯云、AWS）
2. 配置 CDN 加速
3. 使用专业数据库服务
4. 配置监控和告警系统

---

## 下一步

1. 选择合适的部署方案
2. 准备必要的账号和服务
3. 按照步骤进行部署
4. 测试所有功能
5. 配置域名和 SSL
6. 设置监控和备份
