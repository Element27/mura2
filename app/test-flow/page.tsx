// Test page to verify authentication flow
"use client";

import React from "react";
import Link from "next/link";
import { getSupabaseBrowser } from "../../lib/supabase";
import { useAuthStore } from "../../lib/authStore";

export default function AuthFlowTest() {
  const { user, loading } = useAuthStore();
  const supabase = getSupabaseBrowser();
  const [testStatus, setTestStatus] = React.useState<string>("Ready to test");

  const testSignUp = async () => {
    if (!supabase) {
      setTestStatus("Supabase not available");
      return;
    }

    try {
      setTestStatus("Testing sign up...");
      const { data, error } = await supabase.auth.signUp({
        email: "test@example.com",
        password: "testpassword123",
        options: {
          data: { name: "Test User" }
        }
      });

      if (error) {
        setTestStatus(`Sign up error: ${error.message}`);
      } else {
        setTestStatus(`Sign up successful! User: ${data.user?.email}`);
      }
    } catch (error) {
      setTestStatus(`Test failed: ${error}`);
    }
  };

  const testSignIn = async () => {
    if (!supabase) {
      setTestStatus("Supabase not available");
      return;
    }

    try {
      setTestStatus("Testing sign in...");
      const { data, error } = await supabase.auth.signInWithPassword({
        email: "test@example.com",
        password: "testpassword123"
      });

      if (error) {
        setTestStatus(`Sign in error: ${error.message}`);
      } else {
        setTestStatus(`Sign in successful! User: ${data.user?.email}`);
      }
    } catch (error) {
      setTestStatus(`Test failed: ${error}`);
    }
  };

  const testSignOut = async () => {
    if (!supabase) {
      setTestStatus("Supabase not available");
      return;
    }

    try {
      setTestStatus("Testing sign out...");
      await supabase.auth.signOut();
      setTestStatus("Sign out successful!");
    } catch (error) {
      setTestStatus(`Sign out failed: ${error}`);
    }
  };

  const checkSession = async () => {
    if (!supabase) {
      setTestStatus("Supabase not available");
      return;
    }

    try {
      setTestStatus("Checking session...");
      const { data, error } = await supabase.auth.getSession();
      
      if (error) {
        setTestStatus(`Session check error: ${error.message}`);
      } else {
        setTestStatus(`Session: ${data.session ? 'Active' : 'No session'}`);
      }
    } catch (error) {
      setTestStatus(`Session check failed: ${error}`);
    }
  };

  if (loading) {
    return <div>Loading authentication...</div>;
  }

  return (
    <div style={{ padding: "20px", maxWidth: "600px" }}>
      <h1>Authentication Flow Test</h1>
      
      <div style={{ marginBottom: "20px", padding: "10px", backgroundColor: "#f0f0f0", borderRadius: "4px" }}>
        <strong>Current User:</strong> {user ? user.email : "Not logged in"}
      </div>

      <div style={{ marginBottom: "20px", padding: "10px", backgroundColor: "#e8f5e8", borderRadius: "4px" }}>
        <strong>Test Status:</strong> {testStatus}
      </div>

      <div style={{ display: "flex", gap: "10px", marginBottom: "20px" }}>
        <button onClick={testSignUp}>Test Sign Up</button>
        <button onClick={testSignIn}>Test Sign In</button>
        <button onClick={testSignOut}>Test Sign Out</button>
        <button onClick={checkSession}>Check Session</button>
      </div>

      <div style={{ marginTop: "20px" }}>
        <Link href="/login" style={{ color: "blue", textDecoration: "underline", marginRight: "20px" }}>
          Go to Login Page
        </Link>
        <Link href="/" style={{ color: "blue", textDecoration: "underline" }}>
          Go to Main App
        </Link>
      </div>

      <div style={{ marginTop: "20px", padding: "10px", backgroundColor: "#fff3cd", borderRadius: "4px", fontSize: "14px" }}>
        <strong>Note:</strong> This is a test page. Use the login page for actual authentication.
      </div>
    </div>
  );
}
