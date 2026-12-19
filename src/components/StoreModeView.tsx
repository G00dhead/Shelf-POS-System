import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Banknote,
  Calculator,
  Camera,
  Check,
  CheckCircle2,
  CreditCard,
  LogOut,
  Minus,
  PackagePlus,
  Plus,
  Printer,
  RotateCcw,
  Search,
  ShoppingBag,
  Split,
  Trash2,
  X
} from './icons';
import { ArrowLeft, Maximize2, Minimize2, PauseCircle, History } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Category, PaymentMethod, Product } from '../types';
import { formatMoney } from '../utils/format';
import { playBarcodeScanBeep, playCashDrawerChime, playScanErrorBeep } from '../utils/audio';
import { DEFAULT_PRODUCT_IMAGE } from '../mockData';
import { BarcodeScannerModal } from './BarcodeScannerModal';
import { QuickSaleModal } from './QuickSaleModal';

const TERMINAL_CATEGORIES: Category[] = [
  'All Products',
  'Groceries',
  'Drinks & Beverages',
  'Bakery & Snacks',
  'Toiletries & Personal Care',
  'Household & Cleaning',
  'Fresh & Frozen'
];

const CASH_PRESETS = [5000, 10000, 20000, 50000];

export const StoreModeView: React.FC = () => {
  const {
    products,
    cart,
    addToCart,
    updateQuantity,
    removeFromCart,
    resetCart,
    subtotal,
    tax,
    total,
    discountAmount,
    setDiscountAmount,
    paymentMethod,
    setPaymentMethod,
    chargeCurrentOrder,
    parkCurrentCart,
    orders,
    resumeOrder,
    setSelectedOrderForModal,
    setStoreMode,
    setIsEndShiftOpen,
    setIsManualPaymentOpen,
    settings,
    scanBarcode
  } = useApp();

  const [selectedCat, setSelectedCat] = useState<Category>('All Products');
  const [searchTerm, setSearchTerm] = useState('');
  const [currentTime, setCurrentTime] = useState('');
  const [cashTendered, setCashTendered] = useState<string>('');
  const [discountPercent, setDiscountPercent] = useState<number>(0);
  const [justAddedId, setJustAddedId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ title: string; detail: string; tone?: 'ok' | 'error' } | null>(null);
  const [mobilePane, setMobilePane] = useState<'catalog' | 'ticket'>('catalog');
  const [isHeldDrawerOpen, setIsHeldDrawerOpen] = useState(false);
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [isQuickSaleOpen, setIsQuickSaleOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const searchInputRef = useRef<HTMLInputElement>(null);

  // Live clock for countertop terminal header
  useEffect(() => {
    const tick = () => {
      const now = new Date();
      setCurrentTime(
        now.toLocaleTimeString('en-US', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: true
        })
      );
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  // Track browser fullscreen state
  useEffect(() => {
    const handleFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  // Sync percentage discount back to cart discount amount when subtotal changes
  useEffect(() => {
    if (discountPercent === 0) {
      if (discountAmount !== 0) setDiscountAmount(0);
      return;
    }
    const next = Number(((subtotal * discountPercent) / 100).toFixed(2));
    if (next !== discountAmount) {
      setDiscountAmount(next);
    }
  }, [subtotal, discountPercent, discountAmount, setDiscountAmount]);

  const showToast = (title: string, detail: string, tone: 'ok' | 'error' = 'ok') => {
    setToast({ title, detail, tone });
    setTimeout(() => {
      setToast((curr) => (curr?.title === title ? null : curr));
    }, 2600);
  };

  const executeAdd = (product: Product) => {
    addToCart(product);
    playBarcodeScanBeep();
    setJustAddedId(product.id);
    setTimeout(() => setJustAddedId(null), 420);
    showToast(product.name, `Added · ${formatMoney(product.price, settings.currency)}`);
  };

  const executeBarcodeScan = (code: string): boolean => {
    const clean = code.trim();
    if (!clean) return false;
    const match = products.find(
      (p) =>
        p.barcode?.toLowerCase() === clean.toLowerCase() ||
        p.sku?.toLowerCase() === clean.toLowerCase()
    );
    if (match) {
      executeAdd(match);
      setSearchTerm('');
      return true;
    }
    const found = scanBarcode(clean);
    if (found) {
      const p = products.find(
        (item) =>
          item.barcode?.toLowerCase() === clean.toLowerCase() ||
          item.sku?.toLowerCase() === clean.toLowerCase()
      );
      if (p) executeAdd(p);
      setSearchTerm('');
      return true;
    }
    playScanErrorBeep();
    showToast('Item not found', `No barcode or SKU matching "${clean}"`, 'error');
    return false;
  };

  // Keep USB handheld barcode scanner working in Store Mode
  useEffect(() => {
    let buffer = '';
    let lastKey = Date.now();
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT') &&
        target !== searchInputRef.current
      ) {
        return;
      }
      const now = Date.now();
      if (now - lastKey > 150) buffer = '';
      lastKey = now;
      if (e.key === 'Enter') {
        if (buffer.length >= 3) {
          e.preventDefault();
          executeBarcodeScan(buffer);
          buffer = '';
        }
      } else if (e.key.length === 1) {
        buffer += e.key;
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return products.filter((p) => {
      const catOk = selectedCat === 'All Products' || p.category === selectedCat;
      const searchOk =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        (p.barcode && p.barcode.toLowerCase().includes(q));
      return catOk && searchOk;
    });
  }, [products, selectedCat, searchTerm]);

  const heldOrders = useMemo(
    () => orders.filter((o) => o.status === 'held'),
    [orders]
  );

  const lastCompletedOrder = useMemo(
    () => orders.find((o) => o.status === 'completed') || null,
    [orders]
  );

  const totalItems = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const parsedTender = parseFloat(cashTendered) || 0;
  const changeDue = parsedTender > total ? parsedTender - total : 0;

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = searchTerm.trim();
    if (!clean) return;
    const exact = products.find(
      (p) =>
        p.barcode?.toLowerCase() === clean.toLowerCase() ||
        p.sku?.toLowerCase() === clean.toLowerCase()
    );
    if (exact) {
      executeAdd(exact);
      setSearchTerm('');
      return;
    }
    if (filteredProducts.length === 1) {
      executeAdd(filteredProducts[0]);
      setSearchTerm('');
      return;
    }
    executeBarcodeScan(clean);
  };

  const handleCharge = () => {
    if (cart.length === 0) return;
    playCashDrawerChime();
    chargeCurrentOrder();
    setCashTendered('');
    setDiscountPercent(0);
    setMobilePane('catalog');
  };

  const handleParkCart = () => {
    const parked = parkCurrentCart();
    if (parked) {
      setDiscountPercent(0);
      setCashTendered('');
      showToast(`Ticket ${parked.orderNumber} held`, 'Available in Held Tickets');
      setMobilePane('catalog');
    }
  };

  const handleQuickSale = (data: {
    description: string;
    price: number;
    quantity: number;
    category: Category;
    image: string;
  }) => {
    const ts = Date.now();
    const item: Product = {
      id: `qs-${ts}`,
      name: data.description,
      sku: `QS-${Math.floor(1000 + Math.random() * 9000)}`,
      barcode: `QS${ts.toString().slice(-8)}`,
      category: data.category,
      price: data.price,
      cost: Math.round(data.price * 0.7),
      stock: 999,
      reorderThreshold: 10,
      image: data.image || DEFAULT_PRODUCT_IMAGE,
      unit: 'item',
      description: `Quick sale item: ${data.description}`
    };
    addToCart(item, data.quantity);
    playBarcodeScanBeep();
    showToast(data.description, `${data.quantity}× added from Quick Sale`);
  };

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Fullscreen may be blocked inside embedded frames
    }
  };

  const handleExit = () => {
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
    setStoreMode(false);
  };

  return (
    <div
      id="store-mode-terminal"
      className="fixed inset-0 z-30 flex flex-col h-screen w-full overflow-hidden bg-[#F5F1E8] text-[#111110]"
    >
      {/* Top Countertop Terminal Bar — Solid Jet Black & Cream */}
      <header className="h-[68px] px-4 sm:px-6 bg-[#111110] text-[#F5F1E8] flex items-center justify-between gap-4 shrink-0 border-b border-[#292722]">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-[#F5F1E8] text-[#111110] font-bold text-lg flex items-center justify-center shrink-0">
            S
          </div>
          <div className="min-w-0">
            <h1 className="text-lg font-bold tracking-tight truncate leading-none">
              {settings.storeName}
            </h1>
            <p className="text-[13px] text-[#C8C0AE] mt-1 truncate leading-none tabular-nums">
              Register 01 · {settings.cashierName}
            </p>
          </div>
        </div>

        <div className="hidden md:flex items-center gap-6 shrink-0">
          <div className="text-right">
            <div className="text-[17px] font-bold tabular-nums leading-none text-[#FCFBF7]">
              {currentTime || '--:--:--'}
            </div>
            <div className="text-[12px] text-[#B8B09E] mt-1 leading-none">
              Store Mode
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            id="terminal-held-tickets-btn"
            onClick={() => setIsHeldDrawerOpen((prev) => !prev)}
            className="min-h-[44px] px-3.5 rounded-xl border border-[#3B372E] bg-[#1C1B17] hover:bg-[#2A2822] text-[#F5F1E8] text-sm font-semibold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <History className="w-4 h-4 shrink-0" />
            <span className="hidden sm:inline">Held</span>
            <span className="tabular-nums font-bold">{heldOrders.length}</span>
          </button>

          {lastCompletedOrder && (
            <button
              type="button"
              id="terminal-reprint-btn"
              onClick={() => setSelectedOrderForModal(lastCompletedOrder)}
              className="hidden sm:flex min-h-[44px] px-3.5 rounded-xl border border-[#3B372E] bg-[#1C1B17] hover:bg-[#2A2822] text-[#F5F1E8] text-sm font-semibold items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              title="Reprint last completed receipt"
            >
              <Printer className="w-4 h-4 shrink-0" />
              <span className="hidden xl:inline">Last Receipt</span>
            </button>
          )}

          <button
            type="button"
            onClick={toggleFullscreen}
            className="hidden lg:flex w-11 h-11 rounded-xl border border-[#3B372E] bg-[#1C1B17] hover:bg-[#2A2822] text-[#F5F1E8] items-center justify-center transition-colors cursor-pointer shrink-0"
            title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen terminal'}
            aria-label={isFullscreen ? 'Exit fullscreen' : 'Fullscreen terminal'}
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => setIsEndShiftOpen(true)}
            className="hidden md:flex min-h-[44px] px-3.5 rounded-xl border border-[#3B372E] bg-[#1C1B17] hover:bg-[#2A2822] text-[#F5F1E8] text-sm font-semibold items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>End Shift</span>
          </button>

          <button
            type="button"
            id="exit-store-mode-btn"
            onClick={handleExit}
            className="min-h-[44px] px-4 rounded-xl bg-[#F5F1E8] hover:bg-white text-[#111110] text-sm font-bold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" />
            <span>Exit</span>
          </button>
        </div>
      </header>

      {/* Main Split Terminal Workspace */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* Toast feedback */}
        {toast && (
          <div
            className={`absolute top-4 left-1/2 -translate-x-1/2 z-40 px-5 py-3 rounded-2xl shadow-2xl border flex items-center gap-3 pointer-events-none ${
              toast.tone === 'error'
                ? 'bg-[#111110] text-[#F5F1E8] border-[#6E2C24]'
                : 'bg-[#111110] text-[#F5F1E8] border-[#38342C]'
            }`}
          >
            <CheckCircle2 className="w-5 h-5 shrink-0 text-[#F5F1E8]" />
            <div>
              <div className="text-[15px] font-bold leading-tight">{toast.title}</div>
              <div className="text-[13px] text-[#C8C0AE] tabular-nums leading-tight mt-0.5">
                {toast.detail}
              </div>
            </div>
          </div>
        )}

        {/* Held Tickets Slide-Over Drawer */}
        {isHeldDrawerOpen && (
          <div className="absolute inset-0 z-40 flex justify-end">
            <div
              className="fixed inset-0 bg-[#111110]/45"
              onClick={() => setIsHeldDrawerOpen(false)}
            />
            <div className="relative z-10 w-full max-w-md h-full bg-[#FCFBF7] border-l border-[#111110] flex flex-col shadow-2xl">
              <div className="px-6 py-5 bg-[#111110] text-[#F5F1E8] flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold">Held Tickets</h2>
                  <p className="text-sm text-[#C8C0AE] tabular-nums">
                    {heldOrders.length} parked {heldOrders.length === 1 ? 'order' : 'orders'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsHeldDrawerOpen(false)}
                  className="w-10 h-10 rounded-xl bg-[#26241F] hover:bg-[#3A362E] text-[#F5F1E8] flex items-center justify-center cursor-pointer"
                  aria-label="Close held tickets"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-5 space-y-3 sidebar-scroll-cream">
                {heldOrders.length === 0 ? (
                  <div className="py-16 text-center text-[#5A5449]">
                    <p className="text-base font-semibold text-[#111110]">No held tickets</p>
                    <p className="text-sm mt-1">
                      Tap Hold on the active ticket to park a shopper&rsquo;s basket.
                    </p>
                  </div>
                ) : (
                  heldOrders.map((order) => (
                    <div
                      key={order.id}
                      className="p-4 rounded-2xl bg-[#F5F1E8] border border-[#DFD9CC] space-y-3"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="text-base font-bold text-[#111110] tabular-nums">
                            Ticket {order.orderNumber}
                          </div>
                          <div className="text-sm text-[#5A5449]">
                            {order.items.reduce((s, i) => s + i.quantity, 0)} items · {order.timestamp}
                          </div>
                        </div>
                        <div className="text-lg font-bold text-[#111110] tabular-nums">
                          {formatMoney(order.total, settings.currency)}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          resumeOrder(order.id);
                          setIsHeldDrawerOpen(false);
                          setMobilePane('ticket');
                          showToast(`Resumed ${order.orderNumber}`, 'Loaded into active ticket');
                        }}
                        className="w-full min-h-[46px] rounded-xl bg-[#111110] hover:bg-[#272520] text-[#F5F1E8] text-sm font-bold cursor-pointer transition-colors"
                      >
                        Resume Ticket
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* LEFT: Product Lane (Catalog & Fast Scan) */}
        <section
          className={`flex-1 flex flex-col min-w-0 overflow-hidden bg-[#F5F1E8] ${
            mobilePane === 'ticket' ? 'hidden lg:flex' : 'flex'
          }`}
        >
          {/* Fast Search / Scan Bar */}
          <div className="px-4 sm:px-6 py-3.5 border-b border-[#DFD9CC] flex items-center gap-3 shrink-0 bg-[#F5F1E8]">
            <form onSubmit={handleSearchSubmit} className="relative flex-1 min-w-0">
              <Search className="w-5 h-5 text-[#5A5449] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    e.stopPropagation();
                    setSearchTerm('');
                    e.currentTarget.blur();
                  }
                }}
                placeholder="Scan barcode or search product..."
                aria-label="Scan barcode or search product"
                className="w-full min-h-[52px] pl-12 pr-11 rounded-xl bg-[#FCFBF7] border border-[#C9C1B0] focus:border-[#111110] focus:outline-none text-base font-medium text-[#111110] placeholder:text-[#7A7365]"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg bg-[#EAE3D5] hover:bg-[#DFD9CC] text-[#111110] flex items-center justify-center cursor-pointer"
                  aria-label="Clear search"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </form>

            <button
              type="button"
              onClick={() => setIsQuickSaleOpen(true)}
              className="min-h-[52px] px-4 rounded-xl bg-[#FCFBF7] hover:bg-[#EAE3D5] border border-[#111110] text-[#111110] text-[15px] font-bold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <PackagePlus className="w-5 h-5 shrink-0" />
              <span className="hidden sm:inline">Quick Sale</span>
            </button>

            <button
              type="button"
              onClick={() => setIsCameraOpen(true)}
              className="min-h-[52px] px-4 rounded-xl bg-[#111110] hover:bg-[#272520] text-[#F5F1E8] text-[15px] font-bold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Camera className="w-5 h-5 shrink-0" />
              <span className="hidden sm:inline">Scan</span>
            </button>
          </div>

          {/* Large Touch Category Bar */}
          <div className="px-4 sm:px-6 py-3 border-b border-[#DFD9CC] flex items-center gap-2.5 overflow-x-auto shrink-0 bg-[#EFE9DC]">
            {TERMINAL_CATEGORIES.map((cat) => {
              const active = selectedCat === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCat(cat)}
                  className={`min-h-[46px] px-4 rounded-xl text-[15px] font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#111110] text-[#F5F1E8]'
                      : 'bg-[#FCFBF7] text-[#2C2923] border border-[#D8D1C2] hover:border-[#111110]'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          {/* Oversized Touch Product Grid */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 sidebar-scroll-cream">
            {filteredProducts.length === 0 ? (
              <div className="h-72 flex flex-col items-center justify-center text-center">
                <p className="text-lg font-bold text-[#111110]">No matching items</p>
                <p className="text-sm text-[#5A5449] mt-1">
                  Try another barcode, keyword, or aisle category.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchTerm('');
                    setSelectedCat('All Products');
                  }}
                  className="mt-4 min-h-[46px] px-5 rounded-xl bg-[#111110] text-[#F5F1E8] text-sm font-bold cursor-pointer"
                >
                  Reset Filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4">
                {filteredProducts.map((product) => {
                  const inCart = cart.find((ci) => ci.product.id === product.id);
                  const isAdded = justAddedId === product.id;

                  return (
                    <button
                      key={product.id}
                      type="button"
                      id={`terminal-product-${product.id}`}
                      onClick={() => executeAdd(product)}
                      className={`group text-left rounded-2xl bg-[#FCFBF7] border p-3.5 flex flex-col justify-between transition-all cursor-pointer active:scale-[0.98] ${
                        inCart
                          ? 'border-[#111110] ring-2 ring-[#111110]'
                          : 'border-[#DFD9CC] hover:border-[#111110]'
                      }`}
                    >
                      <div className="w-full aspect-[4/3] rounded-xl overflow-hidden bg-[#EFE9DC] border border-[#E6DFCF] relative mb-3">
                        <img
                          src={product.image || DEFAULT_PRODUCT_IMAGE}
                          alt={product.name}
                          referrerPolicy="no-referrer"
                          onError={(e) => {
                            e.currentTarget.src = DEFAULT_PRODUCT_IMAGE;
                          }}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                        />

                        {inCart && (
                          <span className="absolute top-2 right-2 min-w-[34px] h-[34px] px-2 rounded-lg bg-[#111110] text-[#F5F1E8] text-base font-bold tabular-nums flex items-center justify-center shadow-md">
                            {inCart.quantity}
                          </span>
                        )}

                        {isAdded && (
                          <div className="absolute inset-0 bg-[#111110]/25 flex items-center justify-center">
                            <div className="w-11 h-11 rounded-full bg-[#FCFBF7] text-[#111110] flex items-center justify-center shadow-lg">
                              <Check className="w-6 h-6" strokeWidth={2.5} />
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="space-y-1.5">
                        <div className="text-[16px] font-bold text-[#111110] leading-snug line-clamp-2 min-h-[44px]">
                          {product.name}
                        </div>
                        <div className="flex items-center justify-between gap-2 text-[13px] text-[#5A5449]">
                          <span className="truncate">{product.unit || product.category}</span>
                          {product.stock <= 15 && (
                            <span className="font-bold text-[#111110] shrink-0 tabular-nums">
                              {product.stock} left
                            </span>
                          )}
                        </div>
                        <div className="pt-2 border-t border-[#E6DFCF] flex items-center justify-between">
                          <span className="text-[19px] font-bold text-[#111110] tabular-nums tracking-tight">
                            {formatMoney(product.price, settings.currency)}
                          </span>
                          <span className="w-9 h-9 rounded-xl bg-[#F0EBE0] group-hover:bg-[#111110] text-[#111110] group-hover:text-[#F5F1E8] flex items-center justify-center transition-colors shrink-0">
                            <Plus className="w-5 h-5" strokeWidth={2.2} />
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* RIGHT: Countertop Ticket & Checkout Dock */}
        <aside
          className={`w-full lg:w-[410px] xl:w-[450px] bg-[#FCFBF7] border-l border-[#111110] flex flex-col justify-between shrink-0 overflow-hidden ${
            mobilePane === 'catalog' ? 'hidden lg:flex' : 'flex'
          }`}
        >
          {/* Ticket Header */}
          <div className="px-5 py-4 border-b border-[#DFD9CC] flex items-center justify-between gap-2 shrink-0">
            <div>
              <h2 className="text-lg font-bold text-[#111110] leading-tight">
                Current Ticket
              </h2>
              <p className="text-sm text-[#5A5449] tabular-nums mt-0.5">
                {totalItems} {totalItems === 1 ? 'item' : 'items'}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={cart.length === 0}
                onClick={handleParkCart}
                className="min-h-[42px] px-3 rounded-xl border border-[#C9C1B0] bg-[#F5F1E8] hover:border-[#111110] text-[#111110] text-sm font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                <PauseCircle className="w-4 h-4" />
                <span>Hold</span>
              </button>
              <button
                type="button"
                disabled={cart.length === 0}
                onClick={() => {
                  resetCart();
                  setDiscountPercent(0);
                  setCashTendered('');
                }}
                className="min-h-[42px] px-3 rounded-xl border border-[#C9C1B0] bg-[#F5F1E8] hover:border-[#111110] text-[#111110] text-sm font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Clear</span>
              </button>
            </div>
          </div>

          {/* Ticket Line Items */}
          <div className="flex-1 overflow-y-auto px-5 py-3 divide-y divide-[#E6DFCF] sidebar-scroll-cream">
            {cart.length === 0 ? (
              <div className="h-full min-h-[180px] flex flex-col items-center justify-center text-center px-6">
                <div className="w-16 h-16 rounded-2xl bg-[#F0EBE0] text-[#5A5449] flex items-center justify-center mb-4">
                  <ShoppingBag className="w-8 h-8" />
                </div>
                <p className="text-lg font-bold text-[#111110]">Ready for next shopper</p>
                <p className="text-sm text-[#5A5449] mt-1 max-w-[240px]">
                  Scan a barcode or tap any item to build the ticket.
                </p>
              </div>
            ) : (
              cart.map((item) => {
                const lineTotal = item.product.price * item.quantity;
                return (
                  <div key={item.product.id} className="py-3.5 space-y-2.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-[16px] font-bold text-[#111110] leading-snug truncate">
                          {item.product.name}
                        </div>
                        <div className="text-sm text-[#5A5449] tabular-nums">
                          {formatMoney(item.product.price, settings.currency)} each
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.product.id)}
                        className="w-9 h-9 rounded-lg text-[#6E685D] hover:text-[#111110] hover:bg-[#EAE3D5] flex items-center justify-center cursor-pointer shrink-0"
                        aria-label={`Remove ${item.product.name}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="flex items-center justify-between gap-3">
                      <div className="inline-flex items-center rounded-xl border border-[#C9C1B0] bg-[#F5F1E8] overflow-hidden">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.product.id, item.quantity - 1)}
                          className="w-11 h-10 flex items-center justify-center text-[#111110] hover:bg-[#E5DEC9] cursor-pointer"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="w-4 h-4" />
                        </button>
                        <span className="w-11 text-center text-base font-bold text-[#111110] tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.product.id, item.quantity + 1)}
                          className="w-11 h-10 flex items-center justify-center text-[#111110] hover:bg-[#E5DEC9] cursor-pointer"
                          aria-label="Increase quantity"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="text-lg font-bold text-[#111110] tabular-nums">
                        {formatMoney(lineTotal, settings.currency)}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Totals, Discount, Tender & Giant Charge Button */}
          <div className="p-5 bg-[#F5F1E8] border-t border-[#111110] space-y-4 shrink-0">
            {/* Interactive Quick Discount Selector */}
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-semibold text-[#4A463E]">Discount</span>
              <div className="flex items-center gap-1.5 bg-[#EAE3D5] p-1 rounded-xl">
                {[0, 5, 10, 15].map((pct) => (
                  <button
                    key={pct}
                    type="button"
                    onClick={() => setDiscountPercent(pct)}
                    className={`min-h-[34px] px-3 rounded-lg text-sm font-bold tabular-nums transition-colors cursor-pointer ${
                      discountPercent === pct
                        ? 'bg-[#111110] text-[#F5F1E8]'
                        : 'text-[#2C2923] hover:text-[#111110]'
                    }`}
                  >
                    {pct === 0 ? 'None' : `${pct}%`}
                  </button>
                ))}
              </div>
            </div>

            {/* Totals Breakdown */}
            <div className="space-y-1.5 text-[15px]">
              <div className="flex justify-between text-[#4A463E]">
                <span>Subtotal</span>
                <span className="font-semibold tabular-nums text-[#111110]">
                  {formatMoney(subtotal, settings.currency)}
                </span>
              </div>
              <div className="flex justify-between text-[#4A463E]">
                <span>VAT ({settings.defaultTaxRate}%)</span>
                <span className="font-semibold tabular-nums text-[#111110]">
                  {formatMoney(tax, settings.currency)}
                </span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-[#4A463E]">
                  <span>Discount ({discountPercent}%)</span>
                  <span className="font-semibold tabular-nums text-[#111110]">
                    -{formatMoney(discountAmount, settings.currency)}
                  </span>
                </div>
              )}
              <div className="pt-2.5 mt-2 border-t border-dashed border-[#B8B09E] flex items-baseline justify-between gap-2">
                <span className="text-lg font-bold text-[#111110]">Total Due</span>
                <span className="text-3xl font-bold text-[#111110] tabular-nums tracking-tight">
                  {formatMoney(total, settings.currency)}
                </span>
              </div>
            </div>

            {/* Payment Method Buttons */}
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'card', label: 'Card', icon: CreditCard },
                  { id: 'cash', label: 'Cash', icon: Banknote },
                  { id: 'split', label: 'Split', icon: Split }
                ] as const
              ).map((pm) => {
                const Icon = pm.icon;
                const selected = paymentMethod === pm.id;
                return (
                  <button
                    key={pm.id}
                    type="button"
                    onClick={() => setPaymentMethod(pm.id as PaymentMethod)}
                    className={`min-h-[50px] rounded-xl text-[15px] font-bold flex items-center justify-center gap-2 border transition-colors cursor-pointer ${
                      selected
                        ? 'bg-[#111110] text-[#F5F1E8] border-[#111110]'
                        : 'bg-[#FCFBF7] text-[#111110] border-[#C9C1B0] hover:border-[#111110]'
                    }`}
                  >
                    <Icon className="w-5 h-5 shrink-0" />
                    <span>{pm.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Fast Cash Tendered Bar */}
            {paymentMethod === 'cash' && cart.length > 0 && (
              <div className="space-y-2 pt-1">
                <div className="flex items-center gap-1.5 overflow-x-auto">
                  <button
                    type="button"
                    onClick={() => setCashTendered(total.toString())}
                    className="min-h-[38px] px-3 rounded-lg bg-[#FCFBF7] border border-[#C9C1B0] hover:border-[#111110] text-sm font-bold text-[#111110] whitespace-nowrap cursor-pointer shrink-0"
                  >
                    Exact
                  </button>
                  {CASH_PRESETS.map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setCashTendered(amt.toString())}
                      className="min-h-[38px] px-3 rounded-lg bg-[#FCFBF7] border border-[#C9C1B0] hover:border-[#111110] text-sm font-bold text-[#111110] tabular-nums whitespace-nowrap cursor-pointer shrink-0"
                    >
                      {settings.currency}{(amt / 1000).toFixed(0)}k
                    </button>
                  ))}
                </div>
                {parsedTender > 0 && (
                  <div className="flex items-center justify-between text-sm font-bold text-[#111110] px-1">
                    <span>Change Due</span>
                    <span className="text-lg tabular-nums">
                      {formatMoney(changeDue, settings.currency)}
                    </span>
                  </div>
                )}
              </div>
            )}

            {/* Primary Action Buttons */}
            <div className="flex items-stretch gap-2.5">
              <button
                type="button"
                onClick={() => setIsManualPaymentOpen(true)}
                className="min-h-[60px] px-4 rounded-xl bg-[#FCFBF7] hover:bg-[#EAE3D5] border border-[#111110] text-[#111110] flex items-center justify-center cursor-pointer shrink-0"
                title="Open keypad payment"
                aria-label="Open keypad payment"
              >
                <Calculator className="w-6 h-6" />
              </button>

              <button
                type="button"
                id="terminal-charge-btn"
                disabled={cart.length === 0}
                onClick={handleCharge}
                className={`flex-1 min-h-[60px] px-5 rounded-xl text-lg font-bold flex items-center justify-between gap-3 transition-all cursor-pointer ${
                  cart.length > 0
                    ? 'bg-[#111110] hover:bg-[#272520] text-[#F5F1E8] active:scale-[0.99]'
                    : 'bg-[#CFC8B9] text-[#6E685D] cursor-not-allowed'
                }`}
              >
                <span>Charge</span>
                <span className="tabular-nums">
                  {formatMoney(total, settings.currency)}
                </span>
              </button>
            </div>
          </div>
        </aside>
      </div>

      {/* Mobile / Tablet Bottom Pane Switcher */}
      <div className="lg:hidden px-4 py-3 bg-[#111110] border-t border-[#292722] flex items-center gap-3 shrink-0">
        <button
          type="button"
          onClick={() => setMobilePane('catalog')}
          className={`flex-1 min-h-[48px] rounded-xl text-[15px] font-bold transition-colors cursor-pointer ${
            mobilePane === 'catalog'
              ? 'bg-[#F5F1E8] text-[#111110]'
              : 'bg-[#1E1D19] text-[#D4CEC0]'
          }`}
        >
          Items
        </button>
        <button
          type="button"
          onClick={() => setMobilePane('ticket')}
          className={`flex-1 min-h-[48px] rounded-xl text-[15px] font-bold tabular-nums transition-colors cursor-pointer ${
            mobilePane === 'ticket'
              ? 'bg-[#F5F1E8] text-[#111110]'
              : 'bg-[#1E1D19] text-[#D4CEC0]'
          }`}
        >
          Ticket ({totalItems}) · {formatMoney(total, settings.currency)}
        </button>
      </div>

      {/* Terminal Modals */}
      <BarcodeScannerModal
        isOpen={isCameraOpen}
        onClose={() => setIsCameraOpen(false)}
        onScan={executeBarcodeScan}
        products={products}
      />

      <QuickSaleModal
        isOpen={isQuickSaleOpen}
        onClose={() => setIsQuickSaleOpen(false)}
        onAddQuickSale={handleQuickSale}
        currency={settings.currency}
      />
    </div>
  );
};
