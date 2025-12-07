// Simple test page to verify authentication is working
"use client";

import React from "react";
import { getSupabaseBrowser } from "../../lib/supabase";
import { useAuthStore } from "../../lib/authStore";

export default function AuthTestPage() {
  const { user, loading } = useAuthStore();
  const supabase = getSupabaseBrowser();
  const [testResult, setTestResult] = React.useState<string>("");

  async function testAuth() {
    if (!supabase) {
      setTestResult("Supabase client not available");
      return;
    }

    try {
      // Test 1: Check current session
      const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
      if (sessionError) {
        setTestResult(`Session error: ${sessionError.message}`);
        return;
      }

      // Test 2: Try to fetch items (this will test RLS)
      const { data: itemsData, error: itemsError } = await supabase.from("items").select("*").limit(1);
      if (itemsError) {
        setTestResult(`Items error: ${itemsError.message}`);
        return;
      }

      setTestResult(`Auth test passed! Session: ${sessionData.session ? 'Active' : 'No session'}, Items found: ${itemsData?.length || 0}`);
    } catch (error) {
      setTestResult(`Test failed: ${error}`);
    }
  }

  if (loading) {
    return <div>Loading authentication...</div>;
  }

  return (
    <div style={{ padding: "20px" }}>
      <h1>Authentication Test Page</h1>
      <div style={{ marginBottom: "20px" }}>
        <strong>Current User:</strong> {user ? user.email : "Not logged in"}
      </div>
      <div style={{ marginBottom: "20px" }}>
        <button onClick={testAuth}>Test Authentication</button>
      </div>
      {testResult && (
        <div style={{ 
          padding: "10px", 
          backgroundColor: testResult.includes("error") ? "#ffebee" : "#e8f5e8",
          border: "1px solid #ccc",
          borderRadius: "4px"
        }}>
          <strong>Test Result:</strong> {testResult}
        </div>
      )}
      <div style={{ marginTop: "20px" }}>
        <a href="/login" style={{ color: "blue", textDecoration: "underline" }}>
          Go to Login Page
        </a>
      </div>
    </div>
  );
}