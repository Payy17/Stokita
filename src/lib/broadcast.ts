import { prisma } from "./db";
import { formatRupiah } from "./format";
import { formatWibTime } from "./wib";

interface BroadcastPayload {
  draftId: string;
  promoDate: string;
  releaseAt: Date;
  endsAt: Date;
  items: Array<{
    productName: string;
    discountPct: number;
    stockLeft: number;
    finalPrice: number;
  }>;
}

export function buildPromoShareText(payload: BroadcastPayload): string {
  const vercelUrl = process.env.VERCEL_URL?.trim();
  const fallbackUrl = vercelUrl ? `https://${vercelUrl.replace(/^https?:\/\//, "")}` : "http://localhost:3000";
  const baseUrl = (process.env.APP_URL?.trim() || fallbackUrl).replace(/\/$/, "");
  const lines = payload.items.slice(0, 8).map(
    (item) =>
      `- ${item.productName}: -${item.discountPct}% (${formatRupiah(item.finalPrice)}, sisa ${item.stockLeft})`
  );
  return [
    `Stokita Flash Sale ${payload.promoDate}`,
    `Sesi ${formatWibTime(payload.releaseAt)} - ${formatWibTime(payload.endsAt)}`,
    ...lines,
    `Pesan sekarang: ${baseUrl}/store`,
  ].join("\n");
}

export async function dispatchTelegramBroadcast(payload: BroadcastPayload): Promise<void> {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  const chatId = process.env.TELEGRAM_CHAT_ID?.trim();
  const text = buildPromoShareText(payload);

  if (!token || !chatId) {
    await prisma.broadcastLog.create({
      data: {
        draftId: payload.draftId,
        channel: "TELEGRAM",
        status: "FAILED",
        attempt: 1,
        detail: !token
          ? "TELEGRAM_BOT_TOKEN belum diisi di environment."
          : "TELEGRAM_CHAT_ID belum diisi di environment.",
      },
    });
    return;
  }

  const endpoint = `https://api.telegram.org/bot${encodeURIComponent(token)}/sendMessage`;
  const maxAttempts = 3;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(7000),
        body: JSON.stringify({
          chat_id: chatId,
          text,
          disable_web_page_preview: true,
        }),
      });

      if (response.ok) {
        await prisma.broadcastLog.create({
          data: {
            draftId: payload.draftId,
            channel: "TELEGRAM",
            status: "SUCCESS",
            attempt,
            detail: "Pesan broadcast Telegram terkirim.",
          },
        });
        return;
      }

      const detail = `HTTP ${response.status} dari Telegram Bot API`;
      await prisma.broadcastLog.create({
        data: {
          draftId: payload.draftId,
          channel: "TELEGRAM",
          status: attempt < maxAttempts ? "RETRY" : "FAILED",
          attempt,
          detail,
        },
      });
    } catch {
      await prisma.broadcastLog.create({
        data: {
          draftId: payload.draftId,
          channel: "TELEGRAM",
          status: attempt < maxAttempts ? "RETRY" : "FAILED",
          attempt,
          detail: "Koneksi ke Telegram Bot API timeout atau gagal.",
        },
      });
    }
  }
}
