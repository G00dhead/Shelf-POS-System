import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check } from './icons';
import { useApp } from '../context/AppContext';

const getInitials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('') || 'GG';

export const CashierSwitchOverlay: React.FC = () => {
  const { cashierSwitch } = useApp();

  return (
    <AnimatePresence>
      {cashierSwitch && (
        <motion.div
          key={cashierSwitch.name}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.24, ease: [0.23, 1, 0.32, 1] }}
          className="fixed inset-0 z-[90] flex items-center justify-center bg-[#F5F1E8]/75 backdrop-blur-md select-none"
          role="status"
          aria-live="assertive"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -8 }}
            transition={{ type: 'spring', stiffness: 420, damping: 32, mass: 0.8 }}
            className="flex flex-col items-center text-center px-10 py-8 rounded-3xl bg-[#FCFBF7] border border-[#DFD9CC] shadow-2xl min-w-[260px]"
          >
            {/* Animated Monogram with Progress Ring */}
            <div className="relative w-20 h-20 flex items-center justify-center mb-5">
              {cashierSwitch.phase === 'switching' ? (
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ repeat: Infinity, duration: 0.9, ease: 'linear' }}
                  className="absolute inset-0 rounded-full border-2 border-[#DFD9CC] border-t-[#111110]"
                />
              ) : (
                <motion.div
                  initial={{ scale: 0.85, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
                  className="absolute inset-0 rounded-full border-2 border-[#111110]"
                />
              )}

              <motion.div
                key={cashierSwitch.phase}
                initial={{ scale: 0.88 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 500, damping: 28 }}
                className="w-14 h-14 rounded-full bg-[#111110] text-[#F5F1E8] flex items-center justify-center font-bold text-lg tracking-tight"
              >
                {cashierSwitch.phase === 'done' ? (
                  <Check className="w-7 h-7 stroke-[2.5]" />
                ) : (
                  getInitials(cashierSwitch.name)
                )}
              </motion.div>
            </div>

            {/* Label */}
            <AnimatePresence mode="wait">
              {cashierSwitch.phase === 'switching' ? (
                <motion.div
                  key="switching"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.16 }}
                  className="space-y-1"
                >
                  <p className="text-lg font-bold text-[#111110] tracking-tight">
                    Switching cashier…
                  </p>
                  <p className="text-sm text-[#5A5449]">
                    {cashierSwitch.name} · {cashierSwitch.role}
                  </p>
                </motion.div>
              ) : (
                <motion.div
                  key="done"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.16 }}
                  className="space-y-1"
                >
                  <p className="text-lg font-bold text-[#111110] tracking-tight">
                    Welcome, {cashierSwitch.name.split(/\s+/)[0]}
                  </p>
                  <p className="text-sm text-[#5A5449]">
                    {cashierSwitch.role} active
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
