import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  ShieldAlert,
} from 'lucide-react';
import { AnomalyFilterMode, EnrichedTripRecord } from '../types/logistics';
import {
  formatDateShortId,
  formatIntId,
  formatMinutesToDuration,
  formatNumberId,
} from '../utils/logisticsCalculations';

interface TripHistoryTableProps {
  trips: EnrichedTripRecord[];
  anomalyFilter: AnomalyFilterMode;
  onChangeAnomalyFilter: (mode: AnomalyFilterMode) => void;
  onSelectTrip: (trip: EnrichedTripRecord) => void;
  onExportCsv: () => void;
}

type SortKey =
  | 'tanggal'
  | 'waktuTungguTripPlan'
  | 'wh'
  | 'totalWh'
  | 'aktualTotalDh'
  | 'aktualKm'
  | 'lamaIstirahatOff'
  | 'deviasiKm';

export function TripHistoryTable({
  trips,
  anomalyFilter,
  onChangeAnomalyFilter,
  onSelectTrip,
  onExportCsv,
}: TripHistoryTableProps) {
  const [sortKey, setSortKey] = useState<SortKey>('tanggal');
  const [sortAsc, setSortAsc] = useState<boolean>(false);
  const [page, setPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(25);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortAsc((prev) => !prev);
    } else {
      setSortKey(key);
      setSortAsc(key === 'lamaIstirahatOff');
    }
    setPage(1);
  };

  const sortedTrips = useMemo(() => {
    const arr = [...trips];
    arr.sort((a, b) => {
      let cmp = 0;
      if (sortKey === 'tanggal') {
        cmp = a.tanggal.localeCompare(b.tanggal);
      } else if (sortKey === 'deviasiKm') {
        cmp = Math.abs(a.deviasiKm) - Math.abs(b.deviasiKm);
      } else {
        cmp = a[sortKey] - b[sortKey];
      }
      return sortAsc ? cmp : -cmp;
    });
    return arr;
  }, [trips, sortKey, sortAsc]);

  const totalPages = Math.max(1, Math.ceil(sortedTrips.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageRows = sortedTrips.slice((safePage - 1) * pageSize, safePage * pageSize);

  const anomalyButtons: Array<{ id: AnomalyFilterMode; label: string }> = [
    { id: 'all', label: 'Semua' },
    { id: 'anomaly', label: 'Semua Anomali' },
    { id: 'high_wait', label: 'Tunggu ≥3j' },
    { id: 'fatigue', label: 'Fatigue <6j' },
    { id: 'km_diff', label: 'Selisih KM' },
  ];

  const renderSortHeader = (key: SortKey, label: string, alignRight = true) => (
    <th
      scope="col"
      className={`px-3 py-2.5 text-xs font-semibold text-slate-600 whitespace-nowrap select-none ${
        alignRight ? 'text-right' : 'text-left'
      }`}
    >
      <button
        type="button"
        onClick={() => handleSort(key)}
        className={`inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer ${
          sortKey === key ? 'text-blue-700 font-bold' : ''
        }`}
      >
        <span>{label}</span>
        <ArrowUpDown className="w-3 h-3 shrink-0" aria-hidden="true" />
      </button>
    </th>
  );

  return (
    <section
      id="riwayat"
      className="bg-white/95 backdrop-blur-xs border border-[#C6DFED] rounded-xl overflow-hidden scroll-mt-20 shadow-2xs"
    >
      {/* Table Header Controls */}
      <div className="p-4 sm:p-5 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div>
          <h2 className="font-display text-base font-bold text-slate-900">
            Buku Besar Riwayat Data &amp; Deteksi Anomali
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Klik baris mana saja untuk membuka detail garis waktu 7 titik jam · Anomali tunggu (≥3j), fatigue (&lt;6j), &amp; selisih KM (&gt;5 km) ditandai otomatis
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Filter anomali tabel"
            className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg"
          >
            {anomalyButtons.map((btn) => (
              <button
                key={btn.id}
                type="button"
                onClick={() => {
                  onChangeAnomalyFilter(btn.id);
                  setPage(1);
                }}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  anomalyFilter === btn.id
                    ? 'bg-white text-slate-900 shadow-xs font-semibold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onExportCsv}
            disabled={trips.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[36px] text-xs font-semibold text-white bg-[#063B57] hover:bg-[#07587E] disabled:opacity-40 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Ekspor CSV ({trips.length})</span>
          </button>
        </div>
      </div>

      {/* Empty State */}
      {sortedTrips.length === 0 ? (
        <div className="py-12 px-4 text-center">
          <p className="text-sm font-medium text-slate-700">
            Tidak ada data riwayat yang cocok dengan kombinasi filter saat ini.
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Ubah filter dimensi atau reset filter anomali untuk melihat semua catatan pengiriman.
          </p>
        </div>
      ) : (
        <>
          {/* Mobile Card List (< md) */}
          <div className="md:hidden divide-y divide-slate-200">
            {pageRows.map((t) => (
              <div
                key={t.id}
                className={`p-4 space-y-2.5 ${
                  t.hasAnyAnomaly ? 'bg-red-50/30' : 'bg-white'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-slate-900">
                      {t.namaDriver}{' '}
                      <span className="font-mono text-xs font-medium text-slate-600">
                        · {t.noPol}
                      </span>
                    </p>
                    <p className="text-xs text-slate-500">
                      {t.area} · <span className="font-mono">{formatDateShortId(t.tanggal)}</span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectTrip(t)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[36px] text-xs font-semibold text-blue-700 bg-blue-50 rounded-lg cursor-pointer shrink-0"
                  >
                    <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Detail</span>
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-2 pt-1 text-xs font-mono tabular-nums">
                  <div>
                    <span className="block font-sans text-[11px] text-slate-500">WH / DH</span>
                    <span className="font-semibold text-slate-900">
                      {formatNumberId(t.wh, 1)}j / {formatNumberId(t.aktualTotalDh, 1)}j
                    </span>
                  </div>
                  <div>
                    <span className="block font-sans text-[11px] text-slate-500">Tunggu</span>
                    <span
                      className={`font-semibold ${
                        t.isHighWaitTime ? 'text-amber-700' : 'text-slate-900'
                      }`}
                    >
                      {formatNumberId(t.waktuTungguTripPlan, 1)}j
                    </span>
                  </div>
                  <div>
                    <span className="block font-sans text-[11px] text-slate-500">Aktual KM</span>
                    <span className="font-semibold text-slate-900">
                      {formatIntId(t.aktualKm)} km
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
                  <span className="text-slate-600">
                    Off: <strong className="font-mono">{formatNumberId(t.lamaIstirahatOff, 1)}j</strong>{' '}
                    ({t.fatigueStatus}) · Siap {t.jamKembaliBekerja}
                  </span>
                  {t.hasAnyAnomaly && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-red-700">
                      <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{t.anomalyReasons[0]}</span>
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Desktop High-Density Sticky-Header Ledger (>= md) */}
          <div className="hidden md:block overflow-auto max-h-[600px]">
            <table className="w-full border-collapse text-left">
              <thead className="sticky top-0 z-10 bg-[#EFF7FB] border-b border-[#C6DFED] shadow-[0_1px_0_0_#C6DFED]">
                <tr>
                  {renderSortHeader('tanggal', 'Tanggal / ID', false)}
                  <th
                    scope="col"
                    className="px-3 py-2.5 text-xs font-semibold text-slate-600 whitespace-nowrap"
                  >
                    Area · Driver · No Pol
                  </th>
                  {renderSortHeader('waktuTungguTripPlan', 'Total Waktu Tunggu')}
                  {renderSortHeader('wh', 'WH')}
                  {renderSortHeader('totalWh', 'Total WH')}
                  {renderSortHeader('aktualTotalDh', 'Aktual Total DH')}
                  {renderSortHeader('aktualKm', 'Aktual KM yang ditempuh')}
                  {renderSortHeader('lamaIstirahatOff', 'Lama Istirahat (Off)')}
                  <th
                    scope="col"
                    className="px-3 py-2.5 text-xs font-semibold text-slate-600 whitespace-nowrap"
                  >
                    Titik Kritis
                  </th>
                  {renderSortHeader('deviasiKm', 'Validasi KM')}
                  <th
                    scope="col"
                    className="px-3 py-2.5 text-xs font-semibold text-slate-600 whitespace-nowrap"
                  >
                    Anomali
                  </th>
                  <th
                    scope="col"
                    className="px-3 py-2.5 text-xs font-semibold text-slate-600 text-right whitespace-nowrap"
                  >
                    Aksi
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {pageRows.map((t) => {
                  const rowBg = t.isLowRest
                    ? 'bg-red-50/45 hover:bg-red-50/80'
                    : t.hasAnyAnomaly
                      ? 'bg-amber-50/35 hover:bg-amber-50/70'
                      : 'bg-white hover:bg-slate-50';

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
                      className={`${rowBg} transition-colors cursor-pointer`}
                    >
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        <div className="font-mono tabular-nums font-semibold text-slate-900">
                          {formatDateShortId(t.tanggal)}
                        </div>
                        <div className="font-mono text-[11px] text-slate-400">{t.id}</div>
                      </td>

                      <td className="px-3 py-2.5">
                        <div className="font-semibold text-slate-900 whitespace-nowrap">
                          {t.namaDriver}{' '}
                          <span className="font-mono font-medium text-slate-600">· {t.noPol}</span>
                        </div>
                        <div className="text-[11px] text-slate-500 whitespace-nowrap">{t.area}</div>
                      </td>

                      <td
                        className={`px-3 py-2.5 text-right font-mono tabular-nums whitespace-nowrap ${
                          t.isHighWaitTime ? 'font-bold text-amber-700' : 'text-slate-700'
                        }`}
                      >
                        {formatNumberId(t.waktuTungguTripPlan, 1)}
                      </td>

                      <td className="px-3 py-2.5 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                        {formatNumberId(t.wh, 1)}
                      </td>

                      <td className="px-3 py-2.5 text-right font-mono tabular-nums font-medium text-slate-900 whitespace-nowrap">
                        {formatNumberId(t.totalWh, 1)}
                      </td>

                      <td className="px-3 py-2.5 text-right font-mono tabular-nums text-teal-800 font-medium whitespace-nowrap">
                        {formatNumberId(t.aktualTotalDh, 1)}
                      </td>

                      <td className="px-3 py-2.5 text-right font-mono tabular-nums text-slate-900 font-medium whitespace-nowrap">
                        {formatIntId(t.aktualKm)} km
                      </td>

                      <td className="px-3 py-2.5 text-right whitespace-nowrap">
                        <div
                          className={`font-mono tabular-nums font-semibold ${
                            t.fatigueStatus === 'Risiko Fatigue'
                              ? 'text-red-700'
                              : t.fatigueStatus === 'Waspada'
                                ? 'text-amber-700'
                                : 'text-emerald-700'
                          }`}
                        >
                          {formatNumberId(t.lamaIstirahatOff, 1)}j · {t.fatigueStatus}
                        </div>
                        <div className="font-mono tabular-nums text-[11px] text-slate-500">
                          Siap {t.jamKembaliBekerja}
                        </div>
                      </td>

                      <td className="px-3 py-2.5 whitespace-nowrap">
                        {t.bottleneckSegment ? (
                          <div>
                            <span className="font-medium text-slate-800">
                              {t.bottleneckSegment.shortLabel}
                            </span>
                            <span className="block font-mono tabular-nums text-[11px] text-slate-500">
                              {formatMinutesToDuration(t.bottleneckSegment.minutes)}
                            </span>
                          </div>
                        ) : (
                          '-'
                        )}
                      </td>

                      <td className="px-3 py-2.5 text-right font-mono tabular-nums whitespace-nowrap">
                        {t.kmAuditStatus === 'Valid' ? (
                          <span className="text-emerald-700 font-medium">
                            Valid ({t.deviasiKm > 0 ? '+' : ''}
                            {t.deviasiKm} km)
                          </span>
                        ) : t.kmAuditStatus === 'Belum Diisi' ? (
                          <span className="text-slate-400">Belum Diisi</span>
                        ) : (
                          <span className="text-red-700 font-bold">
                            {t.kmAuditStatus === 'Selisih KM'
                              ? `${t.deviasiKm > 0 ? '+' : ''}${t.deviasiKm} km`
                              : 'Invalid'}
                          </span>
                        )}
                      </td>

                      <td className="px-3 py-2.5">
                        {t.hasAnyAnomaly ? (
                          <div className="inline-flex items-center gap-1 text-red-700 font-medium">
                            <ShieldAlert className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            <span className="max-w-[170px] truncate" title={t.anomalyReasons.join(', ')}>
                              {t.anomalyReasons.join(', ')}
                            </span>
                          </div>
                        ) : (
                          <span className="text-slate-400">Normal</span>
                        )}
                      </td>

                      <td className="px-3 py-2.5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectTrip(t);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-blue-700 hover:text-blue-900 hover:bg-blue-50 rounded cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Detail</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination Footer */}
          <div className="px-4 sm:px-5 py-3 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs text-slate-600">
            <div className="flex items-center gap-3">
              <span className="tabular-nums">
                Menampilkan {(safePage - 1) * pageSize + 1}–
                {Math.min(safePage * pageSize, sortedTrips.length)} dari {sortedTrips.length} trip
              </span>
              <select
                aria-label="Jumlah baris per halaman"
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setPage(1);
                }}
                className="px-2 py-1 bg-white border border-slate-200 rounded text-xs text-slate-700"
              >
                <option value={10}>10 / hal</option>
                <option value={25}>25 / hal</option>
                <option value={50}>50 / hal</option>
                <option value={150}>Semua (150)</option>
              </select>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[34px] bg-white border border-slate-200 rounded-md hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Sebelumnya</span>
              </button>
              <span className="px-2 font-mono tabular-nums font-medium text-slate-800">
                {safePage} / {totalPages}
              </span>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[34px] bg-white border border-slate-200 rounded-md hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                <span>Berikutnya</span>
                <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
