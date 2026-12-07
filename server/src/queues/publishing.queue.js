// Queue infrastructure is prepared for Phase 2+; external publishing is not enabled in Phase 1.
export function publishingQueueStatus() {
  return {
    enabled: false,
    redisUrlConfigured: Boolean(process.env.REDIS_URL),
  };
}
