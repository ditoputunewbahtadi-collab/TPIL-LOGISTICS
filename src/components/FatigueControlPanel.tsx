import { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Clock, ShieldAlert } from 'lucide-react';
import { DashboardAggregates, EnrichedTripRecord, FatigueStatus } from '../types/logistics';
import { formatDateShortId, formatNumberId } from '../utils/logisticsCalculations';

interface FatigueControlPanelProps {
  trips: EnrichedTripRecord[];
  aggregates: DashboardAggregates;
  onSelectTrip: (trip: EnrichedTripRecord) => void;
}

type FatigueFilter = 'all' | FatigueStatus;

export function FatigueControlPanel({
  trips,
  aggregates,
  onSelectTrip,
}: FatigueControlPanelProps) {
  const [statusFilter, setStatusFilter] = useState<FatigueFilter>('all');

  const sortedTrips = useMemo(() => {
    const filtered =
      statusFilter === 'all'
        ? trips
        : trips.filter((t) => t.fatigueStatus === statusFilter);
    return [...filtered].sort((a, b) => a.lamaIstirahatOff - b.lamaIstirahatOff);
  }, [trips, statusFilter]);

  const totalCount = trips.length || 1;
  const pct = (count: number) => ((count / totalCount) * 100).toFixed(0);

  const toggleFilter = (target: FatigueStatus) => {
    setStatusFilter((prev) => (prev === target ? 'all' : target));
  };

  const statusBadge = (status: FatigueStatus) => {
    if (status === 'Aman') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 whitespace-nowrap">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" aria-hidden="true" />
          <span>Aman (≥8j)</span>
        </span>
      );
    }
    if (status === 'Waspada') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200 whitespace-nowrap">
          <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" aria-hidden="true" />
          <span>Waspada (6–8j)</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-semibold bg-red-50 text-red-800 border border-red-200 whitespace-nowrap">
        <ShieldAlert className="w-3.5 h-3.5 text-red-600 shrink-0" aria-hidden="true" />
        <span>Risiko (&lt;6j)</span>
      </span>
    );
  };

  return (
    <section
      id="keselamatan"
      aria-label="Pusat Pengendalian Kelelahan Driver"
      className="space-y-4"
    >
      {/* Top: 3 Clickable Quick-Status Filter Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={() => toggleFilter('Aman')}
          aria-pressed={statusFilter === 'Aman'}
          className={`text-left bg-white/95 backdrop-blur-xs rounded-xl p-4 sm:p-5 border transition-colors cursor-pointer shadow-2xs ${
            statusFilter === 'Aman'
              ? 'border-emerald-600 ring-2 ring-emerald-600/20'
              : 'border-[#C6DFED] hover:border-emerald-400'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-emerald-800">Aman · Istirahat ≥ 8 Jam</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
          </div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="font-mono tabular-nums text-2xl sm:text-3xl font-bold text-slate-900">
              {aggregates.fatigueCounts.aman}
            </span>
            <span className="font-mono tabular-nums text-xs font-semibold text-emerald-700">
              {trips.length > 0 ? `${pct(aggregates.fatigueCounts.aman)}%` : '0%'} dari trip
            </span>
          </div>
          <p className="mt-1.5 text-xs text-slate-500">
            Driver bugar &amp; siap diberangkatkan · Klik untuk filter
          </p>
        </button>

        <button
          type="button"
          onClick={() => toggleFilter('Waspada')}
          aria-pressed={statusFilter === 'Waspada'}
          className={`text-left bg-white/95 backdrop-blur-xs rounded-xl p-4 sm:p-5 border transition-colors cursor-pointer shadow-2xs ${
            statusFilter === 'Waspada'
              ? 'border-amber-600 ring-2 ring-amber-600/20'
              : 'border-[#C6DFED] hover:border-amber-400'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-amber-800">Waspada · Istirahat 6–8 Jam</span>
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" aria-hidden="true" />
          </div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="font-mono tabular-nums text-2xl sm:text-3xl font-bold text-slate-900">
              {aggregates.fatigueCounts.waspada}
            </span>
            <span className="font-mono tabular-nums text-xs font-semibold text-amber-700">
              {trips.length > 0 ? `${pct(aggregates.fatigueCounts.waspada)}%` : '0%'} dari trip
            </span>
          </div>
          <p className="mt-1.5 text-xs text-slate-500">
            Pantau jam kembali bekerja sebelum penugasan · Klik untuk filter
          </p>
        </button>

        <button
          type="button"
          onClick={() => toggleFilter('Risiko Fatigue')}
          aria-pressed={statusFilter === 'Risiko Fatigue'}
          className={`text-left bg-white/95 backdrop-blur-xs rounded-xl p-4 sm:p-5 border transition-colors cursor-pointer shadow-2xs ${
            statusFilter === 'Risiko Fatigue'
              ? 'border-red-600 ring-2 ring-red-600/20'
              : 'border-[#C6DFED] hover:border-red-400'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-red-800">
              Risiko Fatigue · Istirahat &lt; 6 Jam
            </span>
            <ShieldAlert className="w-4 h-4 text-red-600 shrink-0" aria-hidden="true" />
          </div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="font-mono tabular-nums text-2xl sm:text-3xl font-bold text-slate-900">
              {aggregates.fatigueCounts.risiko}
            </span>
            <span className="font-mono tabular-nums text-xs font-semibold text-red-700">
              {trips.length > 0 ? `${pct(aggregates.fatigueCounts.risiko)}%` : '0%'} dari trip
            </span>
          </div>
          <p className="mt-1.5 text-xs text-slate-500">
            Tunda keberangkatan hingga jam siap kerja terpenuhi · Klik untuk filter
          </p>
        </button>
      </div>

      {/* Bottom: Driver Readiness Priority List */}
      <div className="bg-white/95 backdrop-blur-xs border border-[#C6DFED] rounded-xl overflow-hidden shadow-2xs">
        <div className="px-4 sm:px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900">
              Daftar Prioritas Kesiapan Driver
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Diurutkan dari waktu istirahat (off) terpendek · Klik baris untuk melihat timeline lengkap 7 titik rute
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="text-xs text-slate-500 font-mono tabular-nums">
              {sortedTrips.length} catatan
            </span>
            {statusFilter !== 'all' && (
              <button
                type="button"
                onClick={() => setStatusFilter('all')}
                className="px-3 py-1.5 text-xs font-semibold text-[#0082B8] bg-[#EFF7FB] hover:bg-sky-100 rounded-lg cursor-pointer whitespace-nowrap"
              >
                Tampilkan Semua
              </button>
            )}
          </div>
        </div>

        {sortedTrips.length === 0 ? (
          <div className="py-12 px-4 text-center text-sm text-slate-500">
            Tidak ada data driver pada kategori status ini.
          </div>
        ) : (
          <div className="overflow-x-auto max-h-[540px] overflow-y-auto">
            <table className="w-full border-collapse text-left">
              <thead className="sticky top-0 z-10 bg-[#EFF7FB] border-b border-[#C6DFED]">
                <tr>
                  <th scope="col" className="px-4 py-2.5 text-xs font-semibold text-slate-600">
                    Driver &amp; Unit
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-xs font-semibold text-slate-600">
                    Tanggal &amp; Area
                  </th>
                  <th
                    scope="col"
                    className="px-4 py-2.5 text-xs font-semibold text-slate-600 min-w-[210px]"
                  >
                    Lama Waktu Istirahat (Off)
                  </th>
                  <th
                    scope="col"
                    className="px-4 py-2.5 text-xs font-semibold text-slate-900 bg-sky-50/70 whitespace-nowrap"
                  >
                    Jam Dapat Kembali Bekerja
                  </th>
                  <th
                    scope="col"
                    className="px-4 py-2.5 text-xs font-semibold text-slate-600 text-right whitespace-nowrap"
                  >
                    Status Kesiapan
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {sortedTrips.map((t) => {
                  const pctBar = Math.min(100, Math.round((t.lamaIstirahatOff / 12) * 100));
                  const barColor =
                    t.fatigueStatus === 'Aman'
                      ? 'bg-emerald-600'
                      : t.fatigueStatus === 'Waspada'
                        ? 'bg-amber-500'
                        : 'bg-red-600';

                  return (
                    <tr
                      key={t.id}
                      onClick={() => onSelectTrip(t)}
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onSelectTrip(t);
                        }
                      }}
                      className="hover:bg-slate-50 transition-colors cursor-pointer"
                    >
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="font-semibold text-slate-900">{t.namaDriver}</div>
                        <div className="font-mono tabular-nums text-[11px] text-slate-500">
                          {t.noPol}
                        </div>
                      </td>

                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="font-mono tabular-nums text-slate-800">
                          {formatDateShortId(t.tanggal)}
                        </div>
                        <div className="text-[11px] text-slate-500">{t.area}</div>
                      </td>

                      <td className="px-4 py-3">
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="font-mono tabular-nums font-bold text-slate-900">
                            {formatNumberId(t.lamaIstirahatOff, 1)} jam
                          </span>
                          <span className="text-[11px] text-slate-400 font-mono">min 8j</span>
                        </div>
                        <div className="relative h-2 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${barColor}`}
                            style={{ width: `${pctBar}%` }}
                          />
                          <span
                            aria-hidden="true"
                            className="absolute top-0 bottom-0 left-1/2 w-px bg-slate-400/70"
                            title="Batas 6 jam"
                          />
                          <span
                            aria-hidden="true"
                            className="absolute top-0 bottom-0 left-[66.6%] w-px bg-slate-600/70"
                            title="Batas aman 8 jam"
                          />
                        </div>
                      </td>

                      <td className="px-4 py-3 bg-sky-50/40 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5 font-mono tabular-nums text-xs sm:text-sm font-bold text-[#063B57]">
                          <Clock className="w-3.5 h-3.5 text-[#0082B8]" aria-hidden="true" />
                          <span>{t.jamKembaliBekerja}</span>
                        </span>
                      </td>

                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        {statusBadge(t.fatigueStatus)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
