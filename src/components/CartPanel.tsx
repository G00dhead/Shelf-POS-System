import React from 'react';
import {
  Trash2,
  Plus,
  Minus,
  CreditCard,
  Banknote,
  Split,
  RotateCcw,
  ShoppingBag,
  Calculator
} from './icons';
import { PanelRightClose, PanelRightOpen } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PaymentMethod } from '../types';
import { formatCompactMoney, formatMoney } from '../utils/format';
import { playCashDrawerChime, playScanErrorBeep } from '../utils/audio';
import { DEFAULT_PRODUCT_IMAGE } from '../mockData';

export const CartPanel: React.FC<{ isMobile?: boolean }> = ({ isMobile = false }) => {
  const {
    cart,
    updateQuantity,
    removeFromCart,
    resetCart,
    subtotal,
    tax,
    discountAmount,
    total,
    paymentMethod,
    setPaymentMethod,
    chargeCurrentOrder,
    settings,
    setMobileCartOpen,
    setIsManualPaymentOpen,
    cartCollapsed,
    toggleCart
  } = useApp();

  const itemCount = cart.reduce((s, i) => s + i.quantity, 0);
  const isCollapsed = cartCollapsed && !isMobile;

  const handleCharge = () => {
    if (cart.length === 0) return;
    playCashDrawerChime();
    chargeCurrentOrder();
    if (isMobile) {
      setMobileCartOpen(false);
    }
  };

  if (isCollapsed) {
    return (
      <div
        id="cart-panel"
        className="w-[76px] h-full bg-[#F5F1E8] border-l border-[#DFD9CC] flex flex-col items-center justify-between py-4 px-1.5 shrink-0 select-none transition-[width] duration-200 ease-in-out"
      >
        <div className="flex flex-col items-center gap-3">
          <button
            type="button"
            id="cart-expand-btn"
            onClick={toggleCart}
            className="w-10 h-10 rounded-xl flex items-center justify-center text-[#5A5449] hover:text-[#111110] hover:bg-[#EAE3D5] transition-colors cursor-pointer"
            title="Show cart"
            aria-label="Show cart"
          >
            <PanelRightOpen className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={toggleCart}
            className="relative w-11 h-11 rounded-xl bg-[#111110] text-[#F5F1E8] hover:bg-[#2A2722] flex items-center justify-center transition-colors cursor-pointer"
            title={`Show cart (${itemCount} ${itemCount === 1 ? 'item' : 'items'} · ${formatMoney(total, settings.currency)})`}
            aria-label={`Show cart with ${itemCount} items`}
          >
            <ShoppingBag className="w-5 h-5" />
            {itemCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 min-w-5 h-5 px-1 rounded-full bg-[#FCFBF7] text-[#111110] border border-[#111110] text-[11px] font-bold tabular-nums flex items-center justify-center">
                {itemCount}
              </span>
            )}
          </button>
        </div>

        {cart.length > 0 && (
          <button
            type="button"
            onClick={toggleCart}
            className="w-full py-2 px-1 rounded-xl bg-[#FCFBF7] border border-[#DFD9CC] hover:border-[#111110] flex flex-col items-center gap-0.5 text-[#111110] transition-colors cursor-pointer"
            title={`Total: ${formatMoney(total, settings.currency)}`}
            aria-label="Expand cart to charge order"
          >
            <span className="text-[10px] font-semibold uppercase tracking-wide text-[#5A5449] leading-none">
              Total
            </span>
            <span className="text-[12px] font-bold tabular-nums tracking-tight whitespace-nowrap leading-tight mt-0.5">
              {formatCompactMoney(total, settings.currency)}
            </span>
          </button>
        )}
      </div>
    );
  }

  return (
    <div
      id="cart-panel"
      className={`bg-white flex flex-col justify-between h-full transition-[width] duration-200 ease-in-out ${
        isMobile ? 'w-full' : 'w-[300px] xl:w-[320px] border-l border-zinc-200 shrink-0'
      }`}
    >
      {/* Header */}
      <div className="px-5 py-4 border-b border-zinc-100 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h2 className="text-base font-bold text-zinc-900 tracking-tight truncate">
            Register Cart
          </h2>
          <p className="text-sm text-zinc-500">
            {itemCount}{' '}
            {itemCount === 1 ? 'item' : 'items'} in current ticket
          </p>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {cart.length > 0 && (
            <button
              id="reset-order-btn"
              onClick={resetCart}
              className="flex items-center gap-1.5 text-xs text-zinc-500 hover:text-red-600 transition-colors font-medium px-2 py-1.5 rounded-lg hover:bg-red-50 cursor-pointer"
              title="Clear all items in cart"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          )}
          {!isMobile && (
            <button
              type="button"
              id="cart-collapse-btn"
              onClick={toggleCart}
              className="hidden lg:flex p-2 rounded-xl text-[#5A5449] hover:text-[#111110] hover:bg-[#EAE3D5] transition-colors cursor-pointer"
              title="Hide cart"
              aria-label="Hide cart"
            >
              <PanelRightClose className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>

      {/* Cart Items List */}
      <div className="flex-1 overflow-y-auto px-5 py-3 space-y-3.5">
        {cart.length === 0 ? (
          <div className="h-full min-h-[220px] flex flex-col items-center justify-center text-center p-6 text-zinc-400">
            <div className="w-12 h-12 rounded-full bg-zinc-100 flex items-center justify-center mb-3">
              <ShoppingBag className="w-6 h-6 text-zinc-300" />
            </div>
            <p className="text-xs font-medium text-zinc-700">Order is empty</p>
            <p className="text-[11px] text-zinc-400 mt-1 max-w-[180px]">
              Scan product barcode or tap grocery item to start register checkout
            </p>
          </div>
        ) : (
          cart.map((item) => {
            const lineTotal = item.product.price * item.quantity;
            return (
              <div
                key={item.product.id}
                id={`cart-item-${item.product.id}`}
                className="group flex gap-3 items-start pb-3 border-b border-zinc-100 last:border-0"
              >
                {/* Product Thumbnail */}
                <img
                  src={item.product.image || DEFAULT_PRODUCT_IMAGE}
                  alt={item.product.name}
                  onError={(e) => {
                    e.currentTarget.src = DEFAULT_PRODUCT_IMAGE;
                  }}
                  referrerPolicy="no-referrer"
                  className="w-12 h-12 rounded-lg object-cover bg-zinc-100 border border-zinc-200/80 shrink-0"
                />

                {/* Details */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-1">
                    <h4 className="text-sm font-semibold text-zinc-900 truncate leading-tight">
                      {item.product.name}
                    </h4>
                    {/* Delete button (red trash) */}
                    <button
                      id={`remove-cart-item-${item.product.id}`}
                      onClick={() => removeFromCart(item.product.id)}
                      className="text-zinc-300 hover:text-red-600 transition-colors p-0.5 rounded cursor-pointer shrink-0"
                      title="Remove item"
                      aria-label="Remove item"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <p className="text-[13px] text-zinc-500 font-mono mt-0.5">
                    {formatMoney(item.product.price, settings.currency)}
                  </p>

                  {/* Stepper and Line Total */}
                  <div className="flex items-center justify-between mt-2">
                    <div className="flex items-center border border-zinc-200 rounded-md bg-zinc-50/50">
                      <button
                        id={`decrement-qty-${item.product.id}`}
                        onClick={() => updateQuantity(item.product.id, item.quantity - 1)}
                        className="w-7 h-7 flex items-center justify-center text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100 rounded-l transition-colors cursor-pointer"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span
                        id={`qty-${item.product.id}`}
                        className="w-8 text-center text-sm font-semibold text-zinc-900 font-mono"
                      >
                        {item.quantity}
                      </span>
                      <button
                        id={`increment-qty-${item.product.id}`}
                        onClick={() => updateQuantity(item.product.id, item.quantity + 1)}
                        className="w-7 h-7 flex items-center justify-center text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100 rounded-r transition-colors cursor-pointer"
                        aria-label="Increase quantity"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="text-sm font-medium text-zinc-700">
                      <span className="font-bold text-zinc-900 font-mono tabular-nums">
                        {formatMoney(lineTotal, settings.currency)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Cart Footer */}
      <div className="p-5 border-t border-zinc-200/90 bg-white space-y-4 shrink-0">
        {/* Subtotal, Tax, Discount, Total */}
        <div className="space-y-1.5 text-sm">
          <div className="flex justify-between text-zinc-600">
            <span>Subtotal</span>
            <span className="font-mono text-zinc-800 font-medium tabular-nums">
              {formatMoney(subtotal, settings.currency)}
            </span>
          </div>

          <div className="flex justify-between text-zinc-600">
            <span>VAT ({settings.defaultTaxRate}%)</span>
            <span className="font-mono text-zinc-800 font-medium tabular-nums">
              {formatMoney(tax, settings.currency)}
            </span>
          </div>

          {discountAmount > 0 && (
            <div className="flex justify-between text-zinc-600">
              <span>Discount</span>
              <span className="font-mono text-emerald-700 font-medium tabular-nums">
                -{formatMoney(discountAmount, settings.currency)}
              </span>
            </div>
          )}

          {/* Dotted divider */}
          <div className="pt-2 border-b border-dashed border-zinc-300" />

          {/* Bold Total */}
          <div className="flex justify-between items-baseline pt-1">
            <span className="text-base font-bold text-zinc-900">Total</span>
            <span
              id="cart-total-display"
              className="text-xl font-bold text-zinc-900 font-mono tabular-nums"
            >
              {formatMoney(total, settings.currency)}
            </span>
          </div>
        </div>

        {/* Payment Method Selector */}
        <div>
          <div className="text-xs font-semibold text-zinc-500 mb-1.5 uppercase tracking-wider">
            Payment Method
          </div>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { id: 'card', label: 'Card', title: 'Card / POS Terminal', icon: CreditCard },
                { id: 'cash', label: 'Cash', title: 'Cash', icon: Banknote },
                { id: 'split', label: 'Split', title: 'Split Payment', icon: Split }
              ] as const
            ).map((pm) => {
              const Icon = pm.icon;
              const isSelected = paymentMethod === pm.id;
              return (
                <button
                  key={pm.id}
                  id={`payment-method-${pm.id}`}
                  type="button"
                  title={pm.title}
                  onClick={() => setPaymentMethod(pm.id as PaymentMethod)}
                  className={`min-w-0 py-2 px-1.5 rounded-lg text-[13px] font-medium flex items-center justify-center gap-1.5 border transition-all cursor-pointer ${
                    isSelected
                      ? 'border-[#111110] bg-[#111110] text-[#F5F1E8] font-semibold'
                      : 'border-[#DFD9CC] bg-[#FCFBF7] text-[#2C2923] hover:border-[#111110] hover:bg-[#F5F1E8]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{pm.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Payment Buttons */}
        <div className="space-y-2">
          <button
            id="open-manual-payment-keypad-btn"
            type="button"
            onClick={() => setIsManualPaymentOpen(true)}
            className="w-full py-2.5 px-3 rounded-xl text-sm font-semibold text-[#111110] bg-[#F5F1E8] hover:bg-[#EAE3D5] border border-[#DFD9CC] hover:border-[#111110] transition-all flex items-center justify-center gap-2 cursor-pointer shadow-2xs"
            title="Open big numbers keypad to tender cash or enter manual payment"
          >
            <Calculator className="w-4 h-4 text-[#111110]" />
            <span>Manual Payment Keypad</span>
          </button>

          {/* Charge Primary Button */}
          <button
            id="charge-order-button"
            type="button"
            disabled={cart.length === 0}
            onClick={handleCharge}
            className={`w-full py-3.5 px-4 rounded-xl text-base font-bold tracking-wide transition-all shadow-xs flex items-center justify-center gap-2 cursor-pointer ${
              cart.length > 0
                ? 'bg-[#111110] hover:bg-[#2A2722] text-[#F5F1E8] active:scale-[0.99]'
                : 'bg-[#CFC8B9] text-[#6E685D] cursor-not-allowed'
            }`}
          >
            <CreditCard className="w-4 h-4 shrink-0" />
            <span>Charge Order</span>
            <span className="font-mono font-bold tabular-nums">{formatMoney(total, settings.currency)}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
