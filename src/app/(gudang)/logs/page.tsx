import { prisma } from "@/lib/db";
import { LogsClient } from "@/components/LogsClient";

export default async function LogsPage() {
  const [scans, audits, broadcasts, emails, orders] = await Promise.all([
    prisma.scanRun.findMany({ orderBy: { startedAt: "desc" }, take: 30 }),
    prisma.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 60 }),
    prisma.broadcastLog.findMany({ orderBy: { createdAt: "desc" }, take: 40 }),
    prisma.emailLog.findMany({ orderBy: { createdAt: "desc" }, take: 20 }),
    prisma.order.findMany({
      orderBy: { createdAt: "desc" },
      take: 30,
      include: { items: true },
    }),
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
        orders: orders.map((order) => ({
          id: order.id,
          claimCode: order.claimCode,
          buyerName: order.buyerName,
          status: order.status,
          total: order.total,
          itemCount: order.items.reduce((sum, i) => sum + i.qty, 0),
          createdAt: order.createdAt.toISOString(),
          pickedUpAt: order.pickedUpAt ? order.pickedUpAt.toISOString() : null,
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
