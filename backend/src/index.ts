import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { initDatabase } from './database/init';
import { initCronJobs } from './services/cronService';
import authRoutes from './routes/auth';
import contactRoutes from './routes/contacts';
import cardRoutes from './routes/cards';
import templateRoutes from './routes/templates';
import scheduleRoutes from './routes/schedules';
import subscriptionRoutes from './routes/subscriptions';
import uploadRoutes from './routes/upload';
import sendRoutes from './routes/send';
import reminderRoutes from './routes/reminders';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// 中间件
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 静态文件服务（用于上传的贺卡文件）
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// 初始化数据库
initDatabase();

// 初始化定时任务
initCronJobs();

// 路由
app.use('/api/auth', authRoutes);
app.use('/api/contacts', contactRoutes);
app.use('/api/cards', cardRoutes);
app.use('/api/templates', templateRoutes);
app.use('/api/schedules', scheduleRoutes);
app.use('/api/subscriptions', subscriptionRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/send', sendRoutes);
app.use('/api/reminders', reminderRoutes);

// 健康检查
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// 错误处理中间件
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Error:', err);
  res.status(err.status || 500).json({
    error: err.message || 'Internal server error',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
});

app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});

