"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {  AlertTriangle, Search, ChevronDown, MessageCircle } from "lucide-react";
import BundleCard from "@/components/ui/BundleCard";
import NologinbuyModal from "@/components/ui/NologinbuyModal";
import { toast, ToastContainer } from "react-toastify";
import Loader from "@/app/loading";
import MoolrePay from "@moolre/moolrejs";
import { useSession } from "next-auth/react";


export default function StorefrontPage() {
  const params = useParams();
  const slug = params.slug as string;

  const [store, setStore] = useState<any>(null);
  const [dbBundles, setDbBundles] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [buyPhoneNumber, setBuyPhoneNumber] = useState("");
  const [buyBundle, setBuyBundle] = useState<any | null>(null);
  const [isPurchasing, setIsPurchasing] = useState(false);
  const [purchaseSuccess, setPurchaseSuccess] = useState<string | null>(null);
  const [purchaseError, setPurchaseError] = useState<string | null>(null);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [activeCarrier, setActiveCarrier] = useState<"mtn" | "telecel" | "airteltigo">("mtn");
  const [showTracker, setShowTracker] = useState(false);
  const [trackingCode, setTrackingCode] = useState("");
  const [trackingResult, setTrackingResult] = useState<any[] | string | null>(null);
    const { data: session } = useSession();
  const [isSearching, setIsSearching] = useState(false);

  useEffect(() => {
    const fetchStoreDetails = async () => {
      try {
        setLoading(true);
        const res = await fetch(`/api/store/${slug}`);
        if (res.ok) {
          const data = await res.json();
          setStore(data.store);
          setDbBundles(data.bundles || []);
        } else {
          setNotFound(true);
        }
      } catch (err) {
        console.error("Failed to load storefront data:", err);
        setNotFound(true);
      } finally {
        setLoading(false);
      }
    };
    if (slug) {
      fetchStoreDetails();
    }
  }, [slug]);



  const handleBuyClick = (bundle: any) => {
    setBuyBundle(bundle);
    setPurchaseError(null);
    setPurchaseSuccess(null);
    setIsConfirmOpen(true);
  };

const handlePayment = async () => {
    if (!session?.user?.email) {
      toast.error("Please login to purchase");
      return;
    }
    if (!buyPhoneNumber) {
      toast.error("Please enter a phone number");
      return;
    }

    const username = process.env.NEXT_PUBLIC_MOOLRE_USERNAME || "";
    const publicKey = process.env.NEXT_PUBLIC_MOOLRE_PK || "";
    const accountNumber = process.env.NEXT_PUBLIC_MOOLRE_ACCOUNT_NUMBER || "";

    if (!publicKey || !username || !accountNumber) {
      toast.error("Moolre payment configuration missing. Please check credentials.");
      return;
    }

    setIsPurchasing(true);
    try {
      const popup = new MoolrePay(); 
      const reference = "agent_"+buyBundle.id+"_" +store.agentId+"_" + buyPhoneNumber;

      await popup.checkout({
        username,
        publicKey,
        accountNumber,
        amount: buyBundle.price,
        email: session.user.email,
        externalRef: reference,
        currency: "GHS",
    
        onSuccess: async (transaction: any) => {
          console.log("Moolre callback response:", transaction);
          try {
            

            
          } catch (e) {
            console.error("Order completion error:", e);
            toast.error("Network error processing order");
            setIsPurchasing(false);
          }
        },
        onCancel: () => {
          console.log("Moolre payment cancelled");
          toast.info("Payment cancelled");
          
  console.log("Moolre checkout", reference);
  alert(reference)
          setIsPurchasing(false);
        },
        onError: (err: any) => {
          console.error("Moolre payment error:", err);
          toast.error("Error initializing or completing Moolre payment");
          setIsPurchasing(false);
        },
        onClose: () => {
          console.log("Moolre window closed");
          setIsPurchasing(false);
        },
      });
    } catch (err) {
      console.error("Moolre setup error:", err);
      toast.error("Error initializing Moolre payment system");
      setIsPurchasing(false);
    }
  };

  const handleTrackSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const phone = trackingCode.trim();
    if (!phone) return;

    setIsSearching(true);
    setTrackingResult(null);

    try {
      const res = await fetch(`/api?phoneNumber=${encodeURIComponent(phone)}`);
      const data = await res.json();
      
      if (res.ok && data.found) {
        setTrackingResult(data.orders || []);
      } else {
        setTrackingResult(data.error || "No orders found for this phone number.");
      }
    } catch (err) {
      console.error(err);
      setTrackingResult("An error occurred while tracking your order. Please try again.");
    } finally {
      setIsSearching(false);
    }
  };

  const getActiveBundles = () => {
    const carrierMap: Record<string, string> = {
      mtn: "MTN",
      telecel: "Telecel",
      airteltigo: "AirtelTigo",
    };
    const targetNetwork = carrierMap[activeCarrier] || "MTN";
    return dbBundles.filter((b) => b.network === targetNetwork);
  };

  if (loading) {
    return <Loader />;
  }

  if (notFound || !store) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center bg-[#f8fafc] px-4">
        <div className="bg-white rounded-3xl p-8 border border-slate-100 max-w-sm w-full text-center space-y-4 shadow-sm">
          <div className="mx-auto w-12 h-12 rounded-full bg-red-50 text-red-500 flex items-center justify-center">
            <AlertTriangle size={24} />
          </div>
          <h3 className="font-black text-slate-900 text-lg">Storefront Offline</h3>
          <p className="text-xs text-slate-500 leading-relaxed">
            This storefront slug link is invalid, suspended, or does not exist. Please check the URL and try again.
          </p>
          <Link
            href="/"
            className="inline-block px-6 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs uppercase tracking-wider rounded-xl transition-all shadow-sm"
          >
            Back to Home
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full bg-[#f8fafc] text-slate-800 font-sans antialiased pb-20">
      <ToastContainer />
      
      {/* Brand Header */}
      <header className="sticky top-0 z-50 flex h-14 w-full items-center justify-between bg-white px-4 border-b border-slate-100 shadow-sm sm:px-6 md:px-10 lg:px-16">
      

      <div className="rounded-full bg-gradient-to-tr from-[#1e3a8a] to-[#2563eb] border border-blue-600/20 w-10 h-10 flex items-center justify-center text-white font-black text-base shadow-md select-none">
        {store?.name ? store.name.charAt(0).toUpperCase() : "S"}
      </div>

        {store.whatsappSupport && (
          <a
            href={`https://wa.me/${store.whatsappSupport.replace(/[^0-9]/g, "")}`}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-1.5 px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl text-xs font-bold transition-all shadow-sm active:scale-[0.98] select-none cursor-pointer"
          >
            <MessageCircle size={15} /> Contact Support
          </a>
        )}
      </header>

      {/* Main Wrapper */}
      <main className="mx-auto w-full max-w-[840px] px-4 pt-4 sm:px-6 md:pt-6">
        
        {/* Store Title Section */}
        <div className="mb-4 space-y-1 text-left bg-gradient-to-r from-blue-50 to-indigo-50/30 px-4 py-3 sm:px-5 sm:py-3.5 rounded-2xl border border-slate-200/60 shadow-xs">
          <h1 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight">
            {store.name}
          </h1>
          <p className="text-xs text-slate-500 leading-relaxed max-w-xl">
            {store.description || "Welcome to my storefront! Browse cheap and affordable bundles below and pay with MoMo."}
          </p>
        </div>

        {/* Duplicate Warning */}
        <div className="space-y-2.5 mb-4">
          <div className="flex items-center gap-2.5 rounded-xl border border-amber-200 bg-[#fffbeb] px-3.5 py-2 shadow-xs">
            <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" strokeWidth={2} />
            <p className="text-[11px] leading-snug text-amber-900">
              <span className="font-bold">Important:</span> Avoid duplicate orders for the same phone number at the same time; duplicates are rejected without refund.
            </p>
          </div>

          {/* Interactive Order Tracker */}
          <div className="overflow-hidden rounded-2xl border border-[#F54A00]/30 bg-[#F54A00] text-white shadow-md">
            <button
              onClick={() => setShowTracker(!showTracker)}
              className="flex w-full items-center justify-between p-4 text-left cursor-pointer transition-colors hover:bg-[#e04300]"
            >
              <div className="flex gap-3.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/15 text-white">
                  <Search className="h-5.5 w-5.5" strokeWidth={2} />
                </div>
                <div className="space-y-0.5">
                  <span className="text-[14px] font-bold block">
                    Track Your Order
                  </span>
                  <span className="text-xs text-orange-100 font-medium">
                    Check delivery status by phone number
                  </span>
                </div>
              </div>
              <ChevronDown
                className={`h-4.5 w-4.5 text-orange-100 transition-transform duration-250 ${
                  showTracker ? "rotate-180" : ""
                }`}
                strokeWidth={2.5}
              />
            </button>

            {/* Tracker Form */}
            {showTracker && (
              <div className="border-t border-[#e04300] bg-[#e04300] p-5 space-y-4 animate-in slide-in-from-top duration-200">
                <form onSubmit={handleTrackSearch} className="flex gap-2.5">
                  <input
                    type="text"
                    required
                    value={trackingCode}
                    onChange={(e) => setTrackingCode(e.target.value)}
                    placeholder="Enter phone number"
                    className="block flex-1 rounded-xl border border-white/30 bg-white px-4 py-3 text-base text-slate-900 placeholder-slate-400 outline-none focus:ring-2 focus:ring-white focus:border-white shadow-inner"
                  />
                  <button
                    type="submit"
                    disabled={isSearching}
                    className="rounded-xl bg-[#272F40] px-5 py-3 text-xs font-bold text-white shadow hover:bg-[#1e2533] transition-colors disabled:opacity-50"
                  >
                    {isSearching ? "Searching..." : "Track"}
                  </button>
                </form>

                {/* Tracker outputs */}
                {trackingResult && (
                  <div className="rounded-xl bg-[#272F40] p-4 border border-white/10 text-xs font-medium leading-relaxed animate-in fade-in duration-300">
                    {typeof trackingResult === "string" ? (
                      <p className="text-slate-300">{trackingResult}</p>
                    ) : trackingResult.length === 0 ? (
                      <p className="text-slate-300">No orders found for this phone number.</p>
                    ) : (
                      <div className="space-y-3">
                        <p className="font-bold text-white border-b border-white/15 pb-1.5 mb-2">
                          Recent Orders Found ({trackingResult.length})
                        </p>
                        <div className="divide-y divide-white/10 max-h-[280px] overflow-y-auto pr-1 space-y-3">
                          {trackingResult.map((order: any, idx: number) => (
                            <div key={order.transaction_id || idx} className="pt-2.5 first:pt-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                              <div className="flex items-center gap-3">
                                <div className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg text-xs font-black shadow-xs ${
                                  order.network?.toUpperCase().includes('MTN')
                                    ? 'bg-[#feb400] text-slate-950'
                                    : order.network?.toUpperCase().includes('TELECEL')
                                    ? 'bg-[#df0000] text-white'
                                    : 'bg-[#0066b3] text-white'
                                }`}>
                                  {order.network?.[0] || 'N'}
                                </div>
                                <div>
                                  <div className="flex items-center gap-2">
                                    <span className="font-bold text-white">{order.network} {order.bundleName}</span>
                                    <span className="text-[10px] font-mono text-slate-400">#{order.transaction_id ? (order.transaction_id.length > 10 ? order.transaction_id.slice(0, 10) + "..." : order.transaction_id) : ""}</span>
                                  </div>
                                  <div className="text-[10px] text-slate-300 mt-0.5">
                                    Recipient: {order.phoneNumber} • {new Date(order.createdAt).toLocaleString()}
                                  </div>
                                </div>
                              </div>
                              <div className="flex items-center justify-between sm:justify-end gap-3">
                                <span className="font-extrabold text-white">GH₵{order.price?.toFixed(2)}</span>
                                 <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider
                                   ${order.status === "delivered" || order.status === "completed" ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30" :
                                     order.status === "failed" ? "bg-rose-500/20 text-rose-300 border border-rose-500/30" :
                                     order.status === "processing" ? "bg-sky-500/20 text-sky-300 border border-sky-500/30" :
                                     order.status === "refunded" ? "bg-purple-500/20 text-purple-300 border border-purple-500/30" :
                                     "bg-amber-500/20 text-amber-300 border border-amber-500/30"}`}>
                                  {order.status}
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Carrier Selection Tabs */}
        <div className="mb-6 flex flex-wrap gap-2.5">
          {/* MTN tab */}
          <button
            onClick={() => setActiveCarrier("mtn")}
            className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition-all cursor-pointer ${
              activeCarrier === "mtn"
                ? "bg-[#fbcb08] text-black shadow-sm border border-[#eab308]"
                : "bg-white border border-black text-black hover:bg-slate-50"
            }`}
          >
            MTN
          </button>
          
          {/* Telecel tab */}
          <button
            onClick={() => setActiveCarrier("telecel")}
            className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition-all cursor-pointer ${
              activeCarrier === "telecel"
                ? "bg-rose-600 text-white shadow-sm border border-rose-700"
                : "bg-white border border-black text-black hover:bg-slate-50"
            }`}
          >
            Telecel
          </button>

          {/* AirtelTigo tab */}
          <button
            onClick={() => setActiveCarrier("airteltigo")}
            className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition-all cursor-pointer ${
              activeCarrier === "airteltigo"
                ? "bg-violet-600 text-white shadow-sm border border-violet-700"
                : "bg-white border border-black text-black hover:bg-slate-50"
            }`}
          >
            AirtelTigo
          </button>
        </div>

        {/* Pricing Subline */}
        <div className="mb-6 rounded-xl border border-dashed border-indigo-200 bg-indigo-50/30 py-2.5 px-4 text-center">
          <p className="text-[11px] font-bold text-indigo-600 tracking-wide uppercase">
            No account needed • Pay with MoMo • Instantly delivered
          </p>
        </div>

        {/* Bundles Grid */}
        {getActiveBundles().length === 0 ? (
          <div className="text-center py-16 text-slate-400 text-xs font-semibold bg-white rounded-[24px] border border-slate-100">
            No active bundles available for {activeCarrier.toUpperCase()}.
          </div>
        ) : (
          <div className="mb-10 grid grid-cols-2 md:grid-cols-3 gap-3">
            {getActiveBundles().map((bundle) => {
              const networkMap: Record<string, string> = {
                mtn: "MTN",
                telecel: "Telecel",
                airteltigo: "AirtelTigo",
              };
              const network = networkMap[activeCarrier] || "MTN";

              return (
                <BundleCard
                  key={bundle.id}
                  network={network}
                  name={bundle.name}
                  price={bundle.price}
                  onBuy={() => handleBuyClick(bundle)}
                  onClick={() => handleBuyClick(bundle)}
                />
              );
            })}
          </div>
        )}
      </main>

      {/* Confirmation Purchase Modal */}
      <NologinbuyModal
        isOpen={isConfirmOpen}
        onClose={() => {
          setIsConfirmOpen(false);
          setBuyBundle(null);
          setPurchaseSuccess(null);
          setPurchaseError(null);
        }}
        bundle={buyBundle ? {
          id: buyBundle.id,
          name: buyBundle.name,
          price: buyBundle.price,
          size: parseFloat(buyBundle.name.replace("GB", "")) || 0
        } : null}
        network={activeCarrier === "mtn" ? "MTN" : activeCarrier === "telecel" ? "Telecel" : "AirtelTigo"}
        phoneNumber={buyPhoneNumber}
        setPhoneNumber={setBuyPhoneNumber}
        isPurchasing={isPurchasing}
        onConfirm={handlePayment}
        error={purchaseError}
        success={purchaseSuccess}
      />
    </div>
  );
}
