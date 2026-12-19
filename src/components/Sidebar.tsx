import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Award,
  Banknote,
  BarChart3,
  Bell,
  Calculator,
  Check,
  CreditCard,
  LayoutGrid,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  Receipt,
  Search,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Store,
  Tag,
  User,
  X
} from './icons';
import { ChevronsUpDown } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ScreenId } from '../types';

interface NavItem {
  id: ScreenId;
  label: string;
  icon: React.ElementType;
  count?: number;
}

interface NavGroup {
  id: string;
  label?: string;
  items: NavItem[];
}

interface SidebarProps {
  forceExpanded?: boolean;
}

const getInitials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('') || 'GG';

const CashierMonogram: React.FC<{ name: string; inverted?: boolean }> = ({
  name,
  inverted = false
}) => (
  <div
    className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 font-bold text-sm tracking-tight select-none ${
      inverted
        ? 'bg-[#F5F1E8] text-[#111110]'
        : 'bg-[#111110] text-[#F5F1E8]'
    }`}
    aria-hidden="true"
  >
    {getInitials(name)}
  </div>
);

export const Sidebar: React.FC<SidebarProps> = ({ forceExpanded = false }) => {
  const {
    currentScreen,
    setCurrentScreen,
    orders,
    stockAlerts,
    setMobileMenuOpen,
    sidebarCollapsed,
    toggleSidebar,
    settings,
    switchCashier,
    staff
  } = useApp();

  const [menuSearch, setMenuSearch] = useState('');
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const profilePopoverRef = useRef<HTMLDivElement>(null);

  const isCollapsed = sidebarCollapsed && !forceExpanded;
  const isBlack = false;

  const lowStockCount = stockAlerts.filter((a) => a.status === 'active').length;
  const heldOrdersCount = orders.filter((o) => o.status === 'held').length;

  // Keyboard shortcuts: Ctrl/Cmd+B to toggle collapse, '/' to focus menu search
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        toggleSidebar();
        return;
      }

      if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const target = e.target as HTMLElement | null;
        const isEditable =
          target &&
          (target.tagName === 'INPUT' ||
            target.tagName === 'TEXTAREA' ||
            target.tagName === 'SELECT' ||
            target.isContentEditable);

        if (!isEditable) {
          e.preventDefault();
          if (isCollapsed) {
            toggleSidebar();
            setTimeout(() => searchInputRef.current?.focus(), 60);
          } else {
            searchInputRef.current?.focus();
          }
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [toggleSidebar, isCollapsed]);

  // Close profile switcher popover on outside click
  useEffect(() => {
    if (!profileMenuOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (profilePopoverRef.current && !profilePopoverRef.current.contains(e.target as Node)) {
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [profileMenuOpen]);

  const navGroups: NavGroup[] = useMemo(
    () => [
      {
        id: 'main',
        items: [
          { id: 'pos', label: 'POS Register', icon: Calculator },
          { id: 'overview', label: 'Overview', icon: LayoutGrid }
        ]
      },
      {
        id: 'operations',
        label: 'Operations',
        items: [
          {
            id: 'orders',
            label: 'Order Queue',
            icon: ShoppingBag,
            count: heldOrdersCount > 0 ? heldOrdersCount : undefined
          },
          { id: 'live-monitor', label: 'Live Monitor', icon: Activity },
          {
            id: 'alerts',
            label: 'Alerts',
            icon: Bell,
            count: lowStockCount > 0 ? lowStockCount : undefined
          }
        ]
      },
      {
        id: 'store',
        label: 'Store',
        items: [
          { id: 'catalog', label: 'Catalog', icon: Package },
          { id: 'pricing', label: 'Pricing Engine', icon: Tag },
          { id: 'customers', label: 'Customers', icon: User },
          { id: 'reviews', label: 'Reviews', icon: Award }
        ]
      },
      {
        id: 'finance',
        label: 'Finance',
        items: [
          { id: 'revenue', label: 'Revenue Desk', icon: BarChart3 },
          { id: 'payouts', label: 'Payouts', icon: Banknote },
          { id: 'tax', label: 'Tax Engine', icon: Receipt }
        ]
      },
      {
        id: 'platform',
        label: 'Platform',
        items: [
          { id: 'marketplace', label: 'Marketplace', icon: Store },
          { id: 'settings', label: 'Settings', icon: Settings }
        ]
      }
    ],
    [heldOrdersCount, lowStockCount]
  );

  const normalizedQuery = menuSearch.trim().toLowerCase();

  const filteredGroups = useMemo(() => {
    if (!normalizedQuery) return navGroups;
    return navGroups
      .map((group) => ({
        ...group,
        items: group.items.filter((item) =>
          item.label.toLowerCase().includes(normalizedQuery)
        )
      }))
      .filter((group) => group.items.length > 0);
  }, [navGroups, normalizedQuery]);

  const hasAnyResults = filteredGroups.length > 0;

  const handleSelectScreen = (id: ScreenId) => {
    setCurrentScreen(id);
    setMobileMenuOpen(false);
  };

  const activeStaff =
    staff.find((member) => member.name === settings.cashierName) ||
    staff[0] || {
      id: 'st-1',
      name: settings.cashierName || 'Goodhead Golly',
      email: 'goodheadgolly@gmail.com',
      role: 'Head Cashier' as const
    };

  // Strict Cream & Black palette tokens
  const asideSurface = isBlack
    ? 'bg-[#111110] border-r border-[#292722] text-[#F5F1E8]'
    : 'bg-[#F5F1E8] border-r border-[#DFD9CC] text-[#111110]';

  const inactiveItemClass = isBlack
    ? 'text-[#E7E1D3] hover:bg-white/[0.08] hover:text-[#FCFBF7]'
    : 'text-[#2C2923] hover:bg-[#EAE3D5] hover:text-[#111110]';

  const inactiveIconClass = isBlack
    ? 'text-[#B8B09E] group-hover:text-[#FCFBF7]'
    : 'text-[#5A5449] group-hover:text-[#111110]';

  const activeItemClass = isBlack
    ? 'bg-[#F5F1E8] text-[#111110] font-semibold'
    : 'bg-[#111110] text-[#F5F1E8] font-semibold';

  const dividerClass = isBlack ? 'border-[#292722]' : 'border-[#DFD9CC]';

  const renderNavItem = (item: NavItem) => {
    const Icon = item.icon;
    const isActive = currentScreen === item.id;

    return (
      <li key={item.id} className="relative group">
        <button
          type="button"
          id={`nav-item-${item.id}`}
          onClick={() => handleSelectScreen(item.id)}
          className={`w-full flex items-center rounded-lg text-[15px] leading-tight transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111110] ${
            isCollapsed
              ? 'justify-center min-h-[38px] p-1.5'
              : 'justify-between px-3 min-h-[36px] py-1.5'
          } ${isActive ? activeItemClass : `${inactiveItemClass} font-medium`}`}
          title={isCollapsed ? item.label : undefined}
        >
          <span
            className={`flex items-center min-w-0 ${
              isCollapsed ? 'justify-center' : 'gap-2.5'
            }`}
          >
            <Icon
              className={`w-[19px] h-[19px] shrink-0 transition-colors ${
                isActive ? 'text-[#F5F1E8]' : inactiveIconClass
              }`}
              strokeWidth={isActive ? 2.1 : 1.75}
            />
            {!isCollapsed && (
              <span className="truncate whitespace-nowrap">{item.label}</span>
            )}
          </span>

          {item.count !== undefined && (
            isCollapsed ? (
              <span
                className={`absolute top-2 right-2 text-[10px] font-bold tabular-nums leading-none px-1 py-0.5 rounded ${
                  isActive
                    ? isBlack
                      ? 'bg-[#111110] text-[#F5F1E8]'
                      : 'bg-[#F5F1E8] text-[#111110]'
                    : isBlack
                      ? 'bg-[#F5F1E8] text-[#111110]'
                      : 'bg-[#111110] text-[#F5F1E8]'
                }`}
                aria-label={`${item.count} pending`}
              >
                {item.count}
              </span>
            ) : (
              <span
                className={`text-[14px] font-bold tabular-nums shrink-0 ml-2 ${
                  isActive
                    ? isBlack
                      ? 'text-[#111110]/75'
                      : 'text-[#F5F1E8]/80'
                    : isBlack
                      ? 'text-[#F5F1E8]'
                      : 'text-[#111110]'
                }`}
              >
                {item.count}
              </span>
            )
          )}
        </button>

        {isCollapsed && (
          <div className="fixed hidden group-hover:flex items-center gap-2 ml-16 -mt-10 px-3 py-2 bg-[#111110] border border-[#2C2923] text-[#F5F1E8] text-sm font-medium rounded-lg shadow-xl whitespace-nowrap z-50 pointer-events-none">
            <span>{item.label}</span>
            {item.count !== undefined && (
              <span className="font-bold tabular-nums text-[#F5F1E8]/80">
                · {item.count}
              </span>
            )}
          </div>
        )}
      </li>
    );
  };

  return (
    <aside
      id="app-sidebar"
      className={`h-full flex flex-col select-none shrink-0 transition-[width,background-color] duration-200 ease-in-out ${asideSurface} ${
        isCollapsed ? 'w-[76px]' : 'w-[288px]'
      }`}
    >
      {/* Top Brand Bar + Search + Store Mode Trigger */}
      <div className={isCollapsed ? 'px-3 pt-4 pb-3 shrink-0 space-y-2.5' : 'px-4 pt-5 pb-3 shrink-0 space-y-3'}>
        {isCollapsed ? (
          <div className="flex flex-col items-center gap-2.5">
            <button
              type="button"
              onClick={() => handleSelectScreen('pos')}
              className={`w-11 h-11 rounded-xl font-bold text-base flex items-center justify-center transition-colors cursor-pointer ${
                isBlack
                  ? 'bg-[#F5F1E8] text-[#111110] hover:bg-white'
                  : 'bg-[#111110] text-[#F5F1E8] hover:bg-[#272520]'
              }`}
              title="Shelf POS"
              aria-label="Shelf POS"
            >
              S
            </button>
            <button
              type="button"
              id="sidebar-expand-btn"
              onClick={toggleSidebar}
              className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
                isBlack
                  ? 'text-[#B8B09E] hover:text-[#F5F1E8] hover:bg-white/[0.08]'
                  : 'text-[#5A5449] hover:text-[#111110] hover:bg-[#EAE3D5]'
              }`}
              title="Expand sidebar (Ctrl+B)"
              aria-label="Expand sidebar"
            >
              <PanelLeftOpen className="w-5 h-5" />
            </button>
          </div>
        ) : (
          <>
            {/* Brand Lockup */}
            <div className="flex items-center justify-between px-0.5">
              <button
                type="button"
                onClick={() => handleSelectScreen('pos')}
                className="flex items-center gap-3 min-w-0 cursor-pointer group focus-visible:outline-none"
              >
                <span
                  className={`w-9 h-9 rounded-xl font-bold text-base flex items-center justify-center shrink-0 transition-transform duration-150 group-hover:scale-105 ${
                    isBlack
                      ? 'bg-[#F5F1E8] text-[#111110]'
                      : 'bg-[#111110] text-[#F5F1E8]'
                  }`}
                >
                  S
                </span>
                <span
                  className={`text-[20px] font-bold tracking-tight truncate whitespace-nowrap ${
                    isBlack ? 'text-[#FCFBF7]' : 'text-[#111110]'
                  }`}
                >
                  Shelf POS
                </span>
              </button>

              <div className="flex items-center shrink-0">
                <button
                  type="button"
                  id="sidebar-collapse-btn"
                  onClick={toggleSidebar}
                  className={`hidden lg:flex p-2 rounded-xl transition-colors cursor-pointer ${
                    isBlack
                      ? 'text-[#B8B09E] hover:text-[#FCFBF7] hover:bg-white/[0.08]'
                      : 'text-[#5A5449] hover:text-[#111110] hover:bg-[#EAE3D5]'
                  }`}
                  title="Collapse sidebar (Ctrl+B)"
                  aria-label="Collapse sidebar"
                >
                  <PanelLeftClose className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  id="sidebar-close-btn"
                  onClick={() => setMobileMenuOpen(false)}
                  className={`lg:hidden p-2 rounded-xl transition-colors cursor-pointer ${
                    isBlack
                      ? 'text-[#B8B09E] hover:text-[#FCFBF7] hover:bg-white/[0.08]'
                      : 'text-[#5A5449] hover:text-[#111110] hover:bg-[#EAE3D5]'
                  }`}
                  aria-label="Close navigation menu"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Search Menu Bar */}
            <div
              className={`rounded-xl pl-3.5 pr-2.5 py-2 flex items-center gap-2.5 transition-colors min-h-[46px] ${
                isBlack
                  ? 'bg-[#1B1A16] border border-[#322F28] focus-within:border-[#F5F1E8]/60'
                  : 'bg-[#FCFBF7] border border-[#DFD9CC] focus-within:border-[#111110]'
              }`}
            >
              <Search
                className={`w-4 h-4 shrink-0 ${isBlack ? 'text-[#A39B8A]' : 'text-[#6E685D]'}`}
              />
              <input
                ref={searchInputRef}
                type="text"
                value={menuSearch}
                onChange={(e) => setMenuSearch(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    setMenuSearch('');
                    e.currentTarget.blur();
                  }
                }}
                placeholder="Search menu..."
                aria-label="Search sidebar menu"
                className={`flex-1 min-w-0 bg-transparent text-[15.5px] outline-none ${
                  isBlack
                    ? 'text-[#F5F1E8] placeholder:text-[#8E8778]'
                    : 'text-[#111110] placeholder:text-[#787164]'
                }`}
              />
              {menuSearch ? (
                <button
                  type="button"
                  onClick={() => setMenuSearch('')}
                  className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                    isBlack
                      ? 'bg-[#2C2923] text-[#D4CEC0] hover:text-white'
                      : 'bg-[#EAE3D5] text-[#4A463E] hover:text-[#111110]'
                  }`}
                  aria-label="Clear search"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              ) : (
                <kbd
                  className={`w-7 h-7 rounded-lg text-[13px] font-semibold flex items-center justify-center shrink-0 ${
                    isBlack
                      ? 'bg-[#26241F] border border-[#3A362E] text-[#B8B09E]'
                      : 'bg-[#F0EBE0] border border-[#DFD9CC] text-[#5A5449]'
                  }`}
                  aria-hidden="true"
                >
                  /
                </kbd>
              )}
            </div>
          </>
        )}
      </div>

      {/* Flat Compact Navigation — All Items Visible at Once */}
      <div className="flex-1 overflow-y-auto px-3.5 pb-2 sidebar-scroll-cream">
        <nav aria-label="Main navigation" className="space-y-2.5">
          {filteredGroups.map((group, groupIdx) => (
            <div key={group.id} className="space-y-0.5">
              {isCollapsed ? (
                groupIdx > 0 && (
                  <div className={`w-6 h-px mx-auto my-1.5 ${dividerClass} border-t`} />
                )
              ) : (
                group.label && (
                  <div className="px-3 pt-1 pb-1 text-[12.5px] font-semibold tracking-wide text-[#5A5449]">
                    {group.label}
                  </div>
                )
              )}

              <ul className="space-y-0.5">
                {group.items.map((item) => renderNavItem(item))}
              </ul>
            </div>
          ))}

          {!hasAnyResults && !isCollapsed && (
            <div className="px-3 py-4 text-center space-y-1.5">
              <p className="text-sm text-[#5A5449]">
                No menu items match &ldquo;{menuSearch}&rdquo;
              </p>
              <button
                type="button"
                onClick={() => setMenuSearch('')}
                className="text-sm font-semibold text-[#111110] hover:underline cursor-pointer"
              >
                Clear search
              </button>
            </div>
          )}
        </nav>
      </div>

      {/* Bottom User Profile Card */}
      <div
        ref={profilePopoverRef}
        className={`relative p-3.5 shrink-0 border-t ${dividerClass}`}
      >
        {/* Staff Switcher Popover */}
        {profileMenuOpen && !isCollapsed && (
          <div
            className={`absolute left-3.5 right-3.5 bottom-full mb-2 rounded-2xl p-2 shadow-2xl z-40 ${
              isBlack
                ? 'bg-[#191814] border border-[#322F28] text-[#F5F1E8]'
                : 'bg-[#FCFBF7] border border-[#DFD9CC] text-[#111110]'
            }`}
            role="menu"
            aria-label="Switch active cashier"
          >
            <div
              className={`px-3 py-1.5 text-xs font-semibold ${
                isBlack ? 'text-[#A39B8A]' : 'text-[#6E685D]'
              }`}
            >
              Switch active cashier
            </div>
            <div className="space-y-1">
              {staff.map((member) => {
                const isSelected = member.name === activeStaff.name;
                return (
                  <button
                    key={member.id}
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      setMobileMenuOpen(false);
                      switchCashier({ name: member.name, role: member.role });
                    }}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-left text-sm transition-colors cursor-pointer ${
                      isSelected
                        ? isBlack
                          ? 'bg-[#F5F1E8] text-[#111110] font-semibold'
                          : 'bg-[#111110] text-[#F5F1E8] font-semibold'
                        : isBlack
                          ? 'hover:bg-white/[0.08] text-[#E7E1D3]'
                          : 'hover:bg-[#EAE3D5] text-[#2C2923]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="font-semibold truncate">{member.name}</div>
                      <div
                        className={`text-xs truncate ${
                          isSelected
                            ? isBlack
                              ? 'text-[#111110]/70'
                              : 'text-[#F5F1E8]/70'
                            : isBlack
                              ? 'text-[#A39B8A]'
                              : 'text-[#6E685D]'
                        }`}
                      >
                        {member.role}
                      </div>
                    </div>
                    {isSelected && <Check className="w-4 h-4 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {isCollapsed ? (
          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => {
                toggleSidebar();
                setTimeout(() => setProfileMenuOpen(true), 60);
              }}
              className="rounded-full cursor-pointer"
              title={`${activeStaff.name} (${activeStaff.email})`}
              aria-label={`Profile: ${activeStaff.name}`}
            >
              <CashierMonogram name={activeStaff.name} inverted={isBlack} />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setProfileMenuOpen((prev) => !prev)}
            aria-expanded={profileMenuOpen}
            aria-haspopup="menu"
            className={`w-full rounded-2xl px-3 py-2.5 flex items-center justify-between gap-2.5 text-left transition-colors cursor-pointer ${
              isBlack
                ? 'bg-[#1B1A16] border border-[#322F28] hover:border-[#4A463E]'
                : 'bg-[#FCFBF7] border border-[#DFD9CC] hover:border-[#111110]'
            }`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <CashierMonogram name={activeStaff.name} inverted={isBlack} />
              <div className="min-w-0">
                <div
                  className={`text-[15px] font-semibold truncate leading-tight ${
                    isBlack ? 'text-[#FCFBF7]' : 'text-[#111110]'
                  }`}
                >
                  {activeStaff.name}
                </div>
                <div
                  className={`text-[13px] truncate leading-tight mt-0.5 ${
                    isBlack ? 'text-[#A39B8A]' : 'text-[#5A5449]'
                  }`}
                >
                  {activeStaff.email}
                </div>
              </div>
            </div>

            <ChevronsUpDown
              className={`w-4 h-4 shrink-0 ${isBlack ? 'text-[#A39B8A]' : 'text-[#5A5449]'}`}
              strokeWidth={2}
            />
          </button>
        )}
      </div>
    </aside>
  );
};
