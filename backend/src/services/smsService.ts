import axios from 'axios';

// 这里使用模拟的短信服务，实际应该集成阿里云、腾讯云等短信服务
export async function sendSMS(recipientPhone: string, card: any): Promise<{ success: boolean; message?: string }> {
  try {
    // 模拟短信发送
    // 实际应该调用真实的短信API
    const cardUrl = card.file_url 
      ? `${process.env.FRONTEND_URL || 'http://localhost:5173'}${card.file_url}`
      : '';

    const message = `【Greeto】您收到一张电子贺卡：${card.title}，查看链接：${cardUrl}`;

    // 这里应该调用真实的短信API
    // 示例：阿里云短信服务
    /*
    const response = await axios.post('https://dysmsapi.aliyuncs.com/', {
      PhoneNumbers: recipientPhone,
      SignName: process.env.SMS_SIGN_NAME,
      TemplateCode: process.env.SMS_TEMPLATE_CODE,
      TemplateParam: JSON.stringify({
        title: card.title,
        url: cardUrl
      })
    });
    */

    console.log(`[SMS模拟] 发送给 ${recipientPhone}: ${message}`);

    return { success: true, message: '短信发送成功' };
  } catch (error: any) {
    console.error('SMS send error:', error);
    return { success: false, message: error.message };
  }
}

