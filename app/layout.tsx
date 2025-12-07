"use client";

import { useEffect, useState } from "react";
import AuthProvider from "./providers/AuthProvider";
import "./globals.css";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 10);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <html lang="en">
      <head>
        <title>Mura — Wardrobe Assistant</title>
        <meta name="description" content="Digitize, organize, and style your wardrobe" />
      </head>
      <body className="min-h-screen text-foreground">
        <header
          className={`sticky top-0 z-50 border-b transition-all duration-300 ${scrolled
              ? 'glass-strong border-border shadow-lg'
              : 'glass border-transparent'
            }`}
        >
          <div className="container mx-auto flex items-center justify-between py-4 px-4">
            <h1 className="text-xl font-bold bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
              Mura
            </h1>
            <nav className="hidden md:flex items-center gap-8 text-sm font-medium">
              <a
                href="#"
                className="text-muted hover:text-foreground transition-colors relative group"
              >
                My Wardrobe
                <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-gradient-to-r from-primary to-secondary transition-all duration-300 group-hover:w-full"></span>
              </a>
              <a
                href="#"
                className="text-muted hover:text-foreground transition-colors relative group"
              >
                Recommendations
                <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-gradient-to-r from-primary to-secondary transition-all duration-300 group-hover:w-full"></span>
              </a>
              <a
                href="#"
                className="text-muted hover:text-foreground transition-colors relative group"
              >
                Outfits
                <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-gradient-to-r from-primary to-secondary transition-all duration-300 group-hover:w-full"></span>
              </a>
              <a
                href="#"
                className="text-muted hover:text-foreground transition-colors relative group"
              >
                Trends
                <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-gradient-to-r from-primary to-secondary transition-all duration-300 group-hover:w-full"></span>
              </a>
            </nav>
          </div>
        </header>
        <main className="container mx-auto py-8 px-4 animate-fadeIn">
          <AuthProvider>{children}</AuthProvider>
        </main>
      </body>
    </html>
  );
}
