import express from 'express';
import { getDatabase } from '../database/init';
import { authMiddleware } from '../utils/auth';
import { requireActiveSubscription } from '../utils/subscription';

const router = express.Router();

router.use(authMiddleware);

// 获取提醒设置
router.get('/settings', async (req: any, res) => {
  try {
    if (!requireActiveSubscription(req.user.userId)) {
      return res.status(403).json({ error: '订阅已过期，请续费后使用' });
    }

    const db = getDatabase();
    const settings = db.prepare(`
      SELECT reminder_method, reminder_type, is_enabled, advance_days
      FROM reminder_settings
      WHERE user_id = ?
    `).all(req.user.userId);

    res.json({ settings });
  } catch (error: any) {
    console.error('Get reminder settings error:', error);
    res.status(500).json({ error: '获取提醒设置失败' });
  }
});

// 更新提醒设置
router.post('/settings', async (req: any, res) => {
  try {
    if (!requireActiveSubscription(req.user.userId)) {
      return res.status(403).json({ error: '订阅已过期，请续费后使用' });
    }

    const { reminderMethod, reminderType, isEnabled, advanceDays } = req.body;

    if (!reminderMethod || !reminderType) {
      return res.status(400).json({ error: '提醒方式和类型不能为空' });
    }

    if (!['email', 'sms', 'wechat'].includes(reminderMethod)) {
      return res.status(400).json({ error: '提醒方式必须是email、sms或wechat' });
    }

    if (!['birthday', 'wedding_anniversary', 'custom'].includes(reminderType)) {
      return res.status(400).json({ error: '提醒类型无效' });
    }

    const db = getDatabase();
    
    // 检查是否已存在
    const existing = db.prepare(`
      SELECT id FROM reminder_settings
      WHERE user_id = ? AND reminder_method = ? AND reminder_type = ?
    `).get(req.user.userId, reminderMethod, reminderType);

    if (existing) {
      // 更新现有记录
      db.prepare(`
        UPDATE reminder_settings
        SET is_enabled = ?, advance_days = ?, updated_at = CURRENT_TIMESTAMP
        WHERE user_id = ? AND reminder_method = ? AND reminder_type = ?
      `).run(
        isEnabled ? 1 : 0,
        advanceDays || 0,
        req.user.userId,
        reminderMethod,
        reminderType
      );
    } else {
      // 插入新记录
      db.prepare(`
        INSERT INTO reminder_settings (user_id, reminder_method, reminder_type, is_enabled, advance_days)
        VALUES (?, ?, ?, ?, ?)
      `).run(
        req.user.userId,
        reminderMethod,
        reminderType,
        isEnabled ? 1 : 0,
        advanceDays || 0
      );
    }

    res.json({ message: '提醒设置更新成功' });
  } catch (error: any) {
    console.error('Update reminder settings error:', error);
    res.status(500).json({ error: '更新提醒设置失败' });
  }
});

export default router;

