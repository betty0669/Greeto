import express from 'express';
import { getDatabase } from '../database/init';
import { optionalAuthMiddleware } from '../utils/auth';

const router = express.Router();

// 获取所有模板（无需认证，允许未登录用户查看）
router.get('/', optionalAuthMiddleware, async (req: any, res) => {
  try {
    const db = getDatabase();
    const category = req.query.category as string;
    const type = req.query.type as string;

    let query = `
      SELECT
        id,
        name,
        category,
        type,
        thumbnail_url AS thumbnailUrl,
        template_data AS templateData,
        is_premium AS isPremium,
        created_at AS createdAt
      FROM card_templates
      WHERE 1=1
    `;
    const params: any[] = [];

    if (category) {
      query += ' AND category = ?';
      params.push(category);
    }

    if (type) {
      query += ' AND type = ?';
      params.push(type);
    }

    query += ' ORDER BY created_at DESC';

    const templates = db.prepare(query).all(...params);

    res.json({ templates });
  } catch (error: any) {
    console.error('Get templates error:', error);
    res.status(500).json({ error: '获取模板列表失败' });
  }
});

// 获取单个模板
router.get('/:id', optionalAuthMiddleware, async (req: any, res) => {
  try {
    const db = getDatabase();
    const template = db.prepare(`
      SELECT
        id,
        name,
        category,
        type,
        thumbnail_url AS thumbnailUrl,
        template_data AS templateData,
        is_premium AS isPremium,
        created_at AS createdAt
      FROM card_templates
      WHERE id = ?
    `).get(req.params.id) as any;

    if (!template) {
      return res.status(404).json({ error: '模板不存在' });
    }

    res.json({ template });
  } catch (error: any) {
    console.error('Get template error:', error);
    res.status(500).json({ error: '获取模板失败' });
  }
});

export default router;

