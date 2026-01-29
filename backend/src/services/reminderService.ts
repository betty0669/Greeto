import { getDatabase } from '../database/init';
import { sendEmail } from './emailService';
import { sendSMS } from './smsService';
import { sendWeChat } from './wechatService';

export async function sendReminder(userId: number, date: Date) {
  const db = getDatabase();

  // 获取用户的提醒设置
  const reminderSettings = db.prepare(`
    SELECT reminder_method, reminder_type, advance_days
    FROM reminder_settings
    WHERE user_id = ? AND is_enabled = 1
  `).all(userId) as any[];

  if (reminderSettings.length === 0) {
    return;
  }

  // 获取用户的联系人
  const contacts = db.prepare(`
    SELECT id, name, email, phone, wechat_id, birthday, wedding_anniversary, custom_dates
    FROM contacts
    WHERE user_id = ?
  `).all(userId) as any[];

  const todayEvents: any[] = [];

  contacts.forEach(contact => {
    // 检查生日
    if (contact.birthday) {
      const birthday = new Date(contact.birthday);
      const thisYearBirthday = new Date(date.getFullYear(), birthday.getMonth(), birthday.getDate());
      
      if (thisYearBirthday.getTime() === date.getTime()) {
        todayEvents.push({
          contactId: contact.id,
          contactName: contact.name,
          type: 'birthday',
          date: contact.birthday
        });
      }
    }

    // 检查结婚纪念日
    if (contact.wedding_anniversary) {
      const anniversary = new Date(contact.wedding_anniversary);
      const thisYearAnniversary = new Date(date.getFullYear(), anniversary.getMonth(), anniversary.getDate());
      
      if (thisYearAnniversary.getTime() === date.getTime()) {
        todayEvents.push({
          contactId: contact.id,
          contactName: contact.name,
          type: 'wedding_anniversary',
          date: contact.wedding_anniversary
        });
      }
    }

    // 检查自定义日期
    if (contact.custom_dates) {
      try {
        const customDates = JSON.parse(contact.custom_dates);
        if (Array.isArray(customDates)) {
          customDates.forEach((customDate: any) => {
            if (customDate.date) {
              const customDateObj = new Date(customDate.date);
              const thisYearCustomDate = new Date(date.getFullYear(), customDateObj.getMonth(), customDateObj.getDate());
              
              if (thisYearCustomDate.getTime() === date.getTime()) {
                todayEvents.push({
                  contactId: contact.id,
                  contactName: contact.name,
                  type: 'custom',
                  name: customDate.name,
                  date: customDate.date
                });
              }
            }
          });
        }
      } catch (e) {
        // 忽略解析错误
      }
    }
  });

  if (todayEvents.length === 0) {
    return;
  }

  // 获取用户信息
  const user = db.prepare(`
    SELECT email, phone, wechat_id FROM users WHERE id = ?
  `).get(userId) as any;

  if (!user) {
    return;
  }

  // 构建提醒消息
  const eventMessages = todayEvents.map(event => {
    let typeText = '';
    switch (event.type) {
      case 'birthday':
        typeText = '生日';
        break;
      case 'wedding_anniversary':
        typeText = '结婚纪念日';
        break;
      case 'custom':
        typeText = event.name || '特殊日期';
        break;
    }
    return `${event.contactName}的${typeText}`;
  });

  const reminderMessage = `今天是：${eventMessages.join('、')}`;

  // 根据设置发送提醒
  for (const setting of reminderSettings) {
    try {
      switch (setting.reminder_method) {
        case 'email':
          if (user.email) {
            await sendReminderEmail(user.email, reminderMessage, todayEvents);
          }
          break;

        case 'sms':
          if (user.phone) {
            await sendReminderSMS(user.phone, reminderMessage);
          }
          break;

        case 'wechat':
          if (user.wechat_id) {
            await sendReminderWeChat(user.wechat_id, reminderMessage);
          }
          break;
      }
    } catch (error: any) {
      console.error(`Error sending ${setting.reminder_method} reminder:`, error);
    }
  }
}

async function sendReminderEmail(email: string, message: string, events: any[]) {
  // 这里应该调用邮件服务发送提醒
  console.log(`[提醒邮件] 发送给 ${email}: ${message}`);
}

async function sendReminderSMS(phone: string, message: string) {
  // 这里应该调用短信服务发送提醒
  console.log(`[提醒短信] 发送给 ${phone}: ${message}`);
}

async function sendReminderWeChat(wechatId: string, message: string) {
  // 这里应该调用微信服务发送提醒
  console.log(`[提醒微信] 发送给 ${wechatId}: ${message}`);
}

