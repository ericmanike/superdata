"use client";

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  ReactNode,
} from "react";
import { useSession } from "next-auth/react";

export interface AgentStoreData {
  _id?: string;
  storeName?: string;
  slug?: string;
  description?: string;
  whatsappSupport?: string;
  isActive?: boolean;
  totalSalesCount?: number;
  totalProfit?: number;
}

export interface DashboardData {
  user: {
    id?: string;
    _id?: string;
    name?: string | null;
    email?: string | null;
    role?: string;
    phone?: string | null;
    walletBalance?: number;
    image?: string | null;
    [key: string]: any;
  };
  agentStore?: AgentStoreData | null;
  transactions: any[];
  [key: string]: any;
}

interface DashboardContextType {
  data: DashboardData | null;
  setData: React.Dispatch<React.SetStateAction<DashboardData | null>>;
  loading: boolean;
  refreshData: () => Promise<void>;
}

const DashboardContext = createContext<DashboardContextType | undefined>(undefined);

export function DashboardProvider({ children }: { children: ReactNode }) {
  const { data: session, status } = useSession();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchDashboardData = useCallback(async () => {
    if (status === "loading") return;

    if (!session?.user) {
      setData(null);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const res = await fetch("/api/dashboard");
      if (res.ok) {
        const payload = await res.json();
        setData(payload);
      } else {
        // Fallback initialized with current session user
        setData({
          user: session.user,
          agentStore: {
            storeName: session.user.name ? `${session.user.name}'s Store` : "My Reseller Store",
            slug: session.user.name
              ? session.user.name.toLowerCase().replace(/[^a-z0-9]/g, "")
              : "mystore",
            description: "",
            whatsappSupport: session.user.phone || "",
            isActive: true,
            totalSalesCount: 0,
            totalProfit: 0,
          },
          transactions: [],
        });
      }
    } catch (err) {
      console.error("Failed to load dashboard context data:", err);
      setData({
        user: session.user,
        agentStore: {
          storeName: session.user.name ? `${session.user.name}'s Store` : "My Reseller Store",
          slug: "mystore",
          description: "",
          whatsappSupport: "",
          isActive: true,
          totalSalesCount: 0,
          totalProfit: 0,
        },
        transactions: [],
      });
    } finally {
      setLoading(false);
    }
  }, [session, status]);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  return (
    <DashboardContext.Provider
      value={{ data, setData, loading, refreshData: fetchDashboardData }}
    >
      {children}
    </DashboardContext.Provider>
  );
}

export function useDashboard(): DashboardContextType {
  const context = useContext(DashboardContext);
  const { data: session, status } = useSession();

  if (context) {
    return context;
  }

  // Safe fallback if used outside of a DashboardProvider
  return {
    data: session?.user
      ? {
          user: session.user,
          agentStore: {
            storeName: session.user.name ? `${session.user.name}'s Store` : "My Reseller Store",
            slug: session.user.name
              ? session.user.name.toLowerCase().replace(/[^a-z0-9]/g, "")
              : "mystore",
            description: "",
            whatsappSupport: session.user.phone || "",
            isActive: true,
            totalSalesCount: 0,
            totalProfit: 0,
          },
          transactions: [],
        }
      : null,
    setData: () => {},
    loading: status === "loading",
    refreshData: async () => {},
  };
}

export default DashboardContext;
