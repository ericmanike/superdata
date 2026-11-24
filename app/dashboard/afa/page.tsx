"use client";

import React, { useState, useEffect } from "react";
import { useDashboard } from "../DashboardContext";
import {
  Smartphone,
  User,
  CreditCard,
  MapPin,
  AlertCircle,
  Info,
  CheckCircle2,
  Loader2,
  UserPlus,
  ShoppingBag,
  RefreshCw,
} from "lucide-react";
import CopyButton from "@/components/ui/CopyButton";
import { formatCurrency } from "@/lib/utils";
import Link from "next/link";
import { toast } from "react-toastify";

export default function AFAOrdersPage() {
  const { data, refreshData } = useDashboard();
 
  // Form states
  const [fullName, setFullName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [ghanaCard, setGhanaCard] = useState("");
  const [location, setLocation] = useState("");

  const [afaPrice, setAfaPrice] = useState(5.0);
  const [orders, setOrders] = useState<any[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const fetchAfaData = async () => {
    try {
      const res = await fetch("/api/afa");
      if (res.ok) {
        const result = await res.json();
        if (result.price !== undefined) {
          setAfaPrice(Number(result.price));
        }
        if (Array.isArray(result.orders)) {
          setOrders(result.orders);
        }
      }
    } catch (err) {
      console.error("Error fetching dynamic AFA data:", err);
    } finally {
      setLoadingOrders(false);
    }
  };

  useEffect(() => {
    fetchAfaData();
  }, []);

  if (!data) return null;

  const user = data.user || { name: "User", email: "guest@hubsitedata.com", role: "user", walletBalance: 0 };
  const walletBalance = user.walletBalance ?? 0;
  const AFA_REGISTRATION_PRICE = afaPrice; // Dynamically loaded price
  const isBalanceInsufficient = walletBalance < AFA_REGISTRATION_PRICE;

  // Real-time Validation rules
  const isPhoneValid = /^\d{10}$/.test(phoneNumber);
  // Validates Ghana card format GHA-XXXXXXXXX-X (15 characters)
  const isGhanaCardValid = /^GHA-\d{9}-\d$/i.test(ghanaCard);
  const isNameValid = fullName.trim().length > 0;
  const isLocationValid = location.trim().length >= 3;


  // Auto-format Ghana Card input as user types
  const handleGhanaCardChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let val = e.target.value.toUpperCase();
    
    // Auto insert hyphens for GHA-XXXXXXXXX-X
    // Remove all characters except letters, numbers and hyphens
    val = val.replace(/[^A-Z0-9-]/g, "");
    
    // Auto insert hyphen after "GHA"
    if (val.length > 3 && val[3] !== "-") {
      val = val.slice(0, 3) + "-" + val.slice(3);
    }
    // Auto insert hyphen before the last character if length reaches 14/15
    if (val.length > 13 && val[13] !== "-") {
      val = val.slice(0, 13) + "-" + val.slice(13);
    }
    
    // Enforce max length of 15
    if (val.length <= 15) {
      setGhanaCard(val);
    }
  };

  const handleRegisterAFA = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    setSubmitSuccess(null);

    if (!isNameValid) {
      const msg = "Please enter your Full Name as it appears on your Ghana Card.";
      setSubmitError(msg);
      toast.error(msg);
      return;
    }
    if (!isPhoneValid) {
      const msg = "Please enter a valid 10-digit phone number.";
      setSubmitError(msg);
      toast.error(msg);
      return;
    }
    if (!isGhanaCardValid) {
      const msg = "Please enter a valid Ghana Card number in the format: GHA-XXXXXXXXX-X.";
      setSubmitError(msg);
      toast.error(msg);
      return;
    }
    if (!isLocationValid) {
      const msg = "Please enter a detailed location or address (minimum 3 characters).";
      setSubmitError(msg);
      toast.error(msg);
      return;
    }
    if (isBalanceInsufficient) {
      const msg = `Insufficient wallet balance. Available balance: ${formatCurrency(walletBalance)}. Required: ${formatCurrency(AFA_REGISTRATION_PRICE)}.`;
      setSubmitError(msg);
      toast.error(msg);
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/afa", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          fullName,
          phoneNumber,
          ghanaCard,
          location,
        }),
      });

      const responseData = await res.json();

      if (!res.ok) {
        throw new Error(responseData.error || "Failed to process AFA Registration.");
      }

      const successMsg = `AFA Registration successful for ${fullName} (${phoneNumber}). Wallet debited ${formatCurrency(
        AFA_REGISTRATION_PRICE
      )}.`;
      setSubmitSuccess(successMsg);
      toast.success(successMsg);

      // Trigger context refresh to sync stats, orders, and transactions with DB
      if (refreshData) {
        await refreshData();
      }
      await fetchAfaData();

      // Reset form
      setFullName("");
      setPhoneNumber("");
      setGhanaCard("");
      setLocation("");
    } catch (err: any) {
      const errorMsg = err.message || "Failed to process AFA Registration.";
      setSubmitError(errorMsg);
      toast.error(errorMsg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className=" w-[80%] m-auto space-y-6 animate-in fade-in duration-300">
      
      {/* Centered Registration Card (matching image) */}
      <div className="bg-white rounded-[10px] overflow-hidden shadow-sm hover:shadow-md transition-shadow duration-300">
        
        {/* Card Header matching dashboard theme */}
        <div className="bg-[#162B64] py-6 px-6 sm:px-8 text-center text-white flex flex-col items-center justify-center gap-1.5 shadow-inner">
          <div className="bg-white/10 p-2 rounded-2xl flex items-center justify-center shrink-0">
            <Smartphone className="h-6 w-6 text-white shrink-0" />
          </div>
          <h3 className="font-black text-white text-lg tracking-wider uppercase flex items-center gap-1.5 mt-1 select-none">
            AFA Registration
          </h3>
          <p className="text-[11px] font-semibold text-blue-100 leading-relaxed max-w-sm">
            Register for AFA Calltime Package for {formatCurrency(AFA_REGISTRATION_PRICE)} - Stay connected with affordable rates
          </p>
        </div>

        {/* Card Body */}
        <div className="p-6 sm:p-8 space-y-6">
          
          <form onSubmit={handleRegisterAFA} className="space-y-5">
            
            {submitSuccess && (
              <div className="p-4 bg-emerald-50 text-emerald-800 text-xs font-bold rounded-2xl border border-emerald-100 flex gap-2.5 items-start">
                <CheckCircle2 size={16} className="text-emerald-500 shrink-0 mt-0.5" />
                <span>{submitSuccess}</span>
              </div>
            )}
            {submitError && (
              <div className="p-4 bg-red-50 text-red-800 text-xs font-bold rounded-2xl border border-red-100 flex gap-2.5 items-start">
                <AlertCircle size={16} className="text-red-500 shrink-0 mt-0.5" />
                <span>{submitError}</span>
              </div>
            )}

            {/* 1. Full Name */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-black text-slate-500 uppercase tracking-wider pl-0.5 select-none">
                Full Name <span className="text-red-500">*</span>
              </label>
              <div className="relative flex items-center">
                <User size={16} className="absolute left-4 text-slate-400 shrink-0" />
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Enter Full Name"
                  className="block w-full rounded-xl border border-slate-200 bg-slate-50/60 py-3 pl-11 pr-4 text-xs font-bold text-slate-800 placeholder-slate-400 outline-none transition-all focus:border-[#1e3a8a] focus:bg-white focus:ring-2 focus:ring-blue-100"
                />
              </div>
              <p className="text-[10px] text-slate-400 font-semibold pl-1 select-none">
                Name as it appears on Ghana Card
              </p>
            </div>

            {/* 2. Phone Number */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-black text-slate-500 uppercase tracking-wider pl-0.5 select-none">
                Phone Number <span className="text-red-500">*</span>
              </label>
              <div className="relative flex items-center">
                <Smartphone size={16} className="absolute left-4 text-slate-400 shrink-0" />
                <input
                  type="tel"
                  required
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value.replace(/\D/g, "").slice(0, 10))}
                  placeholder="0241234567"
                  className="block w-full rounded-xl border border-slate-200 bg-slate-50/60 py-3 pl-11 pr-4 text-xs font-bold text-slate-800 placeholder-slate-400 outline-none transition-all focus:border-[#1e3a8a] focus:bg-white focus:ring-2 focus:ring-blue-100"
                />
              </div>
              <p className="text-[10px] text-slate-400 font-semibold pl-1 select-none">
                Enter 10-digit Ghana number
              </p>
            </div>

            {/* 3. Ghana Card Number */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-black text-slate-500 uppercase tracking-wider pl-0.5 select-none">
                Ghana Card Number <span className="text-red-500">*</span>
              </label>
              <div className="relative flex items-center">
                <CreditCard size={16} className="absolute left-4 text-slate-400 shrink-0" />
                <input
                  type="text"
                  required
                  value={ghanaCard}
                  onChange={handleGhanaCardChange}
                  placeholder="GHA-123456789-1"
                  className="block w-full rounded-xl border border-slate-200 bg-slate-50/60 py-3 pl-11 pr-4 text-xs font-bold text-slate-800 placeholder-slate-400 outline-none transition-all focus:border-[#1e3a8a] focus:bg-white focus:ring-2 focus:ring-blue-100"
                />
              </div>
              <p className="text-[10px] text-slate-400 font-semibold pl-1 select-none">
                Format: GHA-XXXXXXXXX-X (15 characters)
              </p>
            </div>

            {/* 4. Location/Address */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-black text-slate-500 uppercase tracking-wider pl-0.5 select-none">
                Location/Address <span className="text-red-500">*</span>
              </label>
              <div className="relative flex items-start">
                <MapPin size={16} className="absolute left-4 top-3.5 text-slate-400 shrink-0" />
                <textarea
                  required
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Enter your detailed location or address"
                  rows={3}
                  className="block w-full rounded-xl border border-slate-200 bg-slate-50/60 py-3.5 pl-11 pr-4 text-xs font-bold text-slate-800 placeholder-slate-400 outline-none transition-all focus:border-[#1e3a8a] focus:bg-white focus:ring-2 focus:ring-blue-100 resize-none"
                />
              </div>
              <p className="text-[10px] text-slate-400 font-semibold pl-1 select-none">
                Provide your current residential address (minimum 3 characters)
              </p>
            </div>

            {/* Dynamic Balance & Warning Panels Stack (matching image format) */}
            <div className="space-y-2 pt-2">
              
              {/* Available Balance Box */}
              <div className={`p-3.5 rounded-xl border flex gap-3.5 items-center justify-start text-[11px] font-black uppercase tracking-wider select-none ${
                isBalanceInsufficient 
                  ? "bg-red-50 text-red-700 border-red-100" 
                  : "bg-emerald-50 text-emerald-800 border-emerald-100"
              }`}>
                <Info size={16} className={isBalanceInsufficient ? "text-red-500" : "text-emerald-500"} />
                <div className="flex flex-col sm:flex-row justify-between w-full gap-1">
                  <span>Registration Fee: {formatCurrency(AFA_REGISTRATION_PRICE)}</span>
                  <span className="sm:text-right font-medium text-slate-400">Available Balance: {formatCurrency(walletBalance)}</span>
                </div>
              </div>

              {/* Insufficient Wallet Warning Box */}
              {isBalanceInsufficient && (
                <div className="p-3.5 bg-red-50 text-red-800 text-[11.5px] font-bold rounded-xl border border-red-100 flex gap-2.5 items-center">
                  <AlertCircle size={16} className="text-red-500 shrink-0" />
                  <span>
                    Insufficient balance. Please{" "}
                    <Link href="/dashboard/wallet" className="underline text-red-950 hover:opacity-90 font-extrabold">
                      top up your wallet
                    </Link>
                    .
                  </span>
                </div>
              )}
            </div>

            {/* Submit Action Button */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3.5 rounded-xl text-xs font-bold uppercase tracking-widest flex items-center justify-center gap-2.5 transition-all duration-200 select-none shadow-sm cursor-pointer bg-[#162B64] hover:opacity-90 text-white active:scale-[0.99] hover:shadow-md disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="animate-spin h-4 w-4 text-white" /> Registering Package...
                </>
              ) : (
                <>
                  <UserPlus size={15} /> Continue - Pay {formatCurrency(AFA_REGISTRATION_PRICE)}
                </>
              )}
            </button>

          </form>
        </div>
      </div>

      {/* User AFA Orders Section */}
      <div className="bg-white rounded-[10px] overflow-hidden shadow-sm hover:shadow-md transition-shadow duration-300">
        <div className="p-4 sm:p-5 border-b border-zinc-100 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-blue-50 text-[#162B64] rounded-lg">
              <ShoppingBag size={18} />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-sm sm:text-base flex items-center gap-2">
                My AFA Registrations
                <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                  {orders.length}
                </span>
              </h3>
              <p className="text-[11px] text-slate-500 font-medium">Track your submitted AFA registrations and current status</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setLoadingOrders(true);
              fetchAfaData();
            }}
            className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
            title="Refresh registrations"
          >
            <RefreshCw size={15} className={loadingOrders ? "animate-spin text-blue-600" : ""} />
          </button>
        </div>

        <div className="p-4 sm:p-5">
          {loadingOrders ? (
            <div className="py-8 flex flex-col items-center justify-center gap-2 text-slate-400">
              <Loader2 className="animate-spin h-6 w-6 text-[#162B64]" />
              <p className="text-xs font-medium">Loading your AFA registrations...</p>
            </div>
          ) : orders.length === 0 ? (
            <div className="py-10 text-center text-slate-400 space-y-2">
              <ShoppingBag size={32} className="mx-auto opacity-30 text-slate-400" />
              <p className="text-xs font-semibold text-slate-600">No AFA registrations yet</p>
              <p className="text-[11px] text-slate-400">Your submitted AFA packages will show here after registration.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {orders.map((order) => {
                const status = (order.status || "pending").toLowerCase();
                const statusBadgeClass =
                  status === "delivered" || status === "completed"
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                    : status === "processing"
                    ? "bg-blue-50 text-blue-700 border-blue-200"
                    : status === "failed"
                    ? "bg-rose-50 text-rose-700 border-rose-200"
                    : status === "refunded"
                    ? "bg-purple-50 text-purple-700 border-purple-200"
                    : "bg-amber-50 text-amber-700 border-amber-200";

                return (
                  <div
                    key={order._id || order.transaction_id}
                    className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-white hover:border-slate-300 transition-all space-y-3"
                  >
                    {/* Header: Transaction ID, Date, and Status */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-xs font-bold text-slate-700">
                          #{order.transaction_id}
                        </span>
                        <CopyButton text={order.transaction_id} className="text-xs" />
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="text-[11px] text-slate-400 font-medium">
                          {new Date(order.createdAt).toLocaleDateString(undefined, {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                          })}
                        </span>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider border ${statusBadgeClass}`}
                        >
                          {status}
                        </span>
                      </div>
                    </div>

                    {/* Registrant details */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 border-t border-slate-200/60 text-xs">
                      <div>
                        <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">
                          Registrant
                        </span>
                        <span className="font-bold text-slate-800 block truncate">
                          {order.fullName || "—"}
                        </span>
                        <span className="text-[11px] text-slate-500 font-semibold flex items-center gap-1 mt-0.5">
                          <Smartphone size={11} className="text-slate-400" />
                          {order.phoneNumber}
                        </span>
                      </div>

                      <div>
                        <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">
                          Ghana Card
                        </span>
                        <span className="font-mono font-bold text-slate-800 text-[11px] block mt-0.5">
                          {order.ghanaCard || "—"}
                        </span>
                        <span className="text-[11px] text-slate-500 font-semibold block mt-0.5 truncate" title={order.location}>
                          <MapPin size={11} className="inline text-slate-400 mr-1" />
                          {order.location || "—"}
                        </span>
                      </div>

                      <div className="sm:text-right flex sm:flex-col justify-between items-center sm:items-end">
                        <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">
                          Fee Paid
                        </span>
                        <span className="font-black text-slate-900 text-sm sm:text-base mt-0.5">
                          {formatCurrency(order.price || afaPrice)}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
