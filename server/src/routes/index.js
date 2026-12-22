import { Router } from "express";
import dashboardRoutes from "./dashboard.routes.js";
import postRoutes from "./post.routes.js";
import scheduleRoutes from "./schedule.routes.js";
import accountRoutes from "./account.routes.js";
import mediaRoutes from "./media.routes.js";
import analyticsRoutes from "./analytics.routes.js";
import notificationRoutes from "./notification.routes.js";
import settingsRoutes from "./settings.routes.js";
import facebookRoutes from "../integrations/facebook/facebook.routes.js";

import dailyRoutes from "./daily.routes.js";
import directRoutes from "./direct.routes.js";

const router = Router();
router.use("/direct", directRoutes);
router.use("/daily", dailyRoutes);
router.use("/dashboard", dashboardRoutes);
router.use("/posts", postRoutes);
router.use("/schedule", scheduleRoutes);
router.use("/accounts", accountRoutes);
router.use("/media", mediaRoutes);
router.use("/analytics", analyticsRoutes);
router.use("/notifications", notificationRoutes);
router.use("/settings", settingsRoutes);
router.use("/integrations/facebook", facebookRoutes);

export default router;
