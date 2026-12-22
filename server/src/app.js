import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import rateLimit from "express-rate-limit";
import { fileURLToPath } from "node:url";
import path from "node:path";
import routes from "./routes/index.js";
import {
  errorHandler,
  notFoundHandler,
} from "./middlewares/error.middleware.js";

const app = express();

app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.use((req, res, next) => {
  if (!["localhost", "127.0.0.1", "[::1]"].includes(req.hostname))
    return res.sendStatus(403);
  next();
});
app.use(
  cors({
    origin(origin, callback) {
      const allowlist = (process.env.CLIENT_URL || "http://localhost:5173")
        .split(",")
        .map((item) => item.trim());
      allowlist.push(
        "http://localhost:" + (process.env.PORT || 5000),
        "http://127.0.0.1:" + (process.env.PORT || 5000),
      );
      if (!origin || allowlist.includes(origin)) return callback(null, true);
      return callback(new Error("Origin is not allowed by CORS"));
    },
    credentials: true,
  }),
);
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(morgan(":method :status :response-time ms"));
app.use(
  "/api",
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 300,
    standardHeaders: "draft-7",
    legacyHeaders: false,
  }),
);

app.use(
  "/uploads",
  express.static(path.resolve(process.env.MEDIA_UPLOAD_DIR || "uploads")),
);
app.get("/api/health", (req, res) =>
  res.json({ status: "ok", data: { service: "PostPilot API" } }),
);
app.use("/api/v1", routes);
const clientDir = fileURLToPath(new URL("../../client/dist/", import.meta.url));
app.use(express.static(clientDir));
app.get(/^\/(?!api(?:\/|$)|uploads(?:\/|$)).*/, (req, res) =>
  res.sendFile(path.join(clientDir, "index.html")),
);
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
