// Simple test to verify authentication works
"use client";

import React from "react";
import Link from "next/link";
import { getSupabaseBrowser } from "../../lib/supabase";

export default function SimpleAuthTest() {
  const supabase = getSupabaseBrowser();
  const [message, setMessage] = React.useState("Checking auth...");

  React.useEffect(() => {
    if (!supabase) {
      setMessage("Supabase not available");
      return;
    }

    // Check current session
    supabase.auth.getSession().then(({ data, error }) => {
      if (error) {
        setMessage(`Error: ${error.message}`);
      } else if (data.session) {
        setMessage(`Authenticated as: ${data.session.user.email}`);
      } else {
        setMessage("Not authenticated - please sign in");
      }
    });
  }, [supabase]);

  const handleSignIn = async () => {
    if (!supabase) return;
    
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: "test@example.com",
        password: "testpassword123"
      });
      
      if (error) {
        setMessage(`Sign in error: ${error.message}`);
      } else {
        setMessage(`Successfully signed in as: ${data.user?.email}`);
        // Force page reload to trigger middleware redirect
        setTimeout(() => {
          window.location.href = "/";
        }, 1000);
      }
    } catch (error) {
      setMessage(`Error: ${error}`);
    }
  };

  return (
    <div style={{ padding: "20px" }}>
      <h1>Simple Auth Test</h1>
      <p>{message}</p>
      <button onClick={handleSignIn} style={{ marginTop: "10px" }}>
        Test Sign In
      </button>
      <div style={{ marginTop: "20px" }}>
        <Link href="/login" style={{ color: "blue" }}>Go to Login Page</Link>
      </div>
    </div>
  );
}
