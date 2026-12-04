import "dotenv/config";
import { getServerEnv, logStructured } from "@prompttoinvoice/config";
import { checkDatabaseHealth, prisma } from "@prompttoinvoice/db";

const POLL_INTERVAL_MS = 5000;

async function pollOutboxOnce(): Promise<number> {
  const pending = await prisma.outboxEvent.findMany({
    where: {
      status: "PENDING",
      availableAt: { lte: new Date() }
    },
    orderBy: { createdAt: "asc" },
    take: 25
  });

  for (const event of pending) {
    logStructured("info", "Outbox event discovered (Phase 1 skeleton)", {
      eventId: event.id,
      eventType: event.eventType,
      workspaceId: event.workspaceId
    });
  }

  return pending.length;
}

async function main() {
  const env = getServerEnv();
  const dbHealth = await checkDatabaseHealth();

  logStructured("info", "PromptToInvoice worker starting", {
    nodeEnv: env.NODE_ENV,
    dbHealthy: dbHealth.ok,
    dbLatencyMs: dbHealth.latencyMs,
    redisConfigured: Boolean(env.REDIS_URL)
  });

  if (!env.REDIS_URL) {
    logStructured(
      "warn",
      "REDIS_URL is not configured; worker running in PostgreSQL outbox-poll fallback mode."
    );
  }

  let running = true;
  const shutdown = async (signal: string) => {
    logStructured("info", "Worker shutting down", { signal });
    running = false;
    await prisma.$disconnect();
    process.exit(0);
  };

  process.on("SIGINT", () => void shutdown("SIGINT"));
  process.on("SIGTERM", () => void shutdown("SIGTERM"));

  while (running) {
    try {
      await pollOutboxOnce();
    } catch (error) {
      logStructured("error", "Worker outbox poll error", {
        message: error instanceof Error ? error.message : "Unknown error"
      });
    }
    await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL_MS));
  }
}

void main();
