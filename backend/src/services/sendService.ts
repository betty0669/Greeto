import { getDatabase } from '../database/init';
import { sendEmail } from './emailService';
import { sendSMS } from './smsService';
import { sendWeChat } from './wechatService';

export interface SendCardParams {
  cardId: number;
  recipientEmail?: string;
  recipientPhone?: string;
  recipientWechat?: string;
  sendMethod: 'email' | 'sms' | 'wechat';
  contactId?: number;
}

export async function sendCard(params: SendCardParams, userId: number): Promise<{ success: boolean; message?: string }> {
  const db = getDatabase();

  // 获取贺卡信息
  const card = db.prepare(`
    SELECT * FROM cards WHERE id = ? AND user_id = ?
  `).get(params.cardId, userId) as any;

  if (!card) {
    throw new Error('贺卡不存在');
  }

  // 获取收件人信息
  let recipientEmail = params.recipientEmail;
  let recipientPhone = params.recipientPhone;
  let recipientWechat = params.recipientWechat;

  if (params.contactId) {
    const contact = db.prepare(`
      SELECT email, phone, wechat_id FROM contacts WHERE id = ? AND user_id = ?
    `).get(params.contactId, userId) as any;

    if (contact) {
      recipientEmail = recipientEmail || contact.email;
      recipientPhone = recipientPhone || contact.phone;
      recipientWechat = recipientWechat || contact.wechat_id;
    }
  }

  // 创建发送记录
  const recordId = db.prepare(`
    INSERT INTO send_records (user_id, card_id, contact_id, recipient_email, recipient_phone, recipient_wechat, send_method, send_status)
    VALUES (?, ?, ?, ?, ?, ?, ?, 'sending')
  `).run(
    userId,
    params.cardId,
    params.contactId || null,
    recipientEmail || null,
    recipientPhone || null,
    recipientWechat || null,
    params.sendMethod
  ).lastInsertRowid as number;

  try {
    let result;

    switch (params.sendMethod) {
      case 'email':
        if (!recipientEmail) {
          throw new Error('收件人邮箱不能为空');
        }
        result = await sendEmail(recipientEmail, card);
        break;

      case 'sms':
        if (!recipientPhone) {
          throw new Error('收件人手机号不能为空');
        }
        result = await sendSMS(recipientPhone, card);
        break;

      case 'wechat':
        if (!recipientWechat) {
          throw new Error('收件人微信ID不能为空');
        }
        result = await sendWeChat(recipientWechat, card);
        break;

      default:
        throw new Error('不支持的发送方式');
    }

    // 更新发送记录
    db.prepare(`
      UPDATE send_records
      SET send_status = 'sent', sent_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(recordId);

    return { success: true, message: '发送成功' };
  } catch (error: any) {
    // 更新发送记录为失败
    db.prepare(`
      UPDATE send_records
      SET send_status = 'failed', error_message = ?
      WHERE id = ?
    `).run(error.message, recordId);

    return { success: false, message: error.message };
  }
}

export async function sendCardBatch(params: SendCardParams[], userId: number): Promise<{ success: number; failed: number; results: any[] }> {
  const results = [];
  let success = 0;
  let failed = 0;

  for (const param of params) {
    const result = await sendCard(param, userId);
    results.push(result);
    if (result.success) {
      success++;
    } else {
      failed++;
    }
  }

  return { success, failed, results };
}

