"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ExternalLink, Mail, Radio, RotateCcw, ScanSearch, ShieldCheck } from "lucide-react";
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
  const router = useRouter();
  const [tab, setTab] = useState<LogTab>("emails");
  const [selectedEmailId, setSelectedEmailId] = useState(data.emails[0]?.id || "");
  const [resetting, setResetting] = useState(false);
  const [resetMsg, setResetMsg] = useState<string | null>(null);
  const activeEmail = data.emails.find((email) => email.id === selectedEmailId) || data.emails[0];
  const activeReviewPath = activeEmail ? extractReviewPath(activeEmail.html) : null;

  async function handleDemoReset() {
    if (!window.confirm("Kosongkan semua draf promo, etalase /store, pesanan pembeli, dan log email/broadcast untuk demo ulang?")) return;
    setResetting(true);
    setResetMsg(null);
    try {
      const response = await fetch("/api/demo/reset", { method: "POST" });
      if (response.ok) {
        setResetMsg("Etalase dan pesanan pembeli berhasil dikosongkan.");
        router.refresh();
      } else {
        setResetMsg("Gagal mereset etalase.");
      }
    } finally {
      setResetting(false);
    }
  }

  const tabs: Array<{ id: LogTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: "scans", label: "Riwayat Pindai", icon: ScanSearch },
    { id: "audits", label: "Keputusan & Audit", icon: ShieldCheck },
    { id: "broadcasts", label: "Broadcast Telegram", icon: Radio },
    { id: "emails", label: "Preview Email", icon: Mail },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#11221a]">Logs &amp; Preview</h1>
          <p className="text-sm text-[#55665e] mt-0.5">
            Riwayat pindai harian, keputusan bos, status Telegram, dan tautan review.
          </p>
        </div>
        <button
          type="button"
          disabled={resetting}
          onClick={handleDemoReset}
          className="px-4 min-h-[44px] rounded-lg border border-[#f5c2c0] bg-[#fce8e6] text-[#b3261e] font-bold text-xs inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          {resetting ? "Mereset..." : "Reset Etalase Demo"}
        </button>
      </div>

      {resetMsg && (
        <div className="p-3.5 rounded-xl bg-[#e6f2ec] text-sm font-bold text-[#066839]">{resetMsg}</div>
      )}

      <div className="flex gap-2 overflow-x-auto pb-1">
        {tabs.map((entry) => {
          const Icon = entry.icon;
          const active = tab === entry.id;
          return (
            <button
              key={entry.id}
              type="button"
              onClick={() => setTab(entry.id)}
              className={`shrink-0 inline-flex items-center gap-2 px-4 text-xs cursor-pointer ${
                active ? "pos-btn-teal" : "pos-btn-outline"
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {entry.label}
            </button>
          );
        })}
      </div>

      {tab === "scans" && (
        <div className="pos-card overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-[#fcfbf9] border-b border-[#dce3de] text-xs font-bold text-[#55665e]">
              <tr>
                <th className="px-4 py-3">Lock Key</th>
                <th className="px-4 py-3 text-right">Batch</th>
                <th className="px-4 py-3">Mulai</th>
                <th className="px-4 py-3">Selesai</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e8ede9]">
              {data.scans.map((scan) => (
                <tr key={scan.id} className="hover:bg-[#f0f3f0]">
                  <td className="px-4 py-3 font-mono text-xs font-semibold text-[#11221a]">{scan.lockKey}</td>
                  <td className="px-4 py-3 text-right tabular-nums font-bold">{scan.batchCount}</td>
                  <td className="px-4 py-3 text-xs text-[#55665e]">{formatWibDateTime(new Date(scan.startedAt))}</td>
                  <td className="px-4 py-3 text-xs text-[#55665e]">
                    {scan.finishedAt ? formatWibDateTime(new Date(scan.finishedAt)) : "Berjalan"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === "audits" && (
        <div className="pos-card divide-y divide-[#e8ede9]">
          {data.audits.length === 0 ? (
            <p className="p-8 text-sm text-[#55665e] text-center">Belum ada catatan audit.</p>
          ) : (
            data.audits.map((audit) => (
              <div key={audit.id} className="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-sm">
                <div>
                  <p className="font-bold text-[#11221a]">{audit.action}</p>
                  <p className="text-xs text-[#55665e] mt-0.5">{audit.note || audit.entityId}</p>
                  <p className="text-[11px] text-[#55665e] mt-0.5">Oleh: {audit.actor}</p>
                </div>
                <span className="text-xs font-semibold text-[#55665e] shrink-0">
                  {formatWibDateTime(new Date(audit.createdAt))}
                </span>
              </div>
            ))
          )}
        </div>
      )}

      {tab === "broadcasts" && (
        <div className="pos-card divide-y divide-[#e8ede9]">
          {data.broadcasts.length === 0 ? (
            <p className="p-8 text-sm text-[#55665e] text-center">Belum ada log broadcast Telegram.</p>
          ) : (
            data.broadcasts.map((log) => (
              <div key={log.id} className="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-sm">
                <div>
                  <p className="font-bold text-[#11221a]">
                    {log.channel} · Percobaan #{log.attempt}
                  </p>
                  <p className="text-xs text-[#55665e] mt-0.5">{log.detail}</p>
                </div>
                <div className="flex items-center gap-2.5 shrink-0">
                  <span
                    className={`px-2.5 py-1 rounded text-xs font-bold ${
                      log.status === "SUCCESS"
                        ? "bg-[#e6f2ec] text-[#066839]"
                        : log.status === "RETRY"
                          ? "bg-[#f8ecd6] text-[#11221a]"
                          : "bg-[#fce8e6] text-[#b3261e]"
                    }`}
                  >
                    {log.status}
                  </span>
                  <span className="text-xs text-[#55665e]">{formatWibDateTime(new Date(log.createdAt))}</span>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === "emails" && (
        <div className="grid lg:grid-cols-3 gap-4">
          <div className="pos-card divide-y divide-[#e8ede9] max-h-[560px] overflow-y-auto">
            {data.emails.length === 0 ? (
              <p className="p-8 text-sm text-[#55665e] text-center">Belum ada email yang tercatat.</p>
            ) : (
              data.emails.map((email) => (
                <button
                  key={email.id}
                  type="button"
                  onClick={() => setSelectedEmailId(email.id)}
                  className={`w-full text-left p-4 transition-colors cursor-pointer ${
                    activeEmail?.id === email.id ? "bg-[#e6f2ec]" : "hover:bg-[#f0f3f0]"
                  }`}
                >
                  <p className="text-xs font-bold text-[#11221a] truncate">{email.subject}</p>
                  <p className="text-[11px] text-[#55665e] truncate mt-0.5">Ke: {email.to}</p>
                  <p className="text-[11px] text-[#55665e] mt-1">{formatWibDateTime(new Date(email.createdAt))}</p>
                </button>
              ))
            )}
          </div>
          <div className="lg:col-span-2 pos-card overflow-hidden flex flex-col">
            {activeEmail ? (
              <>
                {activeReviewPath && (
                  <div className="px-4 py-3 border-b border-[#dce3de] bg-[#e6f2ec] flex flex-wrap items-center justify-between gap-3">
                    <p className="text-xs font-bold text-[#066839]">
                      Tautan review bos siap dibuka langsung di domain ini.
                    </p>
                    <a
                      href={activeReviewPath}
                      className="pos-btn-primary px-4 inline-flex items-center gap-1.5 text-xs"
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
              <div className="p-8 text-sm text-[#55665e] text-center">Pilih email untuk melihat pratinjau.</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
