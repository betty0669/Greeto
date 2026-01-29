import express from 'express';
import { getDatabase } from '../database/init';
import { authMiddleware } from '../utils/auth';
import { requireActiveSubscription } from '../utils/subscription';

const router = express.Router();

router.use(authMiddleware);

// 获取所有定时任务
router.get('/', async (req: any, res) => {
  try {
    if (!requireActiveSubscription(req.user.userId)) {
      return res.status(403).json({ error: '订阅已过期，请续费后使用' });
    }

    const db = getDatabase();
    const tasks = db.prepare(`
      SELECT st.*, 
             c.title as cardTitle, 
             c.type as cardType, 
             c.thumbnail_url as thumbnailUrl,
             ct.name as contactName,
             st.send_method as sendMethod,
             st.scheduled_time as scheduledTime,
             st.recipient_email as recipientEmail,
             st.recipient_phone as recipientPhone,
             st.recipient_wechat as recipientWechat,
             st.contact_id as contactId,
             st.card_id as cardId
      FROM scheduled_tasks st
      LEFT JOIN cards c ON st.card_id = c.id
      LEFT JOIN contacts ct ON st.contact_id = ct.id
      WHERE st.user_id = ?
      ORDER BY st.scheduled_time ASC
    `).all(req.user.userId);

    res.json({ tasks });
  } catch (error: any) {
    console.error('Get schedules error:', error);
    res.status(500).json({ error: '获取定时任务失败' });
  }
});

// 批量创建定时任务
router.post('/batch', async (req: any, res) => {
  try {
    if (!requireActiveSubscription(req.user.userId)) {
      return res.status(403).json({ error: '订阅已过期，请续费后使用' });
    }

    const { tasks, reminder } = req.body;

    if (!Array.isArray(tasks) || tasks.length === 0) {
      return res.status(400).json({ error: '请提供要创建的定时任务列表' });
    }

    const db = getDatabase();
    const createdTasks = [];

    for (const task of tasks) {
      const { cardId, contactId, recipientEmail, recipientPhone, recipientWechat, sendMethod, scheduledTime } = task;

      if (!cardId || !sendMethod || !scheduledTime) {
        continue;
      }

      if (!contactId && !recipientEmail && !recipientPhone && !recipientWechat) {
        continue;
      }

      if (!['email', 'sms', 'wechat'].includes(sendMethod)) {
        continue;
      }

      const scheduledDate = new Date(scheduledTime);
      if (scheduledDate <= new Date()) {
        continue;
      }

      const card = db.prepare(`
        SELECT id FROM cards WHERE id = ? AND user_id = ?
      `).get(cardId, req.user.userId);

      if (!card) {
        continue;
      }

      if (contactId) {
        const contact = db.prepare(`
          SELECT id FROM contacts WHERE id = ? AND user_id = ?
        `).get(contactId, req.user.userId);

        if (!contact) {
          continue;
        }
      }

      const result = db.prepare(`
        INSERT INTO scheduled_tasks (user_id, card_id, contact_id, recipient_email, recipient_phone, recipient_wechat, send_method, scheduled_time, reminder_phone)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        req.user.userId,
        cardId,
        contactId || null,
        recipientEmail || null,
        recipientPhone || null,
        recipientWechat || null,
        sendMethod,
        scheduledDate.toISOString(),
        reminder?.phone || null
      );

      createdTasks.push(result.lastInsertRowid);
    }

    res.json({
      message: `成功创建 ${createdTasks.length} 个定时任务`,
      count: createdTasks.length
    });
  } catch (error: any) {
    console.error('Batch create schedule error:', error);
    res.status(500).json({ error: '批量创建定时任务失败' });
  }
});

// 创建定时任务
router.post('/', async (req: any, res) => {
  try {
    if (!requireActiveSubscription(req.user.userId)) {
      return res.status(403).json({ error: '订阅已过期，请续费后使用' });
    }

    const { cardId, contactId, recipientEmail, recipientPhone, recipientWechat, sendMethod, scheduledTime } = req.body;

    if (!cardId || !sendMethod || !scheduledTime) {
      return res.status(400).json({ error: '贺卡ID、发送方式和定时时间不能为空' });
    }

    if (!contactId && !recipientEmail && !recipientPhone && !recipientWechat) {
      return res.status(400).json({ error: '必须指定联系人ID或收件人信息' });
    }

    if (!['email', 'sms', 'wechat'].includes(sendMethod)) {
      return res.status(400).json({ error: '发送方式必须是email、sms或wechat' });
    }

    const scheduledDate = new Date(scheduledTime);
    if (scheduledDate <= new Date()) {
      return res.status(400).json({ error: '定时时间必须晚于当前时间' });
    }

    const db = getDatabase();

    // 验证贺卡属于当前用户
    const card = db.prepare(`
      SELECT id FROM cards WHERE id = ? AND user_id = ?
    `).get(cardId, req.user.userId);

    if (!card) {
      return res.status(404).json({ error: '贺卡不存在' });
    }

    // 如果指定了联系人ID，验证联系人属于当前用户
    if (contactId) {
      const contact = db.prepare(`
        SELECT id FROM contacts WHERE id = ? AND user_id = ?
      `).get(contactId, req.user.userId);

      if (!contact) {
        return res.status(404).json({ error: '联系人不存在' });
      }
    }

    const result = db.prepare(`
      INSERT INTO scheduled_tasks (user_id, card_id, contact_id, recipient_email, recipient_phone, recipient_wechat, send_method, scheduled_time)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      req.user.userId,
      cardId,
      contactId || null,
      recipientEmail || null,
      recipientPhone || null,
      recipientWechat || null,
      sendMethod,
      scheduledDate.toISOString()
    );

    const task = db.prepare(`
      SELECT st.*, c.title as card_title, c.type as card_type,
             ct.name as contact_name
      FROM scheduled_tasks st
      LEFT JOIN cards c ON st.card_id = c.id
      LEFT JOIN contacts ct ON st.contact_id = ct.id
      WHERE st.id = ?
    `).get(result.lastInsertRowid) as any;

    res.status(201).json({ task });
  } catch (error: any) {
    console.error('Create schedule error:', error);
    res.status(500).json({ error: '创建定时任务失败' });
  }
});

// 更新定时任务
router.put('/:id', async (req: any, res) => {
  try {
    if (!requireActiveSubscription(req.user.userId)) {
      return res.status(403).json({ error: '订阅已过期，请续费后使用' });
    }

    const { scheduledTime, sendMethod } = req.body;

    const db = getDatabase();
    const existing = db.prepare(`
      SELECT id FROM scheduled_tasks WHERE id = ? AND user_id = ? AND status = 'pending'
    `).get(req.params.id, req.user.userId);

    if (!existing) {
      return res.status(404).json({ error: '定时任务不存在或已执行' });
    }

    if (scheduledTime) {
      const scheduledDate = new Date(scheduledTime);
      if (scheduledDate <= new Date()) {
        return res.status(400).json({ error: '定时时间必须晚于当前时间' });
      }

      db.prepare(`
        UPDATE scheduled_tasks
        SET scheduled_time = ?
        WHERE id = ? AND user_id = ?
      `).run(scheduledDate.toISOString(), req.params.id, req.user.userId);
    }

    if (sendMethod) {
      db.prepare(`
        UPDATE scheduled_tasks
        SET send_method = ?
        WHERE id = ? AND user_id = ?
      `).run(sendMethod, req.params.id, req.user.userId);
    }

    const task = db.prepare(`
      SELECT st.*, c.title as card_title, c.type as card_type,
             ct.name as contact_name
      FROM scheduled_tasks st
      LEFT JOIN cards c ON st.card_id = c.id
      LEFT JOIN contacts ct ON st.contact_id = ct.id
      WHERE st.id = ?
    `).get(req.params.id) as any;

    res.json({ task });
  } catch (error: any) {
    console.error('Update schedule error:', error);
    res.status(500).json({ error: '更新定时任务失败' });
  }
});

// 删除定时任务
router.delete('/:id', async (req: any, res) => {
  try {
    if (!requireActiveSubscription(req.user.userId)) {
      return res.status(403).json({ error: '订阅已过期，请续费后使用' });
    }

    const db = getDatabase();
    const result = db.prepare(`
      DELETE FROM scheduled_tasks
      WHERE id = ? AND user_id = ? AND status = 'pending'
    `).run(req.params.id, req.user.userId);

    if (result.changes === 0) {
      return res.status(404).json({ error: '定时任务不存在或已执行' });
    }

    res.json({ message: '删除成功' });
  } catch (error: any) {
    console.error('Delete schedule error:', error);
    res.status(500).json({ error: '删除定时任务失败' });
  }
});

export default router;

