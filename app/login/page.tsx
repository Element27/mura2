"use client";

import React, { useEffect } from "react";
import { getSupabaseBrowser } from "../../lib/supabase";
import { useAuthStore } from "../../lib/authStore";
import { Button } from "../../components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../../components/ui/card";

export default function LoginPage() {
  const { user, loading } = useAuthStore();
  const supabase = getSupabaseBrowser();
  const [mode, setMode] = React.useState<"signin" | "signup">("signin");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [name, setName] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [pending, setPending] = React.useState(false);

  // Handle redirect after successful authentication
  useEffect(() => {
    if (user && !loading) {
      console.log("User authenticated, redirecting to root...");
      setTimeout(() => {
        window.location.href = "/";
      }, 500);
    }
  }, [user, loading]);

  async function signInEmail() {
    if (!supabase) return;
    setError(null);
    setPending(true);
    console.log("Attempting to sign in with email:", email);
    const { error, data } = await supabase.auth.signInWithPassword({ email, password });
    console.log("Sign in result:", data ? "SUCCESS" : "FAILED", error ? error.message : "No error");
    setPending(false);
    if (error) {
      setError(error.message);
      return;
    }
  }

  async function signUpEmail() {
    if (!supabase) return;
    setError(null);
    setPending(true);
    console.log("Attempting to sign up with email:", email);
    const { error, data } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { name } },
    });
    console.log("Sign up result:", data ? "SUCCESS" : "FAILED", error ? error.message : "No error");
    setPending(false);
    if (error) {
      setError(error.message);
      return;
    }
    if (data.user && !data.session) {
      setError("Check your email to confirm your account.");
      return;
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen grid place-items-center">
        <div className="text-center animate-fadeIn">
          <div className="w-12 h-12 border-4 border-border border-t-primary rounded-full animate-spin mx-auto" />
          <p className="mt-4 text-muted">Loading...</p>
        </div>
      </div>
    );
  }

  if (user) {
    return (
      <div className="min-h-screen grid place-items-center">
        <div className="text-center animate-scaleIn">
          <div className="w-16 h-16 bg-gradient-to-r from-primary to-secondary rounded-full grid place-items-center mx-auto mb-4">
            <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h2 className="text-2xl font-bold mb-2">Authentication Successful!</h2>
          <p className="text-muted">Redirecting to your wardrobe...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen grid place-items-center px-4 py-12">
      <div className="w-full max-w-md animate-slideUp">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent mb-2">
            Mura
          </h1>
          <p className="text-muted">Your AI-powered wardrobe assistant</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-center text-2xl">
              {mode === "signin" ? "Welcome Back" : "Create Account"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {error && (
              <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm animate-slideDown">
                {error}
              </div>
            )}

            <div className="space-y-4">
              {mode === "signup" && (
                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground">Name</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Jane Doe"
                    className="w-full h-11 px-4 rounded-lg border border-border bg-card text-foreground placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
                  />
                </div>
              )}

              <div className="space-y-2">
                <label className="text-sm font-medium text-foreground">Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full h-11 px-4 rounded-lg border border-border bg-card text-foreground placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-foreground">Password</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full h-11 px-4 rounded-lg border border-border bg-card text-foreground placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
                />
              </div>

              {mode === "signin" ? (
                <Button
                  variant="primary"
                  onClick={signInEmail}
                  disabled={pending || !email || !password}
                  loading={pending}
                  className="w-full"
                >
                  {pending ? "Signing in..." : "Sign In"}
                </Button>
              ) : (
                <Button
                  variant="primary"
                  onClick={signUpEmail}
                  disabled={pending || !email || !password || !name}
                  loading={pending}
                  className="w-full"
                >
                  {pending ? "Creating account..." : "Sign Up"}
                </Button>
              )}

              <button
                onClick={() => {
                  setMode(mode === "signin" ? "signup" : "signin");
                  setError(null);
                }}
                className="w-full text-sm text-muted hover:text-primary transition-colors"
              >
                {mode === "signin" ? "Don't have an account? Sign up" : "Already have an account? Sign in"}
              </button>
            </div>
          </CardContent>
        </Card>

        <p className="text-center text-xs text-muted mt-6">
          By continuing, you agree to our Terms of Service and Privacy Policy
        </p>
      </div>
    </div>
  );
}
