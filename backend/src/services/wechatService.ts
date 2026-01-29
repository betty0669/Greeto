import axios from 'axios';

// 微信发送服务（需要申请微信开放平台账号）
export async function sendWeChat(recipientWechat: string, card: any): Promise<{ success: boolean; message?: string }> {
  try {
    // 这里应该调用微信API发送模板消息或客服消息
    // 实际实现需要：
    // 1. 获取access_token
    // 2. 调用微信API发送消息

    const cardUrl = card.file_url 
      ? `${process.env.FRONTEND_URL || 'http://localhost:5173'}${card.file_url}`
      : '';

    // 模拟微信发送
    console.log(`[微信模拟] 发送给 ${recipientWechat}: ${card.title} - ${cardUrl}`);

    // 实际实现示例：
    /*
    const accessToken = await getWeChatAccessToken();
    const response = await axios.post(
      `https://api.weixin.qq.com/cgi-bin/message/template/send?access_token=${accessToken}`,
      {
        touser: recipientWechat,
        template_id: process.env.WECHAT_TEMPLATE_ID,
        url: cardUrl,
        data: {
          title: { value: card.title },
          content: { value: '您收到一张电子贺卡' }
        }
      }
    );
    */

    return { success: true, message: '微信消息发送成功' };
  } catch (error: any) {
    console.error('WeChat send error:', error);
    return { success: false, message: error.message };
  }
}

async function getWeChatAccessToken(): Promise<string> {
  // 获取微信access_token
  const response = await axios.get('https://api.weixin.qq.com/cgi-bin/token', {
    params: {
      grant_type: 'client_credential',
      appid: process.env.WECHAT_APP_ID,
      secret: process.env.WECHAT_APP_SECRET
    }
  });

  return response.data.access_token;
}

