"use client";

import React, { useState } from "react";
import { toast } from "react-toastify";
import { X, Landmark, Loader2, ArrowRight } from "lucide-react";
import { formatCurrency } from "@/lib/utils";

interface WithdrawalModalProps {
  isOpen: boolean;
  onClose: () => void;
  maxAmount: number;
  onSuccess: (amount: number) => void;
}

export default function WithdrawalModal({
  isOpen,
  onClose,
  maxAmount,
  onSuccess,
}: WithdrawalModalProps) {
  const [amount, setAmount] = useState<string>("");
  const [phoneNumber, setPhoneNumber] = useState<string>("");
  const [momoName, setMomoName] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const numericAmount = parseFloat(amount);
    if (isNaN(numericAmount) || numericAmount < 10) {
      toast.error("Minimum withdrawal amount is GH₵ 10.00");
      return;
    }

    if (numericAmount > maxAmount) {
      toast.error(`Amount exceeds your available commission balance of ${formatCurrency(maxAmount)}`);
      return;
    }

    const cleanPhone = phoneNumber.trim().replace(/\s+/g, "");
    if (!/^\d{10}$/.test(cleanPhone)) {
      toast.error("Please enter a valid 10-digit Mobile Money phone number");
      return;
    }

    if (!momoName.trim()) {
      toast.error("Mobile Money account holder name is required");
      return;
    }

    try {
      setLoading(true);
      const res = await fetch("/api/agent/withdraw", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: numericAmount,
          phoneNumber: cleanPhone,
          momoName: momoName.trim(),
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        toast.error(data.error || "Failed to process withdrawal request.");
        return;
      }

      setAmount("");
      setPhoneNumber("");
      setMomoName("");
      onSuccess(numericAmount);
    } catch (err) {
      console.error("Error submitting withdrawal:", err);
      toast.error("An error occurred submitting withdrawal. Please try again.");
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
          <div className="h-14 w-14 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center mx-auto shadow-inner">
            <Landmark size={30} />
          </div>
          <h3 className="text-xl font-black text-slate-900 tracking-tight">
            Withdraw Commission Profits
          </h3>
          <p className="text-xs text-slate-500 font-semibold leading-relaxed">
            Transfer your reseller store commissions directly to your Mobile Money account.
          </p>
        </div>

        <div className="rounded-2xl bg-slate-50 border border-slate-100 p-4 flex items-center justify-between">
          <span className="text-xs font-bold text-slate-500">Available Balance:</span>
          <span className="text-base font-black text-emerald-600">
            {formatCurrency(maxAmount)}
          </span>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Withdrawal Amount (GH₵)
            </label>
            <input
              type="number"
              step="0.01"
              min="10"
              max={maxAmount}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="e.g. 50.00"
              required
              className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-900 focus:outline-none focus:border-amber-400 transition"
            />
            <p className="text-[10px] text-slate-400 mt-1 font-medium">
              Minimum withdrawal: GH₵ 10.00
            </p>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              MoMo Phone Number
            </label>
            <input
              type="tel"
              maxLength={10}
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value.replace(/[^0-9]/g, ""))}
              placeholder="024XXXXXXX"
              required
              className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-900 focus:outline-none focus:border-amber-400 transition"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              MoMo Account Name
            </label>
            <input
              type="text"
              value={momoName}
              onChange={(e) => setMomoName(e.target.value)}
              placeholder="Account holder's full name"
              required
              className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-900 focus:outline-none focus:border-amber-400 transition"
            />
          </div>

          <div className="pt-2 flex gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="flex-1 py-3 text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || maxAmount < 10}
              className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold text-xs uppercase tracking-wider rounded-xl shadow-md transition flex items-center justify-center gap-1.5 cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 size={15} className="animate-spin" /> Processing...
                </>
              ) : (
                <>
                  Confirm <ArrowRight size={15} />
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

