import React, { useState, useEffect } from 'react';
import {
  Menu,
  ShoppingBag,
  Clock,
  Banknote,
  User,
  RotateCw,
  LogOut,
  ChevronRight,
  Store,
  Wifi
} from './icons';
import { Monitor } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatMoney } from '../utils/format';

export const TopBar: React.FC = () => {
  const {
    currentScreen,
    settings,
    drawerAmount,
    setIsEndShiftOpen,
    setMobileMenuOpen,
    setMobileCartOpen,
    setStoreMode,
    cart
  } = useApp();

  const [livePulse, setLivePulse] = useState(true);
  const [currentTime, setCurrentTime] = useState<string>('');

  // 1s live clock & 2s auto-refresh pulse
  useEffect(() => {
    const updateTime = () => {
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

    updateTime();
    const clockTimer = setInterval(updateTime, 1000);
    const pulseTimer = setInterval(() => {
      setLivePulse((prev) => !prev);
    }, 2000);

    return () => {
      clearInterval(clockTimer);
      clearInterval(pulseTimer);
    };
  }, []);

  const totalCartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  const formatScreenTitle = (screen: string) => {
    switch (screen) {
      case 'pos':
        return 'POS Register';
      case 'overview':
        return 'Store Overview';
      case 'orders':
        return 'Order Queue';
      case 'catalog':
        return 'Product Catalog';
      case 'pricing':
        return 'Pricing Engine';
      case 'customers':
        return 'Shoppers';
      case 'reviews':
        return 'Customer Reviews';
      case 'revenue':
        return 'Revenue Desk';
      case 'payouts':
        return 'Bank Payouts';
      case 'tax':
        return 'FIRS VAT Engine';
      case 'marketplace':
        return 'Integrations';
      case 'settings':
        return 'Admin Settings';
      case 'live-monitor':
        return 'Live Scanner Monitor';
      case 'alerts':
        return 'Stock Alerts';
      default:
        return screen.toUpperCase();
    }
  };

  return (
    <header
      id="app-topbar"
      className="bg-[#FCFBF7] border-b border-[#DFD9CC] px-3 sm:px-5 py-2.5 min-h-[60px] flex flex-col justify-center shrink-0 z-20 w-full max-w-full overflow-hidden"
    >
      <div className="flex items-center justify-between gap-2 sm:gap-3 w-full min-w-0">
        {/* Left: Mobile hamburger & Screen breadcrumb */}
        <div className="flex items-center gap-2.5 shrink-0 min-w-0">
          <button
            id="mobile-menu-toggle-btn"
            onClick={() => setMobileMenuOpen(true)}
            className="lg:hidden p-2 -ml-1 text-[#111110] hover:bg-[#EAE3D5] rounded-xl cursor-pointer transition-colors"
            aria-label="Toggle navigation menu"
          >
            <Menu className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-2 text-sm shrink-0 min-w-0">
            <div className="hidden 2xl:flex items-center gap-1.5 text-[#5A5449] shrink-0">
              <Store className="w-4 h-4 text-[#5A5449]" />
              <span className="truncate max-w-[140px] font-medium">{settings.storeName}</span>
            </div>

            <ChevronRight className="w-4 h-4 text-[#B8B09E] hidden 2xl:inline shrink-0" />

            <h1 className="text-[18px] font-bold text-[#111110] tracking-tight whitespace-nowrap">
              {formatScreenTitle(currentScreen)}
            </h1>
          </div>
        </div>

        {/* Center: Register Context (clean unboxed metadata) */}
        <div className="hidden 2xl:flex items-center gap-4 text-[15px] text-[#4A463E] shrink min-w-0">
          <div className="flex items-center gap-1.5 shrink min-w-0">
            <User className="w-4 h-4 text-[#6E685D] shrink-0" />
            <span className="font-semibold text-[#111110] truncate max-w-[120px]">
              {settings.cashierName}
            </span>
          </div>
          <span className="text-[#C9C1B0]" aria-hidden="true">·</span>
          <div className="flex items-center gap-1.5 tabular-nums shrink-0">
            <Clock className="w-4 h-4 text-[#6E685D] shrink-0" />
            <span className="font-semibold text-[#111110]">{currentTime || '--:--:--'}</span>
          </div>
          <span className="text-[#C9C1B0]" aria-hidden="true">·</span>
          <div className="flex items-center gap-1.5 tabular-nums shrink-0">
            <Banknote className="w-4 h-4 text-[#6E685D] shrink-0" />
            <span className="text-[#5A5449]">Float:</span>
            <span className="font-bold text-[#111110]">
              {formatMoney(drawerAmount, settings.currency)}
            </span>
          </div>
        </div>

        {/* Right: Store Mode, Sync, End Shift & Mobile Cart */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="hidden xl:flex items-center gap-1.5 px-2.5 py-1.5 text-xs text-[#5A5449] font-medium shrink-0">
            <Wifi className="w-4 h-4 text-[#111110] shrink-0" />
            <RotateCw
              className={`w-3.5 h-3.5 text-[#5A5449] shrink-0 transition-transform duration-700 ${
                livePulse ? 'rotate-180' : 'rotate-0'
              }`}
            />
          </div>

          <button
            id="store-mode-topbar-btn"
            type="button"
            onClick={() => setStoreMode(true)}
            className="min-h-[42px] px-4 py-2 text-[15px] font-semibold text-[#F5F1E8] bg-[#111110] hover:bg-[#2A2722] rounded-xl flex items-center gap-2 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
            title="Open fullscreen POS terminal view"
          >
            <Monitor className="w-4 h-4 shrink-0" />
            <span>Store Mode</span>
          </button>

          <button
            id="end-shift-topbar-btn"
            type="button"
            onClick={() => setIsEndShiftOpen(true)}
            className="min-h-[42px] px-3.5 py-2 text-[15px] font-semibold text-[#111110] bg-[#F5F1E8] hover:bg-[#EAE3D5] rounded-xl border border-[#DFD9CC] flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
            title="End shift and reconcile register cash drawer"
          >
            <LogOut className="w-4 h-4 text-[#4A463E] shrink-0" />
            <span className="hidden sm:inline">End Shift</span>
          </button>

          <button
            id="mobile-cart-toggle-btn"
            onClick={() => setMobileCartOpen(true)}
            className="lg:hidden relative p-2 text-[#111110] bg-[#F5F1E8] border border-[#DFD9CC] hover:bg-[#EAE3D5] rounded-xl cursor-pointer transition-colors shrink-0"
            aria-label="View cart"
          >
            <ShoppingBag className="w-5 h-5" />
            {totalCartCount > 0 && (
              <span className="absolute -top-1 -right-1 bg-[#111110] text-[#F5F1E8] text-[10px] font-bold min-w-4 h-4 px-1 rounded-full flex items-center justify-center">
                {totalCartCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Mobile/Tablet Sub-bar */}
      <div className="xl:hidden flex items-center justify-between text-[13.5px] text-[#5A5449] mt-2 pt-2 border-t border-[#E6DFCF]">
        <div className="flex items-center gap-2 truncate">
          <span className="font-semibold text-[#111110] truncate">{settings.cashierName}</span>
          <span className="text-[#C9C1B0]" aria-hidden="true">·</span>
          <span className="whitespace-nowrap">Shift {settings.shiftStartTime}</span>
        </div>
        <div className="flex items-center gap-1.5 tabular-nums text-[#111110] shrink-0">
          <span className="text-[#5A5449]">Float:</span>
          <span className="font-bold">
            {formatMoney(drawerAmount, settings.currency)}
          </span>
        </div>
      </div>
    </header>
  );
};
