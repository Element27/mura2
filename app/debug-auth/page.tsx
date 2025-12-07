// Debug page to check authentication state
"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { getSupabaseBrowser } from "../../lib/supabase";

export default function DebugAuth() {
  const supabase = getSupabaseBrowser();
  type DebugAuthState = {
    session?: { user?: { email?: string } } | null;
    user?: { email?: string } | null;
    error?: string;
    signInError?: string;
    lastEvent?: string;
  } | null;
  const [authState, setAuthState] = useState<DebugAuthState>(supabase ? null : { error: "Supabase not available" });
  const isLoading = authState === null;

  useEffect(() => {
    if (!supabase) {
      // done initializing
      return;
    }

    // Check current session
    supabase.auth.getSession().then(({ data, error }) => {
      setAuthState({
        session: data.session,
        user: data.session?.user,
        error: error?.message
      });
    });

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      console.log("Auth state changed:", event, session);
      setAuthState({
        session,
        user: session?.user,
        lastEvent: event
      });
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [supabase]);

  const testSignIn = async () => {
    if (!supabase) return;
    
    console.log("Attempting sign in...");
    const { data, error } = await supabase.auth.signInWithPassword({
      email: "test@example.com",
      password: "testpassword123"
    });
    
    console.log("Sign in result:", { data, error });
    
    if (error) {
      setAuthState({ ...(authState || {}), signInError: error.message });
    }
  };

  const testSignOut = async () => {
    if (!supabase) return;
    
    console.log("Attempting sign out...");
    await supabase.auth.signOut();
    console.log("Sign out completed");
  };

  if (isLoading) {
    return <div>Loading auth state...</div>;
  }

  return (
    <div style={{ padding: "20px", fontFamily: "monospace" }}>
      <h1>Authentication Debug</h1>
      
      <div style={{ 
        backgroundColor: authState.session ? "#e8f5e8" : "#ffebee", 
        padding: "10px", 
        borderRadius: "4px",
        marginBottom: "20px"
      }}>
        <strong>Status:</strong> {authState.session ? "Authenticated" : "Not Authenticated"}
      </div>

      <div style={{ marginBottom: "20px" }}>
        <strong>User:</strong> {authState.user ? authState.user.email : "None"}
      </div>

      {authState.error && (
        <div style={{ color: "red", marginBottom: "20px" }}>
          <strong>Error:</strong> {authState.error}
        </div>
      )}

      {authState.signInError && (
        <div style={{ color: "red", marginBottom: "20px" }}>
          <strong>Sign In Error:</strong> {authState.signInError}
        </div>
      )}

      {authState.lastEvent && (
        <div style={{ marginBottom: "20px" }}>
          <strong>Last Event:</strong> {authState.lastEvent}
        </div>
      )}

      <div style={{ display: "flex", gap: "10px", marginBottom: "20px" }}>
        <button onClick={testSignIn}>Test Sign In</button>
        <button onClick={testSignOut}>Test Sign Out</button>
      </div>

      <div style={{ 
        backgroundColor: "#f0f0f0", 
        padding: "10px", 
        borderRadius: "4px",
        fontSize: "12px",
        overflow: "auto"
      }}>
        <strong>Full Auth State:</strong>
        <pre>{JSON.stringify(authState, null, 2)}</pre>
      </div>

      <div style={{ marginTop: "20px" }}>
        <Link href="/" style={{ color: "blue", marginRight: "20px" }}>Main App</Link>
        <Link href="/login" style={{ color: "blue" }}>Login Page</Link>
      </div>
    </div>
  );
}
