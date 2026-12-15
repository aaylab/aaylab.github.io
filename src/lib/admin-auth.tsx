"use client";

import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";

interface AdminAuthContextType {
  isAuthenticated: boolean;
  login: (password: string) => Promise<boolean>;
  logout: () => void;
  changePassword: (
    currentPassword: string,
    newPassword: string
  ) => Promise<{ ok: boolean; error?: string }>;
}

const AdminAuthContext = createContext<AdminAuthContextType>({
  isAuthenticated: false,
  login: async () => false,
  logout: () => {},
  changePassword: async () => ({ ok: false }),
});

const DEFAULT_SECRET = "aylab2026";
const AUTH_SESSION_KEY = "aylab_admin_auth";
const PASSWORD_OVERRIDE_KEY = "aylab_admin_password_override";

async function getActivePassword(): Promise<string> {
  if (isSupabaseConfigured && supabase) {
    try {
      const { data } = await supabase
        .from("site_settings")
        .select("value")
        .eq("key", "admin_passphrase")
        .maybeSingle();
      if (data?.value) return String(data.value);
    } catch {
      // fall through to local/env
    }
  }

  try {
    const override = localStorage.getItem(PASSWORD_OVERRIDE_KEY);
    if (override) return override;
  } catch {
    // ignore
  }

  return process.env.NEXT_PUBLIC_ADMIN_PASSWORD || DEFAULT_SECRET;
}

export function AdminAuthProvider({ children }: { children: ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);

  useEffect(() => {
    try {
      const authStatus = localStorage.getItem(AUTH_SESSION_KEY);
      if (authStatus === "true") {
        setIsAuthenticated(true);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const login = async (password: string) => {
    const active = await getActivePassword();
    if (password === active) {
      try {
        localStorage.setItem(AUTH_SESSION_KEY, "true");
      } catch {
        // ignore
      }
      setIsAuthenticated(true);
      return true;
    }
    return false;
  };

  const logout = () => {
    try {
      localStorage.removeItem(AUTH_SESSION_KEY);
    } catch {
      // ignore
    }
    setIsAuthenticated(false);
  };

  const changePassword = async (
    currentPassword: string,
    newPassword: string
  ): Promise<{ ok: boolean; error?: string }> => {
    const trimmed = newPassword.trim();
    if (trimmed.length < 6) {
      return { ok: false, error: "New passphrase must be at least 6 characters." };
    }

    const active = await getActivePassword();
    if (currentPassword !== active) {
      return { ok: false, error: "Current passphrase is incorrect." };
    }

    try {
      localStorage.setItem(PASSWORD_OVERRIDE_KEY, trimmed);
    } catch {
      // ignore
    }

    if (isSupabaseConfigured && supabase) {
      try {
        await supabase
          .from("site_settings")
          .upsert(
            { key: "admin_passphrase", value: trimmed, updated_at: new Date().toISOString() },
            { onConflict: "key" }
          );
      } catch {
        // local override still saved
      }
    }

    return { ok: true };
  };

  return (
    <AdminAuthContext.Provider
      value={{ isAuthenticated, login, logout, changePassword }}
    >
      {children}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth() {
  return useContext(AdminAuthContext);
}
