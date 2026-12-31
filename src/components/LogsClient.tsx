"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, ChevronUp, ExternalLink, Mail, Radio, RotateCcw, ShieldCheck } from "lucide-react";
import { formatRupiah } from "@/lib/format";
import { formatWibDateTime } from "@/lib/wib";

export interface LogsPayload {
  scans: Array<{ id: string; lockKey: string; batchCount: number; startedAt: string; finishedAt: string | null }>;
  audits: Array<{ id: string; actor: string; action: string; entityId: string; note: string | null; createdAt: string }>;
  orders: Array<{
    id: string;
    claimCode: string;
    buyerName: string;
    status: string;
    total: number;
    itemCount: number;
    createdAt: string;
    pickedUpAt: string | null;
  }>;
  broadcasts: Array<{ id: string; channel: string; status: string; attempt: number; detail: string; createdAt: string }>;
  emails: Array<{ id: string; to: string; subject: string; html: string; status: string; createdAt: string }>;
}

type LogTab = "timeline" | "emails" | "broadcasts";
type TimelineCategory = "ALL" | "SCAN_AI" | "BOSS" | "CLAIM_O2O" | "POS_PICKUP";

interface TimelineEntry {
  id: string;
  category: Exclude<TimelineCategory, "ALL">;
  badge: string;
  title: string;
  summary: string;
  actor: string;
  timestamp: string;
  payload: Record<string, unknown>;
}

function classifyAuditAction(action: string): Exclude<TimelineCategory, "ALL"> {
  const upper = action.toUpperCase();
  if (upper.includes("SCAN") || upper.includes("AI") || upper.includes("AGENT") || upper.includes("DRAFT_RESET")) {
    return "SCAN_AI";
  }
  if (upper.includes("BOSS") || upper.includes("APPROV") || upper.includes("REVIS") || upper.includes("REJECT") || upper.includes("SUBMIT")) {
    return "BOSS";
  }
  if (upper.includes("POS") || upper.includes("PICKUP")) {
    return "POS_PICKUP";
  }
  return "CLAIM_O2O";
}

function categoryBadge(cat: Exclude<TimelineCategory, "ALL">): { label: string; className: string } {
  if (cat === "SCAN_AI") return { label: "Scan AI", className: "bg-[#e6f2ec] text-[#066839]" };
  if (cat === "BOSS") return { label: "Persetujuan Bos", className: "bg-[#f8ecd6] text-[#11221a]" };
  if (cat === "CLAIM_O2O") return { label: "Klaim O2O", className: "bg-[#eef2ef] text-[#11221a]" };
  return { label: "Penebusan Kasir", className: "bg-[#162e22] text-[#fcfbf9]" };
}

function extractReviewPath(html: string): string | null {
  const match = html.match(/\/boss-review\?token=[^"'\s<]+/);
  return match ? match[0] : null;
}

export function LogsClient({ data }: { data: LogsPayload }) {
  const router = useRouter();
  const [tab, setTab] = useState<LogTab>("timeline");
  const [category, setCategory] = useState<TimelineCategory>("ALL");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [selectedEmailId, setSelectedEmailId] = useState(data.emails[0]?.id || "");
  const [resetting, setResetting] = useState(false);
  const [resetMsg, setResetMsg] = useState<string | null>(null);

  const activeEmail = data.emails.find((email) => email.id === selectedEmailId) || data.emails[0];
  const activeReviewPath = activeEmail ? extractReviewPath(activeEmail.html) : null;

  const timeline = useMemo<TimelineEntry[]>(() => {
    const entries: TimelineEntry[] = [];

    for (const scan of data.scans) {
      entries.push({
        id: `scan-${scan.id}`,
        category: "SCAN_AI",
        badge: "Scan AI",
        title: `Pindai Harian (${scan.batchCount} batch)`,
        summary: `Lock key ${scan.lockKey} · ${scan.finishedAt ? "Selesai" : "Berjalan"}`,
        actor: "Stokita Agent",
        timestamp: scan.finishedAt || scan.startedAt,
        payload: scan,
      });
    }

    for (const audit of data.audits) {
      const cat = classifyAuditAction(audit.action);
      entries.push({
        id: `audit-${audit.id}`,
        category: cat,
        badge: categoryBadge(cat).label,
        title: audit.action,
        summary: audit.note || audit.entityId,
        actor: audit.actor,
        timestamp: audit.createdAt,
        payload: audit,
      });
    }

    for (const order of data.orders) {
      entries.push({
        id: `claim-${order.id}`,
        category: "CLAIM_O2O",
        badge: "Klaim O2O",
        title: `Klaim ${order.claimCode} · ${order.buyerName}`,
        summary: `${order.itemCount} unit · Total ${formatRupiah(order.total)}`,
        actor: order.buyerName,
        timestamp: order.createdAt,
        payload: order,
      });

      if (order.pickedUpAt) {
        entries.push({
          id: `pickup-${order.id}`,
          category: "POS_PICKUP",
          badge: "Penebusan Kasir",
          title: `Ditebus di Kasir · ${order.claimCode}`,
          summary: `${order.buyerName} · ${formatRupiah(order.total)}`,
          actor: "Kasir POS",
          timestamp: order.pickedUpAt,
          payload: order,
        });
      }
    }

    return entries.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }, [data.audits, data.orders, data.scans]);

  const filteredTimeline = useMemo(
    () => (category === "ALL" ? timeline : timeline.filter((item) => item.category === category)),
    [category, timeline]
  );

  async function handleDemoReset() {
    if (!window.confirm("Reset ulang etalase demo dan pesanan pembeli ke kondisi awal 8 SKU ritel?")) return;
    setResetting(true);
    setResetMsg(null);
    try {
      const response = await fetch("/api/demo/reset", { method: "POST" });
      const payload = (await response.json().catch(() => ({}))) as { message?: string; error?: string };
      if (response.ok) {
        setResetMsg(payload.message || "Etalase demo berhasil di-reset.");
        router.refresh();
      } else {
        setResetMsg(payload.error || "Gagal mereset etalase.");
      }
    } finally {
      setResetting(false);
    }
  }

  const tabs: Array<{ id: LogTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: "timeline", label: "Audit Trail", icon: ShieldCheck },
    { id: "emails", label: "Preview Email", icon: Mail },
    { id: "broadcasts", label: "Broadcast Telegram", icon: Radio },
  ];

  const filters: Array<{ id: TimelineCategory; label: string }> = [
    { id: "ALL", label: "Semua" },
    { id: "SCAN_AI", label: "Scan AI" },
    { id: "BOSS", label: "Persetujuan Bos" },
    { id: "CLAIM_O2O", label: "Klaim O2O" },
    { id: "POS_PICKUP", label: "Penebusan Kasir" },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#066839]">
            Transparansi Sistem
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#11221a] tracking-tight mt-0.5">
            Logs &amp; Audit Trail
          </h1>
          <p className="text-sm text-[#55665e] mt-0.5">
            Kronologi pindai AI, keputusan bos, klaim pembeli, penebusan kasir, dan pratinjau email.
          </p>
        </div>
        <button
          type="button"
          disabled={resetting}
          onClick={handleDemoReset}
          className="px-4 min-h-[44px] rounded-full border border-[#f5c2c0] bg-[#fce8e6] text-[#b3261e] font-bold text-xs inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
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

      {tab === "timeline" && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {filters.map((f) => {
              const active = category === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setCategory(f.id)}
                  className={`min-h-[38px] px-3.5 rounded-full text-xs font-bold border transition-colors cursor-pointer ${
                    active
                      ? "bg-[#11221a] text-[#fcfbf9] border-[#11221a]"
                      : "bg-[#fcfbf9] text-[#55665e] border-[#dce3de] hover:border-[#066839]"
                  }`}
                >
                  {f.label}
                </button>
              );
            })}
          </div>

          <div className="pos-card divide-y divide-[#e8ede9]">
            {filteredTimeline.length === 0 ? (
              <p className="p-8 text-sm text-[#55665e] text-center">
                Belum ada catatan untuk kategori ini.
              </p>
            ) : (
              filteredTimeline.map((entry) => {
                const badge = categoryBadge(entry.category);
                const expanded = expandedId === entry.id;
                return (
                  <div key={entry.id} className="p-4 space-y-2.5">
                    <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={`px-2 py-0.5 rounded text-[11px] font-bold ${badge.className}`}>
                            {badge.label}
                          </span>
                          <p className="font-bold text-sm text-[#11221a]">{entry.title}</p>
                        </div>
                        <p className="text-xs text-[#55665e]">{entry.summary}</p>
                        <p className="text-[11px] text-[#76857d]">Aktor: {entry.actor}</p>
                      </div>

                      <div className="flex items-center sm:flex-col sm:items-end justify-between gap-2 shrink-0">
                        <span className="text-xs font-semibold text-[#55665e] tabular-nums">
                          {formatWibDateTime(new Date(entry.timestamp))}
                        </span>
                        <button
                          type="button"
                          onClick={() => setExpandedId(expanded ? null : entry.id)}
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-[#066839] hover:underline cursor-pointer"
                        >
                          {expanded ? "Tutup Detail" : "Detail Teknis"}
                          {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </div>

                    {expanded && (
                      <pre className="p-3 rounded-xl bg-[#f5f3ee] border border-[#dce3de] text-[11px] font-mono text-[#11221a] overflow-x-auto">
                        {JSON.stringify(entry.payload, null, 2)}
                      </pre>
                    )}
                  </div>
                );
              })
            )}
          </div>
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
                  <span className="text-xs text-[#55665e] tabular-nums">
                    {formatWibDateTime(new Date(log.createdAt))}
                  </span>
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
                  <p className="text-[11px] text-[#55665e] mt-1 tabular-nums">
                    {formatWibDateTime(new Date(email.createdAt))}
                  </p>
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
