"use client";

import { useState } from "react";
import { Mail, Radio, ShieldCheck, Sparkles } from "lucide-react";
import { formatWibDateTime } from "@/lib/wib";

export interface LogsPayload {
  scans: Array<{ id: string; lockKey: string; batchCount: number; startedAt: string; finishedAt: string | null }>;
  audits: Array<{ id: string; actor: string; action: string; entityId: string; note: string | null; createdAt: string }>;
  broadcasts: Array<{ id: string; channel: string; status: string; attempt: number; detail: string; createdAt: string }>;
  emails: Array<{ id: string; to: string; subject: string; html: string; status: string; createdAt: string }>;
}

type LogTab = "scans" | "audits" | "broadcasts" | "emails";

export function LogsClient({ data }: { data: LogsPayload }) {
  const [tab, setTab] = useState<LogTab>("emails");
  const [selectedEmailId, setSelectedEmailId] = useState(data.emails[0]?.id || "");
  const activeEmail = data.emails.find((email) => email.id === selectedEmailId) || data.emails[0];

  const tabs: Array<{ id: LogTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: "scans", label: "Riwayat Pindai", icon: Sparkles },
    { id: "audits", label: "Keputusan & Audit", icon: ShieldCheck },
    { id: "broadcasts", label: "Broadcast Telegram", icon: Radio },
    { id: "emails", label: "Preview Email HTML", icon: Mail },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#064e3b]">Logs &amp; Preview Cadangan Demo</h1>
        <p className="text-sm text-[#374151] mt-0.5">
          Riwayat pindai harian, keputusan bos, status Telegram, dan pratinjau email HTML.
        </p>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {tabs.map((entry) => {
          const Icon = entry.icon;
          return (
            <button
              key={entry.id}
              type="button"
              onClick={() => setTab(entry.id)}
              className={`shrink-0 inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                tab === entry.id
                  ? "bg-[#064e3b] text-white"
                  : "bg-white border border-gray-200 text-[#374151] hover:bg-[#d1fae5]/60"
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {entry.label}
            </button>
          );
        })}
      </div>

      {tab === "scans" && (
        <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-[#f4f7f5] text-xs font-semibold text-[#374151]">
              <tr>
                <th className="px-4 py-3">Lock Key</th>
                <th className="px-4 py-3 text-right">Batch</th>
                <th className="px-4 py-3">Mulai</th>
                <th className="px-4 py-3">Selesai</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {data.scans.map((scan) => (
                <tr key={scan.id}>
                  <td className="px-4 py-3 font-mono text-xs">{scan.lockKey}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{scan.batchCount}</td>
                  <td className="px-4 py-3 text-xs">{formatWibDateTime(new Date(scan.startedAt))}</td>
                  <td className="px-4 py-3 text-xs">
                    {scan.finishedAt ? formatWibDateTime(new Date(scan.finishedAt)) : "Berjalan"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === "audits" && (
        <div className="bg-white border border-gray-200 rounded-xl shadow-sm divide-y divide-gray-100">
          {data.audits.length === 0 ? (
            <p className="p-6 text-sm text-[#6b7280]">Belum ada catatan audit.</p>
          ) : (
            data.audits.map((audit) => (
              <div key={audit.id} className="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-sm">
                <div>
                  <p className="font-semibold text-[#064e3b]">{audit.action}</p>
                  <p className="text-xs text-[#374151]">{audit.note || audit.entityId}</p>
                  <p className="text-[11px] text-[#6b7280] mt-0.5">Oleh: {audit.actor}</p>
                </div>
                <span className="text-xs text-[#6b7280]">{formatWibDateTime(new Date(audit.createdAt))}</span>
              </div>
            ))
          )}
        </div>
      )}

      {tab === "broadcasts" && (
        <div className="bg-white border border-gray-200 rounded-xl shadow-sm divide-y divide-gray-100">
          {data.broadcasts.length === 0 ? (
            <p className="p-6 text-sm text-[#6b7280]">Belum ada log broadcast Telegram.</p>
          ) : (
            data.broadcasts.map((log) => (
              <div key={log.id} className="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-sm">
                <div>
                  <p className="font-semibold text-[#064e3b]">
                    {log.channel} · Percobaan #{log.attempt}
                  </p>
                  <p className="text-xs text-[#374151] mt-0.5">{log.detail}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={`px-2 py-0.5 rounded text-xs font-semibold ${
                      log.status === "SUCCESS"
                        ? "bg-[#d1fae5] text-[#064e3b]"
                        : log.status === "RETRY"
                          ? "bg-amber-100 text-amber-900"
                          : "bg-red-100 text-red-800"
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
        <div className="grid lg:grid-cols-3 gap-4">
          <div className="bg-white border border-gray-200 rounded-xl shadow-sm divide-y divide-gray-100 max-h-[520px] overflow-y-auto">
            {data.emails.length === 0 ? (
              <p className="p-6 text-sm text-[#6b7280]">Belum ada email yang tercatat.</p>
            ) : (
              data.emails.map((email) => (
                <button
                  key={email.id}
                  type="button"
                  onClick={() => setSelectedEmailId(email.id)}
                  className={`w-full text-left p-4 transition-colors cursor-pointer ${
                    activeEmail?.id === email.id ? "bg-[#d1fae5]/60" : "hover:bg-gray-50"
                  }`}
                >
                  <p className="text-xs font-semibold text-[#064e3b] truncate">{email.subject}</p>
                  <p className="text-[11px] text-[#374151] truncate mt-0.5">Ke: {email.to}</p>
                  <p className="text-[11px] text-[#6b7280] mt-1">{formatWibDateTime(new Date(email.createdAt))}</p>
                </button>
              ))
            )}
          </div>
          <div className="lg:col-span-2 bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
            {activeEmail ? (
              <iframe
                title="Preview Email HTML"
                sandbox="allow-popups allow-top-navigation-by-user-activation"
                srcDoc={activeEmail.html}
                className="w-full h-[520px] border-0"
              />
            ) : (
              <div className="p-8 text-sm text-[#6b7280]">Pilih email untuk melihat pratinjau HTML.</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
