import { Hono } from 'hono';
import { redis } from '@devvit/web/server';
import { utcDateString } from '../../shared/rng';
import { createDailyPost, dailyPostKey } from '../core/post';

export const schedulerRoutes = new Hono();

schedulerRoutes.post('/daily-post', async (c) => {
  await c.req.json();
  const utcDate = utcDateString();
  const key = dailyPostKey(utcDate);
  const existing = await redis.get(key);
  if (existing) {
    return c.json({ status: 'skipped', utcDate, postId: existing }, 200);
  }

  try {
    const post = await createDailyPost(utcDate);
    await redis.set(key, post.id);
    return c.json({ status: 'ok', utcDate, postId: post.id }, 200);
  } catch (error) {
    console.error(`Daily post failed for ${utcDate}:`, error);
    return c.json({ status: 'error', utcDate }, 500);
  }
});
