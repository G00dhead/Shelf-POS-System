import React, { useState } from 'react';
import {
  Store,
  Check,
  ShoppingBag,
  FileSpreadsheet,
  CreditCard,
  MessageSquare,
  Award,
  Truck,
  Layers,
  Settings,
  X
} from '../components/icons';
import { useApp } from '../context/AppContext';
import { Integration } from '../types';

export const MarketplaceScreen: React.FC = () => {
  const { integrations, toggleIntegration } = useApp();
  const [selectedConfig, setSelectedConfig] = useState<Integration | null>(null);

  const getIcon = (iconName: string) => {
    switch (iconName) {
      case 'ShoppingBag': return ShoppingBag;
      case 'FileSpreadsheet': return FileSpreadsheet;
      case 'CreditCard': return CreditCard;
      case 'MessageSquare': return MessageSquare;
      case 'Award': return Award;
      case 'Truck': return Truck;
      default: return Layers;
    }
  };

  return (
    <div id="marketplace-screen" className="flex-1 overflow-y-auto p-6 space-y-8 bg-white">
      {/* Header */}
      <div className="text-center max-w-2xl mx-auto">
        <h2 className="text-xl font-bold text-zinc-900 tracking-tight">Marketplace & App Extensions</h2>
        <p className="text-sm text-zinc-500 mt-1">
          Connect your supermarket registers to accounting engines, contactless card terminals, and delivery fleets
        </p>
      </div>

      {/* Grid of Add-ons */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 max-w-5xl mx-auto">
        {integrations.map((item) => {
          const Icon = getIcon(item.iconName);

          return (
            <div
              key={item.id}
              className="p-6 rounded-2xl border border-zinc-200 bg-white hover:border-[#111110]/40 transition-all flex flex-col items-center text-center justify-between space-y-5"
            >
              <div className="flex flex-col items-center space-y-3 w-full">
                <div className="w-12 h-12 rounded-2xl bg-[#F5F1E8] border border-[#DFD9CC] flex items-center justify-center text-[#111110]">
                  <Icon className="w-6 h-6 text-[#111110]" />
                </div>

                <span className="text-[11px] uppercase font-bold tracking-wider text-[#5A5449] bg-[#F5F1E8] px-2.5 py-0.5 rounded-md">
                  {item.category}
                </span>

                <div className="space-y-1.5">
                  <h3 className="text-base font-bold text-zinc-900 leading-snug">{item.name}</h3>
                  <p className="text-xs text-zinc-500 leading-relaxed max-w-[260px] mx-auto">
                    {item.description}
                  </p>
                </div>
              </div>

              <div className="pt-4 border-t border-zinc-100 w-full flex flex-col items-center gap-3">
                <div className="flex items-center justify-center gap-1.5 text-xs">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      item.connected ? 'bg-[#111110]' : 'bg-zinc-300'
                    }`}
                  />
                  <span className={item.connected ? 'text-[#111110] font-semibold' : 'text-zinc-400 font-medium'}>
                    {item.connected ? 'Active' : 'Offline'}
                  </span>
                </div>

                <div className="flex items-center justify-center gap-2">
                  {item.connected && (
                    <button
                      onClick={() => setSelectedConfig(item)}
                      className="p-2 text-[#5A5449] hover:text-[#111110] hover:bg-[#F5F1E8] rounded-lg transition-colors cursor-pointer"
                      title="Configure Integration"
                      aria-label={`Configure ${item.name}`}
                    >
                      <Settings className="w-4 h-4" />
                    </button>
                  )}

                  <button
                    onClick={() => toggleIntegration(item.id)}
                    className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                      item.connected
                        ? 'bg-[#F5F1E8] hover:bg-red-50 text-[#111110] hover:text-red-600 border border-[#DFD9CC]'
                        : 'bg-[#111110] hover:bg-[#2A2722] text-[#F5F1E8] shadow-xs'
                    }`}
                  >
                    {item.connected ? 'Disconnect' : 'Connect'}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Configuration Modal */}
      {selectedConfig && (
        <div className="fixed inset-0 z-50 bg-zinc-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-2xl border border-zinc-200 shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="px-6 py-4 border-b border-zinc-100 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-zinc-900">
                Configure {selectedConfig.name}
              </h3>
              <button
                onClick={() => setSelectedConfig(null)}
                className="text-zinc-400 hover:text-zinc-600 p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              <div className="bg-emerald-50 text-emerald-800 p-3 rounded-lg border border-emerald-200 flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-600" />
                <span>Sync status: Healthy • {selectedConfig.statusText}</span>
              </div>

              <div>
                <label className="block font-semibold text-zinc-700 mb-1">Webhook URL</label>
                <input
                  type="text"
                  readOnly
                  value={`https://api.shelf.ng/v1/integrations/${selectedConfig.id}`}
                  className="w-full px-3 py-2 border border-zinc-200 rounded-lg font-mono text-zinc-600 bg-zinc-50"
                />
              </div>

              <div>
                <label className="block font-semibold text-zinc-700 mb-1">API Key / Access Token</label>
                <input
                  type="password"
                  readOnly
                  value="conf_live_98142791834912"
                  className="w-full px-3 py-2 border border-zinc-200 rounded-lg font-mono text-zinc-600 bg-zinc-50"
                />
              </div>

              <div className="flex justify-end pt-2">
                <button
                  onClick={() => setSelectedConfig(null)}
                  className="px-4 py-2 bg-[#111110] text-white font-semibold rounded-lg text-xs"
                >
                  Save Changes
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
