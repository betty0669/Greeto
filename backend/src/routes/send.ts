import express from 'express';
import { getDatabase } from '../database/init';
import { authMiddleware } from '../utils/auth';
import { requireActiveSubscription } from '../utils/subscription';
import { sendCard, sendCardBatch } from '../services/sendService';

const router = express.Router();

router.use(authMiddleware);

// 发送单张贺卡
router.post('/', async (req: any, res) => {
  try {
    if (!requireActiveSubscription(req.user.userId)) {
      return res.status(403).json({ error: '订阅已过期，请续费后使用' });
    }

    const { cardId, contactId, recipientEmail, recipientPhone, recipientWechat, sendMethod } = req.body;

    if (!cardId || !sendMethod) {
      return res.status(400).json({ error: '贺卡ID和发送方式不能为空' });
    }

    if (!['email', 'sms', 'wechat'].includes(sendMethod)) {
      return res.status(400).json({ error: '发送方式必须是email、sms或wechat' });
    }

    const result = await sendCard({
      cardId,
      contactId,
      recipientEmail,
      recipientPhone,
      recipientWechat,
      sendMethod
    }, req.user.userId);

    if (result.success) {
      res.json({ message: '发送成功', ...result });
    } else {
      res.status(500).json({ error: result.message || '发送失败' });
    }
  } catch (error: any) {
    console.error('Send card error:', error);
    res.status(500).json({ error: error.message || '发送失败' });
  }
});

// 批量发送贺卡
router.post('/batch', async (req: any, res) => {
  try {
    if (!requireActiveSubscription(req.user.userId)) {
      return res.status(403).json({ error: '订阅已过期，请续费后使用' });
    }

    const { cards } = req.body;

    if (!Array.isArray(cards) || cards.length === 0) {
      return res.status(400).json({ error: '请提供要发送的贺卡列表' });
    }

    const result = await sendCardBatch(cards, req.user.userId);

    res.json({
      message: `成功发送 ${result.success} 张，失败 ${result.failed} 张`,
      ...result
    });
  } catch (error: any) {
    console.error('Batch send error:', error);
    res.status(500).json({ error: error.message || '批量发送失败' });
  }
});

// 获取发送历史
router.get('/history', async (req: any, res) => {
  try {
    if (!requireActiveSubscription(req.user.userId)) {
      return res.status(403).json({ error: '订阅已过期，请续费后使用' });
    }

    const db = getDatabase();
    const records = db.prepare(`
      SELECT sr.*, c.title as card_title, c.type as card_type,
             ct.name as contact_name
      FROM send_records sr
      LEFT JOIN cards c ON sr.card_id = c.id
      LEFT JOIN contacts ct ON sr.contact_id = ct.id
      WHERE sr.user_id = ?
      ORDER BY sr.created_at DESC
      LIMIT 100
    `).all(req.user.userId);

    res.json({ records });
  } catch (error: any) {
    console.error('Get send history error:', error);
    res.status(500).json({ error: '获取发送历史失败' });
  }
});

export default router;

