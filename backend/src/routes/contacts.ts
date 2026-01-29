import express from 'express';
import { getDatabase } from '../database/init';
import { authMiddleware } from '../utils/auth';
import { requireActiveSubscription } from '../utils/subscription';

const router = express.Router();

// 所有路由都需要认证
router.use(authMiddleware);

// 批量导入联系人
router.post('/import', async (req: any, res) => {
  try {
    if (!requireActiveSubscription(req.user.userId)) {
      return res.status(403).json({ error: '订阅已过期，请续费后使用' });
    }

    const { contacts } = req.body;

    if (!Array.isArray(contacts) || contacts.length === 0) {
      return res.status(400).json({ error: '请提供联系人列表' });
    }

    const db = getDatabase();
    const importedContacts: any[] = [];
    const failedContacts: any[] = [];

    for (const contactData of contacts) {
      try {
        const { name, email, phone, wechatId } = contactData;

        if (!name || typeof name !== 'string' || name.trim() === '') {
          failedContacts.push({ ...contactData, error: '姓名不能为空' });
          continue;
        }

        if (!email && !phone && !wechatId) {
          failedContacts.push({ ...contactData, error: '邮箱、手机号、微信ID三者必须填一个' });
          continue;
        }

        const result = db.prepare(`
          INSERT INTO contacts (user_id, name, email, phone, wechat_id)
          VALUES (?, ?, ?, ?, ?)
        `).run(
          req.user.userId,
          name.trim(),
          email?.trim() || null,
          phone?.trim() || null,
          wechatId?.trim() || null
        );

        const contact = db.prepare(`
          SELECT
            id,
            name,
            email,
            phone,
            wechat_id AS wechatId,
            created_at AS createdAt,
            updated_at AS updatedAt
          FROM contacts
          WHERE id = ?
        `).get(result.lastInsertRowid) as any;

        importedContacts.push(contact);
      } catch (error: any) {
        failedContacts.push({ ...contactData, error: error.message || '导入失败' });
      }
    }

    res.json({
      message: `成功导入 ${importedContacts.length} 个联系人，失败 ${failedContacts.length} 个`,
      imported: importedContacts.length,
      failed: failedContacts.length,
      failedContacts
    });
  } catch (error: any) {
    console.error('Import contacts error:', error);
    res.status(500).json({ error: '批量导入联系人失败' });
  }
});

// 获取所有联系人
router.get('/', async (req: any, res) => {
  try {
    if (!requireActiveSubscription(req.user.userId)) {
      return res.status(403).json({ error: '订阅已过期，请续费后使用' });
    }

    const db = getDatabase();
    const contacts = db.prepare(`
      SELECT
        id,
        name,
        email,
        phone,
        wechat_id AS wechatId,
        created_at AS createdAt,
        updated_at AS updatedAt
      FROM contacts
      WHERE user_id = ?
      ORDER BY created_at DESC
    `).all(req.user.userId);

    res.json({ contacts });
  } catch (error: any) {
    console.error('Get contacts error:', error);
    res.status(500).json({ error: '获取联系人列表失败' });
  }
});

// 获取单个联系人
router.get('/:id(\\d+)', async (req: any, res) => {
  try {
    if (!requireActiveSubscription(req.user.userId)) {
      return res.status(403).json({ error: '订阅已过期，请续费后使用' });
    }

    const db = getDatabase();
    const contact = db.prepare(`
      SELECT
        id,
        name,
        email,
        phone,
        wechat_id AS wechatId,
        created_at AS createdAt,
        updated_at AS updatedAt
      FROM contacts
      WHERE id = ? AND user_id = ?
    `).get(req.params.id, req.user.userId) as any;

    if (!contact) {
      return res.status(404).json({ error: '联系人不存在' });
    }

    res.json({ contact });
  } catch (error: any) {
    console.error('Get contact error:', error);
    res.status(500).json({ error: '获取联系人失败' });
  }
});

// 创建联系人
router.post('/', async (req: any, res) => {
  try {
    if (!requireActiveSubscription(req.user.userId)) {
      return res.status(403).json({ error: '订阅已过期，请续费后使用' });
    }

    const { name, email, phone, wechatId } = req.body;

    if (!name) {
      return res.status(400).json({ error: '联系人姓名不能为空' });
    }

    if (!email && !phone && !wechatId) {
      return res.status(400).json({ error: '邮箱、手机号、微信ID三者必须填一个' });
    }

    const db = getDatabase();
    const result = db.prepare(`
      INSERT INTO contacts (user_id, name, email, phone, wechat_id)
      VALUES (?, ?, ?, ?, ?)
    `).run(
      req.user.userId,
      name,
      email || null,
      phone || null,
      wechatId || null
    );

    const contact = db.prepare(`
      SELECT
        id,
        name,
        email,
        phone,
        wechat_id AS wechatId,
        created_at AS createdAt,
        updated_at AS updatedAt
      FROM contacts
      WHERE id = ?
    `).get(result.lastInsertRowid) as any;

    res.status(201).json({ contact });
  } catch (error: any) {
    console.error('Create contact error:', error);
    res.status(500).json({ error: '创建联系人失败' });
  }
});

// 更新联系人
router.put('/:id(\\d+)', async (req: any, res) => {
  try {
    if (!requireActiveSubscription(req.user.userId)) {
      return res.status(403).json({ error: '订阅已过期，请续费后使用' });
    }

    const { name, email, phone, wechatId } = req.body;

    const db = getDatabase();
    const existing = db.prepare(`
      SELECT id FROM contacts WHERE id = ? AND user_id = ?
    `).get(req.params.id, req.user.userId);

    if (!existing) {
      return res.status(404).json({ error: '联系人不存在' });
    }

    db.prepare(`
      UPDATE contacts
      SET name = COALESCE(?, name),
          email = ?,
          phone = ?,
          wechat_id = ?,
          updated_at = CURRENT_TIMESTAMP
      WHERE id = ? AND user_id = ?
    `).run(
      name,
      email,
      phone,
      wechatId,
      req.params.id,
      req.user.userId
    );

    const contact = db.prepare(`
      SELECT
        id,
        name,
        email,
        phone,
        wechat_id AS wechatId,
        created_at AS createdAt,
        updated_at AS updatedAt
      FROM contacts
      WHERE id = ?
    `).get(req.params.id) as any;

    res.json({ contact });
  } catch (error: any) {
    console.error('Update contact error:', error);
    res.status(500).json({ error: '更新联系人失败' });
  }
});

// 删除联系人
router.delete('/:id(\\d+)', async (req: any, res) => {
  try {
    if (!requireActiveSubscription(req.user.userId)) {
      return res.status(403).json({ error: '订阅已过期，请续费后使用' });
    }

    const db = getDatabase();
    const result = db.prepare(`
      DELETE FROM contacts
      WHERE id = ? AND user_id = ?
    `).run(req.params.id, req.user.userId);

    if (result.changes === 0) {
      return res.status(404).json({ error: '联系人不存在' });
    }

    res.json({ message: '删除成功' });
  } catch (error: any) {
    console.error('Delete contact error:', error);
    res.status(500).json({ error: '删除联系人失败' });
  }
});

// 获取即将到来的特殊日期
router.get('/upcoming/dates', async (req: any, res) => {
  try {
    if (!requireActiveSubscription(req.user.userId)) {
      return res.status(403).json({ error: '订阅已过期，请续费后使用' });
    }

    const days = parseInt(req.query.days as string) || 30;
    const db = getDatabase();
    
    const today = new Date();
    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + days);

    const contacts = db.prepare(`
      SELECT
        id,
        name,
        email,
        phone,
        wechat_id AS wechatId,
        birthday,
        wedding_anniversary AS weddingAnniversary,
        custom_dates AS customDates
      FROM contacts
      WHERE user_id = ?
    `).all(req.user.userId) as any[];

    const upcomingDates: any[] = [];

    contacts.forEach(contact => {
      // 检查生日
      if (contact.birthday) {
        const birthday = new Date(contact.birthday);
        const thisYearBirthday = new Date(today.getFullYear(), birthday.getMonth(), birthday.getDate());
        if (thisYearBirthday < today) {
          thisYearBirthday.setFullYear(thisYearBirthday.getFullYear() + 1);
        }
        
        if (thisYearBirthday <= futureDate) {
          upcomingDates.push({
            contactId: contact.id,
            contactName: contact.name,
            type: 'birthday',
            date: thisYearBirthday.toISOString().split('T')[0],
            daysUntil: Math.ceil((thisYearBirthday.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
          });
        }
      }

      // 检查结婚纪念日
      if (contact.wedding_anniversary) {
        const anniversary = new Date(contact.wedding_anniversary);
        const thisYearAnniversary = new Date(today.getFullYear(), anniversary.getMonth(), anniversary.getDate());
        if (thisYearAnniversary < today) {
          thisYearAnniversary.setFullYear(thisYearAnniversary.getFullYear() + 1);
        }
        
        if (thisYearAnniversary <= futureDate) {
          upcomingDates.push({
            contactId: contact.id,
            contactName: contact.name,
            type: 'wedding_anniversary',
            date: thisYearAnniversary.toISOString().split('T')[0],
            daysUntil: Math.ceil((thisYearAnniversary.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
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
                const date = new Date(customDate.date);
                const thisYearDate = new Date(today.getFullYear(), date.getMonth(), date.getDate());
                if (thisYearDate < today) {
                  thisYearDate.setFullYear(thisYearDate.getFullYear() + 1);
                }
                
                if (thisYearDate <= futureDate) {
                  upcomingDates.push({
                    contactId: contact.id,
                    contactName: contact.name,
                    type: 'custom',
                    name: customDate.name,
                    date: thisYearDate.toISOString().split('T')[0],
                    daysUntil: Math.ceil((thisYearDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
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

    upcomingDates.sort((a, b) => a.daysUntil - b.daysUntil);

    res.json({ upcomingDates });
  } catch (error: any) {
    console.error('Get upcoming dates error:', error);
    res.status(500).json({ error: '获取即将到来的日期失败' });
  }
});

export default router;

