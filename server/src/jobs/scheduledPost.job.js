import { Worker } from 'bullmq';
import Post from '../models/Post.js';
import ScheduledPost from '../models/ScheduledPost.js';
import PublishingLog from '../models/PublishingLog.js';
import { publishFacebookPost } from '../integrations/facebook/facebook.service.js';

let worker;

export function startScheduledPostWorker() {
  if (process.env.ENABLE_PUBLISHING_QUEUE !== 'true' || !process.env.REDIS_URL || worker) return null;
  worker = new Worker('postpilot-publishing', async (job) => {
    if (job.name !== 'facebook-publish') return null;
    const post = await Post.findById(job.data.postId);
    if (!post) throw new Error('Scheduled post not found');
    if (post.status === 'cancelled') return { cancelled: true };
    if (post.status === 'published') return { duplicatePrevented: true };

    post.status = 'processing';
    await post.save();

    try {
      await publishFacebookPost(post);
      post.status = 'published';
      post.publishedAt = new Date();
      await post.save();
      await ScheduledPost.findOneAndUpdate({ postId: post._id }, { status: 'completed' });
      return { published: true };
    } catch (error) {
      await PublishingLog.findOneAndUpdate(
        { postId: post._id, platform: 'facebook' },
        { status: 'failed', errorMessage: error.message, attemptedAt: new Date() },
        { upsert: true, new: true },
      );
      post.status = 'failed';
      await post.save();
      await ScheduledPost.findOneAndUpdate({ postId: post._id }, { status: 'failed', $inc: { retryCount: 1 } });
      throw error;
    }
  }, {
    connection: { url: process.env.REDIS_URL },
  });
  return worker;
}

export async function stopScheduledPostWorker() {
  if (worker) {
    await worker.close();
    worker = null;
  }
}
