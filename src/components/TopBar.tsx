import { Upload } from 'lucide-react';
import { TabKey } from '../types/logistics';

interface TopBarProps {
  activeTab: TabKey;
  onSelectTab: (tab: TabKey) => void;
  onOpenUpload: () => void;
}

export const NAV_TABS: Array<{ id: TabKey; label: string }> = [
  { id: 'ringkasan', label: 'Ringkasan' },
  { id: 'kpi-target', label: 'KPI Target' },
  { id: 'keselamatan', label: 'Keselamatan' },
  { id: 'audit-rute', label: 'Audit Rute & KM' },
  { id: 'riwayat', label: 'Riwayat Data' },
];

export function TopBar({ activeTab, onSelectTab, onOpenUpload }: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 h-14 md:h-16 bg-gradient-to-r from-[#063B57] via-[#07587E] to-[#0B6678] border-b-2 border-[#8CC63F] shadow-sm">
      <div className="max-w-[1440px] mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 sm:gap-8">
        {/* Zone 1: Brand Logo & Wordmark */}
        <button
          type="button"
          onClick={() => onSelectTab('ringkasan')}
          className="inline-flex items-center gap-2.5 font-display text-base sm:text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8CC63F] rounded"
        >
          <span className="inline-flex items-center justify-center bg-white rounded-lg px-2 py-0.5 shadow-xs">
            <img
              src="/assets/aistudio/WhatsApp_Image_2026-11-26_at_15.12.10_95ae52e5.jpeg"
              alt="Logo TPIL Logistics"
              className="h-7 sm:h-8 w-auto object-contain shrink-0"
            />
          </span>
          <span>TPIL Logistics</span>
        </button>

        {/* Zone 2: Concise single-line workspace tabs */}
        <nav
          aria-label="Navigasi tab dashboard"
          role="tablist"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-sky-100"
        >
          {NAV_TABS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onSelectTab(item.id)}
                className={`py-1.5 whitespace-nowrap shrink-0 transition-colors border-b-2 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8CC63F] rounded-t ${
                  isActive
                    ? 'text-white border-[#8CC63F] font-semibold'
                    : 'border-transparent text-sky-100/85 hover:text-white hover:border-sky-300/60'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 Primary Action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onOpenUpload}
            className="inline-flex items-center gap-2 px-3.5 sm:px-4 py-2 min-h-[40px] text-xs sm:text-sm font-bold text-[#052E42] bg-[#8CC63F] hover:bg-[#7BB632] active:bg-[#6BA327] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#07587E]"
          >
            <Upload className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Upload Excel / CSV</span>
          </button>
        </div>
      </div>
    </header>
  );
}
