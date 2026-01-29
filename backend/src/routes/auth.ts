import express from 'express';
import { getDatabase } from '../database/init';
import { hashPassword, comparePassword, generateToken, authMiddleware } from '../utils/auth';
import { checkSubscriptionStatus } from '../utils/subscription';

const router = express.Router();

// 注册
router.post('/register', async (req, res) => {
  try {
    const { username, email, password, displayName } = req.body;

    if (!username || !email || !password) {
      return res.status(400).json({ error: '用户名、邮箱和密码不能为空' });
    }

    if (password.length < 6) {
      return res.status(400).json({ error: '密码长度至少6位' });
    }

    const db = getDatabase();

    // 检查用户名和邮箱是否已存在
    const existingUser = db.prepare(`
      SELECT id FROM users WHERE username = ? OR email = ?
    `).get(username, email);

    if (existingUser) {
      return res.status(400).json({ error: '用户名或邮箱已存在' });
    }

    const passwordHash = hashPassword(password);
    const result = db.prepare(`
      INSERT INTO users (username, email, password_hash, display_name)
      VALUES (?, ?, ?, ?)
    `).run(username, email, passwordHash, displayName || username);

    const userId = result.lastInsertRowid as number;

    // 创建免费试用订阅（一年）
    const startDate = new Date();
    const endDate = new Date();
    endDate.setFullYear(endDate.getFullYear() + 1);

    db.prepare(`
      INSERT INTO subscriptions (user_id, plan_type, start_date, end_date, is_active)
      VALUES (?, 'trial', ?, ?, 1)
    `).run(userId, startDate.toISOString(), endDate.toISOString());

    const token = generateToken({
      userId,
      username,
      email
    });

    const subscription = checkSubscriptionStatus(userId);

    res.json({
      token,
      user: {
        id: userId,
        username,
        email,
        displayName: displayName || username
      },
      subscription
    });
  } catch (error: any) {
    console.error('Register error:', error);
    res.status(500).json({ error: '注册失败' });
  }
});

// 登录
router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({ error: '用户名和密码不能为空' });
    }

    const db = getDatabase();
    const user = db.prepare(`
      SELECT id, username, email, password_hash, display_name
      FROM users
      WHERE username = ? OR email = ?
    `).get(username, username) as any;

    if (!user || !comparePassword(password, user.password_hash)) {
      return res.status(401).json({ error: '用户名或密码错误' });
    }

    const token = generateToken({
      userId: user.id,
      username: user.username,
      email: user.email
    });

    const subscription = checkSubscriptionStatus(user.id);

    res.json({
      token,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        displayName: user.display_name || user.username
      },
      subscription
    });
  } catch (error: any) {
    console.error('Login error:', error);
    res.status(500).json({ error: '登录失败' });
  }
});

// 获取当前用户信息
router.get('/me', authMiddleware, async (req: any, res) => {
  try {
    const db = getDatabase();
    const user = db.prepare(`
      SELECT id, username, email, display_name, avatar_url, created_at
      FROM users
      WHERE id = ?
    `).get(req.user.userId) as any;

    if (!user) {
      return res.status(404).json({ error: '用户不存在' });
    }

    const subscription = checkSubscriptionStatus(req.user.userId);

    res.json({
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        displayName: user.display_name || user.username,
        avatarUrl: user.avatar_url,
        createdAt: user.created_at
      },
      subscription
    });
  } catch (error: any) {
    console.error('Get user error:', error);
    res.status(500).json({ error: '获取用户信息失败' });
  }
});

// 更新用户信息
router.put('/me', authMiddleware, async (req: any, res) => {
  try {
    const { displayName, avatarUrl } = req.body;
    const db = getDatabase();

    db.prepare(`
      UPDATE users
      SET display_name = COALESCE(?, display_name),
          avatar_url = COALESCE(?, avatar_url),
          updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(displayName, avatarUrl, req.user.userId);

    const user = db.prepare(`
      SELECT id, username, email, display_name, avatar_url
      FROM users
      WHERE id = ?
    `).get(req.user.userId) as any;

    res.json({
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        displayName: user.display_name || user.username,
        avatarUrl: user.avatar_url
      }
    });
  } catch (error: any) {
    console.error('Update user error:', error);
    res.status(500).json({ error: '更新用户信息失败' });
  }
});

export default router;

