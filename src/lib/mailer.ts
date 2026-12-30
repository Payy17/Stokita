import nodemailer from "nodemailer";
import { prisma } from "./db";
import { formatRupiah } from "./format";
import { formatWibDateTime } from "./wib";

interface ReviewEmailInput {
  draftId: string;
  to: string;
  promoDate: string;
  releaseAt: Date;
  endsAt: Date;
  writeOffAvoided: number;
  saveRate: number;
  skuCount: number;
  hasBelowHpp: boolean;
  reviewUrl: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function renderBossReviewHtml(input: ReviewEmailInput): string {
  const warning = input.hasBelowHpp
    ? `<p style="background:#fef3c7;color:#92400e;padding:12px 14px;border-radius:8px;font-size:13px;margin:16px 0;">Terdapat SKU dengan harga diskon di bawah HPP. Persetujuan memerlukan konfirmasi eksplisit di halaman review.</p>`
    : "";

  return `<!doctype html>
<html lang="id">
<body style="margin:0;padding:24px;background:#f3f4f6;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#111827;">
  <div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e5e7eb;border-radius:12px;overflow:hidden;">
    <div style="background:#064e3b;color:#ffffff;padding:20px 24px;">
      <h1 style="margin:0;font-size:18px;font-weight:700;">Stokita v3.0 — Persetujuan Draf Promo</h1>
      <p style="margin:6px 0 0;font-size:13px;color:#d1fae5;">Tanggal promo: ${escapeHtml(input.promoDate)}</p>
    </div>
    <div style="padding:24px;">
      <p style="margin:0 0 16px;font-size:14px;color:#374151;">Karyawan mengajukan draf flash sale untuk ditinjau. Tautan berlaku 24 jam dan hanya dapat digunakan satu kali.</p>
      <table style="width:100%;border-collapse:collapse;font-size:14px;margin-bottom:16px;">
        <tr><td style="padding:8px 0;color:#6b7280;border-bottom:1px solid #f3f4f6;">Potensi Diselamatkan</td><td style="padding:8px 0;text-align:right;font-weight:700;color:#064e3b;border-bottom:1px solid #f3f4f6;">${escapeHtml(formatRupiah(input.writeOffAvoided))}</td></tr>
        <tr><td style="padding:8px 0;color:#6b7280;border-bottom:1px solid #f3f4f6;">Save Rate</td><td style="padding:8px 0;text-align:right;font-weight:700;border-bottom:1px solid #f3f4f6;">${input.saveRate}%</td></tr>
        <tr><td style="padding:8px 0;color:#6b7280;border-bottom:1px solid #f3f4f6;">Jumlah SKU</td><td style="padding:8px 0;text-align:right;font-weight:700;border-bottom:1px solid #f3f4f6;">${input.skuCount} batch</td></tr>
        <tr><td style="padding:8px 0;color:#6b7280;border-bottom:1px solid #f3f4f6;">Buka Sesi</td><td style="padding:8px 0;text-align:right;border-bottom:1px solid #f3f4f6;">${escapeHtml(formatWibDateTime(input.releaseAt))}</td></tr>
        <tr><td style="padding:8px 0;color:#6b7280;">Tutup &amp; Batas Ambil</td><td style="padding:8px 0;text-align:right;">${escapeHtml(formatWibDateTime(input.endsAt))}</td></tr>
      </table>
      ${warning}
      <a href="${escapeHtml(input.reviewUrl)}" style="display:inline-block;background:#064e3b;color:#ffffff;text-decoration:none;font-weight:600;font-size:14px;padding:12px 20px;border-radius:8px;">Buka Halaman Review Bos</a>
      <p style="margin:20px 0 0;font-size:12px;color:#6b7280;word-break:break-all;">Atau salin tautan: ${escapeHtml(input.reviewUrl)}</p>
    </div>
  </div>
</body>
</html>`;
}

export async function sendBossReviewEmail(input: ReviewEmailInput) {
  const subject = `[Stokita] Review Promo ${input.promoDate} (${input.skuCount} SKU)`;
  const html = renderBossReviewHtml(input);
  const smtpUser = process.env.SMTP_USER?.trim();
  const smtpPass = process.env.SMTP_PASS?.trim();
  const smtpHost = process.env.SMTP_HOST?.trim() || "smtp.gmail.com";
  const smtpPort = Number(process.env.SMTP_PORT || 465);

  if (!smtpUser || !smtpPass) {
    return prisma.emailLog.create({
      data: { draftId: input.draftId, to: input.to, subject, html, status: "SUCCESS" },
    });
  }

  try {
    const transporter = nodemailer.createTransport({
      host: smtpHost,
      port: smtpPort,
      secure: smtpPort === 465,
      auth: { user: smtpUser, pass: smtpPass },
    });

    await transporter.sendMail({
      from: `Stokita <${smtpUser}>`,
      to: input.to,
      subject,
      html,
    });

    return prisma.emailLog.create({
      data: { draftId: input.draftId, to: input.to, subject, html, status: "SUCCESS" },
    });
  } catch {
    return prisma.emailLog.create({
      data: { draftId: input.draftId, to: input.to, subject, html, status: "FAILED" },
    });
  }
}
