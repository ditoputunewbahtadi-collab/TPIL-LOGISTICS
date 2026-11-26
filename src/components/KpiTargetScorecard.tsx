import { AlertTriangle, CheckCircle2, XCircle } from 'lucide-react';
import { KpiTargetItem, KpiTargetStatus } from '../types/logistics';

interface KpiTargetScorecardProps {
  items: KpiTargetItem[];
  tripCount: number;
}

export function KpiTargetScorecard({ items, tripCount }: KpiTargetScorecardProps) {
  const achievedCount = items.filter((i) => i.status === 'Tercapai').length;
  const overallPct = items.length > 0 ? Math.round((achievedCount / items.length) * 100) : 0;

  const renderStatus = (status: KpiTargetStatus) => {
    if (status === 'Tercapai') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 whitespace-nowrap">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" aria-hidden="true" />
          <span>Tercapai</span>
        </span>
      );
    }
    if (status === 'Waspada') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200 whitespace-nowrap">
          <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" aria-hidden="true" />
          <span>Waspada</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-semibold bg-red-50 text-red-800 border border-red-200 whitespace-nowrap">
        <XCircle className="w-3.5 h-3.5 text-red-600 shrink-0" aria-hidden="true" />
        <span>Tidak Tercapai</span>
      </span>
    );
  };

  return (
    <section
      id="kpi-target"
      aria-label="Kartu Skor Manajemen KPI Target"
      className="bg-white/95 backdrop-blur-xs border border-[#C6DFED] rounded-xl overflow-hidden shadow-2xs"
    >
      {/* Header & Corporate Scorecard Summary */}
      <div className="px-4 sm:px-6 py-4 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h2 className="font-display text-base sm:text-lg font-bold text-slate-900">
            KPI Target · Kartu Skor Manajemen
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Evaluasi pencapaian standar keselamatan &amp; kepatuhan operasional armada pada{' '}
            <span className="font-mono tabular-nums font-semibold text-slate-700">{tripCount}</span>{' '}
            trip terfilter
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-5 text-xs">
          <div>
            <span className="block text-slate-500">Pencapaian Target</span>
            <span className="font-mono tabular-nums text-base font-bold text-emerald-700">
              {achievedCount}/{items.length} KPI ({overallPct}%)
            </span>
          </div>
          <div className="h-8 w-px bg-slate-200 hidden sm:block" aria-hidden="true" />
          <div>
            <span className="block text-slate-500">Zero Accident &amp; Fatality</span>
            <span className="font-mono tabular-nums text-base font-bold text-slate-900">
              {items[0]?.actual ?? '0'} / {items[1]?.actual ?? '0'}
            </span>
          </div>
        </div>
      </div>

      {/* Corporate Scorecard Matrix */}
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead className="bg-[#EFF7FB] border-b border-[#C6DFED]">
            <tr>
              <th
                scope="col"
                className="px-4 py-3 text-xs font-semibold text-slate-600 w-12 text-center"
              >
                No
              </th>
              <th scope="col" className="px-4 py-3 text-xs font-semibold text-slate-600">
                Indikator KPI
              </th>
              <th
                scope="col"
                className="px-4 py-3 text-xs font-semibold text-slate-600 text-right whitespace-nowrap"
              >
                Target
              </th>
              <th
                scope="col"
                className="px-4 py-3 text-xs font-semibold text-slate-600 text-right whitespace-nowrap"
              >
                Aktual
              </th>
              <th
                scope="col"
                className="px-4 py-3 text-xs font-semibold text-slate-600 min-w-[170px] whitespace-nowrap"
              >
                Bar Progres / Pencapaian
              </th>
              <th
                scope="col"
                className="px-4 py-3 text-xs font-semibold text-slate-600 whitespace-nowrap"
              >
                Status
              </th>
              <th
                scope="col"
                className="hidden lg:table-cell px-4 py-3 text-xs font-semibold text-slate-600"
              >
                Dasar Perhitungan
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm">
            {items.map((row) => {
              const barColor =
                row.status === 'Tercapai'
                  ? 'bg-[#65A30D]'
                  : row.status === 'Waspada'
                    ? 'bg-amber-500'
                    : 'bg-red-600';

              return (
                <tr key={row.no} className="hover:bg-slate-50/80 transition-colors">
                  <td className="px-4 py-3.5 text-center font-mono tabular-nums text-xs font-semibold text-slate-500">
                    {row.no}
                  </td>
                  <td className="px-4 py-3.5 font-semibold text-slate-900 text-xs sm:text-sm">
                    {row.kpi}
                    <span className="block lg:hidden mt-0.5 font-normal text-[11px] text-slate-500">
                      {row.basis}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-right font-mono tabular-nums text-xs sm:text-sm font-bold text-slate-900 whitespace-nowrap">
                    {row.target}
                  </td>
                  <td className="px-4 py-3.5 text-right font-mono tabular-nums text-xs sm:text-sm font-bold text-[#0082B8] whitespace-nowrap">
                    {row.actual}
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-2.5">
                      <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden min-w-[90px]">
                        <div
                          className={`h-full rounded-full transition-all ${barColor}`}
                          style={{ width: `${row.progressPct}%` }}
                        />
                      </div>
                      <span className="font-mono tabular-nums text-xs font-semibold text-slate-700 w-10 text-right">
                        {row.progressPct}%
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap">{renderStatus(row.status)}</td>
                  <td className="hidden lg:table-cell px-4 py-3.5 text-xs text-slate-500">
                    {row.basis}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
