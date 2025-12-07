import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { createMiddlewareClient } from "@supabase/auth-helpers-nextjs";

export async function middleware(req: NextRequest) {
  const res = NextResponse.next();

  const { pathname } = req.nextUrl;

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseKey) {
    console.warn("Missing Supabase environment variables");
    return res;
  }

  try {
    const supabase = createMiddlewareClient(
      { req, res },
      { supabaseUrl, supabaseKey }
    );

    // Get session with better error handling and retry logic
    let session = null;
    let retries = 0;
    const maxRetries = 3;

    while (retries < maxRetries) {
      const { data, error } = await supabase.auth.getSession();

      if (error) {
        console.error(
          `Error getting session in middleware (attempt ${retries + 1}):`,
          error
        );
        retries++;
        if (retries < maxRetries) {
          // Wait a bit before retrying
          await new Promise((resolve) => setTimeout(resolve, 100));
          continue;
        }
        break; // Allow request to continue on error after max retries
      }
      console.log("data", data, pathname);
      session = data?.session ?? null;
      if (session) {
        console.log(`Session found on attempt ${retries + 1}`);
        break;
      }

      retries++;
      if (retries < maxRetries) {
        // Wait a bit before retrying
        await new Promise((resolve) => setTimeout(resolve, 100));
      }
    }

    console.log(
      `Middleware check - Path: ${pathname}, Session: ${
        session ? "FOUND" : "NOT FOUND"
      }, User: ${session?.user?.email || "N/A"}`
    );

    // Handle authentication logic more carefully - only protect specific routes
    // Allow access to root path and other public routes without redirecting
    if (pathname === "/") {
      // Allow access to root path regardless of session status
      console.log(
        "Allowing access to root path - session:",
        session ? "active" : "none"
      );
      return res;
    }

    // If signed in, keep them out of auth pages
    if (session && pathname === "/login") {
      console.log("User is authenticated, redirecting from login to home");
      const url = req.nextUrl.clone();
      url.pathname = "/";
      url.search = "";
      return NextResponse.redirect(url);
    }

    // For all other routes, allow access - let client-side logic handle authentication
    console.log(
      `Allowing access to ${pathname} - session: ${session ? "active" : "none"}`
    );
  } catch (error) {
    console.error("Middleware authentication error:", error);
    // On error, allow the request to continue to avoid blocking the app
    return res;
  }

  return res;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
