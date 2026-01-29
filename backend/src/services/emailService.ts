import nodemailer from 'nodemailer';
import path from 'path';

const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST,
  port: parseInt(process.env.EMAIL_PORT || '587'),
  secure: process.env.EMAIL_SECURE === 'true',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

export async function sendEmail(recipientEmail: string, card: any): Promise<{ success: boolean; message?: string }> {
  try {
    const cardUrl = card.file_url 
      ? `${process.env.FRONTEND_URL || 'http://localhost:5173'}${card.file_url}`
      : null;

    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <title>${card.title}</title>
      </head>
      <body style="font-family: Arial, sans-serif; padding: 20px; background-color: #f5f5f5;">
        <div style="max-width: 600px; margin: 0 auto; background-color: white; padding: 30px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
          <h1 style="color: #333; text-align: center;">${card.title}</h1>
          ${cardUrl ? `
            ${card.type === 'image' 
              ? `<img src="${cardUrl}" alt="${card.title}" style="max-width: 100%; height: auto; border-radius: 8px; margin: 20px 0;" />`
              : `<video src="${cardUrl}" controls style="max-width: 100%; height: auto; border-radius: 8px; margin: 20px 0;"></video>`
            }
          ` : ''}
          <p style="color: #666; text-align: center; margin-top: 20px;">
            这是一封来自Greeto的电子贺卡
          </p>
        </div>
      </body>
      </html>
    `;

    await transporter.sendMail({
      from: process.env.EMAIL_FROM || process.env.EMAIL_USER,
      to: recipientEmail,
      subject: card.title,
      html: htmlContent,
      attachments: card.file_url ? [{
        path: path.join(__dirname, '../../', card.file_url.replace('/uploads/', 'uploads/'))
      }] : []
    });

    return { success: true, message: '邮件发送成功' };
  } catch (error: any) {
    console.error('Email send error:', error);
    return { success: false, message: error.message };
  }
}

