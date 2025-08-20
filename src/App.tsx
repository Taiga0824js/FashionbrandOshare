import React, { useEffect, useMemo, useRef, useState } from "react";
import { ShoppingCart, Heart, Search, Moon, Sun, Filter, X, Plus, Minus, Star, ArrowRight, Trash2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

// ————————————
// Palette（主人指定）
// #0a616e, #2a6972, #4a7277, #6b7a7c, #8b8381, #ac8b86, #cc948b
// ————————————
const PALETTE = ["#0a616e", "#2a6972", "#4a7277", "#6b7a7c", "#8b8381", "#ac8b86", "#cc948b"] as const;

// 中性的UI
const CATEGORIES = ["すべて", "トップス", "ボトムス", "アウター", "シューズ", "アクセサリー"] as const;

// 中性ネーミング
const sampleTitles = [
  "プレーントップ", "テーパードボトム", "ロングコート", "プレーンローファー",
  "ミニショルダー", "エアリーニット", "シンプルキャップ", "ストレートデニム",
  "ライトカーデ", "スリップオン", "アークリング", "ドレープボトム"
];

function makeProducts() {
  const products: any[] = [];
  for (let i = 0; i < 18; i++) {
    const color = PALETTE[i % PALETTE.length];
    const cat = CATEGORIES[(i % (CATEGORIES.length - 1)) + 1];
    const price = 4900 + (i % 7) * 800 + (i % 3) * 300;
    products.push({
      id: `p-${i + 1}`,
      title: sampleTitles[i % sampleTitles.length],
      category: cat,
      color,
      price,
      rating: 3.6 + ((i * 7) % 13) / 10,
      badges: i % 5 === 0 ? ["新着"] : i % 7 === 0 ? ["限定"] : i % 3 === 0 ? ["人気"] : [],
    });
  }
  return products;
}

const ALL_PRODUCTS = makeProducts();

// Utils
const fmtJPY = (n: number) => n.toLocaleString("ja-JP", { style: "currency", currency: "JPY" });

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const m = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(m.matches);
    const on = (e: MediaQueryListEvent) => setReduced(e.matches);
    m.addEventListener?.("change", on);
    return () => m.removeEventListener?.("change", on);
  }, []);
  return reduced;
}

function useFocusTrap(containerRef: React.RefObject<HTMLElement>, active: boolean) {
  useEffect(() => {
    if (!active) return;
    const el = containerRef.current;
    if (!el) return;
    const selector = 'a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"])';
    const focusables = Array.from(el.querySelectorAll<HTMLElement>(selector)).filter(x => !x.hasAttribute("disabled"));
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    first?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Tab") return;
      if (focusables.length === 0) return;
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last?.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus(); }
    };
    el.addEventListener("keydown", onKey);
    return () => el.removeEventListener("keydown", onKey);
  }, [containerRef, active]);
}

// Components
function Logo() {
  return (
    <div className="flex items-center gap-2 select-none">
      <div className="h-7 w-7 rounded-xl bg-[var(--c0)]" aria-hidden />
      <span className="tracking-[0.2em] font-semibold">OSYARE</span>
    </div>
  );
}

function ColorDot({ hex }: { hex: string }) {
  return <span className="inline-block h-3 w-3 rounded-full ring-2 ring-white/60" style={{ background: hex }} />
}

function Badge({ children }: { children: React.ReactNode }) {
  return (
    <span className="text-[10px] uppercase tracking-wide bg-black/70 text-white rounded-full px-2 py-1">
      {children}
    </span>
  );
}

export default function App() {
  const [dark, setDark] = useState<boolean>(() => typeof window !== "undefined" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  const [announce, setAnnounce] = useState("");

  // filters / search / sort
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>("すべて");
  const [sort, setSort] = useState("featured");
  const [activeColors, setActiveColors] = useState<string[]>([]);

  // cart & wishlist
  const [cart, setCart] = useState<Record<string, number>>({});
  const [wishlist, setWishlist] = useState<Record<string, boolean>>({});

  // drawers
  const [showFilters, setShowFilters] = useState(false);
  const [showCart, setShowCart] = useState(false);
  const [quick, setQuick] = useState<any | null>(null);

  const prefersReduced = usePrefersReducedMotion();

  // refs for focus trap
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const cartRef = useRef<HTMLDivElement | null>(null);
  const modalRef = useRef<HTMLDivElement | null>(null);

  useFocusTrap(sheetRef, showFilters);
  useFocusTrap(cartRef, showCart);
  useFocusTrap(modalRef, !!quick);

  // load/save localStorage
  useEffect(() => {
    const c = localStorage.getItem("osyare-cart");
    const w = localStorage.getItem("osyare-wishlist");
    const d = localStorage.getItem("osyare-dark");
    if (c) setCart(JSON.parse(c));
    if (w) setWishlist(JSON.parse(w));
    if (d) setDark(d === "1");
  }, []);
  useEffect(() => localStorage.setItem("osyare-cart", JSON.stringify(cart)), [cart]);
  useEffect(() => localStorage.setItem("osyare-wishlist", JSON.stringify(wishlist)), [wishlist]);
  useEffect(() => {
    localStorage.setItem("osyare-dark", dark ? "1" : "0");
    const root = document.documentElement;
    root.classList.toggle("dark", dark);
  }, [dark]);
  useEffect(() => { document.title = "OSYARE – 中性的で洗練されたオンラインストア"; }, []);

  // ESC close
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") { setShowFilters(false); setShowCart(false); setQuick(null); }
    }
    if (showFilters || showCart || quick) {
      window.addEventListener("keydown", onKey);
      return () => window.removeEventListener("keydown", onKey);
    }
  }, [showFilters, showCart, quick]);

  const products = useMemo(() => {
    let list = ALL_PRODUCTS.slice();
    if (category !== "すべて") list = list.filter(p => p.category === category);
    if (activeColors.length) list = list.filter(p => activeColors.includes(p.color));
    if (query.trim()) {
      const q = query.toLowerCase();
      list = list.filter(p => (p.title + p.category).toLowerCase().includes(q));
    }
    switch (sort) {
      case "price-asc": list.sort((a, b) => a.price - b.price); break;
      case "price-desc": list.sort((a, b) => b.price - a.price); break;
      case "rating": list.sort((a, b) => b.rating - a.rating); break;
      default: list.sort((a, b) => a.badges.length < b.badges.length ? 1 : -1);
    }
    return list;
  }, [query, category, sort, activeColors]);

  const subtotal = useMemo(() => Object.entries(cart).reduce((sum, [id, qty]) => {
    const p = ALL_PRODUCTS.find(p => p.id === id); return sum + (p ? p.price * qty : 0);
  }, 0), [cart]);

  const toggleWish = (id: string) => setWishlist(prev => ({ ...prev, [id]: !prev[id] }));
  const addToCart = (id: string, qty = 1) => setCart(prev => {
    const next = { ...prev, [id]: (prev[id] || 0) + qty };
    const p = ALL_PRODUCTS.find(p => p.id === id);
    setAnnounce(`「${p?.title ?? "商品"}」をカートに追加しました。`);
    return next;
  });
  const removeFromCart = (id: string) => setCart(prev => { const n = { ...prev }; delete n[id]; return n; });

  return (
    <div className="min-h-screen font-[ui-sans-serif] bg-[var(--bg)] text-[var(--fg)] transition-colors">
      <StyleTag />

      {/* a11y live region */}
      <div aria-live="polite" className="sr-only">{announce}</div>

      {/* Header */}
      <header className="sticky top-0 z-40 backdrop-blur supports-[backdrop-filter]:bg-white/50 dark:supports-[backdrop-filter]:bg-black/30 border-b border-black/5 dark:border-white/10">
        <div className="mx-auto max-w-7xl px-4 md:px-6">
          <div className="flex h-16 items-center justify-between">
            <Logo />
            <div className="hidden md:flex items-center gap-3">
              <div className="relative group">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 opacity-60" aria-hidden />
                <input aria-label="商品を検索" value={query} onChange={e => setQuery(e.target.value)} placeholder="キーワード検索" className="pl-9 pr-3 py-2 rounded-xl bg-black/5 dark:bg-white/10 focus:outline-none w-72" />
                <div className="absolute -inset-0.5 rounded-xl border border-black/5 dark:border-white/10 pointer-events-none" />
              </div>
              <div className="h-6 w-px bg-black/10 dark:bg-white/10" />
              <button onClick={() => setShowFilters(true)} className="px-3 py-2 rounded-xl bg-[var(--c2)] text-white flex items-center gap-2">
                <Filter className="h-4 w-4" aria-hidden /> フィルター
              </button>
            </div>
            <div className="flex items-center gap-2">
              <button onClick={() => setDark(d => !d)} className="p-2 rounded-xl hover:bg-black/5 dark:hover:bg-white/10" aria-label="テーマ切替">
                {dark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
              </button>
              <button onClick={() => setShowCart(true)} className="relative p-2 rounded-xl hover:bg-black/5 dark:hover:bg-white/10" aria-label="カートを開く">
                <ShoppingCart className="h-5 w-5" />
                {Object.keys(cart).length > 0 && (
                  <span className="absolute -top-1 -right-1 h-5 min-w-5 px-1 rounded-full bg-[var(--c5)] text-white text-[10px] grid place-items-center" aria-label="カート内点数">
                    {Object.values(cart).reduce((a, b) => a + b, 0)}
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Hero */}
      <Hero onOpenFilters={() => setShowFilters(true)} prefersReducedMotion={prefersReduced} />

      {/* Controls (mobile) */}
      <div className="md:hidden sticky top-16 z-30 bg-[var(--bg)] border-b border-black/5 dark:border-white/10">
        <div className="mx-auto max-w-7xl px-4 py-2 flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 opacity-60" aria-hidden />
            <input aria-label="商品を検索" value={query} onChange={e => setQuery(e.target.value)} placeholder="検索" className="pl-9 pr-3 py-2 rounded-xl bg-black/5 dark:bg-white/10 focus:outline-none w-full" />
          </div>
          <button onClick={() => setShowFilters(true)} className="px-3 py-2 rounded-xl bg-[var(--c2)] text-white flex items-center gap-2"><Filter className="h-4 w-4" aria-hidden /> フィルター</button>
        </div>
      </div>

      {/* Grid */}
      <main id="grid" className="mx-auto max-w-7xl px-4 md:px-6">
        <div className="flex items-center justify-between mt-6 md:mt-10">
          <div className="flex items-center gap-2 overflow-x-auto" aria-label="カテゴリー">
            {CATEGORIES.map(c => (
              <button
                key={c}
                onClick={() => setCategory(c)}
                className={`px-3 py-2 rounded-xl whitespace-nowrap border ${category === c ? "bg-[var(--c1)] text-white border-transparent" : "bg-transparent border-black/10 dark:border-white/10"}`}
                aria-pressed={category === c}
              >
                {c}
              </button>
            ))}
          </div>
          <div className="hidden md:flex items-center gap-2">
            <label className="text-sm opacity-60" htmlFor="sort">並び替え</label>
            <select id="sort" value={sort} onChange={e => setSort(e.target.value)} className="px-3 py-2 rounded-xl bg-black/5 dark:bg-white/10">
              <option value="featured">注目順</option>
              <option value="price-asc">価格（安い→高い）</option>
              <option value="price-desc">価格（高い→安い）</option>
              <option value="rating">評価</option>
            </select>
          </div>
        </div>

        <motion.div layout className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-6 mt-4 md:mt-8">
          <AnimatePresence>
            {products.map((p, idx) => (
              <motion.div
                layout
                key={p.id}
                initial={{ opacity: 0, y: 8 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: false, amount: 0.2 }}
                transition={{ duration: 0.28, delay: idx * 0.02 }}
                whileHover={{ y: -4 }}
                className="group relative overflow-hidden rounded-2xl border border-black/5 dark:border-white/10 bg-white/40 dark:bg-white/5 backdrop-blur will-change-transform"
                aria-label={`${p.title}（${p.category}）`}
              >
                <ProductVisual color={p.color} />
                <div className="absolute left-2 top-2 flex gap-1">
                  {p.badges.map((b: string) => (<Badge key={b}>{b}</Badge>))}
                </div>
                <motion.button
                  aria-label="お気に入りに追加"
                  aria-pressed={!!wishlist[p.id]}
                  onClick={() => toggleWish(p.id)}
                  whileTap={{ scale: 0.9, rotate: -8 }}
                  className="absolute right-2 top-2 p-2 rounded-full bg-white/80 dark:bg-black/50"
                >
                  <Heart className={`h-4 w-4 ${wishlist[p.id] ? "fill-[var(--c5)] stroke-[var(--c5)]" : ""}`} />
                </motion.button>
                <div className="p-3 md:p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <h3 className="font-medium leading-tight">{p.title}</h3>
                      <div className="text-xs opacity-60">{p.category}</div>
                    </div>
                    <div className="font-semibold">{fmtJPY(p.price)}<span className="text-xs opacity-60 ml-1">税込</span></div>
                  </div>
                  <div className="flex items-center gap-1 mt-1 opacity-80" aria-label={`評価 ${p.rating.toFixed(1)} / 5`}>
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star key={i} className={`h-3.5 w-3.5 ${i < Math.round(p.rating) ? "fill-amber-400 stroke-amber-400" : "opacity-40"}`} aria-hidden />
                    ))}
                    <span className="text-xs">{p.rating.toFixed(1)}</span>
                  </div>
                  <div className="mt-3 flex items-center gap-2">
                    <motion.button
                      whileTap={{ scale: 0.98 }}
                      onClick={() => addToCart(p.id, 1)}
                      className="flex-1 px-3 py-2 rounded-xl bg-[var(--c0)] text-white flex items-center justify-center gap-2"
                    >
                      <ShoppingCart className="h-4 w-4" aria-hidden /> カートに入れる
                    </motion.button>
                    <motion.button whileTap={{ scale: 0.98 }} onClick={() => setQuick(p)} className="px-3 py-2 rounded-xl bg-black/10 dark:bg-white/10">
                      詳細
                    </motion.button>
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>

        <div className="my-12 text-center opacity-70 text-sm">{products.length} 点 • Built with ❤️ + motion</div>
      </main>

      {/* Filters Drawer */}
      <SideSheet containerRef={sheetRef} open={showFilters} onClose={() => setShowFilters(false)} title="フィルター">
        <div className="space-y-6">
          <div>
            <div className="font-medium mb-2">カラー</div>
            <div className="flex flex-wrap items-center gap-2">
              {PALETTE.map(hex => {
                const active = activeColors.includes(hex);
                return (
                  <button
                    key={hex}
                    onClick={() => setActiveColors(a => a.includes(hex) ? a.filter(x => x !== hex) : [...a, hex])}
                    className={`h-8 w-8 rounded-full ring-2 ${active ? "ring-[var(--c0)] scale-110" : "ring-black/10 dark:ring-white/10"}`}
                    style={{ background: hex }}
                    aria-label={`色 ${hex}`}
                    aria-pressed={active}
                  />
                );
              })}
              {activeColors.length > 0 && (
                <button className="ml-2 text-sm underline opacity-70" onClick={() => setActiveColors([])}>クリア</button>
              )}
            </div>
          </div>
          <div>
            <div className="font-medium mb-2">カテゴリー</div>
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map(c => (
                <button key={c} onClick={() => setCategory(c)} className={`px-3 py-2 rounded-xl border ${category === c ? "bg-[var(--c1)] text-white border-transparent" : "bg-transparent border-black/10 dark:border-white/10"}`}>{c}</button>
              ))}
            </div>
          </div>
          <div>
            <div className="font-medium mb-2">並び替え</div>
            <select value={sort} onChange={e => setSort(e.target.value)} className="px-3 py-2 rounded-xl bg-black/5 dark:bg-white/10">
              <option value="featured">注目順</option>
              <option value="price-asc">価格（安い→高い）</option>
              <option value="price-desc">価格（高い→安い）</option>
              <option value="rating">評価</option>
            </select>
          </div>
        </div>
      </SideSheet>

      {/* Quick View */}
      <Modal containerRef={modalRef} open={!!quick} onClose={() => setQuick(null)} title={quick?.title ?? "クイックビュー"}>
        {quick && (
          <div className="grid md:grid-cols-2 gap-6">
            <div className="rounded-2xl overflow-hidden border border-black/5 dark:border-white/10">
              <ProductVisual color={quick.color} tall />
            </div>
            <div>
              <div className="flex items-center gap-2 mb-1">{quick.badges.map((b: string) => (<Badge key={b}>{b}</Badge>))}</div>
              <h3 className="text-2xl font-semibold">{quick.title}</h3>
              <div className="opacity-70">{quick.category}</div>
              <div className="mt-3 text-xl font-semibold">{fmtJPY(quick.price)}<span className="text-xs opacity-60 ml-1">税込</span></div>
              <div className="mt-6 flex items-center gap-3">
                <button onClick={() => { addToCart(quick.id, 1); }} className="px-5 py-3 rounded-xl bg-[var(--c0)] text-white flex items-center gap-2">
                  <ShoppingCart className="h-4 w-4" aria-hidden /> カートに入れる
                </button>
                <button onClick={() => toggleWish(quick.id)} className="px-5 py-3 rounded-xl bg-black/10 dark:bg-white/10 flex items-center gap-2" aria-pressed={!!wishlist[quick.id]}>
                  <Heart className={`h-4 w-4 ${wishlist[quick.id] ? "fill-[var(--c5)] stroke-[var(--c5)]" : ""}`} /> ほしい物
                </button>
              </div>
              <div className="mt-6 text-sm opacity-80 leading-relaxed">
                季節のパレットで仕立てた柔らかなドレープ。性別や体型に縛られないニュートラルなシルエット。{fmtJPY(10000)}以上で送料無料。
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Cart Drawer */}
      <SideSheet containerRef={cartRef} open={showCart} onClose={() => setShowCart(false)} title="カート">
        <div className="space-y-4">
          {Object.keys(cart).length === 0 && <div className="opacity-70">カートは空です。</div>}
          {Object.entries(cart).map(([id, qty]) => {
            const p = ALL_PRODUCTS.find(p => p.id === id)!;
            return (
              <div key={id} className="flex items-center gap-3 p-2 rounded-xl bg-black/5 dark:bg-white/5">
                <div className="h-16 w-16 rounded-lg overflow-hidden">
                  <ProductVisual color={p.color} tiny />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-medium truncate">{p.title}</div>
                  <div className="text-xs opacity-70">{p.category}</div>
                  <div className="text-sm font-semibold">{fmtJPY(p.price)}</div>
                </div>
                <div className="flex items-center gap-2">
                  <button onClick={() => setCart(c => ({ ...c, [id]: Math.max(1, (c[id] || 1) - 1) }))} className="h-8 w-8 grid place-items-center rounded-lg bg-black/10 dark:bg-white/10" aria-label="数量を減らす"><Minus className="h-4 w-4" /></button>
                  <div className="w-8 text-center" aria-live="polite">{qty}</div>
                  <button onClick={() => setCart(c => ({ ...c, [id]: (c[id] || 1) + 1 }))} className="h-8 w-8 grid place-items-center rounded-lg bg-black/10 dark:bg-white/10" aria-label="数量を増やす"><Plus className="h-4 w-4" /></button>
                </div>
                <button onClick={() => removeFromCart(id)} className="p-2 rounded-lg hover:bg-black/10 dark:hover:bg-white/10" aria-label="カートから削除"><Trash2 className="h-4 w-4" /></button>
              </div>
            );
          })}
        </div>
        <div className="mt-6 pt-4 border-t border-black/5 dark:border-white/10">
          <div className="flex items-center justify-between text-sm opacity-80">
            <span>小計</span>
            <span className="font-semibold">{fmtJPY(subtotal)}</span>
          </div>
          <div className="text-xs opacity-60 mt-1">※ 送料・手数料はチェックアウト時に計算されます。</div>
          <button disabled={subtotal === 0} className="mt-3 w-full px-5 py-3 rounded-xl bg-[var(--c0)] disabled:brightness-75 text-white font-medium">チェックアウトへ進む</button>
        </div>
      </SideSheet>

      {/* Footer */}
      <footer className="mt-16 md:mt-24 border-t border-black/5 dark:border-white/10">
        <div className="mx-auto max-w-7xl px-4 md:px-6 py-10 grid md:grid-cols-2 gap-8">
          <div>
            <Logo />
            <p className="mt-2 opacity-70 max-w-md">クリーンで静かなブラウジング体験。React・Tailwind（v4）・framer-motion・lucide で構築。</p>
          </div>
          <div>
            <div className="font-medium">ニュースレター</div>
            <p className="text-sm opacity-70">新作やスタイリングのヒントをお届け。</p>
            <form className="mt-3 flex items-center gap-2" onSubmit={e => { e.preventDefault(); setAnnounce("購読ありがとうございます。"); alert("購読ありがとうございます ✨"); }}>
              <input required type="email" placeholder="you@example.com" className="flex-1 px-3 py-3 rounded-xl bg-black/5 dark:bg-white/10" aria-label="メールアドレス" />
              <button className="px-4 py-3 rounded-xl bg-[var(--c2)] text-white">登録</button>
            </form>
          </div>
        </div>
        <div className="py-6 text-center text-xs opacity-60">© {new Date().getFullYear()} OSYARE. Tokyo.</div>
      </footer>
    </div>
  );
}

/* ====== Hero（ガラスカード＋オーブ） ====== */
function Hero({ onOpenFilters, prefersReducedMotion }: { onOpenFilters: () => void; prefersReducedMotion: boolean; }) {
  const [index, setIndex] = useState(0);
  const heroRef = useRef<HTMLDivElement | null>(null);
  const [paused, setPaused] = useState(false);

  const SLIDES = [
    { k: "neutral", title1: "ニュートラルで、", title2: "しなやかに。", note: "誰のシルエットにも馴染む、静かな色気。", c: PALETTE[0] },
    { k: "fluid",   title1: "境界をほどく、",   title2: "Fluid Fit.", note: "ティール×ローズの呼吸感。季節を越える余白。", c: PALETTE[5] },
    { k: "quiet",   title1: "静けさの中に、",   title2: "確かな輪郭。",   note: "ミニマルな線と柔らかな動き。コードは堅牢に。", c: PALETTE[2] },
  ] as const;

  useEffect(() => {
    if (paused || prefersReducedMotion) return;
    const id = setInterval(() => setIndex(i => (i + 1) % SLIDES.length), 4500);
    return () => clearInterval(id);
  }, [paused, prefersReducedMotion]);

  useEffect(() => {
    const el = heroRef.current; if (!el || prefersReducedMotion) return;
    const onMove = (e: MouseEvent) => {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      el.style.setProperty("--tiltX", String(y * 4));
      el.style.setProperty("--tiltY", String(-x * 4));
    };
    el.addEventListener("mousemove", onMove);
    return () => el.removeEventListener("mousemove", onMove);
  }, [prefersReducedMotion]);

  return (
    <section className="relative">
      <div className="mx-auto max-w-7xl px-4 md:px-6">
        <motion.div
          ref={heroRef}
          className="relative overflow-hidden rounded-3xl mt-6 md:mt-10 border border-black/5 dark:border-white/10"
          style={{ transform: "perspective(1200px) rotateX(var(--tiltX)) rotateY(var(--tiltY))" }}
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          {/* 背景：漂うオーブ */}
          <div className="absolute inset-0 overflow-hidden">
            <GradientOrbs tone={SLIDES[index].c} paused={paused || prefersReducedMotion} />
            <div className="absolute inset-0 backdrop-blur-[1px] mix-blend-overlay pointer-events-none" />
          </div>

          {/* コンテンツ */}
          <div className="relative grid md:grid-cols-2">
            {/* 左：モザイク */}
            <motion.div
              key={SLIDES[index].k + "-visual"}
              className="min-h-[320px] md:min-h-[420px] p-6 md:p-10"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
            >
              <MosaicArt />
            </motion.div>

            {/* 右：ガラスカード（ダサ背景の代わり） */}
            <motion.div
              key={SLIDES[index].k + "-copy"}
              className="relative p-6 md:p-10"
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ type: "spring", stiffness: 220, damping: 26 }}
            >
              <div className="max-w-md rounded-2xl bg-white/65 dark:bg-black/30 backdrop-blur-md ring-1 ring-black/5 dark:ring-white/10 shadow-[0_8px_30px_-12px_rgba(0,0,0,.45)]">
                <div className="p-6 md:p-8">
                  <h1 className="text-3xl md:text-5xl font-semibold leading-tight tracking-tight [text-wrap:balance]">
                    <span className="inline-block pe-1">{SLIDES[index].title1}</span><br/>
                    <motion.span
                      className="inline-block bg-clip-text text-transparent bg-gradient-to-r from-[var(--c0)] via-[var(--c4)] to-[var(--c6)] drop-shadow-sm"
                      animate={{ backgroundPositionX: ["0%","100%"] }}
                      transition={{ duration: 6, repeat: Infinity, ease: "linear" }}
                      style={{ backgroundSize: "200% 100%" }}
                    >
                      {SLIDES[index].title2}
                    </motion.span>
                  </h1>

                  <p className="mt-3 md:mt-4 opacity-80">{SLIDES[index].note}</p>

                  <div className="mt-6 flex items-center gap-3">
                    <motion.a href="#grid" whileHover={{ y: -2 }} whileTap={{ scale: 0.98 }}
                      className="px-5 py-3 rounded-xl bg-[var(--c0)] text-white flex items-center gap-2">
                      新作を見る <ArrowRight className="h-4 w-4"/>
                    </motion.a>
                    <motion.button whileHover={{ y: -2 }} whileTap={{ scale: 0.98 }}
                      onClick={onOpenFilters} className="px-5 py-3 rounded-xl bg-black/10 dark:bg-white/10">
                      フィルターを開く
                    </motion.button>
                  </div>

                  {/* ドット */}
                  <div className="mt-6 flex items-center gap-2" aria-label="スライドインジケータ">
                    {SLIDES.map((_, i) => (
                      <motion.button
                        key={i}
                        onClick={() => setIndex(i)}
                        className={`h-2 rounded-full ${i === index ? "w-8" : "w-2"} bg-[var(--c3)]/50`}
                        animate={i === index ? { width: 28 } : { width: 8 }}
                        transition={{ type: "spring", stiffness: 220, damping: 20 }}
                        aria-pressed={i === index}
                        aria-label={`スライド ${i + 1}`}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

function GradientOrbs({ tone, paused }: { tone: string; paused: boolean }) {
  return (
    <div className="absolute inset-0">
      {[
        { s: 360, x: "-10%", y: "-20%", o: 0.45 },
        { s: 420, x: "60%",  y: "-30%", o: 0.35 },
        { s: 480, x: "20%",  y: "40%",  o: 0.30 },
      ].map((b, i) => (
        <motion.div
          key={i}
          className="absolute rounded-full blur-3xl"
          style={{
            left: b.x, top: b.y,
            width: b.s, height: b.s,
            background: `radial-gradient(closest-side, ${tone}, transparent 70%)`,
            opacity: b.o,
          }}
          animate={paused ? { x: 0, y: 0, scale: 1 } : { x: [0, 10, -10, 0], y: [0, -8, 6, 0], scale: [1, 1.06, 0.98, 1] }}
          transition={{ duration: 10 + i * 2, repeat: Infinity, ease: "easeInOut" }}
        />
      ))}
      <div className="absolute inset-0 pointer-events-none grain" />
    </div>
  );
}

/* ====== Visuals & UI ====== */
function ProductVisual({ color, tall, tiny }: { color: string, tall?: boolean, tiny?: boolean }) {
  return (
    <div className={`${tall ? "h-80" : "h-40 md:h-56"} ${tiny ? "h-full w-full" : ""} w-full relative overflow-hidden`}
      style={{ background: `radial-gradient(120% 120% at 10% 10%, ${color} 0%, transparent 60%), radial-gradient(120% 120% at 90% 10%, ${mix(color, "#ffffff", 0.4)} 0%, transparent 60%), radial-gradient(120% 120% at 50% 100%, ${mix(color, "#000000", 0.2)} 0%, transparent 60%)` }}
      role="img" aria-label={`カラー: ${color}`}>
      <div className="absolute inset-0" style={{ background: `linear-gradient(135deg, ${color}10, transparent 60%)` }} />
      <div className="absolute inset-0 grid place-items-center">
        <div className="px-3 py-1 rounded-full bg-white/80 dark:bg-black/60 text-[10px] uppercase tracking-wide">{color}</div>
      </div>
    </div>
  );
}

function SideSheet({ containerRef, open, onClose, title, children }: { containerRef: React.RefObject<HTMLDivElement>, open: boolean, onClose: () => void, title: string, children: React.ReactNode }) {
  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50" onClick={onClose} />
          <motion.aside initial={{ x: 420 }} animate={{ x: 0 }} exit={{ x: 420 }} transition={{ type: "spring", stiffness: 260, damping: 28 }} className="fixed right-0 top-0 h-full w-[88%] sm:w-[420px] z-50 bg-[var(--bg)] text-[var(--fg)] border-l border-black/10 dark:border-white/10 p-5 flex flex-col" role="dialog" aria-modal="true" aria-labelledby="sheet-title" ref={containerRef}>
            <div className="flex items-center justify-between mb-4">
              <div id="sheet-title" className="text-lg font-semibold">{title}</div>
              <button onClick={onClose} className="p-2 rounded-lg hover:bg-black/10 dark:hover:bg-white/10" aria-label="閉じる"><X className="h-5 w-5" /></button>
            </div>
            <div className="flex-1 overflow-auto pr-1 custom-scroll">
              {children}
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}

function Modal({ containerRef, open, onClose, title, children }: { containerRef: React.RefObject<HTMLDivElement>, open: boolean, onClose: () => void, title: string, children: React.ReactNode }) {
  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50" onClick={onClose} />
          <motion.div initial={{ opacity: 0, scale: 0.98, y: 10 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.98, y: 10 }} className="fixed inset-0 z-50 grid place-items-center p-4">
            <div className="w-full max-w-3xl rounded-2xl bg-[var(--bg)] text-[var(--fg)] border border-black/10 dark:border-white/10 p-5" role="dialog" aria-modal="true" aria-labelledby="modal-title" ref={containerRef}>
              <div className="flex justify-between items-start -mt-2 -mr-2">
                <div id="modal-title" className="text-lg font-semibold">{title}</div>
                <button onClick={onClose} className="p-2 rounded-lg hover:bg-black/10 dark:hover:bg-white/10" aria-label="閉じる"><X className="h-5 w-5" /></button>
              </div>
              {children}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

function MosaicArt() {
  return (
    <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
      {[...Array(16)].map((_, i) => {
        const r = i % 4; const c = Math.floor(i / 4);
        const x = r * 25; const y = c * 25;
        const fill = PALETTE[(i * 3) % PALETTE.length];
        return <rect key={i} x={x} y={y} width="25" height="25" rx="4" ry="4" fill={fill} opacity={0.8} />;
      })}
      <defs>
        <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fff" stopOpacity="0.2" />
          <stop offset="100%" stopColor="#000" stopOpacity="0.2" />
        </linearGradient>
      </defs>
      <rect x="0" y="0" width="100" height="100" fill="url(#g)" />
    </svg>
  );
}

function StyleTag() {
  return (
    <style>{`
      :root { --c0: ${PALETTE[0]}; --c1: ${PALETTE[1]}; --c2: ${PALETTE[2]}; --c3: ${PALETTE[3]}; --c4: ${PALETTE[4]}; --c5: ${PALETTE[5]}; --c6: ${PALETTE[6]}; --bg: #0b0d0e; --fg: #eef1f2; }
      .dark :root, .dark { --bg: #0b0d0e; --fg: #eef1f2; }
      :root:not(.dark) { --bg: #fbfbfb; --fg: #0b0d0e; }
      .custom-scroll { scrollbar-width: thin; }
      .custom-scroll::-webkit-scrollbar { height:8px;width:8px; }
      .custom-scroll::-webkit-scrollbar-thumb { background: #0003; border-radius: 999px; }
      /* グレイン（画像なし） */
      .grain {
        background-image:
          radial-gradient(circle at 20% 20%, #fff1 0, transparent 50%),
          radial-gradient(circle at 80% 10%, #0001 0, transparent 50%),
          radial-gradient(circle at 40% 80%, #fff1 0, transparent 50%);
        mix-blend-mode: soft-light;
        animation: grainShift 16s ease-in-out infinite alternate;
      }
      @keyframes grainShift {
        0%   { transform: translate3d(0,0,0) scale(1);   opacity:.35; }
        100% { transform: translate3d(-2%,1%,0) scale(1.02); opacity:.45; }
      }
    `}</style>
  );
}

// color utils
function mix(a: string, b: string, t: number) {
  const pa = hexToRgb(a), pb = hexToRgb(b);
  const c = pa.map((v, i) => Math.round(v + (pb[i] - v) * t));
  return `rgb(${c[0]}, ${c[1]}, ${c[2]})`;
}
function hexToRgb(hex: string) {
  const v = hex.replace("#", "");
  const bigint = parseInt(v.length === 3 ? v.split("").map(s => s + s).join("") : v, 16);
  return [(bigint >> 16) & 255, (bigint >> 8) & 255, bigint & 255];
}
