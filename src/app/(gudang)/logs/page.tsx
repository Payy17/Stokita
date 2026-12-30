import { prisma } from "@/lib/db";
import { LogsClient } from "@/components/LogsClient";

export default async function LogsPage() {
  const [scans, audits, broadcasts, emails] = await Promise.all([
    prisma.scanRun.findMany({ orderBy: { startedAt: "desc" }, take: 30 }),
    prisma.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 50 }),
    prisma.broadcastLog.findMany({ orderBy: { createdAt: "desc" }, take: 40 }),
    prisma.emailLog.findMany({ orderBy: { createdAt: "desc" }, take: 20 }),
  ]);

  return (
    <LogsClient
      data={{
        scans: scans.map((scan) => ({
          id: scan.id,
          lockKey: scan.lockKey,
          batchCount: scan.batchCount,
          startedAt: scan.startedAt.toISOString(),
          finishedAt: scan.finishedAt ? scan.finishedAt.toISOString() : null,
        })),
        audits: audits.map((audit) => ({
          id: audit.id,
          actor: audit.actor,
          action: audit.action,
          entityId: audit.entityId,
          note: audit.note,
          createdAt: audit.createdAt.toISOString(),
        })),
        broadcasts: broadcasts.map((log) => ({
          id: log.id,
          channel: log.channel,
          status: log.status,
          attempt: log.attempt,
          detail: log.detail,
          createdAt: log.createdAt.toISOString(),
        })),
        emails: emails.map((email) => ({
          id: email.id,
          to: email.to,
          subject: email.subject,
          html: email.html,
          status: email.status,
          createdAt: email.createdAt.toISOString(),
        })),
      }}
    />
  );
}
