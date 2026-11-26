export type FatigueStatus = 'Aman' | 'Waspada' | 'Risiko Fatigue';

export type KmAuditStatus = 'Valid' | 'Selisih KM' | 'Belum Diisi' | 'Data Tidak Lengkap';

export type SegmentKey =
  | 'depoToLobp'
  | 'lobpToWhCustomer'
  | 'whCustomerToPort'
  | 'portDwellToDepart'
  | 'portToGarasi'
  | 'garasiToPulang';

export interface RouteSegmentDuration {
  key: SegmentKey;
  label: string;
  shortLabel: string;
  minutes: number;
}

export interface TripRecord {
  id: string;
  area: string;
  bulan: string;
  tanggal: string; // YYYY-MM-DD
  namaDriver: string;
  noPol: string;
  // 5 Metrik Utama
  waktuTungguTripPlan: number; // jam
  wh: number; // jam
  totalWh: number; // jam
  aktualTotalDh: number; // jam
  aktualKm: number; // km
  // Kontrol Keselamatan / Fatigue Driver
  lamaIstirahatOff: number; // jam
  jamKembaliBekerja: string; // HH:MM or YYYY-MM-DD HH:MM
  // 7 Titik Kritis Rute
  jamKeluarDepo: string; // HH:MM
  jamTibaLobp: string; // HH:MM
  jamBerangkatWhCustomer: string; // HH:MM
  jamTibaPort: string; // HH:MM
  jamBerangkatPortKeGarasi: string; // HH:MM
  jamTibaGarasi: string; // HH:MM
  jamPulangGarasi: string; // HH:MM
  // Validasi KM Garasi
  kmOutGarasi: number;
  kmInGarasi: number;
  // Safety & Compliance KPI fields (opsional dari Excel, default dihitung otomatis)
  accidentCount?: number;
  fatalityCount?: number;
  driverTrainingCompliant?: boolean;
  preTripInspectionCompliant?: boolean;
  speedCompliancePct?: number;
  journeyPlanCompliant?: boolean;
}

export interface EnrichedTripRecord extends TripRecord {
  fatigueStatus: FatigueStatus;
  segments: RouteSegmentDuration[];
  bottleneckSegment: RouteSegmentDuration | null;
  totalRouteMinutes: number;
  selisihOdometer: number; // kmInGarasi - kmOutGarasi
  deviasiKm: number; // selisihOdometer - aktualKm
  kmAuditStatus: KmAuditStatus;
  isHighWaitTime: boolean;
  isLowRest: boolean;
  isKmAnomaly: boolean;
  hasAnyAnomaly: boolean;
  anomalyReasons: string[];
}

export type AnomalyFilterMode = 'all' | 'anomaly' | 'high_wait' | 'fatigue' | 'km_diff';

export interface FilterState {
  area: string;
  bulan: string;
  tanggal: string;
  namaDriver: string;
  noPol: string;
  search: string;
  anomalyFilter: AnomalyFilterMode;
}

export interface MetricSummary {
  total: number;
  average: number;
}

export interface SegmentAggregate {
  key: SegmentKey;
  label: string;
  shortLabel: string;
  avgMinutes: number;
  maxMinutes: number;
  totalMinutes: number;
  sharePercent: number;
  bottleneckCount: number;
}

export type TabKey = 'ringkasan' | 'kpi-target' | 'keselamatan' | 'audit-rute' | 'riwayat';

export type KpiTargetStatus = 'Tercapai' | 'Waspada' | 'Tidak Tercapai';

export interface KpiTargetItem {
  no: number;
  kpi: string;
  target: string;
  actual: string;
  progressPct: number;
  status: KpiTargetStatus;
  basis: string;
}

export interface DashboardAggregates {
  tripCount: number;
  waktuTunggu: MetricSummary;
  wh: MetricSummary;
  totalWh: MetricSummary;
  aktualTotalDh: MetricSummary;
  aktualKm: MetricSummary;
  fatigueCounts: {
    aman: number;
    waspada: number;
    risiko: number;
  };
  kmAuditCounts: {
    valid: number;
    selisih: number;
    incomplete: number;
    belumDiisi: number;
    totalAbsDeviationKm: number;
  };
  segmentAggregates: SegmentAggregate[];
  primaryBottleneck: SegmentAggregate | null;
  kpiTargets: KpiTargetItem[];
}
