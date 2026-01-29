import cron from 'node-cron';
import { getDatabase } from '../database/init';
import { sendCard } from './sendService';
import { sendReminder } from './reminderService';
import { sendSMS } from './smsService';

export function initCronJobs() {
  // 每分钟检查一次定时任务
  cron.schedule('* * * * *', async () => {
    await processScheduledTasks();
  });

  // 每天早上8点检查提醒
  cron.schedule('0 8 * * *', async () => {
    await processReminders();
  });

  console.log('✅ Cron jobs initialized');
}

async function processScheduledTasks() {
  const db = getDatabase();
  const now = new Date().toISOString();

  // 获取到期的定时任务
  const tasks = db.prepare(`
    SELECT * FROM scheduled_tasks
    WHERE status = 'pending' AND scheduled_time <= ?
  `).all(now) as any[];

  for (const task of tasks) {
    try {
      // 更新状态为处理中
      db.prepare(`
        UPDATE scheduled_tasks SET status = 'processing' WHERE id = ?
      `).run(task.id);

      // 发送贺卡
      const result = await sendCard({
        cardId: task.card_id,
        contactId: task.contact_id || undefined,
        recipientEmail: task.recipient_email || undefined,
        recipientPhone: task.recipient_phone || undefined,
        recipientWechat: task.recipient_wechat || undefined,
        sendMethod: task.send_method as 'email' | 'sms' | 'wechat'
      }, task.user_id);

      // 如果设置了提醒手机号，发送短信提醒
      if (task.reminder_phone) {
        try {
          const card = db.prepare(`
            SELECT title FROM cards WHERE id = ?
          `).get(task.card_id) as any;

          const reminderMessage = `您的贺卡"${card?.title || '未命名'}"已成功发送给收件人。`;
          await sendSMS(task.reminder_phone, { title: reminderMessage, content_data: '{}' });
        } catch (reminderError: any) {
          console.error(`Error sending reminder for task ${task.id}:`, reminderError);
        }
      }

      // 更新状态
      db.prepare(`
        UPDATE scheduled_tasks 
        SET status = ?, updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `).run(result.success ? 'completed' : 'failed', task.id);
    } catch (error: any) {
      console.error(`Error processing scheduled task ${task.id}:`, error);
      db.prepare(`
        UPDATE scheduled_tasks 
        SET status = 'failed', updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `).run(task.id);
    }
  }
}

async function processReminders() {
  const db = getDatabase();
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // 获取所有用户的提醒设置
  const users = db.prepare(`
    SELECT DISTINCT user_id FROM reminder_settings WHERE is_enabled = 1
  `).all() as any[];

  for (const user of users) {
    try {
      await sendReminder(user.user_id, today);
    } catch (error: any) {
      console.error(`Error sending reminder to user ${user.user_id}:`, error);
    }
  }
}

