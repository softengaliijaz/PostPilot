import { z } from "zod";
import * as postService from "../services/post.service.js";
import asyncHandler from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import { sendSuccess } from "../utils/ApiResponse.js";
import Post from "../models/Post.js";
import { publishFacebookPost } from "../integrations/facebook/facebook.service.js";

const postSchema = z
  .object({
    title: z.string().trim().max(160).optional().default(""),
    caption: z.string().trim().max(10000).optional().default(""),
    media: z.array(z.string()).optional().default([]),
    selectedPlatforms: z
      .array(z.enum(["facebook", "instagram", "tiktok", "linkedin"]))
      .optional()
      .default([]),
    selectedAccounts: z.array(z.string()).optional().default([]),
    status: z
      .enum([
        "draft",
        "pending",
        "scheduled",
        "processing",
        "published",
        "failed",
        "cancelled",
      ])
      .optional(),
    scheduledAt: z.string().datetime({ offset: true }).nullable().optional(),
  })
  .strict();

function parsePost(body) {
  const result = postSchema.safeParse(body);
  if (!result.success)
    throw new ApiError(400, "Invalid post data", result.error.issues);
  return {
    ...result.data,
    scheduledAt: result.data.scheduledAt
      ? new Date(result.data.scheduledAt)
      : null,
  };
}

export const list = asyncHandler(async (req, res) => {
  const result = await postService.listPosts(req.query);
  sendSuccess(res, 200, result.items, "Posts retrieved", result.meta);
});
export const get = asyncHandler(async (req, res) =>
  sendSuccess(res, 200, await postService.getPost(req.params.id)),
);
export const create = asyncHandler(async (req, res) =>
  sendSuccess(
    res,
    201,
    await postService.createPost(parsePost(req.body)),
    "Post created",
  ),
);
export const update = asyncHandler(async (req, res) =>
  sendSuccess(
    res,
    200,
    await postService.updatePost(req.params.id, parsePost(req.body)),
    "Post updated",
  ),
);
export const remove = asyncHandler(async (req, res) =>
  sendSuccess(
    res,
    200,
    await postService.deletePost(req.params.id),
    "Post deleted",
  ),
);
export const duplicate = asyncHandler(async (req, res) =>
  sendSuccess(
    res,
    201,
    await postService.duplicatePost(req.params.id),
    "Post duplicated",
  ),
);
export const publish = asyncHandler(async (req, res) => {
  const post = await Post.findById(req.params.id);
  if (post?.sourceKey)
    throw new ApiError(409, "Manage this video in Daily queue");
  if (!post) throw new ApiError(404, "Post not found");
  if (post.status === "published")
    throw new ApiError(409, "Post has already been published");
  post.status = "processing";
  await post.save();
  try {
    await publishFacebookPost(post);
    post.status = "published";
    post.publishedAt = new Date();
    await post.save();
    sendSuccess(res, 200, post, "Post published to Facebook");
  } catch (error) {
    post.status = "failed";
    await post.save();
    throw error;
  }
});
