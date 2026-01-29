import express from 'express';
import { getDatabase } from '../database/init';
import { authMiddleware } from '../utils/auth';
import { checkSubscriptionStatus } from '../utils/subscription';

const router = express.Router();

router.use(authMiddleware);

// 获取订阅状态
router.get('/status', async (req: any, res) => {
  try {
    const status = checkSubscriptionStatus(req.user.userId);
    res.json({ subscription: status });
  } catch (error: any) {
    console.error('Get subscription status error:', error);
    res.status(500).json({ error: '获取订阅状态失败' });
  }
});

// 更新订阅（付费）
router.post('/upgrade', async (req: any, res) => {
  try {
    const { planType, durationMonths } = req.body;

    if (!planType || !durationMonths) {
      return res.status(400).json({ error: '计划类型和时长不能为空' });
    }

    if (planType !== 'paid') {
      return res.status(400).json({ error: '无效的计划类型' });
    }

    // 这里应该集成支付系统（如支付宝、微信支付等）
    // 目前只是模拟支付成功
    const db = getDatabase();
    const startDate = new Date();
    const endDate = new Date();
    endDate.setMonth(endDate.getMonth() + durationMonths);

    // 关闭旧的订阅
    db.prepare(`
      UPDATE subscriptions
      SET is_active = 0
      WHERE user_id = ? AND is_active = 1
    `).run(req.user.userId);

    // 创建新订阅
    db.prepare(`
      INSERT INTO subscriptions (user_id, plan_type, start_date, end_date, is_active)
      VALUES (?, ?, ?, ?, 1)
    `).run(req.user.userId, planType, startDate.toISOString(), endDate.toISOString());

    const status = checkSubscriptionStatus(req.user.userId);

    res.json({
      message: '订阅成功',
      subscription: status
    });
  } catch (error: any) {
    console.error('Upgrade subscription error:', error);
    res.status(500).json({ error: '订阅失败' });
  }
});

export default router;

