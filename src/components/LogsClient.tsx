"use client";

import { useState } from "react";
import { ExternalLink, Mail, Radio, ShieldCheck, Sparkles } from "lucide-react";
import { formatWibDateTime } from "@/lib/wib";

export interface LogsPayload {
  scans: Array<{ id: string; lockKey: string; batchCount: number; startedAt: string; finishedAt: string | null }>;
  audits: Array<{ id: string; actor: string; action: string; entityId: string; note: string | null; createdAt: string }>;
  broadcasts: Array<{ id: string; channel: string; status: string; attempt: number; detail: string; createdAt: string }>;
  emails: Array<{ id: string; to: string; subject: string; html: string; status: string; createdAt: string }>;
}

type LogTab = "scans" | "audits" | "broadcasts" | "emails";

function extractReviewPath(html: string): string | null {
  const match = html.match(/\/boss-review\?token=[^"'\s<]+/);
  return match ? match[0] : null;
}

export function LogsClient({ data }: { data: LogsPayload }) {
  const [tab, setTab] = useState<LogTab>("emails");
  const [selectedEmailId, setSelectedEmailId] = useState(data.emails[0]?.id || "");
  const activeEmail = data.emails.find((email) => email.id === selectedEmailId) || data.emails[0];
  const activeReviewPath = activeEmail ? extractReviewPath(activeEmail.html) : null;

  const tabs: Array<{ id: LogTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: "scans", label: "Riwayat Pindai", icon: Sparkles },
    { id: "audits", label: "Keputusan & Audit", icon: ShieldCheck },
    { id: "broadcasts", label: "Broadcast Telegram", icon: Radio },
    { id: "emails", label: "Preview Email", icon: Mail },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#064e3b] tracking-tight">Logs &amp; Preview</h1>
        <p className="text-sm text-[#374151] mt-0.5">
          Riwayat pindai harian, keputusan bos, status Telegram, dan tautan review.
        </p>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {tabs.map((entry) => {
          const Icon = entry.icon;
          const active = tab === entry.id;
          return (
            <button
              key={entry.id}
              type="button"
              onClick={() => setTab(entry.id)}
              className={`shrink-0 inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold transition-all cursor-pointer ${
                active ? "clay-btn-deep text-white" : "clay-btn-soft hover:bg-[#ecfdf5]"
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {entry.label}
            </button>
          );
        })}
      </div>

      {tab === "scans" && (
        <div className="clay-card rounded-3xl overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-[#ecfdf5]/60 text-xs font-bold text-[#064e3b]">
              <tr>
                <th className="px-5 py-3.5">Lock Key</th>
                <th className="px-5 py-3.5 text-right">Batch</th>
                <th className="px-5 py-3.5">Mulai</th>
                <th className="px-5 py-3.5">Selesai</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-emerald-50">
              {data.scans.map((scan) => (
                <tr key={scan.id} className="hover:bg-[#fffdf8]">
                  <td className="px-5 py-3.5 font-mono text-xs font-semibold text-[#064e3b]">{scan.lockKey}</td>
                  <td className="px-5 py-3.5 text-right tabular-nums font-bold">{scan.batchCount}</td>
                  <td className="px-5 py-3.5 text-xs text-[#374151]">{formatWibDateTime(new Date(scan.startedAt))}</td>
                  <td className="px-5 py-3.5 text-xs text-[#374151]">
                    {scan.finishedAt ? formatWibDateTime(new Date(scan.finishedAt)) : "Berjalan"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === "audits" && (
        <div className="clay-card rounded-3xl divide-y divide-emerald-50">
          {data.audits.length === 0 ? (
            <p className="p-8 text-sm text-[#6b7280] text-center">Belum ada catatan audit.</p>
          ) : (
            data.audits.map((audit) => (
              <div key={audit.id} className="p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-sm">
                <div>
                  <p className="font-bold text-[#064e3b]">{audit.action}</p>
                  <p className="text-xs text-[#374151] mt-0.5">{audit.note || audit.entityId}</p>
                  <p className="text-[11px] text-[#6b7280] mt-0.5">Oleh: {audit.actor}</p>
                </div>
                <span className="text-xs font-semibold text-[#6b7280] shrink-0">
                  {formatWibDateTime(new Date(audit.createdAt))}
                </span>
              </div>
            ))
          )}
        </div>
      )}

      {tab === "broadcasts" && (
        <div className="clay-card rounded-3xl divide-y divide-emerald-50">
          {data.broadcasts.length === 0 ? (
            <p className="p-8 text-sm text-[#6b7280] text-center">Belum ada log broadcast Telegram.</p>
          ) : (
            data.broadcasts.map((log) => (
              <div key={log.id} className="p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-sm">
                <div>
                  <p className="font-bold text-[#064e3b]">
                    {log.channel} · Percobaan #{log.attempt}
                  </p>
                  <p className="text-xs text-[#374151] mt-0.5">{log.detail}</p>
                </div>
                <div className="flex items-center gap-2.5 shrink-0">
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-bold ${
                      log.status === "SUCCESS"
                        ? "clay-pill-mint"
                        : log.status === "RETRY"
                          ? "clay-pill-butter"
                          : "clay-pill-peach"
                    }`}
                  >
                    {log.status}
                  </span>
                  <span className="text-xs text-[#6b7280]">{formatWibDateTime(new Date(log.createdAt))}</span>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === "emails" && (
        <div className="grid lg:grid-cols-3 gap-5">
          <div className="clay-card rounded-3xl divide-y divide-emerald-50 max-h-[560px] overflow-y-auto">
            {data.emails.length === 0 ? (
              <p className="p-8 text-sm text-[#6b7280] text-center">Belum ada email yang tercatat.</p>
            ) : (
              data.emails.map((email) => (
                <button
                  key={email.id}
                  type="button"
                  onClick={() => setSelectedEmailId(email.id)}
                  className={`w-full text-left p-4 transition-colors cursor-pointer ${
                    activeEmail?.id === email.id ? "bg-[#ecfdf5]" : "hover:bg-[#fffdf8]"
                  }`}
                >
                  <p className="text-xs font-bold text-[#064e3b] truncate">{email.subject}</p>
                  <p className="text-[11px] text-[#374151] truncate mt-0.5">Ke: {email.to}</p>
                  <p className="text-[11px] text-[#6b7280] mt-1">{formatWibDateTime(new Date(email.createdAt))}</p>
                </button>
              ))
            )}
          </div>
          <div className="lg:col-span-2 clay-card rounded-3xl overflow-hidden flex flex-col">
            {activeEmail ? (
              <>
                {activeReviewPath && (
                  <div className="px-5 py-3.5 border-b border-emerald-100 bg-[#ecfdf5]/60 flex flex-wrap items-center justify-between gap-3">
                    <p className="text-xs font-semibold text-[#064e3b]">
                      Tautan review bos siap dibuka langsung di domain ini.
                    </p>
                    <a
                      href={activeReviewPath}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full clay-btn-primary text-xs font-bold"
                    >
                      Buka Review Bos
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                )}
                <iframe
                  title="Preview Email HTML"
                  sandbox="allow-popups allow-top-navigation-by-user-activation"
                  srcDoc={activeEmail.html.replace(/http:\/\/localhost:3000/g, "")}
                  className="w-full h-[500px] border-0"
                />
              </>
            ) : (
              <div className="p-8 text-sm text-[#6b7280] text-center">Pilih email untuk melihat pratinjau.</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
