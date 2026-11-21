import Link from "next/link";
import CopyButton from "@/components/ui/CopyButton";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import dbConnect from "@/lib/mongoose";
import User from "@/lib/models/User";
import Order from "@/lib/models/Order";
import { Sparkles, Zap, Wallet } from "lucide-react";

export const dynamic = "force-dynamic";

async function getData(userId: string, role: string) {
  await dbConnect();
  const user = await User.findById(userId);
  
  let query = {};
  let adminBalance = 0;
  
  if (role === 'admin') {
    // For admins, get total stats and all orders
    query = {};
    const allUsers = await User.find({}, 'walletBalance');
    adminBalance = allUsers.reduce((sum, u) => sum + (u.walletBalance || 0), 0);
  } else {
    query = { user: userId };
  }

  const userOrders = await Order.find(query).sort({ createdAt: -1 });

  const transactions = userOrders.map(o => ({
    id: (o.transaction_id || "PENDING").toUpperCase(),
    network: o.network,
    phone: o.phoneNumber,
    bundle: o.bundleName,
    amount: o.price,
    status: o.status 
  }));

  const orders = userOrders.map(o => ({
    id: o._id.toString(),
    network: o.network,
    phone: o.phoneNumber,
    bundle: o.bundleName.endsWith("GB") ? o.bundleName : `${o.bundleName} GB`,
    amount: o.price,
    status: o.status,
    transactionId: o.transaction_id
  }));

  return { 
    user,
    wallet: { balance: user?.walletBalance || 0 },
    adminBalance,
    transactions: transactions.slice(0, 5),
    orders: orders.slice(0, 5)
  };
}





export default async function DashboardHome() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return null;

  const { user, wallet, adminBalance, orders } = await getData(session.user.id, session.user.role);






  const stats = [
    { label: "Total orders", value: orders.length, change: "All time" },
    { label: "Pending orders", value: orders.filter((o:any) => o.status !== "Delivered").length, change: "Awaiting fulfillment" },
    {
      label: "My balance",
      value: `₵${wallet.balance.toFixed(2)}`,
      change: "Available to spend",
    },
  ];

  if (session.user.role === 'admin') {
    stats.push({
      label: "Admin balance",
      value: `₵${adminBalance.toFixed(2)}`,
      change: "Total system funds",
    });
  }

  return (
    <div className="space-y-6 text-slate-900">
      {/* Welcome Hero Card */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#162B64] via-[#1c357d] to-[#10204d] p-6 sm:p-8 text-white shadow-md">
        {/* Subtle decorative background glow shapes */}
        <div className="absolute -right-8 -top-8 h-48 w-48 rounded-full bg-white/5 blur-2xl pointer-events-none" />
        <div className="absolute right-24 -bottom-12 h-36 w-36 rounded-full bg-blue-400/10 blur-xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-blue-100 backdrop-blur-sm border border-white/10">

              <span>my dashboard</span>
              <span className="text-white/40">•</span>
            
            </div>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight text-white">
              Welcome back, {user?.name ? user.name.split(" ")[0] : "Member"}! 👋
            </h1>
            <p className="text-xs sm:text-sm text-blue-100/80 leading-relaxed font-medium">
              Cheap, fast, and reliable data bundle fulfillment. Top up your wallet and buy bundles instantly.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              href="/dashboard/buy-data"
              className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-xs sm:text-sm font-bold !text-slate-900 transition hover:bg-slate-100 shadow-sm active:scale-95"
              style={{ color: '#0f172a' }}
            >
              <Zap className="h-4 w-4 text-amber-500 fill-amber-500" />
              <span className="font-bold text-slate-900"> Buy Data</span>
            </Link>
            <Link
              href="/dashboard/wallet"
              className="inline-flex items-center gap-2 rounded-xl bg-white/15 px-5 py-3 text-xs sm:text-sm font-bold text-white transition hover:bg-white/25 border border-white/20 backdrop-blur-sm active:scale-95"
            >
              <Wallet className="h-4 w-4" />
              Top Up Wallet
            </Link>
          </div>
        </div>
      </div>

      <div className={`grid gap-4 sm:grid-cols-2 ${session.user.role === 'admin' ? 'xl:grid-cols-4' : 'xl:grid-cols-3'}`}>
        {stats.map((stat:any ) => (
          <div
            key={stat.label}
            className="rounded-2xl border border-slate-200 bg-white p-5"
          >
            <p className="text-base text-slate-600">{stat.label}</p>
            <p className="mt-2 text-3xl font-bold text-slate-900">{stat.value}</p>
            <p className="text-sm text-emerald-700">{stat.change}</p>
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-semibold text-slate-900">
            Recent activity
          </h2>
          <Link
            href="/dashboard/orders"
            className="text-base font-semibold text-[#1e3a8a]"
          >
            Manage orders →
          </Link>
        </div>
        <div className="space-y-3">
          {orders.map((order) => (
            <div
              key={order.id}
              className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3 transition hover:bg-slate-100"
            >
              <div className="flex items-center gap-4">
                <div className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl font-black text-sm shadow-xs ${
                  order.network?.toUpperCase().includes('MTN')
                    ? 'bg-[#feb400] text-slate-950'
                    : order.network?.toUpperCase().includes('TELECEL')
                    ? 'bg-[#df0000] text-white'
                    : 'bg-[#0066b3] text-white'
                }`}>
                  {order.network?.[0] || 'N'}
                </div>
                <div>
                  <p className="text-base font-bold text-slate-900">
                    {order.network} • {order.bundle}
                  </p>
                  <p className="text-sm font-medium text-slate-600 font-bold">{order.phone}</p>
                  <CopyButton
                    text={order.transactionId}
                    prefix="ID:"
                    className="text-xs font-bold text-slate-400"
                  />
                </div>
              </div>
              <div className="text-right">
                <p className="text-base font-bold text-slate-900">₵{order.amount.toFixed(2)}</p>
                <p className={`text-xs font-bold uppercase tracking-wider ${
                  order.status === 'delivered' ? 'text-emerald-600' : 'text-amber-600'
                }`}>
                  {order.status}
                </p>
              </div>
            </div>
          ))}
          {orders.length === 0 && (
            <div className="py-10 text-center text-base text-slate-500">
              No recent activity.
            </div>
          )}
        </div>
      </div>


    </div>
  );
}
