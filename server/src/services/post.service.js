import Post from "../models/Post.js";
import ScheduledPost from "../models/ScheduledPost.js";
import ApiError from "../utils/ApiError.js";

export async function listPosts(query) {
  const page = Math.max(Number(query.page) || 1, 1);
  const limit = Math.min(Math.max(Number(query.limit) || 20, 1), 100);
  const filter = { sourceKey: { $exists: false } };
  if (query.status) filter.status = query.status;
  if (query.search)
    filter.$or = [
      { title: { $regex: query.search, $options: "i" } },
      { caption: { $regex: query.search, $options: "i" } },
    ];
  const [items, total] = await Promise.all([
    Post.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate("media"),
    Post.countDocuments(filter),
  ]);
  return {
    items,
    meta: { page, limit, total, pages: Math.ceil(total / limit) },
  };
}

export async function getPost(id) {
  const post = await Post.findById(id).populate("media");
  if (!post) throw new ApiError(404, "Post not found");
  return post;
}

export async function createPost(data) {
  return Post.create(data);
}

export async function updatePost(id, data) {
  const post = await Post.findOneAndUpdate(
    { _id: id, sourceKey: { $exists: false } },
    data,
    { new: true, runValidators: true },
  ).populate("media");
  if (!post) throw new ApiError(404, "Post not found");
  if (post.status === "scheduled" && post.scheduledAt) {
    await ScheduledPost.findOneAndUpdate(
      { postId: post.id },
      { scheduledAt: post.scheduledAt, status: "scheduled" },
      { upsert: true, new: true },
    );
  }
  return post;
}

export async function deletePost(id) {
  const post = await Post.findOneAndDelete({
    _id: id,
    sourceKey: { $exists: false },
  });
  if (!post) throw new ApiError(404, "Post not found");
  await ScheduledPost.deleteOne({ postId: post.id });
  return post;
}

export async function duplicatePost(id) {
  const source = await getPost(id);
  if (source.sourceKey)
    throw new ApiError(409, "Manage this video in Daily queue");
  return Post.create({
    title: `${source.title || "Untitled post"} (Copy)`,
    caption: source.caption,
    media: source.media,
    selectedPlatforms: source.selectedPlatforms,
    selectedAccounts: source.selectedAccounts,
    status: "draft",
  });
}
