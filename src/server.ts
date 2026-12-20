import app from "./index.js";
import { closeDatabase, connectDatabase } from "./config/database.js";
import { env } from "./config/env.js";
import { logger } from "./utils/logger.js";

/** Hard deadline for graceful shutdown before the process is forced to exit. */
const SHUTDOWN_TIMEOUT_MS = 10_000;

function describe(error: unknown): Record<string, unknown> {
  return error instanceof Error ? { name: error.name, message: error.message } : { reason: String(error) };
}

async function bootstrap(): Promise<void> {
  // Fail fast if the environment is invalid (validated at import of env.js).
  await connectDatabase();

  const server = app.listen(env.PORT, () => {
    logger.info("Server started", {
      port: env.PORT,
      nodeEnv: env.NODE_ENV,
      frontendOrigin: env.FRONTEND_URL,
    });
  });

  let shuttingDown = false;

  const shutdown = (signal: string): void => {
    if (shuttingDown) return;
    shuttingDown = true;
    logger.info("Shutdown initiated", { signal });

    const forceExit = setTimeout(() => {
      logger.error("Forced shutdown: graceful close timed out");
      process.exit(1);
    }, SHUTDOWN_TIMEOUT_MS);
    forceExit.unref();

    server.close(async (closeError) => {
      if (closeError) logger.error("Error while closing HTTP server", describe(closeError));

      try {
        await closeDatabase();
      } catch (dbError) {
        logger.error("Error while closing database connection", describe(dbError));
      }

      clearTimeout(forceExit);
      logger.info("Shutdown complete");
      process.exit(closeError ? 1 : 0);
    });
  };

  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));

  process.on("unhandledRejection", (reason) => {
    logger.error("Unhandled promise rejection", describe(reason));
  });

  process.on("uncaughtException", (error) => {
    logger.error("Uncaught exception", describe(error));
    shutdown("uncaughtException");
  });
}

if (process.env.VERCEL !== "1") {
  bootstrap().catch((error) => {
    logger.error("Server failed to start", describe(error));
    process.exit(1);
  });
}

export default app;
