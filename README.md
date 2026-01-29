# Greeto - 电子贺卡应用

一个功能完整的电子贺卡Web应用，支持在节假日、生日、结婚纪念日等特殊日子给朋友们发送电子贺卡。

## 功能特性

### 基础功能
- ✅ 用户管理：注册、登录、个人资料管理
- ✅ 联系人管理：添加、编辑联系人，记录生日、结婚纪念日等特殊日期
- ✅ 贺卡模板：提供多种风格的模板，支持不同场合
- ✅ 发送系统：通过微信、短信、邮件发送电子贺卡（图片或短视频形式）
- ✅ 提醒系统：在微信、短信、邮件中提醒用户今天的特殊日期
- ✅ 个人节日管理：只提醒用户设置的个人特殊日期，不提醒普通节日
- ✅ 定时发送：提前制定贺卡，设置发送时间，系统自动发送

### 高级功能
- ✅ 贺卡定制：图片贺卡和短视频贺卡，支持上传、编辑、添加效果
- ✅ 批量发送：一次发送给多个联系人
- ✅ 发送历史：查看已发送的贺卡记录
- ✅ 定时任务管理：查看和管理待发送的定时贺卡
- ✅ 数据导入/导出：支持从CSV文件导入联系人
- ✅ 主题切换：支持深色模式、多种主题

### 特殊特性
- ✅ 无需登录即可浏览贺卡定制功能
- ✅ 免费试用一年，之后付费使用
- ✅ 支持图片和短视频两种贺卡格式

## 技术栈

### 后端
- Node.js + Express + TypeScript
- SQLite/PostgreSQL（数据库）
- JWT（身份认证）
- node-cron（定时任务）
- Multer（文件上传）

### 前端
- React + TypeScript + Vite
- Tailwind CSS（样式）
- React Router（路由）
- Zustand（状态管理）
- React Query（数据获取）

## 项目结构

```
Greeto/
├── backend/          # 后端服务
│   ├── src/
│   │   ├── routes/   # API路由
│   │   ├── models/   # 数据模型
│   │   ├── services/ # 业务逻辑
│   │   ├── middleware/ # 中间件
│   │   └── utils/    # 工具函数
│   └── package.json
├── frontend/         # 前端应用
│   ├── src/
│   │   ├── components/ # React组件
│   │   ├── pages/      # 页面
│   │   ├── hooks/      # 自定义Hooks
│   │   ├── store/      # 状态管理
│   │   └── utils/      # 工具函数
│   └── package.json
└── README.md
```

## 快速开始

### 1. 安装依赖

```bash
# 安装后端依赖
cd backend
npm install

# 安装前端依赖
cd ../frontend
npm install
```

### 2. 配置环境变量

在 `backend` 目录下创建 `.env` 文件（参考 `backend/.env.example`）：

```env
PORT=3000
JWT_SECRET=your-secret-key-change-in-production
DATABASE_URL=./database.db
FRONTEND_URL=http://localhost:5173
```

**注意**: 邮件、短信、微信配置是可选的，如果不配置这些服务，相关功能将使用模拟模式。

### 3. 运行项目

#### Windows:
```bash
# 双击运行 start.bat 或在命令行执行
start.bat
```

#### Linux/Mac:
```bash
chmod +x start.sh
./start.sh
```

#### 手动启动:
```bash
# 终端1：启动后端
cd backend
npm run dev

# 终端2：启动前端
cd frontend
npm run dev
```

访问 http://localhost:5173 查看应用。

详细设置说明请查看 [SETUP.md](./SETUP.md)

## 开发计划

- [x] 项目基础结构
- [ ] 用户认证系统
- [ ] 联系人管理
- [ ] 贺卡模板系统
- [ ] 贺卡编辑器
- [ ] 发送系统集成
- [ ] 定时任务系统
- [ ] 付费订阅系统

## 许可证

MIT

