"use client";

import { useState, useEffect } from "react";
import {
  Search,
  Store,
  ExternalLink,
  Package,
  Eye,
  Edit,
  Trash2,
  X,
  CheckCircle2,
  XCircle,
  ArrowUpDown,
  Phone,
  Mail,
  User as UserIcon,
  ShoppingBag,
  Clock,
  AlertTriangle,
  RefreshCw,
  ShieldCheck,
  Copy,
  Check,
} from "lucide-react";
import { Card } from "@/components/ui/Card";
import { formatCurrency } from "@/lib/utils";
import Link from "next/link";
import { toast } from "react-toastify";

export default function AdminStoresPage() {
  const [stores, setStores] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");
  const [sortBy, setSortBy] = useState<"newest" | "oldest" | "sales" | "name">("newest");
  const [togglingId, setTogglingId] = useState<string | null>(null);

  // Agent Registration Price state
  const [agentUpgradeFee, setAgentUpgradeFee] = useState<number | string>(50);
  const [savingAgentFee, setSavingAgentFee] = useState(false);

  // View Modal State
  const [viewModalOpen, setViewModalOpen] = useState(false);
  const [viewLoading, setViewLoading] = useState(false);
  const [selectedStoreData, setSelectedStoreData] = useState<any>(null);

  // Edit Modal State
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editingStore, setEditingStore] = useState<any>(null);
  const [editForm, setEditForm] = useState({
    storeName: "",
    slug: "",
    description: "",
    whatsappSupport: "",
    isActive: true,
    totalProfit: 0,
  });
  const [savingEdit, setSavingEdit] = useState(false);

  // Delete Modal State
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deletingStore, setDeletingStore] = useState<any>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchStores = async () => {
    try {
      setLoading(true);
      const [storesRes, feeRes] = await Promise.all([
        fetch("/api/admin/stores"),
        fetch("/api/admin/settings/orders-closed"),
      ]);

      if (storesRes.ok) {
        const data = await storesRes.json();
        setStores(data);
      } else {
        toast.error("Failed to load agent stores");
      }

      if (feeRes.ok) {
        const feeData = await feeRes.json();
        if (feeData.agentUpgradeFee !== undefined) {
          setAgentUpgradeFee(feeData.agentUpgradeFee);
        }
      }
    } catch (e) {
      console.error("Failed to fetch stores:", e);
      toast.error("Error fetching agent stores");
    } finally {
      setLoading(false);
    }
  };

  const handleSaveAgentFee = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericFee = Number(agentUpgradeFee);
    if (isNaN(numericFee) || numericFee < 0) {
      toast.error("Please enter a valid non-negative price");
      return;
    }
    setSavingAgentFee(true);
    try {
      const res = await fetch("/api/admin/settings/orders-closed", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ agentUpgradeFee: numericFee }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.agentUpgradeFee !== undefined) setAgentUpgradeFee(data.agentUpgradeFee);
        toast.success(`Agent registration price updated to ${formatCurrency(numericFee)}!`);
      } else {
        toast.error("Failed to update registration price");
      }
    } catch {
      toast.error("Error saving registration price");
    } finally {
      setSavingAgentFee(false);
    }
  };

  useEffect(() => {
    fetchStores();
  }, []);

  // Toggle store active status
  const handleToggleActive = async (store: any) => {
    const newStatus = !store.isActive;
    setTogglingId(store._id);
    try {
      const res = await fetch(`/api/admin/stores/${store._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: newStatus }),
      });
      const data = await res.json();
      if (res.ok) {
        setStores((prev) =>
          prev.map((s) => (s._id === store._id ? { ...s, isActive: newStatus } : s))
        );
        toast.success(
          `Store "${store.storeName}" has been ${newStatus ? "activated" : "deactivated"}!`
        );
      } else {
        toast.error(data.error || "Failed to update store status");
      }
    } catch (error) {
      toast.error("Error updating store status");
    } finally {
      setTogglingId(null);
    }
  };

  // Open View Modal
  const handleOpenViewModal = async (storeId: string) => {
    setViewModalOpen(true);
    setViewLoading(true);
    setSelectedStoreData(null);
    try {
      const res = await fetch(`/api/admin/stores/${storeId}`);
      if (res.ok) {
        const data = await res.json();
        setSelectedStoreData(data);
      } else {
        toast.error("Failed to load detailed store information");
      }
    } catch (error) {
      toast.error("Error fetching store details");
    } finally {
      setViewLoading(false);
    }
  };

  // Open Edit Modal
  const handleOpenEditModal = (store: any) => {
    setEditingStore(store);
    setEditForm({
      storeName: store.storeName || "",
      slug: store.slug || "",
      description: store.description || "",
      whatsappSupport: store.whatsappSupport || "",
      isActive: Boolean(store.isActive),
      totalProfit: store.totalProfit || 0,
    });
    setEditModalOpen(true);
  };

  // Save Edit Form
  const handleSaveEdit = async () => {
    if (!editForm.storeName.trim()) {
      toast.warn("Store name is required");
      return;
    }
    if (!editForm.slug.trim()) {
      toast.warn("Store slug is required");
      return;
    }

    setSavingEdit(true);
    try {
      const res = await fetch(`/api/admin/stores/${editingStore._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editForm),
      });
      const data = await res.json();

      if (res.ok) {
        setStores((prev) =>
          prev.map((s) => (s._id === editingStore._id ? { ...s, ...data.store } : s))
        );
        toast.success(`Store "${data.store.storeName}" updated successfully!`);
        setEditModalOpen(false);
        setEditingStore(null);
      } else {
        toast.error(data.error || "Failed to update store");
      }
    } catch (error) {
      toast.error("Error saving store changes");
    } finally {
      setSavingEdit(false);
    }
  };

  // Open Delete Confirmation Modal
  const handleOpenDeleteModal = (store: any) => {
    setDeletingStore(store);
    setDeleteModalOpen(true);
  };

  // Confirm Delete Store
  const handleConfirmDelete = async () => {
    if (!deletingStore) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/stores/${deletingStore._id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (res.ok) {
        setStores((prev) => prev.filter((s) => s._id !== deletingStore._id));
        toast.success(`Store "${deletingStore.storeName}" deleted successfully.`);
        setDeleteModalOpen(false);
        setDeletingStore(null);
      } else {
        toast.error(data.error || "Failed to delete store");
      }
    } catch (error) {
      toast.error("Error deleting store");
    } finally {
      setDeleting(false);
    }
  };

  // Derived Metrics
  const totalStores = stores.length;
  const activeStores = stores.filter((s) => s.isActive).length;
  const inactiveStores = totalStores - activeStores;
  const totalSalesCount = stores.reduce((acc, s) => acc + (s.totalSalesCount || 0), 0);
  const totalProfitSum = stores.reduce((acc, s) => acc + (s.totalProfit || 0), 0);

  // Filtered and Sorted Stores
  const filteredStores = stores
    .filter((store) => {
      const query = searchQuery.toLowerCase().trim();
      const matchesSearch =
        (store.storeName?.toLowerCase() || "").includes(query) ||
        (store.slug?.toLowerCase() || "").includes(query) ||
        (store.user?.name?.toLowerCase() || "").includes(query) ||
        (store.user?.email?.toLowerCase() || "").includes(query);

      if (!matchesSearch) return false;

      if (statusFilter === "active") return store.isActive;
      if (statusFilter === "inactive") return !store.isActive;
      return true;
    })
    .sort((a, b) => {
      if (sortBy === "newest") return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      if (sortBy === "oldest") return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      if (sortBy === "sales") return (b.totalSalesCount || 0) - (a.totalSalesCount || 0);
      if (sortBy === "name") return (a.storeName || "").localeCompare(b.storeName || "");
      return 0;
    });

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-3">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-slate-600" />
        <p className="text-sm text-zinc-500 font-medium">Loading agent stores...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-3 duration-400">
      {/* Header section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-zinc-900">Agent Stores</h2>
          <p className="text-sm text-zinc-500 mt-0.5">
            Monitor, manage, and update agent storefronts and pricing
          </p>
        </div>
        <button
          onClick={fetchStores}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-bold text-zinc-700 bg-white border border-zinc-200 rounded-xl hover:bg-zinc-50 transition-colors shadow-sm self-start md:self-auto"
        >
          <RefreshCw size={14} className={loading ? "animate-spin text-slate-600" : "text-zinc-500"} />
          Refresh Stores
        </button>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <Card className="p-4 bg-white border-zinc-200">
          <div className="flex items-center justify-between">
            <span className="text-xs text-zinc-500 font-semibold uppercase tracking-wider">Active</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 flex items-center justify-center text-emerald-600">
              <CheckCircle2 size={18} />
            </div>
          </div>
          <p className="text-2xl font-black text-emerald-600 mt-2">{activeStores}</p>
        </Card>

        <Card className="p-4 bg-white border-zinc-200">
          <div className="flex items-center justify-between">
            <span className="text-xs text-zinc-500 font-semibold uppercase tracking-wider">Inactive</span>
            <div className="w-8 h-8 rounded-lg bg-rose-50 flex items-center justify-center text-rose-600">
              <XCircle size={18} />
            </div>
          </div>
          <p className="text-2xl font-black text-rose-600 mt-2">{inactiveStores}</p>
        </Card>

        <Card className="p-4 bg-white border-zinc-200">
          <div className="flex items-center justify-between">
            <span className="text-xs text-zinc-500 font-semibold uppercase tracking-wider">Total Sales</span>
            <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center text-blue-600">
              <Package size={18} />
            </div>
          </div>
          <p className="text-2xl font-black text-blue-600 mt-2">{totalSalesCount}</p>
        </Card>

        <Card className="p-4 bg-white border-zinc-200">
          <div className="flex items-center justify-between">
            <span className="text-xs text-zinc-500 font-semibold uppercase tracking-wider">Total Store Profit</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 flex items-center justify-center text-emerald-600">
              <ShoppingBag size={18} />
            </div>
          </div>
          <p className="text-2xl font-black text-emerald-600 mt-2">{formatCurrency(totalProfitSum)}</p>
        </Card>
      </div>

      {/* Agent Registration / Upgrade Price Settings Card */}
      <Card className="p-5 bg-white border-zinc-200 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-bold text-zinc-900 flex items-center gap-2">
              <ShieldCheck size={18} className="text-amber-500" />
              Agent Registration Price
            </h3>
            <p className="text-xs text-zinc-500 mt-0.5">
              Set the fee charged when users upgrade to Agent status
            </p>
          </div>

          <form onSubmit={handleSaveAgentFee} className="flex items-center gap-3 w-full sm:w-auto">
            <div className="relative flex-1 sm:w-44">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-black text-zinc-400">
                GH₵
              </span>
              <input
                type="number"
                min="0"
                step="0.5"
                required
                value={agentUpgradeFee}
                onChange={(e) => setAgentUpgradeFee(e.target.value)}
                placeholder="50.00"
                className="w-full bg-zinc-50 border border-zinc-200 rounded-xl pl-12 pr-4 py-2.5 text-sm font-bold text-zinc-900 focus:outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-100 transition-all"
              />
            </div>

            <button
              type="submit"
              disabled={savingAgentFee}
              className="px-5 py-2.5 bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-white text-xs font-bold uppercase tracking-wider rounded-xl transition-all shadow-sm active:scale-[0.98] flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              {savingAgentFee ? "Saving..." : "Save Price"}
            </button>
          </form>
        </div>
      </Card>

      {/* Table Container */}
      <Card className="border-zinc-200 bg-white overflow-hidden shadow-sm">
        {/* Controls Bar */}
        <div className="p-4 md:p-5 border-b border-zinc-100 flex flex-col md:flex-row justify-between md:items-center gap-4">
          <div className="relative w-full md:w-80">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" size={16} />
            <input
              type="text"
              placeholder="Search by store name, slug, owner..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="bg-zinc-50 border border-zinc-200 rounded-xl pl-9 pr-4 py-2 text-sm text-zinc-900 focus:outline-none focus:border-slate-400 transition-colors w-full placeholder-zinc-400"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Status Tabs */}
            <div className="flex items-center bg-zinc-100 p-1 rounded-xl text-xs font-semibold">
              <button
                onClick={() => setStatusFilter("all")}
                className={`px-3 py-1.5 rounded-lg transition-colors ${
                  statusFilter === "all" ? "bg-white text-zinc-900 shadow-xs font-bold" : "text-zinc-500 hover:text-zinc-900"
                }`}
              >
                All ({stores.length})
              </button>
              <button
                onClick={() => setStatusFilter("active")}
                className={`px-3 py-1.5 rounded-lg transition-colors ${
                  statusFilter === "active" ? "bg-white text-emerald-700 shadow-xs font-bold" : "text-zinc-500 hover:text-zinc-900"
                }`}
              >
                Active ({activeStores})
              </button>
              <button
                onClick={() => setStatusFilter("inactive")}
                className={`px-3 py-1.5 rounded-lg transition-colors ${
                  statusFilter === "inactive" ? "bg-white text-rose-700 shadow-xs font-bold" : "text-zinc-500 hover:text-zinc-900"
                }`}
              >
                Inactive ({inactiveStores})
              </button>
            </div>

            {/* Sort Dropdown */}
            <div className="flex items-center gap-1.5 bg-zinc-50 border border-zinc-200 px-3 py-1.5 rounded-xl text-xs text-zinc-600 font-medium">
              <ArrowUpDown size={14} className="text-zinc-400" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="bg-transparent border-none text-xs font-semibold text-zinc-800 focus:outline-none cursor-pointer"
              >
                <option value="newest">Newest First</option>
                <option value="oldest">Oldest First</option>
                <option value="sales">Most Sales</option>
                <option value="name">Name A-Z</option>
              </select>
            </div>
          </div>
        </div>

        {/* Desktop Table */}
        <div className="hidden lg:block overflow-x-auto h-fit py-5">
          <table className="w-full text-xs text-left">
            <thead className="bg-zinc-50 text-zinc-500 font-semibold text-[11px] uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3">Store Details</th>
                <th className="px-4 py-3">Owner Account</th>
                <th className="px-4 py-3">Sales & Profit</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Created Date</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {filteredStores.map((store) => (
                <tr key={store._id} className="hover:bg-zinc-50/70 transition-colors">
                  <td className="px-4 py-2.5">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-700 border border-slate-200 shrink-0">
                        <Store size={16} />
                      </div>
                      <div className="min-w-0 max-w-[220px]">
                        <p className="font-bold text-zinc-900 text-xs truncate" title={store.storeName}>{store.storeName}</p>
                        <a
                          href={`https://www.hubsitedata.com/store/${store.slug}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[11px] text-slate-500 hover:text-blue-600 font-mono truncate block transition-colors"
                          title={`https://www.hubsitedata.com/store/${store.slug}`}
                        >
                          hubsitedata.com/store/{store.slug}
                        </a>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-2.5">
                    <div className="flex flex-col">
                      <span className="font-bold text-zinc-900 text-xs">{store.user?.name || "Unknown Owner"}</span>
                      <span className="text-[11px] text-zinc-500">{store.user?.email || "No email"}</span>
                    </div>
                  </td>
                  <td className="px-4 py-2.5">
                    <div className="flex flex-col gap-0.5">
                      <div className="flex items-center gap-1.5 font-semibold text-zinc-800 text-[11px]">
                        <Package size={12} className="text-zinc-400" />
                        {store.totalSalesCount || 0} sales
                      </div>
                      <div className="text-[11px] font-extrabold text-emerald-600">
                        {formatCurrency(store.totalProfit || 0)} profit
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-2.5">
                    <button
                      onClick={() => handleToggleActive(store)}
                      disabled={togglingId === store._id}
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold transition-all border ${
                        store.isActive
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"
                          : "bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100"
                      }`}
                      title="Click to toggle store active status"
                    >
                      {togglingId === store._id ? (
                        <div className="animate-spin h-3 w-3 border-b-2 border-current rounded-full" />
                      ) : store.isActive ? (
                        <CheckCircle2 size={12} />
                      ) : (
                        <XCircle size={12} />
                      )}
                      {store.isActive ? "Active" : "Suspended"}
                    </button>
                  </td>
                  <td className="px-4 py-2.5 text-zinc-500 text-[11px]">
                    {new Date(store.createdAt).toLocaleDateString("en-GB", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        onClick={() => handleOpenViewModal(store._id)}
                        className="p-1.5 text-zinc-600 hover:text-slate-700 hover:bg-zinc-100 rounded-lg transition-colors"
                        title="View Full Details"
                      >
                        <Eye size={14} />
                      </button>
                      <button
                        onClick={() => handleOpenEditModal(store)}
                        className="p-1.5 text-zinc-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                        title="Edit Store Settings"
                      >
                        <Edit size={14} />
                      </button>
                      <Link
                        href={`https://www.hubsitedata.com/store/${store.slug}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-1.5 text-zinc-600 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors cursor-pointer"
                        title="Open Public Storefront"
                      >
                        <ExternalLink size={14} />
                      </Link>
                      <button
                        type="button"
                        onClick={() => {
                          if (navigator.clipboard) {
                            navigator.clipboard.writeText(`https://www.hubsitedata.com/store/${store.slug}`);
                            toast.success("Store link copied!");
                          }
                        }}
                        className="p-1.5 text-zinc-600 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors cursor-pointer"
                        title="Copy Store URL"
                      >
                        <Copy size={14} />
                      </button>
                      <button
                        onClick={() => handleOpenDeleteModal(store)}
                        className="p-1.5 text-zinc-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                        title="Delete Store"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filteredStores.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-6 py-16 text-center text-zinc-500">
                    <Store size={36} className="mx-auto mb-3 opacity-30 text-zinc-400" />
                    <p className="font-semibold text-zinc-700">No stores found</p>
                    <p className="text-xs text-zinc-400 mt-1">
                      Try updating your search query or status filter.
                    </p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile View Cards */}
        <div className="lg:hidden divide-y divide-zinc-100">
          {filteredStores.map((store) => (
            <div key={store._id} className="p-4 space-y-3.5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-slate-50 flex items-center justify-center text-slate-700 border border-slate-100 shrink-0">
                    <Store size={20} />
                  </div>
                  <div className="min-w-0 max-w-[180px] sm:max-w-[240px]">
                    <p className="font-bold text-zinc-900 text-sm truncate" title={store.storeName}>{store.storeName}</p>
                    <a
                      href={`https://www.hubsitedata.com/store/${store.slug}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-slate-600 hover:text-blue-600 font-mono truncate block transition-colors"
                      title={`https://www.hubsitedata.com/store/${store.slug}`}
                    >
                      www.hubsitedata.com/store/{store.slug}
                    </a>
                    <p className="text-xs text-zinc-500 mt-0.5 truncate">{store.user?.name || "Unknown Owner"}</p>
                  </div>
                </div>

                <button
                  onClick={() => handleToggleActive(store)}
                  disabled={togglingId === store._id}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-bold border transition-all ${
                    store.isActive
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                      : "bg-rose-50 text-rose-700 border-rose-200"
                  }`}
                >
                  {store.isActive ? "Active" : "Suspended"}
                </button>
              </div>

              <div className="bg-zinc-50 p-3 rounded-xl border border-zinc-100 text-xs flex items-center justify-between">
                <span className="text-[10px] text-zinc-400 uppercase font-bold tracking-wider">Sales & Profit</span>
                <div className="flex flex-col items-end">
                  <div className="flex items-center gap-1.5 font-bold text-zinc-900">
                    <Package size={13} className="text-zinc-400" />
                    {store.totalSalesCount || 0} sales
                  </div>
                  <div className="text-xs font-extrabold text-emerald-600">
                    {formatCurrency(store.totalProfit || 0)} profit
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between pt-1 text-xs">
                <span className="text-zinc-400 text-[11px]">
                  Created {new Date(store.createdAt).toLocaleDateString()}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => handleOpenViewModal(store._id)}
                    className="px-2.5 py-1.5 bg-zinc-100 text-zinc-700 hover:bg-zinc-200 rounded-lg font-semibold text-xs transition-colors"
                  >
                    View
                  </button>
                  <button
                    onClick={() => handleOpenEditModal(store)}
                    className="px-2.5 py-1.5 bg-blue-50 text-blue-700 hover:bg-blue-100 rounded-lg font-semibold text-xs transition-colors"
                  >
                    Edit
                  </button>
                  <Link
                    href={`https://nexadatagh.com/store/${store.slug}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-1.5 text-slate-700 hover:bg-zinc-100 rounded-lg border border-zinc-200 cursor-pointer"
                    title="Open Public Storefront"
                  >
                    <ExternalLink size={14} />
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      if (navigator.clipboard) {
                        navigator.clipboard.writeText(`https://nexadatagh.com/store/${store.slug}`);
                        toast.success("Store link copied!");
                      }
                    }}
                    className="p-1.5 text-slate-700 hover:bg-zinc-100 rounded-lg border border-zinc-200 cursor-pointer"
                    title="Copy Store URL"
                  >
                    <Copy size={14} />
                  </button>
                  <button
                    onClick={() => handleOpenDeleteModal(store)}
                    className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg border border-rose-200"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            </div>
          ))}
          {filteredStores.length === 0 && (
            <div className="py-12 text-center text-zinc-500">
              <Store size={32} className="mx-auto mb-2 opacity-30 text-zinc-400" />
              <p className="font-semibold text-zinc-700">No stores found</p>
            </div>
          )}
        </div>
      </Card>

      {/* VIEW DETAILS MODAL */}
      {viewModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-zinc-200">
            {/* Modal Header */}
            <div className="p-5 border-b border-zinc-100 flex items-center justify-between sticky top-0 bg-white z-10">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center text-slate-700 border border-slate-200">
                  <Store size={20} />
                </div>
                <div>
                  <h3 className="font-bold text-zinc-900 text-lg">Agent Store Details</h3>
                  <p className="text-xs text-zinc-500">Full storefront configuration & history</p>
                </div>
              </div>
              <button
                onClick={() => setViewModalOpen(false)}
                className="p-2 text-zinc-400 hover:text-zinc-600 rounded-xl hover:bg-zinc-100 transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-6 space-y-6">
              {viewLoading ? (
                <div className="flex flex-col items-center justify-center py-12 gap-3">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-slate-600" />
                  <p className="text-xs text-zinc-500 font-medium">Fetching store metadata...</p>
                </div>
              ) : selectedStoreData ? (
                <>
                  {/* Overview Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Store Card */}
                    <div className="p-4 bg-zinc-50 rounded-xl border border-zinc-200 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Storefront</span>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border uppercase ${
                            selectedStoreData.store.isActive
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : "bg-rose-50 text-rose-700 border-rose-200"
                          }`}
                        >
                          {selectedStoreData.store.isActive ? "Active" : "Suspended"}
                        </span>
                      </div>
                      <p className="font-extrabold text-zinc-900 text-base truncate" title={selectedStoreData.store.storeName}>{selectedStoreData.store.storeName}</p>
                      <div className="flex items-center justify-between gap-2 mt-1">
                        <p className="text-xs text-slate-600 font-mono truncate">Link: www.hubsitedata.com/store/{selectedStoreData.store.slug}</p>
                        <button
                          type="button"
                          onClick={() => {
                            if (navigator.clipboard) {
                              navigator.clipboard.writeText(`https://www.hubsitedata.com/store/${selectedStoreData.store.slug}`);
                              toast.success("Store link copied!");
                            }
                          }}
                          className="flex items-center gap-1 px-2 py-1 bg-zinc-200/70 hover:bg-zinc-200 text-zinc-700 rounded text-[11px] font-semibold transition-colors shrink-0 cursor-pointer"
                          title="Copy Store Link"
                        >
                          <Copy size={12} />
                          <span>Copy</span>
                        </button>
                      </div>
                      {selectedStoreData.store.description && (
                        <p className="text-xs text-zinc-600 italic bg-white p-2 rounded-lg border border-zinc-100 mt-2">
                          "{selectedStoreData.store.description}"
                        </p>
                      )}
                      {selectedStoreData.store.whatsappSupport && (
                        <p className="text-xs text-emerald-700 font-medium flex items-center gap-1.5 pt-1">
                          <Phone size={13} /> WhatsApp Support: {selectedStoreData.store.whatsappSupport}
                        </p>
                      )}
                    </div>

                    {/* Owner Card */}
                    <div className="p-4 bg-zinc-50 rounded-xl border border-zinc-200 space-y-2">
                      <span className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Owner Account</span>
                      <p className="font-extrabold text-zinc-900 text-base">
                        {selectedStoreData.store.user?.name || "N/A"}
                      </p>
                      <div className="space-y-1 text-xs text-zinc-600">
                        <p className="flex items-center gap-1.5">
                          <Mail size={13} className="text-zinc-400" /> {selectedStoreData.store.user?.email}
                        </p>
                        {selectedStoreData.store.user?.phone && (
                          <p className="flex items-center gap-1.5">
                            <Phone size={13} className="text-zinc-400" /> {selectedStoreData.store.user?.phone}
                          </p>
                        )}
                        <p className="flex items-center gap-1.5">
                          <UserIcon size={13} className="text-zinc-400" /> Role:{" "}
                          <span className="font-semibold uppercase text-slate-700">
                            {selectedStoreData.store.user?.role}
                          </span>
                        </p>
                        <p className="flex items-center gap-1.5">
                          Wallet Balance:{" "}
                          <span className="font-bold text-emerald-600">
                            {formatCurrency(selectedStoreData.store.user?.walletBalance || 0)}
                          </span>
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Custom Bundle Pricing Configured */}
                  <div>
                    <h4 className="text-sm font-bold text-zinc-900 mb-2.5 flex items-center gap-2">
                      <ShoppingBag size={16} className="text-slate-600" />
                      Agent Custom Package Prices ({selectedStoreData.storeBundles?.length || 0})
                    </h4>
                    {selectedStoreData.storeBundles && selectedStoreData.storeBundles.length > 0 ? (
                      <div className="overflow-x-auto border border-zinc-200 rounded-xl">
                        <table className="w-full text-[11px] text-left">
                          <thead className="bg-zinc-50 text-zinc-500 font-semibold uppercase text-[10px] tracking-wide">
                            <tr>
                              <th className="px-3 py-2">Package</th>
                              <th className="px-3 py-2">Network</th>
                              <th className="px-3 py-2">Base Price</th>
                              <th className="px-3 py-2">Custom Price</th>
                              <th className="px-3 py-2">Margin / Unit</th>
                              <th className="px-3 py-2 text-right">Status</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-zinc-100">
                            {selectedStoreData.storeBundles.map((sb: any) => {
                              const margin = sb.customPrice - sb.basePrice;
                              return (
                                <tr key={sb._id} className="hover:bg-zinc-50">
                                  <td className="px-3 py-2 font-bold text-zinc-900">
                                    {sb.bundle?.name || "Deleted Bundle"}
                                  </td>
                                  <td className="px-3 py-2 uppercase font-medium text-zinc-600">
                                    {sb.bundle?.network || "-"}
                                  </td>
                                  <td className="px-3 py-2 text-zinc-600">
                                    {formatCurrency(sb.basePrice)}
                                  </td>
                                  <td className="px-3 py-2 font-bold text-zinc-900">
                                    {formatCurrency(sb.customPrice)}
                                  </td>
                                  <td className="px-3 py-2 font-bold text-emerald-600">
                                    +{formatCurrency(margin)}
                                  </td>
                                  <td className="px-4 py-2.5 text-right">
                                    <span
                                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                        sb.isActive ? "bg-emerald-50 text-emerald-700" : "bg-zinc-100 text-zinc-500"
                                      }`}
                                    >
                                      {sb.isActive ? "Active" : "Hidden"}
                                    </span>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <div className="p-4 bg-zinc-50 rounded-xl border border-zinc-200 text-center text-xs text-zinc-500">
                        Agent has not configured custom prices yet (using default bundle prices).
                      </div>
                    )}
                  </div>

                  {/* Recent Store Orders */}
                  <div>
                    <h4 className="text-sm font-bold text-zinc-900 mb-2.5 flex items-center gap-2">
                      <Clock size={16} className="text-slate-600" />
                      Recent Store Orders ({selectedStoreData.recentOrders?.length || 0})
                    </h4>
                    {selectedStoreData.recentOrders && selectedStoreData.recentOrders.length > 0 ? (
                      <div className="overflow-x-auto border border-zinc-200 rounded-xl">
                        <table className="w-full text-xs text-left">
                          <thead className="bg-zinc-50 text-zinc-500 font-semibold uppercase">
                            <tr>
                              <th className="px-4 py-2.5">Tx ID</th>
                              <th className="px-4 py-2.5">Package</th>
                              <th className="px-4 py-2.5">Recipient</th>
                              <th className="px-4 py-2.5">Price</th>
                              <th className="px-4 py-2.5">Status</th>
                              <th className="px-4 py-2.5 text-right">Date</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-zinc-100">
                            {selectedStoreData.recentOrders.map((ord: any) => (
                              <tr key={ord._id} className="hover:bg-zinc-50">
                                <td className="px-4 py-2.5 font-mono text-zinc-600 truncate max-w-[120px]">
                                  {ord.transaction_id || ord.transactionId}
                                </td>
                                <td className="px-4 py-2.5">
                                  <div className="flex items-center gap-2">
                                    <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-md font-black text-[11px] shadow-xs ${
                                      ord.network?.toUpperCase().includes('MTN')
                                        ? 'bg-[#feb400] text-slate-950'
                                        : ord.network?.toUpperCase().includes('TELECEL')
                                        ? 'bg-[#df0000] text-white'
                                        : 'bg-[#0066b3] text-white'
                                    }`}>
                                      {ord.network?.[0] || 'N'}
                                    </span>
                                    <span className="font-semibold text-zinc-900 text-sm">
                                      {ord.bundleName} <span className="text-xs text-zinc-500 font-normal">({ord.network})</span>
                                    </span>
                                  </div>
                                </td>
                                <td className="px-4 py-2.5 font-mono text-zinc-700">{ord.phoneNumber}</td>
                                <td className="px-4 py-2.5 font-bold text-zinc-900">{formatCurrency(ord.price)}</td>
                                <td className="px-4 py-2.5">
                                  <span
                                     className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                                       ord.status === "delivered"
                                         ? "bg-emerald-50 text-emerald-700"
                                         : ord.status === "failed"
                                         ? "bg-rose-50 text-rose-700"
                                         : ord.status === "refunded"
                                         ? "bg-purple-50 text-purple-700"
                                         : "bg-amber-50 text-amber-700"
                                     }`}
                                  >
                                    {ord.status}
                                  </span>
                                </td>
                                <td className="px-4 py-2.5 text-right text-zinc-500">
                                  {new Date(ord.createdAt).toLocaleDateString()}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <div className="p-4 bg-zinc-50 rounded-xl border border-zinc-200 text-center text-xs text-zinc-500">
                        No orders recorded for this store yet.
                      </div>
                    )}
                  </div>
                </>
              ) : null}
            </div>

            <div className="p-4 border-t border-zinc-100 flex justify-end">
              <button
                onClick={() => setViewModalOpen(false)}
                className="px-4 py-2 text-xs font-bold text-zinc-700 bg-zinc-100 hover:bg-zinc-200 rounded-xl transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* EDIT STORE MODAL */}
      {editModalOpen && editingStore && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-zinc-200 overflow-hidden">
            <div className="p-5 border-b border-zinc-100 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600 border border-blue-100">
                  <Edit size={18} />
                </div>
                <h3 className="font-bold text-zinc-900 text-base">Edit Storefront</h3>
              </div>
              <button
                onClick={() => setEditModalOpen(false)}
                className="p-2 text-zinc-400 hover:text-zinc-600 rounded-xl hover:bg-zinc-100 transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-6 space-y-4 text-sm">
              <div>
                <label className="block text-xs font-bold text-zinc-700 mb-1">Store Name</label>
                <input
                  type="text"
                  value={editForm.storeName}
                  onChange={(e) => setEditForm({ ...editForm, storeName: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-zinc-50 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:border-slate-400 transition-colors font-medium"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-zinc-700 mb-1">Store Slug (URL Path)</label>
                <div className="flex items-center bg-zinc-50 border border-zinc-200 rounded-xl overflow-hidden px-3 py-2 text-sm text-zinc-500 font-mono">
                  <span>nexadatagh.com/store/</span>
                  <input
                    type="text"
                    value={editForm.slug}
                    onChange={(e) => setEditForm({ ...editForm, slug: e.target.value })}
                    className="w-full bg-transparent border-none text-zinc-900 font-mono text-sm focus:outline-none ml-1"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (navigator.clipboard && editForm.slug) {
                        navigator.clipboard.writeText(`https://nexadatagh.com/store/${editForm.slug}`);
                        toast.success("Store link copied!");
                      }
                    }}
                    className="p-1 hover:bg-zinc-200 text-zinc-600 rounded transition-colors shrink-0 ml-1 cursor-pointer"
                    title="Copy Store Link"
                  >
                    <Copy size={14} />
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-zinc-700 mb-1">Description</label>
                <textarea
                  rows={2}
                  value={editForm.description}
                  onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-zinc-50 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:border-slate-400 transition-colors"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-zinc-700 mb-1">WhatsApp Support Number</label>
                <input
                  type="text"
                  placeholder="e.g. 0551234567"
                  value={editForm.whatsappSupport}
                  onChange={(e) => setEditForm({ ...editForm, whatsappSupport: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-zinc-50 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:border-slate-400 transition-colors font-medium"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-zinc-700 mb-1">Agent Store Total Profit (GH₵)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={editForm.totalProfit}
                  onChange={(e) => setEditForm({ ...editForm, totalProfit: parseFloat(e.target.value) || 0 })}
                  className="w-full px-3.5 py-2.5 bg-zinc-50 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:border-slate-400 transition-colors font-bold text-emerald-600"
                />
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-zinc-100">
                <div>
                  <p className="font-bold text-zinc-900 text-xs">Storefront Status</p>
                  <p className="text-[11px] text-zinc-500">Enable or suspend public customer access</p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editForm.isActive}
                    onChange={(e) => setEditForm({ ...editForm, isActive: e.target.checked })}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-zinc-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-zinc-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
                </label>
              </div>
            </div>

            <div className="p-4 bg-zinc-50 border-t border-zinc-100 flex items-center justify-end gap-2.5">
              <button
                onClick={() => setEditModalOpen(false)}
                className="px-4 py-2 text-xs font-bold text-zinc-700 bg-white border border-zinc-200 hover:bg-zinc-100 rounded-xl transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveEdit}
                disabled={savingEdit}
                className="px-4 py-2 text-xs font-bold text-white bg-slate-700 hover:bg-slate-800 rounded-xl transition-colors inline-flex items-center gap-1.5 shadow-sm"
              >
                {savingEdit && <div className="animate-spin h-3 w-3 border-b-2 border-white rounded-full" />}
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DELETE STORE CONFIRMATION MODAL */}
      {deleteModalOpen && deletingStore && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-zinc-200 p-6 space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 border border-rose-100 flex items-center justify-center text-rose-600 mx-auto">
              <AlertTriangle size={24} />
            </div>
            <div className="text-center">
              <h3 className="text-lg font-bold text-zinc-900">Delete Agent Shop ?</h3>
              <p className="text-xs text-zinc-500 mt-1">
                Are you sure you want to permanently delete shop{" "}
                <span className="font-bold text-zinc-900 truncate inline-block max-w-[200px] align-bottom" title={deletingStore.storeName}>"{deletingStore.storeName}"</span>?
                This action cannot be undone.
              </p>
            </div>
            <div className="flex items-center gap-3 pt-2">
              <button
                onClick={() => setDeleteModalOpen(false)}
                className="flex-1 py-2.5 text-xs font-bold text-zinc-700 bg-zinc-100 hover:bg-zinc-200 rounded-xl transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmDelete}
                disabled={deleting}
                className="flex-1 py-2.5 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-xl transition-colors inline-flex items-center justify-center gap-1.5 shadow-sm"
              >
                {deleting && <div className="animate-spin h-3 w-3 border-b-2 border-white rounded-full" />}
                Delete Shop
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
