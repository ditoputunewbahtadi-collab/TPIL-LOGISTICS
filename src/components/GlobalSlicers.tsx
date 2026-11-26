import { useState } from 'react';
import {
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { FilterState } from '../types/logistics';

interface GlobalSlicersProps {
  filters: FilterState;
  onChangeFilter: <K extends keyof FilterState>(key: K, value: FilterState[K]) => void;
  onResetFilters: () => void;
  options: {
    areas: string[];
    months: string[];
    dates: string[];
    drivers: string[];
    plates: string[];
  };
  totalCount: number;
  filteredCount: number;
  uniqueDriversCount: number;
  uniquePlatesCount: number;
  dataSourceLabel: string;
  isCustomData: boolean;
  onResetSampleData: () => void;
}

export function GlobalSlicers({
  filters,
  onChangeFilter,
  onResetFilters,
  options,
  totalCount,
  filteredCount,
  uniqueDriversCount,
  uniquePlatesCount,
  dataSourceLabel,
  isCustomData,
  onResetSampleData,
}: GlobalSlicersProps) {
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const activeFilterCount = [
    filters.area !== 'all',
    filters.bulan !== 'all',
    filters.tanggal !== 'all',
    filters.namaDriver !== 'all',
    filters.noPol !== 'all',
    filters.search.trim() !== '',
    filters.anomalyFilter !== 'all',
  ].filter(Boolean).length;

  return (
    <section
      aria-label="Filter dimensi dan identitas armada"
      className="bg-white/95 backdrop-blur-xs border border-[#C6DFED] rounded-xl p-4 sm:p-5 shadow-2xs"
    >
      {/* Top Workspace Strip */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 pb-4 border-b border-slate-200">
        <div>
          <h1 className="font-display text-lg sm:text-xl font-bold text-slate-900 tracking-tight">
            Monitoring Operation
          </h1>
          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs sm:text-sm text-slate-500">
            {isCustomData && dataSourceLabel && (
              <>
                <span className="font-medium text-slate-700">{dataSourceLabel}</span>
                <span aria-hidden="true">·</span>
              </>
            )}
            <span className="tabular-nums">
              Menampilkan <strong className="font-semibold text-slate-900">{filteredCount}</strong> dari{' '}
              {totalCount} trip
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{uniqueDriversCount} driver</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{uniquePlatesCount} unit armada</span>
          </div>
        </div>

        {isCustomData && (
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onResetSampleData}
              className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Reset Data</span>
            </button>
          </div>
        )}
      </div>

      {/* Quick Search + Mobile Drawer Trigger */}
      <div className="pt-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <div className="relative flex-1">
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="text"
            value={filters.search}
            onChange={(e) => onChangeFilter('search', e.target.value)}
            placeholder="Cari cepat: nama driver, no pol, area, atau ID trip..."
            aria-label="Pencarian cepat"
            className="w-full min-h-[42px] pl-9 pr-9 py-2 text-sm text-slate-900 bg-slate-50 border border-slate-200 rounded-lg placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600 transition-colors"
          />
          {filters.search && (
            <button
              type="button"
              onClick={() => onChangeFilter('search', '')}
              aria-label="Hapus pencarian"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 sm:hidden">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen((prev) => !prev)}
            className="flex-1 inline-flex items-center justify-center gap-2 px-3 py-2.5 min-h-[44px] text-sm font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-lg cursor-pointer"
          >
            <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
            <span>
              Filter Dimensi {activeFilterCount > 0 ? `(${activeFilterCount})` : ''}
            </span>
          </button>
          {activeFilterCount > 0 && (
            <button
              type="button"
              onClick={onResetFilters}
              className="px-3 py-2.5 min-h-[44px] text-sm font-medium text-blue-700 bg-blue-50 rounded-lg cursor-pointer whitespace-nowrap"
            >
              Reset
            </button>
          )}
        </div>

        {activeFilterCount > 0 && (
          <button
            type="button"
            onClick={onResetFilters}
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 min-h-[42px] text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reset Filter ({activeFilterCount})</span>
          </button>
        )}
      </div>

      {/* 5 Global Dimension Slicers */}
      <div
        className={`mt-3 grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 ${
          mobileFiltersOpen ? 'grid' : 'hidden sm:grid'
        }`}
      >
        <div>
          <label
            htmlFor="filter-area"
            className="block text-xs font-medium text-slate-600 mb-1"
          >
            Area
          </label>
          <select
            id="filter-area"
            value={filters.area}
            onChange={(e) => onChangeFilter('area', e.target.value)}
            className="w-full min-h-[42px] px-3 py-2 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
          >
            <option value="all">Semua Area</option>
            {options.areas.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="filter-bulan"
            className="block text-xs font-medium text-slate-600 mb-1"
          >
            Bulan
          </label>
          <select
            id="filter-bulan"
            value={filters.bulan}
            onChange={(e) => onChangeFilter('bulan', e.target.value)}
            className="w-full min-h-[42px] px-3 py-2 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
          >
            <option value="all">Semua Bulan</option>
            {options.months.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="filter-tanggal"
            className="block text-xs font-medium text-slate-600 mb-1"
          >
            Tanggal
          </label>
          <select
            id="filter-tanggal"
            value={filters.tanggal}
            onChange={(e) => onChangeFilter('tanggal', e.target.value)}
            className="w-full min-h-[42px] px-3 py-2 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
          >
            <option value="all">Semua Tanggal</option>
            {options.dates.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="filter-driver"
            className="block text-xs font-medium text-slate-600 mb-1"
          >
            Nama Driver
          </label>
          <select
            id="filter-driver"
            value={filters.namaDriver}
            onChange={(e) => onChangeFilter('namaDriver', e.target.value)}
            className="w-full min-h-[42px] px-3 py-2 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
          >
            <option value="all">Semua Driver</option>
            {options.drivers.map((drv) => (
              <option key={drv} value={drv}>
                {drv}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="filter-nopol"
            className="block text-xs font-medium text-slate-600 mb-1"
          >
            No Pol
          </label>
          <select
            id="filter-nopol"
            value={filters.noPol}
            onChange={(e) => onChangeFilter('noPol', e.target.value)}
            className="w-full min-h-[42px] px-3 py-2 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
          >
            <option value="all">Semua No Pol</option>
            {options.plates.map((plate) => (
              <option key={plate} value={plate}>
                {plate}
              </option>
            ))}
          </select>
        </div>
      </div>
    </section>
  );
}
