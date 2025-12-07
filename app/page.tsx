"use client";

import React from "react";
import Image from "next/image";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Badge } from "../components/ui/badge";
import { Modal } from "../components/ui/modal";
import { FiUpload, FiTag, FiBox, FiShoppingBag, FiHeart, FiTrash, FiEye } from "react-icons/fi";
import { useRouter } from "next/navigation";
import { FastAverageColor } from "fast-average-color";
import { useAuthStore } from "../lib/authStore";
import { getSupabaseBrowser } from "../lib/supabase";
import { classifyImage } from "../lib/classifier";

type WardrobeItem = {
  id: string;
  name: string;
  category: "top" | "bottom" | "shoes" | "outer" | "dress" | "accessory";
  colorHex: string;
  originalPath: string;
  processedPath: string;
};

const fac = new FastAverageColor();

export default function HomePage() {
  const { user, loading } = useAuthStore();
  const setAuth = useAuthStore((s) => s.setAuth);
  const router = useRouter();
  const [selectedFile, setSelectedFile] = React.useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = React.useState<string | null>(null);
  const [processing, setProcessing] = React.useState(false);
  const [items, setItems] = React.useState<WardrobeItem[]>([]);
  const [occasion, setOccasion] = React.useState<"work" | "casual" | "travel">("work");
  const [recommendation, setRecommendation] = React.useState<WardrobeItem[]>([]);
  const [previewItem, setPreviewItem] = React.useState<WardrobeItem | null>(null);
  const [selectedPrompt, setSelectedPrompt] = React.useState<string | null>(null);
  const presetPrompts = [
    { key: "work", text: "Professional look for a 2 PM meeting (neutral, polished, comfortable)" },
    { key: "date", text: "Casual date night outfit (smart-casual, confident, minimal accessories)" },
    { key: "weekend", text: "Weekend brunch vibes (relaxed, light colors, comfy shoes)" },
  ];

  const loadItems = React.useCallback(async () => {
    try {
      const itemsUrl = user?.id
        ? `/api/items?userId=${encodeURIComponent(user.id)}`
        : "/api/items";
      const res = await fetch(itemsUrl, { credentials: "include" });
      const data = await res.json();
      setItems(data.items || []);
    } catch (e) {
      console.error(e);
    }
  }, [user?.id]);

  // Add CSS animation for spinner
  React.useEffect(() => {
    const style = document.createElement('style');
    style.textContent = `
      @keyframes spin {
        0% { transform: rotate(0deg); }
        100% { transform: rotate(360deg); }
      }
    `;
    document.head.appendChild(style);
    return () => {
      document.head.removeChild(style);
    };
  }, []);

  React.useEffect(() => {
    // Redirect to login if not authenticated and not loading
    if (!loading && !user) {
      console.log("HomePage: No user found, redirecting to login");
      router.push("/login");
      return;
    }

    // Load items if user is authenticated
    if (user) {
      loadItems();
    }
  }, [user, loading, router, loadItems]);

  // Show loading state while checking authentication
  if (loading) {
    return (
      <div className="grid place-items-center min-h-[60vh]">
        <div className="text-center animate-fadeIn">
          <div className="w-12 h-12 border-4 border-border border-t-primary rounded-full animate-spin mx-auto" />
          <p className="mt-4 text-muted font-medium">Loading your wardrobe...</p>
        </div>
      </div>
    );
  }

  // Show authentication required message if not authenticated
  if (!user) {
    return (
      <div className="grid place-items-center min-h-[60vh]">
        <div className="text-center animate-scaleIn">
          <h2 className="text-2xl font-bold mb-2">Authentication Required</h2>
          <p className="text-muted mb-4">Redirecting to login page...</p>
          <div className="w-12 h-12 border-4 border-border border-t-primary rounded-full animate-spin mx-auto" />
        </div>
      </div>
    );
  }



  async function onFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] || null;
    if (!file) return;
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  }

  async function processAndSave() {
    if (!selectedFile) return;
    setProcessing(true);
    try {
      // 1) Upload original
      const fd = new FormData();
      fd.append("file", selectedFile);
      fd.append("name", selectedFile.name);
      const upRes = await fetch("/api/upload", { method: "POST", body: fd, credentials: "include" });
      const upJson = await upRes.json();
      const { id, originalPath } = upJson;

      // Try server-side processing first
      let processedDataUrl: string | null = null;
      let category: WardrobeItem["category"] | null = null;
      let canonicalLabel: string | null = null;
      let confidence: number | null = null;

      try {
        const procRes = await fetch("/api/process", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id, name: selectedFile.name, originalPath }),
          credentials: "include",
        });
        const procJson = await procRes.json();

        if (!procJson.ok) {
          throw new Error(procJson.error || "Server processing failed");
        }

        if (!procJson.needClientProcessing && procJson.processedDataUrl) {
          processedDataUrl = procJson.processedDataUrl;
          canonicalLabel = procJson.label || selectedFile.name;
          category = (procJson.category || null) as WardrobeItem["category"] | null;
          confidence = typeof procJson.confidence === "number" ? procJson.confidence : null;
        } else {
          // Server signaled to do client fallback
          canonicalLabel = procJson.label || selectedFile.name;
          category = (procJson.category || null) as WardrobeItem["category"] | null;
          confidence = typeof procJson.confidence === "number" ? procJson.confidence : null;
        }
      } catch (e) {
        // If server route errors, continue with client fallback
        console.warn("Server-side process failed, falling back to client:", e);
      }

      // Prepare image element and robust load helper
      const waitForImageLoad = (el: HTMLImageElement) =>
        new Promise<void>((resolve, reject) => {
          el.onload = () => resolve();
          el.onerror = (e) => reject(e);
        });

      const img = document.createElement("img");
      img.src = previewUrl!;
      await waitForImageLoad(img);

      // If server didn't provide confident classification, do client classification and fallback
      // Classification on original image only; no background removal
      const cls = await classifyImage(img);
      if (cls && cls.confidence >= 0.6 && cls.category) {
        category = cls.category as WardrobeItem["category"];
        canonicalLabel = cls.label;
        confidence = cls.confidence ?? null;
      } else {
        // Fallback to server-inferred category or default to "top"
        category = (category || "top") as WardrobeItem["category"];
        canonicalLabel = canonicalLabel || selectedFile.name;
        confidence = confidence ?? null;
      }

      const color = fac.getColor(img);
      const colorHex = color.hex;
      const payload = {
        id,
        name: selectedFile.name,
        category: category as WardrobeItem["category"],
        colorHex,
        originalPath,
        userId: user?.id || null,
        label: (canonicalLabel ?? selectedFile.name),
        confidence,
        processedDataUrl,
      };

      const saveRes = await fetch("/api/save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        credentials: "include",
      });
      const saveJson = await saveRes.json();
      if (saveJson.ok) {
        await loadItems();
        setSelectedFile(null);
        setPreviewUrl(null);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setProcessing(false);
    }
  }

  async function getRecommendation() {
    try {
      const recommendUrl = user?.id
        ? `/api/recommend?userId=${encodeURIComponent(user.id)}`
        : "/api/recommend";
      const res = await fetch(recommendUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ occasion, prompt: selectedPrompt || null }),
        credentials: "include",
      });
      const data = await res.json();
      setRecommendation(data.items || []);
    } catch (e) {
      console.error(e);
    }
  }

  async function deleteItem(id: string) {
    try {
      const res = await fetch(`/api/items/${id}`, { method: "DELETE", credentials: "include" });
      const json = await res.json();
      if (json.ok) {
        setItems((prev) => prev.filter((i) => i.id !== id));
      }
    } catch (e) {
      console.error(e);
    }
  }


  async function logout() {
    const supabase = getSupabaseBrowser();
    if (supabase) {
      await supabase.auth.signOut();
    }
    setAuth(null, null);
    router.push("/login");
  }

  return (
    <div className="grid gap-6 animate-fadeIn">
      {/* Top actions */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
            Welcome Back
          </h2>
          {user && <p className="text-muted mt-1">{user.email}</p>}
        </div>
        <Button variant="secondary" onClick={logout}>Log out</Button>
      </div>

      {/* Grid: Upload + Quick + Insights */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Upload Card */}
        <Card className="hover:shadow-2xl">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FiUpload className="text-primary" />
              Upload Items
            </CardTitle>
          </CardHeader>
          <CardContent>
            <label className="border-2 border-dashed border-primary/30 rounded-xl h-40 grid place-items-center text-muted cursor-pointer mb-4 bg-gradient-to-br from-primary/5 to-secondary/5 hover:border-primary hover:shadow-lg transition-all duration-300 group">
              <input type="file" accept="image/*" onChange={onFileChange} className="hidden" />
              <div className="flex flex-col items-center gap-3">
                <FiUpload className="text-3xl text-primary group-hover:scale-110 transition-transform" />
                <span className="text-sm font-medium">Drag & drop or click to browse</span>
              </div>
            </label>
            {previewUrl && (
              <div className="flex items-center gap-4 animate-slideUp">
                <Image src={previewUrl} alt="preview" width={120} height={120} className="rounded-lg shadow-md" />
                <Button variant="primary" onClick={processAndSave} disabled={processing} loading={processing}>
                  {processing ? "Processing..." : "Process & Save"}
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Quick Categories */}
        <Card className="hover:shadow-2xl">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FiTag className="text-secondary" />
              Quick Categories
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-3">
              <Badge
                // variant="default"
                className="cursor-pointer"><FiTag /> Tops</Badge>
              <Badge
                // variant="default"
                className="cursor-pointer"><FiBox /> Bottoms</Badge>
              <Badge
                // variant="default"
                className="cursor-pointer"><FiHeart /> Shoes</Badge>
              <Badge
                // variant="default"
                className="cursor-pointer"><FiShoppingBag /> Accessories</Badge>
            </div>
          </CardContent>
        </Card>

        {/* Insights */}
        <Card className="hover:shadow-2xl">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <span className="text-2xl">✨</span>
              AI Insights
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 gap-3">
              <div className="p-4 rounded-lg border border-border bg-gradient-to-r from-blue-50 to-cyan-50 hover:shadow-md transition-all cursor-pointer">
                <div className="font-semibold text-sm">Color Analysis</div>
              </div>
              <div className="p-4 rounded-lg border border-border bg-gradient-to-r from-purple-50 to-pink-50 hover:shadow-md transition-all cursor-pointer">
                <div className="font-semibold text-sm">Style Profile</div>
              </div>
              <div className="p-4 rounded-lg border border-border bg-gradient-to-r from-rose-50 to-orange-50 hover:shadow-md transition-all cursor-pointer">
                <div className="font-semibold text-sm">Suggestions</div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Wardrobe */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-2xl">Your Wardrobe</CardTitle>
            <div className="flex items-center gap-3">
              <select className="h-10 rounded-lg border border-border bg-card px-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary transition-all">
                <option>All Categories</option>
                <option>Top</option>
                <option>Bottom</option>
                <option>Shoes</option>
                <option>Outer</option>
                <option>Dress</option>
                <option>Accessories</option>
              </select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {items.length === 0 ? (
            <div className="text-center py-12">
              <div className="text-6xl mb-4 opacity-20">👔</div>
              <p className="text-muted text-lg">No items yet. Upload to get started.</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {items.map((item) => (
                <div key={item.id} className="group border border-border rounded-xl p-3 bg-card hover:shadow-xl hover:-translate-y-1 transition-all duration-300">
                  <div className="relative overflow-hidden rounded-lg mb-3">
                    <Image
                      onClick={() => setPreviewItem(item)}
                      src={item.processedPath || item.originalPath}
                      alt={item.name}
                      width={190}
                      height={144}
                      className="w-full h-36 object-contain cursor-pointer group-hover:scale-110 transition-transform duration-300"
                    />
                  </div>
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-xs font-medium text-muted uppercase">{item.category}</span>
                    <span className="inline-block w-5 h-5 rounded-full border-2 border-white shadow-md" style={{ backgroundColor: item.colorHex }} />
                  </div>
                  <div className="text-sm font-medium mb-3 truncate">{item.name}</div>
                  <div className="flex justify-end gap-2">
                    <Button variant="ghost" onClick={() => setPreviewItem(item)} className="h-8 w-8 p-0"><FiEye /></Button>
                    <Button variant="destructive" onClick={() => deleteItem(item.id)} className="h-8 w-8 p-0"><FiTrash /></Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Recommendations */}
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl flex items-center gap-2">
            <span>🎯</span>
            AI Recommendations
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
            {presetPrompts.map((p) => (
              <button
                key={p.key}
                className={[
                  "text-left p-4 rounded-xl border transition-all duration-300",
                  selectedPrompt === p.text
                    ? "border-primary bg-gradient-to-br from-primary/10 to-secondary/10 shadow-md scale-105"
                    : "border-border bg-card hover:border-primary/50 hover:shadow-md",
                ].join(" ")}
                onClick={() => {
                  setSelectedPrompt(p.text);
                  if (p.key === "work") setOccasion("work");
                  if (p.key === "date") setOccasion("casual");
                  if (p.key === "weekend") setOccasion("travel");
                }}
              >
                <span className="text-sm font-medium">{p.text}</span>
              </button>
            ))}
          </div>
          <div className="flex items-center gap-3 mb-4">
            <select
              className="h-10 rounded-lg border border-border bg-card px-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary transition-all"
              value={occasion}
              onChange={(e) => setOccasion(e.target.value as "work" | "casual" | "travel")}
            >
              <option value="work">Work</option>
              <option value="casual">Casual</option>
              <option value="travel">Travel</option>
            </select>
            <Button variant="primary" onClick={getRecommendation}>Get Recommendations</Button>
          </div>
          {recommendation.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 animate-slideUp">
              {recommendation.map((item) => (
                <div key={item.id} className="group border border-border rounded-xl p-3 bg-card hover:shadow-xl hover:-translate-y-1 transition-all duration-300">
                  <div className="relative overflow-hidden rounded-lg mb-3">
                    <Image
                      src={item.processedPath || item.originalPath}
                      alt={item.name}
                      width={190}
                      height={144}
                      className="w-full h-36 object-contain group-hover:scale-110 transition-transform duration-300"
                    />
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-medium text-muted uppercase">{item.category}</span>
                    <span className="inline-block w-5 h-5 rounded-full border-2 border-white shadow-md" style={{ backgroundColor: item.colorHex }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Preview Modal */}
      <Modal open={!!previewItem} onClose={() => setPreviewItem(null)}>
        {previewItem && (
          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-lg font-semibold">{previewItem.name}</h3>
              <Button variant="ghost" onClick={() => setPreviewItem(null)}>Close</Button>
            </div>
            <Image src={previewItem.processedPath || previewItem.originalPath} alt={previewItem.name} width={800} height={420} className="w-full max-h-[420px] object-contain rounded" />
            <div className="flex justify-between mt-3">
              <span>{previewItem.category}</span>
              <span className="inline-block w-5 h-5 rounded" style={{ background: previewItem.colorHex }} />
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
