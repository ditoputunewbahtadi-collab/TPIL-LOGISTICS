import { AlertTriangle, CheckCircle2, Clock, Gauge, Route, ShieldAlert, X } from 'lucide-react';
import { EnrichedTripRecord } from '../types/logistics';
import {
  formatDateShortId,
  formatIntId,
  formatMinutesToDuration,
  formatNumberId,
} from '../utils/logisticsCalculations';

interface TripDetailModalProps {
  trip: EnrichedTripRecord | null;
  onClose: () => void;
}

export function TripDetailModal({ trip, onClose }: TripDetailModalProps) {
  if (!trip) return null;

  const checkpoints = [
    { label: 'Jam Keluar dari Depo', time: trip.jamKeluarDepo },
    { label: 'Jam Tiba di LOBP', time: trip.jamTibaLobp },
    { label: 'Jam Berangkat dari WH / Customer', time: trip.jamBerangkatWhCustomer },
    { label: 'Jam Tiba di Port (Jika pengiriman ke Port)', time: trip.jamTibaPort },
    { label: 'Jam berangkat dari Port menuju Garasi', time: trip.jamBerangkatPortKeGarasi },
    { label: 'Jam tiba di garasi', time: trip.jamTibaGarasi },
    { label: 'Jam Pulang dari Garasi (Out)', time: trip.jamPulangGarasi },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="trip-detail-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[90vh] flex flex-col bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-start justify-between gap-4">
          <div>
            <h2 id="trip-detail-title" className="font-display text-base font-bold text-slate-900">
              Audit Detail Perjalanan · {trip.namaDriver}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              <span className="font-mono font-semibold text-slate-700">{trip.noPol}</span> ·{' '}
              {trip.area} · {formatDateShortId(trip.tanggal)} ·{' '}
              <span className="font-mono">{trip.id}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup detail perjalanan"
            className="p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-5 overflow-y-auto space-y-5">
          {/* Anomaly Alert if present */}
          {trip.hasAnyAnomaly && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 flex items-start gap-2.5 text-xs text-red-900">
              <ShieldAlert className="w-4 h-4 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="font-bold">Anomali Operasional Terdeteksi</p>
                <p className="mt-0.5 text-red-800">{trip.anomalyReasons.join(' · ')}</p>
              </div>
            </div>
          )}

          {/* 5 Metrics Summary Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pb-4 border-b border-slate-200">
            <div>
              <p className="text-[11px] text-slate-500">Total Waktu Tunggu (Trip Plan)</p>
              <p className="font-mono tabular-nums text-sm font-bold text-amber-700">
                {formatNumberId(trip.waktuTungguTripPlan, 1)} jam
              </p>
            </div>
            <div>
              <p className="text-[11px] text-slate-500">WH</p>
              <p className="font-mono tabular-nums text-sm font-bold text-blue-700">
                {formatNumberId(trip.wh, 1)} jam
              </p>
            </div>
            <div>
              <p className="text-[11px] text-slate-500">Total WH</p>
              <p className="font-mono tabular-nums text-sm font-bold text-slate-900">
                {formatNumberId(trip.totalWh, 1)} jam
              </p>
            </div>
            <div>
              <p className="text-[11px] text-slate-500">Aktual Total DH</p>
              <p className="font-mono tabular-nums text-sm font-bold text-teal-700">
                {formatNumberId(trip.aktualTotalDh, 1)} jam
              </p>
            </div>
            <div>
              <p className="text-[11px] text-slate-500">Aktual KM yang ditempuh</p>
              <p className="font-mono tabular-nums text-sm font-bold text-slate-900">
                {formatIntId(trip.aktualKm)} km
              </p>
            </div>
          </div>

          {/* Safety & KM Validation Two-Column */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-4 border-b border-slate-200">
            <div className="space-y-1.5">
              <p className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
                <span>Kontrol Keselamatan / Fatigue</span>
              </p>
              <p className="text-xs text-slate-600">
                Lama waktu istirahat (off) sebelum bekerja:{' '}
                <strong className="font-mono text-slate-900">
                  {formatNumberId(trip.lamaIstirahatOff, 1)} jam
                </strong>{' '}
                ({trip.fatigueStatus})
              </p>
              <p className="text-xs text-slate-600">
                Jam dapat kembali bekerja Selanjutnya:{' '}
                <strong className="font-mono text-slate-900">{trip.jamKembaliBekerja}</strong>
              </p>
            </div>

            <div className="space-y-1.5">
              <p className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                <Gauge className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
                <span>Validasi Odometer Garasi</span>
              </p>
              <p className="text-xs text-slate-600 font-mono tabular-nums">
                KM Out {formatIntId(trip.kmOutGarasi)} → KM In {formatIntId(trip.kmInGarasi)} ={' '}
                <strong className="text-slate-900">{formatIntId(trip.selisihOdometer)} km</strong>
              </p>
              <p className="text-xs flex items-center gap-1.5">
                {trip.kmAuditStatus === 'Valid' ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                    <span className="text-emerald-800 font-medium font-mono">
                      Valid (deviasi {trip.deviasiKm > 0 ? '+' : ''}
                      {trip.deviasiKm} km vs Aktual)
                    </span>
                  </>
                ) : trip.kmAuditStatus === 'Belum Diisi' ? (
                  <span className="text-slate-500 font-medium">
                    Data Aktual KM belum diisi pada baris ini
                  </span>
                ) : (
                  <>
                    <AlertTriangle className="w-3.5 h-3.5 text-red-600" aria-hidden="true" />
                    <span className="text-red-800 font-semibold font-mono">
                      {trip.kmAuditStatus}: deviasi {trip.deviasiKm > 0 ? '+' : ''}
                      {trip.deviasiKm} km
                    </span>
                  </>
                )}
              </p>
            </div>
          </div>

          {/* 7-Checkpoint Route Timeline */}
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <p className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                <Route className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
                <span>Kronologi 7 Titik Rute &amp; Durasi Antar Segmen</span>
              </p>
              <span className="font-mono tabular-nums text-xs text-slate-500">
                Total Durasi: {formatMinutesToDuration(trip.totalRouteMinutes)}
              </span>
            </div>

            <div className="space-y-2">
              {checkpoints.map((cp, idx) => {
                const seg = trip.segments[idx];
                const isBottleneck =
                  seg && trip.bottleneckSegment && seg.key === trip.bottleneckSegment.key;
                return (
                  <div key={cp.label} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs py-1 px-2.5 rounded-lg bg-slate-50 border border-slate-200/70">
                      <span className="font-medium text-slate-800">
                        <span className="font-mono text-slate-400 mr-2">0{idx + 1}</span>
                        {cp.label}
                      </span>
                      <span className="font-mono tabular-nums font-bold text-slate-900">
                        {cp.time}
                      </span>
                    </div>

                    {seg && (
                      <div className="pl-6 flex items-center justify-between text-[11px]">
                        <span
                          className={
                            isBottleneck
                              ? 'font-bold text-amber-800'
                              : 'text-slate-500'
                          }
                        >
                          ↓ Segmen: {seg.shortLabel}{' '}
                          {isBottleneck ? '(Titik Kritis Terlama)' : ''}
                        </span>
                        <span
                          className={`font-mono tabular-nums ${
                            isBottleneck
                              ? 'font-bold text-amber-800'
                              : 'font-medium text-slate-600'
                          }`}
                        >
                          {formatMinutesToDuration(seg.minutes)}
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg cursor-pointer"
          >
            Tutup Detail
          </button>
        </div>
      </div>
    </div>
  );
}
