import "dotenv/config";
import app from "./src/app.js";
import { connectDatabase } from "./src/config/database.js";
import { startScheduledPostWorker } from "./src/jobs/scheduledPost.job.js";

import { startDailyWorker } from "./src/jobs/daily.job.js";
import { loadApps } from "./src/services/direct.service.js";

const port = Number(process.env.PORT || 5000);

async function start() {
  await connectDatabase();
  await loadApps();
  app.listen(port, "127.0.0.1", () => {
    startDailyWorker();
    startScheduledPostWorker();
    console.log(`PostPilot API listening on port ${port}`);
  });
}

start().catch((error) => {
  console.error("Unable to start PostPilot API:", error.message);
  process.exit(1);
});
