export function getRedisUrl() {
  return process.env.REDIS_URL || 'redis://127.0.0.1:6379';
}
