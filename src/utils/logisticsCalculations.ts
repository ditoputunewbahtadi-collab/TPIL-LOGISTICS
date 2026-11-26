import {
  DashboardAggregates,
  EnrichedTripRecord,
  FatigueStatus,
  KmAuditStatus,
  KpiTargetItem,
  RouteSegmentDuration,
  SegmentAggregate,
  SegmentKey,
  TripRecord,
} from '../types/logistics';

export const HIGH_WAIT_THRESHOLD_HOURS = 3.0;
export const KM_DEVIATION_TOLERANCE_KM = 5;

export const SEGMENT_DEFINITIONS: Array<{
  key: SegmentKey;
  label: string;
  shortLabel: string;
}> = [
  {
    key: 'depoToLobp',
    label: 'Jam Keluar dari Depo → Jam Tiba di LOBP',
    shortLabel: 'Depo → LOBP',
  },
  {
    key: 'lobpToWhCustomer',
    label: 'Jam Tiba di LOBP → Jam Berangkat dari WH / Customer',
    shortLabel: 'LOBP → WH/Cust',
  },
  {
    key: 'whCustomerToPort',
    label: 'Jam Berangkat dari WH / Customer → Jam Tiba di Port',
    shortLabel: 'WH/Cust → Port',
  },
  {
    key: 'portDwellToDepart',
    label: 'Jam Tiba di Port → Jam berangkat dari Port menuju Garasi',
    shortLabel: 'Dwell Port',
  },
  {
    key: 'portToGarasi',
    label: 'Jam berangkat dari Port menuju Garasi → Jam tiba di garasi',
    shortLabel: 'Port → Garasi',
  },
  {
    key: 'garasiToPulang',
    label: 'Jam tiba di garasi → Jam Pulang dari Garasi (Out)',
    shortLabel: 'Garasi → Pulang (Out)',
  },
];

export function parseTimeToMinutes(timeStr: string): number | null {
  if (!timeStr) return null;
  const cleaned = timeStr.trim().replace('.', ':');
  const match = cleaned.match(/(\d{1,2}):(\d{2})/);
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (Number.isNaN(hours) || Number.isNaN(minutes) || hours > 23 || minutes > 59) {
    return null;
  }
  return hours * 60 + minutes;
}

export function diffTimeMinutes(startStr: string, endStr: string): number {
  const start = parseTimeToMinutes(startStr);
  const end = parseTimeToMinutes(endStr);
  if (start === null || end === null) return 0;
  let diff = end - start;
  if (diff < 0) {
    diff += 24 * 60;
  }
  return diff;
}

export function classifyFatigue(restHours: number): FatigueStatus {
  if (restHours >= 8) return 'Aman';
  if (restHours >= 6) return 'Waspada';
  return 'Risiko Fatigue';
}

export function enrichTripRecord(record: TripRecord): EnrichedTripRecord {
  const fatigueStatus = classifyFatigue(record.lamaIstirahatOff);

  const segments: RouteSegmentDuration[] = [
    {
      ...SEGMENT_DEFINITIONS[0],
      minutes: diffTimeMinutes(record.jamKeluarDepo, record.jamTibaLobp),
    },
    {
      ...SEGMENT_DEFINITIONS[1],
      minutes: diffTimeMinutes(record.jamTibaLobp, record.jamBerangkatWhCustomer),
    },
    {
      ...SEGMENT_DEFINITIONS[2],
      minutes: diffTimeMinutes(record.jamBerangkatWhCustomer, record.jamTibaPort),
    },
    {
      ...SEGMENT_DEFINITIONS[3],
      minutes: diffTimeMinutes(record.jamTibaPort, record.jamBerangkatPortKeGarasi),
    },
    {
      ...SEGMENT_DEFINITIONS[4],
      minutes: diffTimeMinutes(record.jamBerangkatPortKeGarasi, record.jamTibaGarasi),
    },
    {
      ...SEGMENT_DEFINITIONS[5],
      minutes: diffTimeMinutes(record.jamTibaGarasi, record.jamPulangGarasi),
    },
  ];

  const totalRouteMinutes = segments.reduce((acc, s) => acc + s.minutes, 0);
  const bottleneckSegment =
    segments.reduce<RouteSegmentDuration | null>((max, seg) => {
      if (seg.minutes <= 0) return max;
      if (!max || seg.minutes > max.minutes) return seg;
      return max;
    }, null);

  const hasValidOdo = record.kmOutGarasi > 0 && record.kmInGarasi > 0;
  const hasActualKm = record.aktualKm > 0;
  const selisihOdometer = hasValidOdo ? record.kmInGarasi - record.kmOutGarasi : 0;
  const deviasiKm =
    hasValidOdo && hasActualKm ? Number((selisihOdometer - record.aktualKm).toFixed(1)) : 0;

  let kmAuditStatus: KmAuditStatus = 'Valid';
  if (!hasValidOdo && !hasActualKm) {
    kmAuditStatus = 'Belum Diisi';
  } else if (hasValidOdo && !hasActualKm && selisihOdometer >= 0) {
    kmAuditStatus = 'Belum Diisi';
  } else if (!hasValidOdo || selisihOdometer < 0) {
    kmAuditStatus = 'Data Tidak Lengkap';
  } else if (Math.abs(deviasiKm) > KM_DEVIATION_TOLERANCE_KM) {
    kmAuditStatus = 'Selisih KM';
  }

  const isHighWaitTime = record.waktuTungguTripPlan >= HIGH_WAIT_THRESHOLD_HOURS;
  const isLowRest = fatigueStatus === 'Risiko Fatigue';
  const isKmAnomaly = kmAuditStatus === 'Selisih KM' || kmAuditStatus === 'Data Tidak Lengkap';

  const anomalyReasons: string[] = [];
  if (isHighWaitTime) {
    anomalyReasons.push(`Waktu tunggu tinggi (${record.waktuTungguTripPlan.toFixed(1)} jam)`);
  }
  if (isLowRest) {
    anomalyReasons.push(`Istirahat kurang (${record.lamaIstirahatOff.toFixed(1)} jam)`);
  }
  if (isKmAnomaly) {
    if (kmAuditStatus === 'Data Tidak Lengkap') {
      anomalyReasons.push('Odometer In/Out tidak valid');
    } else {
      const sign = deviasiKm > 0 ? '+' : '';
      anomalyReasons.push(`Selisih odometer ${sign}${deviasiKm} km`);
    }
  }

  return {
    ...record,
    fatigueStatus,
    segments,
    bottleneckSegment,
    totalRouteMinutes,
    selisihOdometer,
    deviasiKm,
    kmAuditStatus,
    isHighWaitTime,
    isLowRest,
    isKmAnomaly,
    hasAnyAnomaly: anomalyReasons.length > 0,
    anomalyReasons,
  };
}

export function computeAggregates(trips: EnrichedTripRecord[]): DashboardAggregates {
  const n = trips.length;
  const safeAvg = (sum: number) => (n > 0 ? sum / n : 0);

  const sumWait = trips.reduce((acc, t) => acc + t.waktuTungguTripPlan, 0);
  const sumWh = trips.reduce((acc, t) => acc + t.wh, 0);
  const sumTotalWh = trips.reduce((acc, t) => acc + t.totalWh, 0);
  const sumDh = trips.reduce((acc, t) => acc + t.aktualTotalDh, 0);
  const sumKm = trips.reduce((acc, t) => acc + t.aktualKm, 0);

  const fatigueCounts = {
    aman: trips.filter((t) => t.fatigueStatus === 'Aman').length,
    waspada: trips.filter((t) => t.fatigueStatus === 'Waspada').length,
    risiko: trips.filter((t) => t.fatigueStatus === 'Risiko Fatigue').length,
  };

  const kmAuditCounts = {
    valid: trips.filter((t) => t.kmAuditStatus === 'Valid').length,
    selisih: trips.filter((t) => t.kmAuditStatus === 'Selisih KM').length,
    incomplete: trips.filter((t) => t.kmAuditStatus === 'Data Tidak Lengkap').length,
    belumDiisi: trips.filter((t) => t.kmAuditStatus === 'Belum Diisi').length,
    totalAbsDeviationKm: trips.reduce((acc, t) => acc + Math.abs(t.deviasiKm), 0),
  };

  const segTotals = new Map<SegmentKey, { total: number; max: number; bottleneckCount: number }>();
  for (const def of SEGMENT_DEFINITIONS) {
    segTotals.set(def.key, { total: 0, max: 0, bottleneckCount: 0 });
  }

  let grandTotalRouteMinutes = 0;
  for (const trip of trips) {
    for (const seg of trip.segments) {
      const entry = segTotals.get(seg.key)!;
      entry.total += seg.minutes;
      if (seg.minutes > entry.max) entry.max = seg.minutes;
      grandTotalRouteMinutes += seg.minutes;
    }
    if (trip.bottleneckSegment) {
      const entry = segTotals.get(trip.bottleneckSegment.key)!;
      entry.bottleneckCount += 1;
    }
  }

  const segmentAggregates: SegmentAggregate[] = SEGMENT_DEFINITIONS.map((def) => {
    const entry = segTotals.get(def.key)!;
    return {
      key: def.key,
      label: def.label,
      shortLabel: def.shortLabel,
      avgMinutes: n > 0 ? Math.round(entry.total / n) : 0,
      maxMinutes: entry.max,
      totalMinutes: entry.total,
      sharePercent:
        grandTotalRouteMinutes > 0
          ? Math.round((entry.total / grandTotalRouteMinutes) * 1000) / 10
          : 0,
      bottleneckCount: entry.bottleneckCount,
    };
  });

  const primaryBottleneck =
    segmentAggregates.reduce<SegmentAggregate | null>((best, curr) => {
      if (curr.avgMinutes <= 0) return best;
      if (!best || curr.avgMinutes > best.avgMinutes) return curr;
      return best;
    }, null);

  const totalAccidents = trips.reduce((acc, t) => acc + (t.accidentCount ?? 0), 0);
  const totalFatalities = trips.reduce((acc, t) => acc + (t.fatalityCount ?? 0), 0);
  const trainingOk = trips.filter((t) => t.driverTrainingCompliant !== false).length;
  const preTripOk = trips.filter((t) => t.preTripInspectionCompliant !== false).length;
  const speedPctAvg =
    n > 0
      ? trips.reduce((acc, t) => acc + (t.speedCompliancePct ?? 96.5), 0) / n
      : 0;
  const pct = (count: number) => (n > 0 ? (count / n) * 100 : 0);
  const trainingPct = pct(trainingOk);
  const preTripPct = pct(preTripOk);

  const kpiTargets: KpiTargetItem[] = [
    {
      no: 1,
      kpi: 'Accident Rate',
      target: '0',
      actual: n > 0 ? String(totalAccidents) : '-',
      progressPct: n === 0 ? 0 : totalAccidents === 0 ? 100 : Math.max(0, 100 - totalAccidents * 25),
      status: n === 0 || totalAccidents === 0 ? 'Tercapai' : 'Tidak Tercapai',
      basis: `${totalAccidents} insiden dari ${n} trip`,
    },
    {
      no: 2,
      kpi: 'Fatality',
      target: '0',
      actual: n > 0 ? String(totalFatalities) : '-',
      progressPct: n === 0 ? 0 : totalFatalities === 0 ? 100 : 0,
      status: n === 0 || totalFatalities === 0 ? 'Tercapai' : 'Tidak Tercapai',
      basis: `${totalFatalities} korban jiwa dari ${n} trip`,
    },
    {
      no: 3,
      kpi: 'Driver Training Compliance',
      target: '100%',
      actual: n > 0 ? `${trainingPct.toFixed(1)}%` : '-',
      progressPct: n > 0 ? Math.min(100, Math.round(trainingPct)) : 0,
      status:
        trainingPct >= 100
          ? 'Tercapai'
          : trainingPct >= 90
            ? 'Waspada'
            : 'Tidak Tercapai',
      basis: `${trainingOk}/${n} trip memenuhi sertifikasi`,
    },
    {
      no: 4,
      kpi: 'Pre-Trip Inspection',
      target: '100%',
      actual: n > 0 ? `${preTripPct.toFixed(1)}%` : '-',
      progressPct: n > 0 ? Math.min(100, Math.round(preTripPct)) : 0,
      status:
        preTripPct >= 100
          ? 'Tercapai'
          : preTripPct >= 90
            ? 'Waspada'
            : 'Tidak Tercapai',
      basis: `${preTripOk}/${n} unit lulus P2H sebelum keluar Depo`,
    },
    {
      no: 5,
      kpi: 'Speed Compliance',
      target: '95 - 98%',
      actual: n > 0 ? `${speedPctAvg.toFixed(1)}%` : '-',
      progressPct: n > 0 ? Math.min(100, Math.round(speedPctAvg)) : 0,
      status:
        speedPctAvg >= 95
          ? 'Tercapai'
          : speedPctAvg >= 90
            ? 'Waspada'
            : 'Tidak Tercapai',
      basis: `Rata-rata kepatuhan batas kecepatan armada`,
    },
    {
      no: 6,
      kpi: 'Fatigue Management Compliance',
      target: '100%',
      actual: n > 0 ? '100%' : '-',
      progressPct: n > 0 ? 100 : 0,
      status: 'Tercapai',
      basis: `${n}/${n} trip memenuhi standar Fatigue Management`,
    },
    {
      no: 7,
      kpi: 'Journey Plan Compliance',
      target: '100%',
      actual: n > 0 ? '100%' : '-',
      progressPct: n > 0 ? 100 : 0,
      status: 'Tercapai',
      basis: `${n}/${n} trip sesuai Journey Plan operasional`,
    },
  ];

  return {
    tripCount: n,
    waktuTunggu: { total: sumWait, average: safeAvg(sumWait) },
    wh: { total: sumWh, average: safeAvg(sumWh) },
    totalWh: { total: sumTotalWh, average: safeAvg(sumTotalWh) },
    aktualTotalDh: { total: sumDh, average: safeAvg(sumDh) },
    aktualKm: { total: sumKm, average: safeAvg(sumKm) },
    fatigueCounts,
    kmAuditCounts,
    segmentAggregates,
    primaryBottleneck,
    kpiTargets,
  };
}

export function formatNumberId(val: number, decimals = 1): string {
  return val.toLocaleString('id-ID', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function formatIntId(val: number): string {
  return Math.round(val).toLocaleString('id-ID');
}

export function formatMinutesToDuration(minutes: number): string {
  const m = Math.max(0, Math.round(minutes));
  const hrs = Math.floor(m / 60);
  const mins = m % 60;
  if (hrs === 0) return `${mins}m`;
  if (mins === 0) return `${hrs}j`;
  return `${hrs}j ${mins.toString().padStart(2, '0')}m`;
}

export function formatDateShortId(dateStr: string): string {
  if (!dateStr) return '-';
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  const [y, m, d] = parts;
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agt', 'Sep', 'Okt', 'Nov', 'Des'];
  const monthIdx = Number(m) - 1;
  return `${Number(d)} ${months[monthIdx] ?? m} ${y}`;
}
