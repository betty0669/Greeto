import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';

const dbPath = process.env.DATABASE_URL || './database.db';
const dbDir = path.dirname(dbPath);

// 确保数据库目录存在
if (dbDir && dbDir !== '.' && !fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

const db = new Database(dbPath);
db.pragma('foreign_keys = ON');

// 创建表
export function initDatabase() {
  // 用户表
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      display_name TEXT,
      avatar_url TEXT,
      phone TEXT,
      wechat_id TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // 订阅表（免费试用和付费）
  db.exec(`
    CREATE TABLE IF NOT EXISTS subscriptions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      plan_type TEXT NOT NULL DEFAULT 'trial',
      start_date DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      end_date DATETIME,
      is_active INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  // 联系人表
  db.exec(`
    CREATE TABLE IF NOT EXISTS contacts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      email TEXT,
      phone TEXT,
      wechat_id TEXT,
      birthday DATE,
      wedding_anniversary DATE,
      custom_dates TEXT,
      notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  // 贺卡模板表
  db.exec(`
    CREATE TABLE IF NOT EXISTS card_templates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      type TEXT NOT NULL,
      thumbnail_url TEXT,
      template_data TEXT NOT NULL,
      is_premium INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // 贺卡表
  db.exec(`
    CREATE TABLE IF NOT EXISTS cards (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      template_id INTEGER,
      title TEXT NOT NULL,
      type TEXT NOT NULL,
      content_data TEXT NOT NULL,
      file_url TEXT,
      thumbnail_url TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (template_id) REFERENCES card_templates(id) ON DELETE SET NULL
    )
  `);

  // 发送记录表
  db.exec(`
    CREATE TABLE IF NOT EXISTS send_records (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      card_id INTEGER NOT NULL,
      contact_id INTEGER,
      recipient_email TEXT,
      recipient_phone TEXT,
      recipient_wechat TEXT,
      send_method TEXT NOT NULL,
      send_status TEXT DEFAULT 'pending',
      scheduled_time DATETIME,
      sent_at DATETIME,
      error_message TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (card_id) REFERENCES cards(id) ON DELETE CASCADE,
      FOREIGN KEY (contact_id) REFERENCES contacts(id) ON DELETE SET NULL
    )
  `);

  // 定时任务表
  db.exec(`
    CREATE TABLE IF NOT EXISTS scheduled_tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      card_id INTEGER NOT NULL,
      contact_id INTEGER,
      recipient_email TEXT,
      recipient_phone TEXT,
      recipient_wechat TEXT,
      send_method TEXT NOT NULL,
      scheduled_time DATETIME NOT NULL,
      status TEXT DEFAULT 'pending',
      reminder_phone TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (card_id) REFERENCES cards(id) ON DELETE CASCADE,
      FOREIGN KEY (contact_id) REFERENCES contacts(id) ON DELETE SET NULL
    )
  `);

  // 提醒设置表
  db.exec(`
    CREATE TABLE IF NOT EXISTS reminder_settings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      reminder_method TEXT NOT NULL,
      reminder_type TEXT NOT NULL,
      is_enabled INTEGER DEFAULT 1,
      advance_days INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      UNIQUE(user_id, reminder_method, reminder_type)
    )
  `);

  // 预置一年节假日模板（只初始化一次：表为空时）
  const templateCount = db.prepare(`SELECT COUNT(1) as cnt FROM card_templates`).get() as any;
  if ((templateCount?.cnt ?? 0) === 0) {
    const year = new Date().getFullYear();
    const holidayTemplates = [
      { name: '元旦快乐', date: `${year}-01-01`, emoji: '🎉', bg: 'linear-gradient(135deg,#60a5fa,#a78bfa)' },
      { name: '春节快乐', date: `${year}-02-01`, emoji: '🧧', bg: 'linear-gradient(135deg,#ef4444,#f59e0b)' },
      { name: '元宵节快乐', date: `${year}-02-15`, emoji: '🏮', bg: 'linear-gradient(135deg,#fb7185,#f59e0b)' },
      { name: '情人节快乐', date: `${year}-02-14`, emoji: '💗', bg: 'linear-gradient(135deg,#f472b6,#fb7185)' },
      { name: '清明安康', date: `${year}-04-05`, emoji: '🌿', bg: 'linear-gradient(135deg,#34d399,#60a5fa)' },
      { name: '劳动节快乐', date: `${year}-05-01`, emoji: '🛠️', bg: 'linear-gradient(135deg,#22c55e,#06b6d4)' },
      { name: '母亲节快乐', date: `${year}-05-10`, emoji: '🌸', bg: 'linear-gradient(135deg,#fb7185,#fda4af)' },
      { name: '端午安康', date: `${year}-06-10`, emoji: '🐲', bg: 'linear-gradient(135deg,#10b981,#3b82f6)' },
      { name: '父亲节快乐', date: `${year}-06-20`, emoji: '👔', bg: 'linear-gradient(135deg,#0ea5e9,#22c55e)' },
      { name: '七夕快乐', date: `${year}-08-10`, emoji: '🌙', bg: 'linear-gradient(135deg,#6366f1,#f472b6)' },
      { name: '中秋快乐', date: `${year}-09-15`, emoji: '🌕', bg: 'linear-gradient(135deg,#f59e0b,#fb7185)' },
      { name: '国庆快乐', date: `${year}-10-01`, emoji: '🇨🇳', bg: 'linear-gradient(135deg,#ef4444,#f97316)' },
      { name: '圣诞快乐', date: `${year}-12-25`, emoji: '🎄', bg: 'linear-gradient(135deg,#22c55e,#ef4444)' },
    ];

    const insert = db.prepare(`
      INSERT INTO card_templates (name, category, type, thumbnail_url, template_data, is_premium)
      VALUES (?, 'holiday', 'image', NULL, ?, 0)
    `);

    for (const t of holidayTemplates) {
      const templateData = {
        holidayDate: t.date,
        background: t.bg,
        emoji: t.emoji,
        defaultMessage: `${t.name}！祝你万事顺意，喜乐安康。`,
        textStyle: { color: '#ffffff', align: 'center' },
      };
      insert.run(t.name, JSON.stringify(templateData));
    }
  }

  // 迁移：为 scheduled_tasks 表添加 reminder_phone 字段
  try {
    const tableInfo = db.prepare("PRAGMA table_info(scheduled_tasks)").all() as any[];
    const hasReminderPhone = tableInfo.some((col: any) => col.name === 'reminder_phone');
    
    if (!hasReminderPhone) {
      db.prepare("ALTER TABLE scheduled_tasks ADD COLUMN reminder_phone TEXT").run();
      console.log('✅ Added reminder_phone column to scheduled_tasks table');
    }
  } catch (error: any) {
    console.log('ℹ️ Migration check:', error.message);
  }

  console.log('✅ Database initialized successfully');
}

export function getDatabase() {
  // 显式隐藏 better-sqlite3 的外部类型名，避免 TS 导出类型报错
  return db as any;
}

