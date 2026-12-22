import asyncHandler from "../../utils/asyncHandler.js";
import { sendSuccess } from "../../utils/ApiResponse.js";
import ApiError from "../../utils/ApiError.js";
import * as facebook from "./facebook.service.js";
import SocialAccount from "../../models/SocialAccount.js";

const stateCookieName = "facebook_oauth_state";

export const status = asyncHandler(async (req, res) => {
  const accounts = await SocialAccount.find({ platform: "facebook" }).sort({
    accountName: 1,
  });
  sendSuccess(res, 200, {
    configured: facebook.isFacebookConfigured(),
    accounts,
  });
});

export const connect = asyncHandler(async (req, res) => {
  const { state } = facebook.createOAuthState();
  res.cookie(stateCookieName, state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 10 * 60 * 1000,
    path: "/",
  });
  res.redirect(facebook.getAuthorizationUrl(state));
});

export const callback = asyncHandler(async (req, res) => {
  if (req.query.error) {
    res.clearCookie(stateCookieName, { path: "/" });
    throw new ApiError(
      400,
      `Facebook authorization failed: ${req.query.error_description || req.query.error}`,
    );
  }
  if (
    !facebook.validateOAuthState(
      req.query.state,
      req.cookies?.[stateCookieName],
    )
  ) {
    res.clearCookie(stateCookieName, { path: "/" });
    throw new ApiError(400, "Invalid or expired Facebook OAuth state");
  }
  if (!req.query.code)
    throw new ApiError(400, "Facebook authorization code is missing");
  await facebook.connectFromCode(String(req.query.code));
  res.clearCookie(stateCookieName, { path: "/" });
  const clientUrl = (process.env.CLIENT_URL || "http://localhost:5173").split(
    ",",
  )[0];
  res.redirect(`${clientUrl}/accounts?connected=facebook`);
});

export const disconnect = asyncHandler(async (req, res) => {
  const account = await SocialAccount.findOneAndDelete({
    _id: req.params.id,
    platform: "facebook",
  });
  if (!account) throw new ApiError(404, "Facebook account not found");
  sendSuccess(res, 200, account, "Facebook account disconnected");
});
