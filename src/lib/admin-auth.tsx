"use client";

import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";

interface AdminAuthContextType {
  isAuthenticated: boolean;
  userEmail: string | null;
  login: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  logout: () => Promise<void>;
  changePassword: (newPassword: string) => Promise<{ ok: boolean; error?: string }>;
}

const AdminAuthContext = createContext<AdminAuthContextType>({
  isAuthenticated: false,
  userEmail: null,
  login: async () => ({ ok: false }),
  logout: async () => {},
  changePassword: async () => ({ ok: false }),
});

export function AdminAuthProvider({ children }: { children: ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [userEmail, setUserEmail] = useState<string | null>(null);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;

    supabase.auth.getSession().then(({ data }) => {
      if (data.session?.user) {
        setIsAuthenticated(true);
        setUserEmail(data.session.user.email || null);
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setIsAuthenticated(Boolean(session?.user));
      setUserEmail(session?.user?.email || null);
    });

    return () => {
      listener.subscription.unsubscribe();
    };
  }, []);

  const login = async (
    email: string,
    password: string
  ): Promise<{ ok: boolean; error?: string }> => {
    if (!isSupabaseConfigured || !supabase) {
      return { ok: false, error: "Supabase is not configured." };
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (error || !data.session) {
      return { ok: false, error: error?.message || "Invalid credentials." };
    }

    setIsAuthenticated(true);
    setUserEmail(data.user?.email || null);
    return { ok: true };
  };

  const logout = async () => {
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
    }
    setIsAuthenticated(false);
    setUserEmail(null);
  };

  const changePassword = async (
    newPassword: string
  ): Promise<{ ok: boolean; error?: string }> => {
    const trimmed = newPassword.trim();
    if (trimmed.length < 6) {
      return { ok: false, error: "New password must be at least 6 characters." };
    }
    if (!isSupabaseConfigured || !supabase) {
      return { ok: false, error: "Supabase is not configured." };
    }

    const { error } = await supabase.auth.updateUser({ password: trimmed });
    if (error) {
      return { ok: false, error: error.message };
    }

    return { ok: true };
  };

  return (
    <AdminAuthContext.Provider
      value={{ isAuthenticated, userEmail, login, logout, changePassword }}
    >
      {children}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth() {
  return useContext(AdminAuthContext);
}
