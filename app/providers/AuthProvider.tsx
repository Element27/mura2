"use client";

import React from "react";
import { getSupabaseBrowser } from "../../lib/supabase";
import { useAuthStore } from "../../lib/authStore";

export default function AuthProvider({ children }: { children: React.ReactNode }) {
  const setAuth = useAuthStore((s) => s.setAuth);
  const setLoading = useAuthStore((s) => s.setLoading);

  React.useEffect(() => {
    // Get the singleton Supabase client
    const supabase = getSupabaseBrowser();
    if (!supabase) {
      console.warn("Supabase client not available");
      setLoading(false);
      return;
    }

    // Get initial session
    supabase.auth.getSession().then(({ data, error }) => {
      if (error) {
        console.error("Error getting session:", error);
      } else {
        console.log("AuthProvider: Initial session check:", data.session ? "FOUND" : "NOT FOUND");
      }
      setAuth(data.session?.user ?? null, data.session ?? null);
      setLoading(false);
    });

    // Listen for auth state changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      console.log("AuthProvider: Auth state changed:", event, session ? "Session FOUND" : "Session NOT FOUND");
      setAuth(session?.user ?? null, session ?? null);
    });

    return () => {
      subscription?.unsubscribe();
    };
  }, [setAuth, setLoading]);

  return <>{children}</>;
}

