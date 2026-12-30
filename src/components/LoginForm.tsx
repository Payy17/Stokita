"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Loader2, Lock, Mail } from "lucide-react";

export function LoginForm({ defaultEmail }: { defaultEmail: string }) {
  const router = useRouter();
  const [email, setEmail] = useState(defaultEmail);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const payload = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        setError(payload.error || "Login gagal. Periksa koneksi database.");
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Koneksi ke server gagal.");
    } finally {
      setLoading(false);
    }
  }

  async function handleDemoLogin() {
    setError(null);
    setLoading(true);
    try {
      const response = await fetch("/api/auth/demo-login", { method: "POST" });
      const payload = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        setError(payload.error || "Login demo gagal.");
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Koneksi ke server gagal.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label htmlFor="email" className="block text-xs font-bold text-[#566260] mb-1.5">
          Email Karyawan
        </label>
        <div className="relative">
          <Mail className="w-4 h-4 text-[#566260] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            id="email"
            type="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="staf@stokita.demo"
            className="pos-input w-full pl-9 pr-3 text-sm"
          />
        </div>
      </div>

      <div>
        <label htmlFor="password" className="block text-xs font-bold text-[#566260] mb-1.5">
          Kata Sandi
        </label>
        <div className="relative">
          <Lock className="w-4 h-4 text-[#566260] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            id="password"
            type={showPassword ? "text" : "password"}
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Masukkan kata sandi"
            className="pos-input w-full pl-9 pr-11 text-sm"
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label="Tampilkan kata sandi"
            className="absolute right-1 top-1/2 -translate-y-1/2 min-w-[40px] min-h-[40px] flex items-center justify-center text-[#566260] hover:text-[#17201f] cursor-pointer"
          >
            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-[#fce8e6] text-xs font-semibold text-[#b3261e]">
          {error}
        </div>
      )}

      <button
        type="submit"
        disabled={loading}
        className="w-full h-11 rounded-xl bg-[#ffc94a] hover:bg-[#f2bb3a] text-[#17201f] font-bold text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 transition-colors"
      >
        {loading && <Loader2 className="w-4 h-4 animate-spin" />}
        Masuk
      </button>

      <div className="relative flex items-center py-0.5">
        <span className="flex-1 h-px bg-[#e6e6e0]" />
        <span className="px-3 text-[11px] font-medium text-[#7c8785]">atau</span>
        <span className="flex-1 h-px bg-[#e6e6e0]" />
      </div>

      <button
        type="button"
        disabled={loading}
        onClick={handleDemoLogin}
        className="w-full h-11 rounded-xl border border-[#0b6b66]/35 bg-[#e3f1ef]/70 hover:bg-[#d5ebe7] text-[#0b6b66] font-bold text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 transition-colors"
      >
        Masuk sebagai Akun Demo (1-Klik)
      </button>
    </form>
  );
}
