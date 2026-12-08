import { Queue } from 'bullmq';

let queue;

export function publishingQueueStatus() {
  return { enabled: process.env.ENABLE_PUBLISHING_QUEUE === 'true', redisUrlConfigured: Boolean(process.env.REDIS_URL) };
}

export function getPublishingQueue() {
  if (!publishingQueueStatus().enabled) return null;
  if (!queue) {
    queue = new Queue('postpilot-publishing', {
      connection: { url: process.env.REDIS_URL },
    });
  }
  return queue;
}

export async function closePublishingQueue() {
  if (queue) {
    await queue.close();
    queue = null;
  }
}
