import { useMemo, useState } from 'react';
import { AlertOctagon, CheckCircle2, Gauge, Route } from 'lucide-react';
import { DashboardAggregates, EnrichedTripRecord } from '../types/logistics';
import {
  formatDateShortId,
  formatIntId,
  formatMinutesToDuration,
} from '../utils/logisticsCalculations';

interface BottleneckAndKmAuditSectionProps {
  trips: EnrichedTripRecord[];
  aggregates: DashboardAggregates;
  onSelectTrip: (trip: EnrichedTripRecord) => void;
}

type KmFilterMode = 'all' | 'anomaly' | 'valid' | 'unfilled';

export function BottleneckAndKmAuditSection({
  trips,
  aggregates,
  onSelectTrip,
}: BottleneckAndKmAuditSectionProps) {
  const [kmFilter, setKmFilter] = useState<KmFilterMode>('all');

  const maxAvgSegment = useMemo(() => {
    return Math.max(1, ...aggregates.segmentAggregates.map((s) => s.avgMinutes));
  }, [aggregates.segmentAggregates]);

  const topBottleneckTrips = useMemo(() => {
    return [...trips]
      .filter((t) => t.bottleneckSegment && t.bottleneckSegment.minutes > 0)
      .sort((a, b) => (b.bottleneckSegment?.minutes ?? 0) - (a.bottleneckSegment?.minutes ?? 0))
      .slice(0, 3);
  }, [trips]);

  const sortedKmAuditTrips = useMemo(() => {
    const filtered = trips.filter((t) => {
      if (kmFilter === 'anomaly') return t.isKmAnomaly;
      if (kmFilter === 'valid') return t.kmAuditStatus === 'Valid';
      if (kmFilter === 'unfilled') return t.kmAuditStatus === 'Belum Diisi';
      return true;
    });

    return [...filtered].sort((a, b) => {
      if (a.isKmAnomaly !== b.isKmAnomaly) return a.isKmAnomaly ? -1 : 1;
      if ((a.kmAuditStatus === 'Valid') !== (b.kmAuditStatus === 'Valid')) {
        return a.kmAuditStatus === 'Valid' ? -1 : 1;
      }
      return Math.abs(b.deviasiKm) - Math.abs(a.deviasiKm);
    });
  }, [trips, kmFilter]);

  const discrepancyCount =
    aggregates.kmAuditCounts.selisih + aggregates.kmAuditCounts.incomplete;

  return (
    <section
      id="audit-rute"
      aria-label="Audit Titik Kritis Rute dan Validasi KM"
      className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch"
    >
      {/* Left: Analisis Rute 6 Segmen (7 cols) */}
      <div className="xl:col-span-7 bg-white/95 backdrop-blur-xs border border-[#C6DFED] rounded-xl p-4 sm:p-5 flex flex-col justify-between shadow-2xs">
        <div>
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2 pb-4 border-b border-slate-200">
            <div>
              <h2 className="font-display text-base font-bold text-slate-900">
                Analisis Rute 6 Segmen (Bottleneck Check)
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Durasi rata-rata Depo → LOBP → WH/Pelanggan → Pelabuhan → Garasi untuk deteksi antrean terlama
              </p>
            </div>
            {aggregates.primaryBottleneck && (
              <div className="shrink-0 text-left sm:text-right">
                <p className="text-[11px] font-medium text-amber-800">Titik Macet Utama</p>
                <p className="text-xs font-bold text-slate-900">
                  {aggregates.primaryBottleneck.shortLabel} ·{' '}
                  <span className="font-mono tabular-nums text-amber-700">
                    rata-rata {formatMinutesToDuration(aggregates.primaryBottleneck.avgMinutes)}
                  </span>
                </p>
              </div>
            )}
          </div>

          {trips.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-500">
              Tidak ada data segmen rute untuk ditampilkan.
            </div>
          ) : (
            <div className="mt-4 space-y-3.5">
              {aggregates.segmentAggregates.map((seg, idx) => {
                const isPrimary = aggregates.primaryBottleneck?.key === seg.key;
                const widthPct = Math.round((seg.avgMinutes / maxAvgSegment) * 100);
                return (
                  <div key={seg.key} className="space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-mono tabular-nums text-[11px] font-semibold text-slate-400">
                          0{idx + 1}
                        </span>
                        <span
                          className={`truncate ${
                            isPrimary ? 'font-bold text-slate-900' : 'font-medium text-slate-700'
                          }`}
                        >
                          {seg.label}
                        </span>
                        {isPrimary && (
                          <span className="px-1.5 py-0.5 rounded text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200 whitespace-nowrap">
                            Antrean Terlama
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-3 font-mono tabular-nums text-xs shrink-0">
                        <span className="text-slate-500">
                          Maks {formatMinutesToDuration(seg.maxMinutes)}
                        </span>
                        <span
                          className={`font-bold ${isPrimary ? 'text-amber-800' : 'text-slate-900'}`}
                        >
                          {formatMinutesToDuration(seg.avgMinutes)}
                        </span>
                        <span className="text-slate-400 w-10 text-right">
                          {seg.sharePercent.toFixed(0)}%
                        </span>
                      </div>
                    </div>

                    <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          isPrimary ? 'bg-amber-600' : 'bg-[#0082B8]'
                        }`}
                        style={{ width: `${Math.max(3, widthPct)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Top 3 Longest Single-Segment Trips */}
        {topBottleneckTrips.length > 0 && (
          <div className="mt-5 pt-4 border-t border-slate-200">
            <p className="text-xs font-semibold text-slate-700 mb-2">
              Trip dengan Durasi Segmen Terlama (Klik untuk detail 7 titik waktu):
            </p>
            <div className="divide-y divide-slate-100">
              {topBottleneckTrips.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onSelectTrip(t)}
                  className="w-full py-2 px-2 -mx-2 rounded-lg hover:bg-slate-50 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-900 truncate">
                      {t.namaDriver} · <span className="font-mono">{t.noPol}</span>
                    </p>
                    <p className="text-[11px] text-slate-500 truncate">
                      {t.area} · {formatDateShortId(t.tanggal)}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="inline-flex items-center gap-1 text-xs font-semibold text-amber-800">
                      <Route className="w-3.5 h-3.5 text-amber-600" aria-hidden="true" />
                      <span>{t.bottleneckSegment?.shortLabel}</span>
                    </p>
                    <p className="font-mono tabular-nums text-[11px] font-bold text-slate-900">
                      {formatMinutesToDuration(t.bottleneckSegment?.minutes ?? 0)}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Right: Validasi Odometer KM (5 cols) */}
      <div className="xl:col-span-5 bg-white/95 backdrop-blur-xs border border-[#C6DFED] rounded-xl p-4 sm:p-5 flex flex-col shadow-2xs">
        <div className="flex items-start justify-between gap-2 pb-4 border-b border-slate-200">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900">
              Validasi Odometer KM
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Audit selisih KM Garasi (Out → In) vs Aktual KM yang ditempuh (toleransi ±5 km)
            </p>
          </div>
          <div className="shrink-0 text-right">
            <span className="block text-[11px] text-slate-500">Total Deviasi</span>
            <span className="font-mono tabular-nums text-xs font-bold text-slate-900">
              {formatIntId(aggregates.kmAuditCounts.totalAbsDeviationKm)} km
            </span>
          </div>
        </div>

        {/* 3-Category Compliance Summary Strip */}
        <div className="py-3.5 border-b border-slate-200 grid grid-cols-3 gap-2 text-center">
          <div>
            <p className="text-[11px] text-slate-500">Valid</p>
            <p className="mt-0.5 font-mono tabular-nums text-lg font-bold text-emerald-700">
              {aggregates.kmAuditCounts.valid}
            </p>
          </div>
          <div className="border-x border-slate-100">
            <p className="text-[11px] text-slate-500">Selisih &gt; ±5 km</p>
            <p className="mt-0.5 font-mono tabular-nums text-lg font-bold text-red-700">
              {discrepancyCount}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-slate-500">Belum Diisi</p>
            <p className="mt-0.5 font-mono tabular-nums text-lg font-bold text-slate-600">
              {aggregates.kmAuditCounts.belumDiisi}
            </p>
          </div>
        </div>

        {/* Unit Filter Tabs */}
        <div className="pt-3 flex flex-wrap items-center gap-1 p-1 mt-3 bg-slate-100 rounded-lg">
          {(
            [
              { id: 'all', label: `Semua (${trips.length})` },
              { id: 'anomaly', label: `Perlu Cek (${discrepancyCount})` },
              { id: 'valid', label: `Valid (${aggregates.kmAuditCounts.valid})` },
              { id: 'unfilled', label: `Belum Diisi (${aggregates.kmAuditCounts.belumDiisi})` },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setKmFilter(opt.id)}
              className={`flex-1 px-2 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                kmFilter === opt.id
                  ? 'bg-white text-slate-900 shadow-xs font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {/* Audit List */}
        {sortedKmAuditTrips.length === 0 ? (
          <div className="py-10 text-center text-sm text-slate-500">
            Tidak ada unit armada pada kategori validasi ini.
          </div>
        ) : (
          <div className="mt-3 divide-y divide-slate-100 max-h-[380px] overflow-y-auto pr-1 flex-1">
            {sortedKmAuditTrips.map((t) => {
              const isValid = t.kmAuditStatus === 'Valid';
              const devSign = t.deviasiKm > 0 ? '+' : '';
              return (
                <div
                  key={t.id}
                  onClick={() => onSelectTrip(t)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectTrip(t);
                    }
                  }}
                  className="py-2.5 px-2 -mx-2 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-semibold text-slate-900 truncate">
                        {t.namaDriver}
                      </span>
                      <span className="text-slate-300" aria-hidden="true">
                        ·
                      </span>
                      <span className="font-mono tabular-nums text-xs text-slate-600">
                        {t.noPol}
                      </span>
                    </div>
                    <div className="mt-0.5 font-mono tabular-nums text-[11px] text-slate-500">
                      Out {formatIntId(t.kmOutGarasi)} → In {formatIntId(t.kmInGarasi)} (
                      {formatIntId(t.selisihOdometer)} km) · Aktual {formatIntId(t.aktualKm)} km
                    </div>
                  </div>

                  <div className="shrink-0 text-right">
                    {isValid ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 font-mono tabular-nums">
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" aria-hidden="true" />
                        <span>
                          Valid ({devSign}
                          {t.deviasiKm} km)
                        </span>
                      </span>
                    ) : t.kmAuditStatus === 'Belum Diisi' ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium bg-slate-100 text-slate-600 border border-slate-200">
                        <span>Belum Diisi</span>
                      </span>
                    ) : t.kmAuditStatus === 'Selisih KM' ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-red-50 text-red-800 border border-red-200 font-mono tabular-nums">
                        <AlertOctagon className="w-3 h-3 text-red-600" aria-hidden="true" />
                        <span>
                          Selisih {devSign}
                          {t.deviasiKm} km
                        </span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                        <Gauge className="w-3 h-3 text-amber-600" aria-hidden="true" />
                        <span>Odo Invalid</span>
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
