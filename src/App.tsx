import { useMemo, useState } from 'react';
import { BottleneckAndKmAuditSection } from './components/BottleneckAndKmAuditSection';
import { FatigueControlPanel } from './components/FatigueControlPanel';
import { GlobalSlicers } from './components/GlobalSlicers';
import { KpiAndTrendSection } from './components/KpiAndTrendSection';
import { KpiTargetScorecard } from './components/KpiTargetScorecard';
import { TopBar, NAV_TABS } from './components/TopBar';
import { TripDetailModal } from './components/TripDetailModal';
import { TripHistoryTable } from './components/TripHistoryTable';
import { UploadModal } from './components/UploadModal';
import { SAMPLE_TRIPS } from './data/sampleTrips';
import { EnrichedTripRecord, FilterState, TabKey, TripRecord } from './types/logistics';
import {
  exportTripsToCsv,
  ParseResult,
} from './utils/excelParser';
import { computeAggregates, enrichTripRecord } from './utils/logisticsCalculations';

const INITIAL_FILTERS: FilterState = {
  area: 'all',
  bulan: 'all',
  tanggal: 'all',
  namaDriver: 'all',
  noPol: 'all',
  search: '',
  anomalyFilter: 'all',
};

export default function App() {
  const [rawTrips, setRawTrips] = useState<TripRecord[]>(SAMPLE_TRIPS);
  const [dataSourceLabel, setDataSourceLabel] = useState<string>('');
  const [isCustomData, setIsCustomData] = useState<boolean>(false);

  const [filters, setFilters] = useState<FilterState>(INITIAL_FILTERS);
  const [activeTab, setActiveTab] = useState<TabKey>('ringkasan');
  const [isUploadOpen, setIsUploadOpen] = useState<boolean>(false);
  const [selectedTrip, setSelectedTrip] = useState<EnrichedTripRecord | null>(null);

  const enrichedTrips = useMemo(
    () => rawTrips.map((row) => enrichTripRecord(row)),
    [rawTrips]
  );

  const filterOptions = useMemo(() => {
    const uniqSorted = (vals: string[], desc = false) => {
      const list = Array.from(new Set(vals.filter(Boolean)));
      list.sort((a, b) => (desc ? b.localeCompare(a) : a.localeCompare(b)));
      return list;
    };

    const monthOrder: Record<string, number> = {
      jan: 1, januari: 1,
      feb: 2, februari: 2,
      mar: 3, maret: 3,
      apr: 4, april: 4,
      mei: 5,
      jun: 6, juni: 6,
      jul: 7, juli: 7,
      agt: 8, agu: 8, agustus: 8,
      sep: 9, sept: 9, september: 9,
      okt: 10, oktober: 10,
      nov: 11, november: 11,
      des: 12, desember: 12,
    };
    const sortedMonths = Array.from(new Set(enrichedTrips.map((t) => t.bulan).filter(Boolean))).sort(
      (a, b) => {
        const oa = monthOrder[a.toLowerCase().split(' ')[0]] ?? 99;
        const ob = monthOrder[b.toLowerCase().split(' ')[0]] ?? 99;
        return oa !== ob ? oa - ob : a.localeCompare(b);
      }
    );

    return {
      areas: uniqSorted(enrichedTrips.map((t) => t.area)),
      months: sortedMonths,
      dates: uniqSorted(enrichedTrips.map((t) => t.tanggal), true),
      drivers: uniqSorted(enrichedTrips.map((t) => t.namaDriver)),
      plates: uniqSorted(enrichedTrips.map((t) => t.noPol)),
    };
  }, [enrichedTrips]);

  // Dimension-filtered trips (used by KPIs, Chart, Fatigue, Bottleneck, KM Audit)
  const dimensionFilteredTrips = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    return enrichedTrips.filter((t) => {
      if (filters.area !== 'all' && t.area !== filters.area) return false;
      if (filters.bulan !== 'all' && t.bulan !== filters.bulan) return false;
      if (filters.tanggal !== 'all' && t.tanggal !== filters.tanggal) return false;
      if (filters.namaDriver !== 'all' && t.namaDriver !== filters.namaDriver) return false;
      if (filters.noPol !== 'all' && t.noPol !== filters.noPol) return false;

      if (q) {
        const haystack = `${t.id} ${t.area} ${t.bulan} ${t.tanggal} ${t.namaDriver} ${t.noPol}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [enrichedTrips, filters]);

  // Anomaly-filtered trips for History Table & CSV Export
  const tableFilteredTrips = useMemo(() => {
    return dimensionFilteredTrips.filter((t) => {
      switch (filters.anomalyFilter) {
        case 'anomaly':
          return t.hasAnyAnomaly;
        case 'high_wait':
          return t.isHighWaitTime;
        case 'fatigue':
          return t.isLowRest;
        case 'km_diff':
          return t.isKmAnomaly;
        default:
          return true;
      }
    });
  }, [dimensionFilteredTrips, filters.anomalyFilter]);

  const aggregates = useMemo(
    () => computeAggregates(dimensionFilteredTrips),
    [dimensionFilteredTrips]
  );

  const uniqueDriversCount = useMemo(
    () => new Set(dimensionFilteredTrips.map((t) => t.namaDriver)).size,
    [dimensionFilteredTrips]
  );

  const uniquePlatesCount = useMemo(
    () => new Set(dimensionFilteredTrips.map((t) => t.noPol)).size,
    [dimensionFilteredTrips]
  );

  const handleFilterChange = <K extends keyof FilterState>(key: K, value: FilterState[K]) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const handleResetFilters = () => {
    setFilters(INITIAL_FILTERS);
  };

  const handleSelectTab = (tab: TabKey) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleImportSuccess = (result: ParseResult, filename: string) => {
    setRawTrips(result.records);
    setDataSourceLabel(`File: ${filename}`);
    setIsCustomData(true);
    setFilters(INITIAL_FILTERS);
  };

  const handleResetSampleData = () => {
    setRawTrips(SAMPLE_TRIPS);
    setDataSourceLabel('');
    setIsCustomData(false);
    setFilters(INITIAL_FILTERS);
  };

  const handleExportCsv = () => {
    const dateStamp = new Date().toISOString().slice(0, 10);
    exportTripsToCsv(tableFilteredTrips, `operasional-armada-${dateStamp}.csv`);
  };

  return (
    <div className="min-h-screen flex flex-col tpil-canvas text-slate-900">
      <TopBar
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        onOpenUpload={() => setIsUploadOpen(true)}
      />

      <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6 space-y-5">
        {/* Mobile Tab Strip (< md) */}
        <nav
          aria-label="Pilih tab dashboard"
          role="tablist"
          className="md:hidden flex items-center gap-1.5 overflow-x-auto pb-1 -mx-1 px-1"
        >
          {NAV_TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => handleSelectTab(tab.id)}
                className={`px-3.5 py-2 min-h-[40px] text-xs font-semibold rounded-lg border whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[#063B57] text-white border-[#063B57]'
                    : 'bg-white/95 text-slate-700 border-[#C6DFED] hover:bg-white'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </nav>

        {/* Pinned Global Dimension Slicers & Quick Search (Shared Across All Tabs) */}
        <GlobalSlicers
          filters={filters}
          onChangeFilter={handleFilterChange}
          onResetFilters={handleResetFilters}
          options={filterOptions}
          totalCount={enrichedTrips.length}
          filteredCount={dimensionFilteredTrips.length}
          uniqueDriversCount={uniqueDriversCount}
          uniquePlatesCount={uniquePlatesCount}
          dataSourceLabel={dataSourceLabel}
          isCustomData={isCustomData}
          onResetSampleData={handleResetSampleData}
        />

        {/* Active Tab Workspace Panel */}
        <div role="tabpanel" aria-label={NAV_TABS.find((t) => t.id === activeTab)?.label}>
          {activeTab === 'ringkasan' && (
            <KpiAndTrendSection
              aggregates={aggregates}
              trips={dimensionFilteredTrips}
              onSelectTab={handleSelectTab}
            />
          )}

          {activeTab === 'kpi-target' && (
            <KpiTargetScorecard
              items={aggregates.kpiTargets}
              tripCount={aggregates.tripCount}
            />
          )}

          {activeTab === 'keselamatan' && (
            <FatigueControlPanel
              trips={dimensionFilteredTrips}
              aggregates={aggregates}
              onSelectTrip={setSelectedTrip}
            />
          )}

          {activeTab === 'audit-rute' && (
            <BottleneckAndKmAuditSection
              trips={dimensionFilteredTrips}
              aggregates={aggregates}
              onSelectTrip={setSelectedTrip}
            />
          )}

          {activeTab === 'riwayat' && (
            <TripHistoryTable
              trips={tableFilteredTrips}
              anomalyFilter={filters.anomalyFilter}
              onChangeAnomalyFilter={(mode) => handleFilterChange('anomalyFilter', mode)}
              onSelectTrip={setSelectedTrip}
              onExportCsv={handleExportCsv}
            />
          )}
        </div>
      </main>

      <footer className="border-t-2 border-[#8CC63F] bg-[#063B57] py-4 px-4 sm:px-6 lg:px-8">
        <div className="max-w-[1440px] mx-auto flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-sky-100">
          <span className="font-semibold text-white">
            TPIL Logistics · Monitoring Operation DH, WH &amp; Keselamatan Driver
          </span>
          <span className="text-sky-200">
            Ambang Fatigue: Aman ≥ 8 jam · Waspada 6–8 jam · Risiko &lt; 6 jam · Toleransi KM ±5 km
          </span>
        </div>
      </footer>

      <UploadModal
        isOpen={isUploadOpen}
        onClose={() => setIsUploadOpen(false)}
        onImportSuccess={handleImportSuccess}
      />

      <TripDetailModal
        trip={selectedTrip}
        onClose={() => setSelectedTrip(null)}
      />
    </div>
  );
}
