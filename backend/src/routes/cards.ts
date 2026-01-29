import express from 'express';
import { getDatabase } from '../database/init';
import { authMiddleware, optionalAuthMiddleware } from '../utils/auth';
import { requireActiveSubscription } from '../utils/subscription';

const router = express.Router();

// 获取所有贺卡（需要认证）
router.get('/', authMiddleware, async (req: any, res) => {
  try {
    if (!requireActiveSubscription(req.user.userId)) {
      return res.status(403).json({ error: '订阅已过期，请续费后使用' });
    }

    const db = getDatabase();
    const cards = db.prepare(`
      SELECT
        c.id,
        c.user_id AS userId,
        c.template_id AS templateId,
        c.title,
        c.type,
        c.content_data AS contentData,
        c.file_url AS fileUrl,
        c.thumbnail_url AS thumbnailUrl,
        c.created_at AS createdAt,
        c.updated_at AS updatedAt,
        t.name AS templateName
      FROM cards c
      LEFT JOIN card_templates t ON c.template_id = t.id
      WHERE c.user_id = ?
      ORDER BY c.created_at DESC
    `).all(req.user.userId);

    res.json({ cards });
  } catch (error: any) {
    console.error('Get cards error:', error);
    res.status(500).json({ error: '获取贺卡列表失败' });
  }
});

// 获取单个贺卡（可选认证，允许未登录用户查看）
router.get('/:id', optionalAuthMiddleware, async (req: any, res) => {
  try {
    const db = getDatabase();
    const card = db.prepare(`
      SELECT
        c.id,
        c.user_id AS userId,
        c.template_id AS templateId,
        c.title,
        c.type,
        c.content_data AS contentData,
        c.file_url AS fileUrl,
        c.thumbnail_url AS thumbnailUrl,
        c.created_at AS createdAt,
        c.updated_at AS updatedAt,
        t.name AS templateName
      FROM cards c
      LEFT JOIN card_templates t ON c.template_id = t.id
      WHERE c.id = ?
    `).get(req.params.id) as any;

    if (!card) {
      return res.status(404).json({ error: '贺卡不存在' });
    }

    // 如果用户未登录，只返回基本信息
    if (!req.user) {
      return res.json({
        card: {
          id: card.id,
          title: card.title,
          type: card.type,
          thumbnailUrl: card.thumbnailUrl,
          templateName: card.templateName
        }
      });
    }

    // 如果用户已登录，检查是否是自己的贺卡或需要订阅
    if (card.userId !== req.user.userId && !requireActiveSubscription(req.user.userId)) {
      return res.status(403).json({ error: '订阅已过期，请续费后使用' });
    }

    res.json({ card });
  } catch (error: any) {
    console.error('Get card error:', error);
    res.status(500).json({ error: '获取贺卡失败' });
  }
});

// 创建贺卡（需要认证）
router.post('/', authMiddleware, async (req: any, res) => {
  try {
    if (!requireActiveSubscription(req.user.userId)) {
      return res.status(403).json({ error: '订阅已过期，请续费后使用' });
    }

    const { templateId, title, type, contentData, fileUrl, thumbnailUrl } = req.body;

    if (!title || !type) {
      return res.status(400).json({ error: '标题和类型不能为空' });
    }

    if (type !== 'image' && type !== 'video') {
      return res.status(400).json({ error: '类型必须是image或video' });
    }

    const db = getDatabase();
    const result = db.prepare(`
      INSERT INTO cards (user_id, template_id, title, type, content_data, file_url, thumbnail_url)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      req.user.userId,
      templateId || null,
      title,
      type,
      JSON.stringify(contentData ?? {}),
      fileUrl || null,
      thumbnailUrl || null
    );

    const card = db.prepare(`
      SELECT
        c.id,
        c.user_id AS userId,
        c.template_id AS templateId,
        c.title,
        c.type,
        c.content_data AS contentData,
        c.file_url AS fileUrl,
        c.thumbnail_url AS thumbnailUrl,
        c.created_at AS createdAt,
        c.updated_at AS updatedAt,
        t.name AS templateName
      FROM cards c
      LEFT JOIN card_templates t ON c.template_id = t.id
      WHERE c.id = ?
    `).get(result.lastInsertRowid) as any;

    res.status(201).json({ card });
  } catch (error: any) {
    console.error('Create card error:', error);
    res.status(500).json({ error: '创建贺卡失败' });
  }
});

// 更新贺卡
router.put('/:id', authMiddleware, async (req: any, res) => {
  try {
    if (!requireActiveSubscription(req.user.userId)) {
      return res.status(403).json({ error: '订阅已过期，请续费后使用' });
    }

    const { title, contentData, fileUrl, thumbnailUrl } = req.body;

    const db = getDatabase();
    const existing = db.prepare(`
      SELECT id FROM cards WHERE id = ? AND user_id = ?
    `).get(req.params.id, req.user.userId);

    if (!existing) {
      return res.status(404).json({ error: '贺卡不存在' });
    }

    db.prepare(`
      UPDATE cards
      SET title = COALESCE(?, title),
          content_data = COALESCE(?, content_data),
          file_url = COALESCE(?, file_url),
          thumbnail_url = COALESCE(?, thumbnail_url),
          updated_at = CURRENT_TIMESTAMP
      WHERE id = ? AND user_id = ?
    `).run(
      title,
      contentData !== undefined ? JSON.stringify(contentData ?? {}) : null,
      fileUrl,
      thumbnailUrl,
      req.params.id,
      req.user.userId
    );

    const card = db.prepare(`
      SELECT
        c.id,
        c.user_id AS userId,
        c.template_id AS templateId,
        c.title,
        c.type,
        c.content_data AS contentData,
        c.file_url AS fileUrl,
        c.thumbnail_url AS thumbnailUrl,
        c.created_at AS createdAt,
        c.updated_at AS updatedAt,
        t.name AS templateName
      FROM cards c
      LEFT JOIN card_templates t ON c.template_id = t.id
      WHERE c.id = ?
    `).get(req.params.id) as any;

    res.json({ card });
  } catch (error: any) {
    console.error('Update card error:', error);
    res.status(500).json({ error: '更新贺卡失败' });
  }
});

// 删除贺卡
router.delete('/:id', authMiddleware, async (req: any, res) => {
  try {
    if (!requireActiveSubscription(req.user.userId)) {
      return res.status(403).json({ error: '订阅已过期，请续费后使用' });
    }

    const db = getDatabase();
    const result = db.prepare(`
      DELETE FROM cards
      WHERE id = ? AND user_id = ?
    `).run(req.params.id, req.user.userId);

    if (result.changes === 0) {
      return res.status(404).json({ error: '贺卡不存在' });
    }

    res.json({ message: '删除成功' });
  } catch (error: any) {
    console.error('Delete card error:', error);
    res.status(500).json({ error: '删除贺卡失败' });
  }
});

export default router;

