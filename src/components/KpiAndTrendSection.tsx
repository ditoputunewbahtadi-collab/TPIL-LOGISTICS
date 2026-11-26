import { useMemo, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { DashboardAggregates, EnrichedTripRecord, TabKey } from '../types/logistics';
import {
  formatDateShortId,
  formatIntId,
  formatMinutesToDuration,
  formatNumberId,
} from '../utils/logisticsCalculations';

interface KpiAndTrendSectionProps {
  aggregates: DashboardAggregates;
  trips: EnrichedTripRecord[];
  onSelectTab: (tab: TabKey) => void;
}

type ChartGroupBy = 'tanggal' | 'bulan' | 'area' | 'driver';
type ChartScaleMode = 'average' | 'total';

interface ChartBucket {
  key: string;
  label: string;
  shortLabel: string;
  count: number;
  wh: number;
  dh: number;
  wait: number;
  totalWh: number;
  km: number;
}

const MONTH_ORDER: Record<string, number> = {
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

export function KpiAndTrendSection({ aggregates, trips, onSelectTab }: KpiAndTrendSectionProps) {
  const [groupBy, setGroupBy] = useState<ChartGroupBy>('tanggal');
  const [scaleMode, setScaleMode] = useState<ChartScaleMode>('average');
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);

  const dhRatio =
    aggregates.wh.total > 0
      ? Math.round((aggregates.aktualTotalDh.total / aggregates.wh.total) * 100)
      : 0;

  const kpiCards = [
    {
      id: 'wait',
      label: 'Total Waktu Tunggu (Sesuai Trip Plan)',
      total: `${formatNumberId(aggregates.waktuTunggu.total, 1)} jam`,
      avg: `${formatNumberId(aggregates.waktuTunggu.average, 2)} jam / trip`,
      sub: 'Waktu tunggu trip',
      accentColor: 'text-amber-700',
    },
    {
      id: 'wh',
      label: 'WH',
      total: `${formatNumberId(aggregates.wh.total, 1)} jam`,
      avg: `${formatNumberId(aggregates.wh.average, 2)} jam / trip`,
      sub: 'Working Hours',
      accentColor: 'text-[#0082B8]',
    },
    {
      id: 'totalWh',
      label: 'Total WH',
      total: `${formatNumberId(aggregates.totalWh.total, 1)} jam`,
      avg: `${formatNumberId(aggregates.totalWh.average, 2)} jam / trip`,
      sub: 'Akumulasi WH + tunggu',
      accentColor: 'text-slate-900',
    },
    {
      id: 'dh',
      label: 'Aktual Total DH',
      total: `${formatNumberId(aggregates.aktualTotalDh.total, 1)} jam`,
      avg: `${formatNumberId(aggregates.aktualTotalDh.average, 2)} jam / trip`,
      sub: `Rasio DH / WH: ${dhRatio}%`,
      accentColor: 'text-[#4D7C0F]',
    },
    {
      id: 'km',
      label: 'Aktual KM yang ditempuh',
      total: `${formatIntId(aggregates.aktualKm.total)} km`,
      avg: `${formatNumberId(aggregates.aktualKm.average, 1)} km / trip`,
      sub: `Dari ${aggregates.tripCount} perjalanan`,
      accentColor: 'text-slate-900',
    },
  ];

  const chartBuckets = useMemo<ChartBucket[]>(() => {
    const map = new Map<
      string,
      {
        label: string;
        shortLabel: string;
        count: number;
        wh: number;
        dh: number;
        wait: number;
        totalWh: number;
        km: number;
      }
    >();

    for (const t of trips) {
      let key = t.tanggal;
      let label = formatDateShortId(t.tanggal);
      let shortLabel = t.tanggal.slice(5); // MM-DD

      if (groupBy === 'bulan') {
        key = t.bulan || '-';
        label = `Bulan ${t.bulan || '-'}`;
        shortLabel = t.bulan || '-';
      } else if (groupBy === 'area') {
        key = t.area;
        label = t.area;
        shortLabel = t.area.split(' - ')[0] || t.area;
      } else if (groupBy === 'driver') {
        key = t.namaDriver;
        label = t.namaDriver;
        shortLabel = t.namaDriver.split(' ')[0] || t.namaDriver;
      }

      const prev = map.get(key) ?? {
        label,
        shortLabel,
        count: 0,
        wh: 0,
        dh: 0,
        wait: 0,
        totalWh: 0,
        km: 0,
      };

      prev.count += 1;
      prev.wh += t.wh;
      prev.dh += t.aktualTotalDh;
      prev.wait += t.waktuTungguTripPlan;
      prev.totalWh += t.totalWh;
      prev.km += t.aktualKm;
      map.set(key, prev);
    }

    const entries = Array.from(map.entries()).map(([key, v]) => {
      const div = scaleMode === 'average' && v.count > 0 ? v.count : 1;
      return {
        key,
        label: v.label,
        shortLabel: v.shortLabel,
        count: v.count,
        wh: v.wh / div,
        dh: v.dh / div,
        wait: v.wait / div,
        totalWh: v.totalWh / div,
        km: v.km / div,
      };
    });

    if (groupBy === 'tanggal') {
      entries.sort((a, b) => a.key.localeCompare(b.key));
    } else if (groupBy === 'bulan') {
      entries.sort((a, b) => {
        const oa = MONTH_ORDER[a.key.toLowerCase().split(' ')[0]] ?? 99;
        const ob = MONTH_ORDER[b.key.toLowerCase().split(' ')[0]] ?? 99;
        return oa !== ob ? oa - ob : a.key.localeCompare(b.key);
      });
    } else {
      entries.sort((a, b) => b.wh - a.wh);
    }

    return entries.slice(0, 12);
  }, [trips, groupBy, scaleMode]);

  const maxChartValue = useMemo(() => {
    let maxVal = 0;
    for (const b of chartBuckets) {
      maxVal = Math.max(maxVal, b.wh, b.dh, b.wait);
    }
    if (maxVal === 0) return 10;
    const step = maxVal > 30 ? 10 : maxVal > 12 ? 5 : 2;
    return Math.ceil((maxVal * 1.15) / step) * step;
  }, [chartBuckets]);

  const activeBucket =
    chartBuckets.find((b) => b.key === hoveredKey) ?? chartBuckets[chartBuckets.length - 1] ?? null;

  // Executive highlights derived from filtered aggregates
  const needRestCount = aggregates.fatigueCounts.risiko + aggregates.fatigueCounts.waspada;
  const kpiAchievedCount = aggregates.kpiTargets.filter((k) => k.status === 'Tercapai').length;
  const kpiCompliancePct =
    aggregates.kpiTargets.length > 0
      ? Math.round((kpiAchievedCount / aggregates.kpiTargets.length) * 100)
      : 0;

  // SVG coordinate system
  const svgW = 860;
  const svgH = 280;
  const padL = 44;
  const padR = 16;
  const padT = 16;
  const padB = 42;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;
  const yTicks = 4;

  return (
    <section id="ringkasan" aria-label="Ringkasan eksekutif operasional" className="space-y-4">
      {/* 5 Primary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
        {kpiCards.map((card) => (
          <div
            key={card.id}
            className="bg-white/95 backdrop-blur-xs border border-[#C6DFED] rounded-xl p-4 flex flex-col justify-between shadow-2xs"
          >
            <div>
              <p className="text-xs font-medium text-slate-500 leading-snug">{card.label}</p>
              <p
                className={`mt-2 font-mono tabular-nums text-xl sm:text-2xl font-bold tracking-tight ${card.accentColor}`}
              >
                {card.total}
              </p>
            </div>
            <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
              <span className="font-mono tabular-nums font-medium text-slate-700">{card.avg}</span>
              <span className="text-slate-400 truncate">{card.sub}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Comparison Chart: WH vs Aktual Total DH vs Waktu Tunggu */}
      <div className="bg-white/95 backdrop-blur-xs border border-[#C6DFED] rounded-xl p-4 sm:p-5 shadow-2xs">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 pb-4 border-b border-slate-200">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900">
              Perbandingan WH vs Aktual Total DH vs Waktu Tunggu
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Evaluasi rasio jam kerja produktif, jam mengemudi aktual, dan waktu tunggu di lapangan
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Group by selector */}
            <div
              role="group"
              aria-label="Kelompokkan grafik"
              className="inline-flex flex-wrap items-center p-1 bg-slate-100 rounded-lg"
            >
              {(
                [
                  { id: 'tanggal', label: 'Per Hari' },
                  { id: 'bulan', label: 'Per Bulan' },
                  { id: 'area', label: 'Per Area' },
                  { id: 'driver', label: 'Per Driver' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setGroupBy(opt.id);
                    setHoveredKey(null);
                  }}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    groupBy === opt.id
                      ? 'bg-white text-slate-900 shadow-xs font-semibold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {/* Scale mode selector */}
            <div
              role="group"
              aria-label="Mode nilai grafik"
              className="inline-flex items-center p-1 bg-slate-100 rounded-lg"
            >
              <button
                type="button"
                onClick={() => setScaleMode('average')}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  scaleMode === 'average'
                    ? 'bg-white text-slate-900 shadow-xs font-semibold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Rata-rata / Trip
              </button>
              <button
                type="button"
                onClick={() => setScaleMode('total')}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  scaleMode === 'total'
                    ? 'bg-white text-slate-900 shadow-xs font-semibold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Total Jam
              </button>
            </div>
          </div>
        </div>

        {/* Legend + Active Hover Readout */}
        <div className="mt-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-4 text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-xs bg-[#0082B8] inline-block" aria-hidden="true" />
              <span>WH (Working Hours)</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-xs bg-[#65A30D] inline-block" aria-hidden="true" />
              <span>Aktual Total DH</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-xs bg-amber-500 inline-block" aria-hidden="true" />
              <span>Waktu Tunggu (Trip Plan)</span>
            </span>
          </div>

          {activeBucket && (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono tabular-nums text-xs text-slate-700 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-200">
              <span className="font-sans font-semibold text-slate-900">{activeBucket.label}</span>
              <span aria-hidden="true" className="text-slate-300">
                |
              </span>
              <span>{activeBucket.count} trip</span>
              <span>WH: {formatNumberId(activeBucket.wh, 1)}j</span>
              <span>DH: {formatNumberId(activeBucket.dh, 1)}j</span>
              <span>Tunggu: {formatNumberId(activeBucket.wait, 1)}j</span>
            </div>
          )}
        </div>

        {/* Chart Area */}
        {chartBuckets.length === 0 ? (
          <div className="py-12 text-center text-sm text-slate-500">
            Tidak ada data perjalanan yang sesuai dengan filter aktif.
          </div>
        ) : (
          <div className="mt-4 w-full overflow-x-auto">
            <div className="min-w-[540px]">
              <svg
                viewBox={`0 0 ${svgW} ${svgH}`}
                className="w-full h-auto select-none"
                role="img"
                aria-label="Grafik batang perbandingan WH, Aktual Total DH, dan Waktu Tunggu"
              >
                {/* Horizontal gridlines */}
                {Array.from({ length: yTicks + 1 }).map((_, idx) => {
                  const val = (maxChartValue / yTicks) * idx;
                  const y = padT + plotH - (val / maxChartValue) * plotH;
                  return (
                    <g key={idx}>
                      <line
                        x1={padL}
                        x2={svgW - padR}
                        y1={y}
                        y2={y}
                        stroke="#E2E8F0"
                        strokeDasharray={idx === 0 ? undefined : '3 3'}
                        strokeWidth={1}
                      />
                      <text
                        x={padL - 8}
                        y={y + 4}
                        textAnchor="end"
                        className="fill-slate-400 text-[11px] font-mono"
                      >
                        {val % 1 === 0 ? val : val.toFixed(1)}j
                      </text>
                    </g>
                  );
                })}

                {/* Grouped Bars */}
                {chartBuckets.map((b, i) => {
                  const groupW = plotW / chartBuckets.length;
                  const centerX = padL + groupW * i + groupW / 2;
                  const barW = Math.min(18, Math.max(8, (groupW * 0.68) / 3));
                  const gap = 3;
                  const totalGroupBarW = barW * 3 + gap * 2;
                  const startX = centerX - totalGroupBarW / 2;

                  const whH = (b.wh / maxChartValue) * plotH;
                  const dhH = (b.dh / maxChartValue) * plotH;
                  const waitH = (b.wait / maxChartValue) * plotH;

                  const isHovered = hoveredKey === b.key;

                  return (
                    <g
                      key={b.key}
                      onMouseEnter={() => setHoveredKey(b.key)}
                      onClick={() => setHoveredKey(b.key)}
                      className="cursor-pointer"
                    >
                      <rect
                        x={padL + groupW * i}
                        y={padT}
                        width={groupW}
                        height={plotH}
                        fill={isHovered ? '#F1F5F9' : 'transparent'}
                        rx={4}
                      />

                      <rect
                        x={startX}
                        y={padT + plotH - whH}
                        width={barW}
                        height={Math.max(2, whH)}
                        rx={2}
                        className="fill-[#0082B8] transition-opacity"
                        opacity={hoveredKey && !isHovered ? 0.65 : 1}
                      />

                      <rect
                        x={startX + barW + gap}
                        y={padT + plotH - dhH}
                        width={barW}
                        height={Math.max(2, dhH)}
                        rx={2}
                        className="fill-[#65A30D] transition-opacity"
                        opacity={hoveredKey && !isHovered ? 0.65 : 1}
                      />

                      <rect
                        x={startX + (barW + gap) * 2}
                        y={padT + plotH - waitH}
                        width={barW}
                        height={Math.max(2, waitH)}
                        rx={2}
                        className="fill-amber-500 transition-opacity"
                        opacity={hoveredKey && !isHovered ? 0.65 : 1}
                      />

                      <text
                        x={centerX}
                        y={svgH - 16}
                        textAnchor="middle"
                        className={`text-[11px] font-medium ${
                          isHovered ? 'fill-slate-900 font-semibold' : 'fill-slate-500'
                        }`}
                      >
                        {b.shortLabel.length > 12 ? `${b.shortLabel.slice(0, 11)}…` : b.shortLabel}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>
        )}
      </div>

      {/* 3 Executive Highlight Cards (Quick Drilldown without Long Tables) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Highlight 1: Pengemudi Perlu Istirahat */}
        <div className="bg-white/95 backdrop-blur-xs border border-[#C6DFED] rounded-xl p-4 sm:p-5 flex flex-col justify-between shadow-2xs">
          <div>
            <p className="text-xs font-medium text-slate-500">Pengemudi Perlu Istirahat</p>
            <div className="mt-2 flex items-baseline gap-2.5">
              <span
                className={`font-mono tabular-nums text-2xl font-bold ${
                  aggregates.fatigueCounts.risiko > 0
                    ? 'text-red-700'
                    : aggregates.fatigueCounts.waspada > 0
                      ? 'text-amber-700'
                      : 'text-emerald-700'
                }`}
              >
                {needRestCount}
              </span>
              <span className="text-xs text-slate-500 font-mono tabular-nums">
                dari {aggregates.tripCount} trip
              </span>
            </div>
            <p className="mt-1.5 text-xs text-slate-600 tabular-nums">
              Risiko &lt;6j:{' '}
              <strong className="font-mono text-red-700">{aggregates.fatigueCounts.risiko}</strong>{' '}
              · Waspada 6–8j:{' '}
              <strong className="font-mono text-amber-700">
                {aggregates.fatigueCounts.waspada}
              </strong>{' '}
              · Aman ≥8j:{' '}
              <strong className="font-mono text-emerald-700">{aggregates.fatigueCounts.aman}</strong>
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => onSelectTab('keselamatan')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0082B8] hover:text-[#063B57] cursor-pointer whitespace-nowrap"
            >
              <span>Buka Kontrol Keselamatan</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Highlight 2: Segmen Paling Macet */}
        <div className="bg-white/95 backdrop-blur-xs border border-[#C6DFED] rounded-xl p-4 sm:p-5 flex flex-col justify-between shadow-2xs">
          <div>
            <p className="text-xs font-medium text-slate-500">Segmen Paling Macet</p>
            <div className="mt-2 flex items-baseline justify-between gap-2">
              <span className="font-display text-lg font-bold text-slate-900 truncate">
                {aggregates.primaryBottleneck
                  ? aggregates.primaryBottleneck.shortLabel
                  : 'Belum ada data'}
              </span>
              {aggregates.primaryBottleneck && (
                <span className="font-mono tabular-nums text-sm font-bold text-amber-700 shrink-0">
                  {formatMinutesToDuration(aggregates.primaryBottleneck.avgMinutes)}
                </span>
              )}
            </div>
            <p className="mt-1.5 text-xs text-slate-600 tabular-nums">
              {aggregates.primaryBottleneck ? (
                <>
                  Puncak terlama{' '}
                  <strong className="font-mono text-slate-900">
                    {formatMinutesToDuration(aggregates.primaryBottleneck.maxMinutes)}
                  </strong>{' '}
                  · Proporsi{' '}
                  <strong className="font-mono text-slate-900">
                    {aggregates.primaryBottleneck.sharePercent.toFixed(0)}%
                  </strong>{' '}
                  total rute
                </>
              ) : (
                'Pilih filter dengan data perjalanan untuk melihat analisis bottleneck'
              )}
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => onSelectTab('audit-rute')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0082B8] hover:text-[#063B57] cursor-pointer whitespace-nowrap"
            >
              <span>Buka Audit Rute &amp; KM</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Highlight 3: Tingkat Kepatuhan KPI */}
        <div className="bg-white/95 backdrop-blur-xs border border-[#C6DFED] rounded-xl p-4 sm:p-5 flex flex-col justify-between shadow-2xs">
          <div>
            <p className="text-xs font-medium text-slate-500">Tingkat Kepatuhan KPI</p>
            <div className="mt-2 flex items-baseline gap-2.5">
              <span className="font-mono tabular-nums text-2xl font-bold text-emerald-700">
                {kpiAchievedCount}/{aggregates.kpiTargets.length}
              </span>
              <span className="font-mono tabular-nums text-xs font-semibold text-slate-600">
                ({kpiCompliancePct}% tercapai)
              </span>
            </div>
            <p className="mt-1.5 text-xs text-slate-600 tabular-nums">
              Accident &amp; Fatality <strong className="font-mono text-slate-900">0</strong> ·
              Fatigue &amp; Journey Plan <strong className="font-mono text-slate-900">100%</strong>
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => onSelectTab('kpi-target')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0082B8] hover:text-[#063B57] cursor-pointer whitespace-nowrap"
            >
              <span>Lihat Kartu Skor KPI</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
