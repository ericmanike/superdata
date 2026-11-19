"use client";

import React, { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { toast } from "react-toastify";
import { X, ShieldCheck, Sparkles, Loader2, ArrowRight } from "lucide-react";
import Link from "next/link";
import { formatCurrency } from "@/lib/utils";

interface RoleUpgradeModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function RoleUpgradeModal({
  isOpen,
  onClose,
}: RoleUpgradeModalProps) {
  const { data: session, update } = useSession();
  const [loading, setLoading] = useState(false);
  const [fee, setFee] = useState<number>(30);

  useEffect(() => {
    fetch("/api/agent-price")
      .then((r) => r.json())
      .then((d) => {
        if (d.price !== undefined) setFee(Number(d.price));
      })
      .catch(() => {});
  }, []);

  if (!isOpen) return null;

  const handleUpgrade = async () => {
    if (!session?.user?.email) {
      toast.error("Please login to continue");
      return;
    }

    try {
      setLoading(true);
      const res = await fetch("/api/registerAgent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: session.user.email }),
      });

      const data = await res.json();

      if (!res.ok) {
        toast.error(data.message || "Failed to upgrade to agent");
        return;
      }

      toast.success(data.message || "Successfully upgraded to Agent!");
      if (update) {
        await update({ role: "agent" });
      }
      setTimeout(() => {
        window.location.reload();
      }, 800);
    } catch (err) {
      console.error("Error upgrading role:", err);
      toast.error("An error occurred while upgrading to agent.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="relative w-full max-w-md bg-white rounded-3xl p-6 sm:p-8 shadow-2xl border border-slate-100 text-slate-900 space-y-5">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition-colors"
          disabled={loading}
        >
          <X size={20} />
        </button>

        <div className="text-center space-y-2">
          <div className="h-14 w-14 bg-amber-50 text-amber-500 rounded-2xl flex items-center justify-center mx-auto shadow-inner">
            <ShieldCheck size={32} />
          </div>
          <h3 className="text-xl font-black text-slate-900 tracking-tight">
            Upgrade to Agent Role
          </h3>
          <p className="text-xs text-slate-500 font-semibold leading-relaxed">
            Unlock your personal internet data reseller storefront, configure custom price markups, and withdraw profit commissions.
          </p>
        </div>

        <div className="rounded-2xl bg-amber-50/70 border border-amber-200/60 p-4 space-y-2.5">
          <div className="flex items-center justify-between text-xs font-bold text-slate-700">
            <span>One-Time Upgrade Fee:</span>
            <span className="text-sm font-black text-amber-900">{formatCurrency(fee)}</span>
          </div>
          <div className="text-[11px] text-slate-500 leading-tight">
            Fee will be deducted directly from your wallet balance.
          </div>
        </div>

        <div className="space-y-2 text-xs font-semibold text-slate-700">
          <div className="flex items-center gap-2">
            <Sparkles size={14} className="text-amber-500 shrink-0" />
            <span>Dedicated public storefront URL</span>
          </div>
          <div className="flex items-center gap-2">
            <Sparkles size={14} className="text-amber-500 shrink-0" />
            <span>Set your own price markups on all packages</span>
          </div>
          <div className="flex items-center gap-2">
            <Sparkles size={14} className="text-amber-500 shrink-0" />
            <span>Instant MoMo profit withdrawals</span>
          </div>
        </div>

        <div className="pt-2 flex flex-col gap-2.5">
          <button
            onClick={handleUpgrade}
            disabled={loading}
            className="w-full py-3.5 bg-amber-400 hover:bg-amber-300 disabled:opacity-60 text-slate-950 font-black text-xs uppercase tracking-wider rounded-xl shadow-md transition-all active:scale-[0.98] flex items-center justify-center gap-2 cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 size={16} className="animate-spin" /> Upgrading...
              </>
            ) : (
              <>
                <ShieldCheck size={18} /> Confirm Upgrade - {formatCurrency(fee)}
              </>
            )}
          </button>

          <Link
            href="/dashboard/wallet"
            onClick={onClose}
            className="w-full py-2.5 text-center text-xs font-bold text-slate-500 hover:text-slate-800 transition-colors flex items-center justify-center gap-1"
          >
            Need to fund your wallet? Go to Wallet <ArrowRight size={14} />
          </Link>
        </div>
      </div>
    </div>
  );
}

