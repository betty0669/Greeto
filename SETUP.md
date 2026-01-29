# Greeto 项目设置指南

## 环境要求

- Node.js >= 18.0.0
- npm >= 9.0.0

## 安装步骤

### 1. 安装后端依赖

```bash
cd backend
npm install
```

### 2. 安装前端依赖

```bash
cd ../frontend
npm install
```

### 3. 配置环境变量

在 `backend` 目录下创建 `.env` 文件（可以参考 `backend/.env.example`）：

```env
PORT=3000
NODE_ENV=development
JWT_SECRET=your-super-secret-jwt-key-change-in-production
DATABASE_URL=./database.db

# 微信配置（可选，需要申请微信开放平台账号）
WECHAT_APP_ID=your-wechat-app-id
WECHAT_APP_SECRET=your-wechat-app-secret
WECHAT_TEMPLATE_ID=your-template-id

# 短信配置（可选，可以使用阿里云、腾讯云等）
SMS_PROVIDER=aliyun
SMS_ACCESS_KEY_ID=your-access-key-id
SMS_ACCESS_KEY_SECRET=your-access-key-secret
SMS_SIGN_NAME=Greeto
SMS_TEMPLATE_CODE=your-template-code

# 邮件配置（可选，推荐使用Gmail或其他SMTP服务）
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_SECURE=false
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-email-password
EMAIL_FROM=Greeto <your-email@gmail.com>

# 文件上传配置
UPLOAD_DIR=./uploads
MAX_FILE_SIZE=10485760

# 前端URL（用于CORS）
FRONTEND_URL=http://localhost:5173
```

### 4. 启动项目

#### 启动后端（在 backend 目录）

```bash
cd backend
npm run dev
```

后端将在 http://localhost:3000 运行

#### 启动前端（在 frontend 目录）

```bash
cd frontend
npm run dev
```

前端将在 http://localhost:5173 运行

## 功能说明

### 已实现功能

1. ✅ **用户管理**
   - 用户注册、登录
   - JWT 身份认证
   - 个人资料管理

2. ✅ **联系人管理**
   - 添加、编辑、删除联系人
   - 记录生日、结婚纪念日等特殊日期
   - 查看即将到来的特殊日期

3. ✅ **贺卡管理**
   - 创建、编辑、删除贺卡
   - 支持图片和视频两种类型
   - 文件上传功能

4. ✅ **模板系统**
   - 浏览贺卡模板（无需登录）
   - 使用模板创建贺卡

5. ✅ **发送系统**
   - 通过邮件、短信、微信发送贺卡
   - 批量发送功能
   - 发送历史记录

6. ✅ **定时任务**
   - 创建定时发送任务
   - 自动执行定时任务
   - 管理待发送任务

7. ✅ **提醒系统**
   - 设置提醒方式（邮件、短信、微信）
   - 自动提醒特殊日期

8. ✅ **订阅系统**
   - 免费试用一年
   - 订阅状态管理
   - 付费升级功能（需要集成支付系统）

### 第三方服务集成说明

#### 邮件服务

目前使用 nodemailer，支持任何 SMTP 服务。推荐配置：

- **Gmail**: 需要开启"应用专用密码"
- **QQ邮箱**: 使用授权码
- **企业邮箱**: 使用企业SMTP配置

#### 短信服务

目前是模拟实现，需要集成真实的短信服务：

- **阿里云短信**: 需要配置 ACCESS_KEY_ID 和 ACCESS_KEY_SECRET
- **腾讯云短信**: 需要配置 SecretId 和 SecretKey
- **其他服务**: 根据服务商文档配置

#### 微信服务

目前是模拟实现，需要申请微信开放平台账号：

1. 注册微信开放平台账号
2. 创建应用，获取 AppID 和 AppSecret
3. 配置模板消息
4. 在 `.env` 中配置相关参数

## 数据库

项目使用 SQLite 数据库，数据库文件会自动创建在 `backend/database.db`。

首次运行时会自动创建所有必要的表结构。

## 开发说明

### 后端API文档

所有API端点都以 `/api` 开头：

- `/api/auth` - 用户认证
- `/api/contacts` - 联系人管理
- `/api/cards` - 贺卡管理
- `/api/templates` - 模板管理
- `/api/schedules` - 定时任务
- `/api/subscriptions` - 订阅管理
- `/api/upload` - 文件上传
- `/api/send` - 发送贺卡
- `/api/reminders` - 提醒设置

### 前端路由

- `/` - 首页
- `/login` - 登录
- `/register` - 注册
- `/templates` - 模板浏览（无需登录）
- `/editor` - 贺卡编辑器（无需登录，保存时提示登录）
- `/contacts` - 联系人管理（需要登录）
- `/cards` - 我的贺卡（需要登录）
- `/schedules` - 定时任务（需要登录）
- `/profile` - 个人资料（需要登录）

## 注意事项

1. **免费试用**: 新用户注册后自动获得一年免费试用
2. **文件上传**: 上传的文件存储在 `backend/uploads` 目录
3. **定时任务**: 系统每分钟检查一次待发送的定时任务
4. **提醒功能**: 系统每天早上8点检查并发送提醒

## 故障排除

### 后端无法启动

- 检查 Node.js 版本是否 >= 18
- 检查 `.env` 文件是否存在
- 检查端口 3000 是否被占用

### 前端无法启动

- 检查 Node.js 版本是否 >= 18
- 检查端口 5173 是否被占用
- 清除 `node_modules` 重新安装

### 数据库错误

- 删除 `backend/database.db` 文件重新创建
- 检查文件权限

### 文件上传失败

- 检查 `backend/uploads` 目录是否存在
- 检查文件大小是否超过限制（默认10MB）

## 下一步开发建议

1. **支付集成**: 集成支付宝、微信支付等支付系统
2. **图片编辑**: 集成图片编辑库（如fabric.js）实现在线编辑
3. **视频编辑**: 集成视频编辑功能
4. **模板市场**: 创建更多精美的贺卡模板
5. **数据分析**: 添加发送统计和分析功能
6. **移动端**: 开发移动端应用

