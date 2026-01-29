import { getDatabase } from '../database/init';

export interface SubscriptionStatus {
  isActive: boolean;
  planType: 'trial' | 'paid';
  endDate: Date | null;
  daysRemaining: number | null;
}

export function checkSubscriptionStatus(userId: number): SubscriptionStatus {
  const db = getDatabase();
  
  const subscription = db.prepare(`
    SELECT plan_type, start_date, end_date, is_active
    FROM subscriptions
    WHERE user_id = ? AND is_active = 1
    ORDER BY created_at DESC
    LIMIT 1
  `).get(userId) as any;

  if (!subscription) {
    // 创建免费试用（一年）
    const startDate = new Date();
    const endDate = new Date();
    endDate.setFullYear(endDate.getFullYear() + 1);

    db.prepare(`
      INSERT INTO subscriptions (user_id, plan_type, start_date, end_date, is_active)
      VALUES (?, 'trial', ?, ?, 1)
    `).run(userId, startDate.toISOString(), endDate.toISOString());

    const daysRemaining = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));

    return {
      isActive: true,
      planType: 'trial',
      endDate,
      daysRemaining
    };
  }

  const endDate = subscription.end_date ? new Date(subscription.end_date) : null;
  const now = new Date();
  const isActive = subscription.is_active === 1 && (!endDate || endDate > now);
  
  const daysRemaining = endDate 
    ? Math.ceil((endDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
    : null;

  return {
    isActive,
    planType: subscription.plan_type,
    endDate,
    daysRemaining
  };
}

export function requireActiveSubscription(userId: number): boolean {
  const status = checkSubscriptionStatus(userId);
  return status.isActive;
}

