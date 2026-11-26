import * as XLSX from 'xlsx';
import { EnrichedTripRecord, TripRecord } from '../types/logistics';

const HEADER_ALIASES: Record<keyof Omit<TripRecord, 'id'>, string[]> = {
  area: ['area', 'wilayah', 'region', 'depo'],
  bulan: ['bulan', 'month', 'periode'],
  tanggal: ['tanggal', 'tgl', 'date', 'hari'],
  namaDriver: ['nama driver', 'driver', 'nama pengemudi', 'pengemudi', 'supir'],
  noPol: ['no pol', 'nopol', 'no. pol', 'nomor polisi', 'plat', 'plat nomor', 'armada', 'unit'],
  waktuTungguTripPlan: [
    'total waktu tunggu (sesuai trip plan)',
    'total waktu tunggu',
    'waktu tunggu trip plan',
    'waktu tunggu',
    'waiting time',
  ],
  wh: ['wh', 'working hours', 'wh (working hours)', 'jam kerja'],
  totalWh: ['total wh', 'total working hours'],
  aktualTotalDh: ['aktual total dh', 'total dh', 'actual dh', 'dh', 'driving hours'],
  aktualKm: ['aktual km', 'aktual km yang ditempuh', 'km ditempuh', 'actual km', 'jarak km'],
  lamaIstirahatOff: [
    'lama waktu isitrahat (off) sebelum bekerja',
    'lama waktu istirahat (off) sebelum bekerja',
    'lama waktu istirahat',
    'waktu istirahat',
    'istirahat off',
    'off',
    'rest hours',
  ],
  jamKembaliBekerja: [
    'jam dapat kembali bekerja selanjutnya',
    'jam kembali bekerja',
    'kembali bekerja',
    'next ready',
  ],
  jamKeluarDepo: ['jam keluar dari depo', 'keluar depo', 'out depo'],
  jamTibaLobp: ['jamtiba di lobp', 'jam tiba di lobp', 'tiba lobp', 'in lobp'],
  jamBerangkatWhCustomer: [
    'jam berangkat dari wh / customer',
    'jam berangkat dari wh/customer',
    'berangkat wh / customer',
    'berangkat wh',
    'out wh',
  ],
  jamTibaPort: [
    'jam tiba di port (jika pengiriman ke port)',
    'jam tiba di port',
    'tiba port',
    'in port',
  ],
  jamBerangkatPortKeGarasi: [
    'jam berangkat dari port menuju garasi',
    'berangkat port ke garasi',
    'out port',
  ],
  jamTibaGarasi: ['jam tiba di garasi', 'tiba garasi', 'in garasi'],
  jamPulangGarasi: [
    'jam pulang dari garasi (out)',
    'jam pulang dari garasi',
    'pulang garasi',
    'jam pulang',
  ],
  kmOutGarasi: [
    'km truk keluar dari garasi (out)',
    'km keluar garasi',
    'km out garasi',
    'km out',
  ],
  kmInGarasi: [
    'km (in) truk masuk garasi setelah pengiriman',
    'km masuk garasi',
    'km in garasi',
    'km in',
  ],
  accidentCount: ['accident rate', 'accident', 'kecelakaan', 'jumlah kecelakaan'],
  fatalityCount: ['fatality', 'korban jiwa', 'fatalitas'],
  driverTrainingCompliant: [
    'driver training compliance',
    'driver training',
    'training compliance',
  ],
  preTripInspectionCompliant: [
    'pre-trip inspection',
    'pre trip inspection',
    'p2h',
    'inspeksi pra-jalan',
  ],
  speedCompliancePct: ['speed compliance', 'kepatuhan kecepatan'],
  journeyPlanCompliant: ['journey plan compliance', 'journey plan', 'kepatuhan trip plan'],
};

function parseBooleanCompliant(val: unknown): boolean {
  if (typeof val === 'boolean') return val;
  if (typeof val === 'number') return val > 0;
  const str = String(val ?? '').trim().toLowerCase();
  if (!str) return true;
  if (['0', 'no', 'tidak', 'false', 'gagal', 'tidak lulus', 'non-compliant'].includes(str)) {
    return false;
  }
  return true;
}

function normalizeHeader(str: string): string {
  return str
    .toLowerCase()
    .replace(/[\r\n]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function findColumnKey(
  rawHeaders: string[],
  field: keyof Omit<TripRecord, 'id'>
): string | null {
  const aliases = HEADER_ALIASES[field];
  // Exact normalized match first
  for (const h of rawHeaders) {
    const norm = normalizeHeader(h);
    if (aliases.includes(norm)) return h;
  }
  // Substring fallback
  for (const h of rawHeaders) {
    const norm = normalizeHeader(h);
    if (aliases.some((alias) => norm.includes(alias) || alias.includes(norm))) {
      return h;
    }
  }
  return null;
}

function parseNumeric(val: unknown): number {
  if (typeof val === 'number' && !Number.isNaN(val)) return val;
  if (typeof val === 'string') {
    const raw = val.trim();
    if (!raw || /^#+$/.test(raw)) return 0;
    const cleaned = raw
      .replace(/jam|km|hrs|hr/gi, '')
      .replace(/\s+/g, '')
      .replace(',', '.')
      .trim();
    const parsed = Number(cleaned);
    return Number.isNaN(parsed) ? 0 : parsed;
  }
  return 0;
}

function parseDurationHours(val: unknown): number {
  if (typeof val === 'number' && !Number.isNaN(val)) {
    // Excel time serial (< 2 days) -> convert days to hours
    if (val > 0 && val < 2) {
      return Number((val * 24).toFixed(2));
    }
    return Number(val.toFixed(2));
  }
  if (val instanceof Date && !Number.isNaN(val.getTime())) {
    return Number((val.getHours() + val.getMinutes() / 60).toFixed(2));
  }
  const str = String(val ?? '').trim();
  if (!str || /^#+$/.test(str)) return 0;
  // Match H.MM.SS or H:MM:SS or H.MM
  const hms = str.match(/^(\d{1,2})[.:](\d{2})(?:[.:](\d{2}))?$/);
  if (hms) {
    const h = Number(hms[1]);
    const m = Number(hms[2]);
    const s = Number(hms[3] ?? 0);
    return Number((h + m / 60 + s / 3600).toFixed(2));
  }
  return parseNumeric(str);
}

function excelSerialToDateString(serial: number): string {
  const utcDays = Math.floor(serial - 25569);
  const utcValue = utcDays * 86400;
  const dateInfo = new Date(utcValue * 1000);
  const y = dateInfo.getUTCFullYear();
  const m = String(dateInfo.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dateInfo.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

const MONTH_MAP_ID: Record<string, string> = {
  jan: '01',
  feb: '02',
  mar: '03',
  apr: '04',
  mei: '05',
  may: '05',
  jun: '06',
  jul: '07',
  agu: '08',
  agt: '08',
  aug: '08',
  sep: '09',
  sept: '09',
  okt: '10',
  oct: '10',
  nov: '11',
  des: '12',
  dec: '12',
};

function parseDateValue(val: unknown): string {
  if (typeof val === 'number' && val > 30000 && val < 70000) {
    return excelSerialToDateString(val);
  }
  if (val instanceof Date && !Number.isNaN(val.getTime())) {
    const y = val.getFullYear();
    const m = String(val.getMonth() + 1).padStart(2, '0');
    const d = String(val.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  const str = String(val ?? '').trim();
  if (!str || /^#+$/.test(str)) return '';
  // Try YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
  // Try 04-Agu-26 or 08-Sep-2026
  const dMonY = str.match(/^(\d{1,2})[-\s]([A-Za-z]{3,4})[-\s](\d{2,4})$/);
  if (dMonY) {
    const day = dMonY[1].padStart(2, '0');
    const month = MONTH_MAP_ID[dMonY[2].toLowerCase()];
    if (month) {
      const year = dMonY[3].length === 2 ? `20${dMonY[3]}` : dMonY[3];
      return `${year}-${month}-${day}`;
    }
  }
  // Try DD/MM/YYYY or DD-MM-YYYY
  const dmy = str.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})$/);
  if (dmy) {
    const day = dmy[1].padStart(2, '0');
    const month = dmy[2].padStart(2, '0');
    const year = dmy[3].length === 2 ? `20${dmy[3]}` : dmy[3];
    return `${year}-${month}-${day}`;
  }
  return str;
}

function parseTimeValue(val: unknown): string {
  if (typeof val === 'number') {
    const fraction = val >= 1 ? val - Math.floor(val) : val;
    const totalMinutes = Math.round(fraction * 24 * 60) % (24 * 60);
    const hh = String(Math.floor(totalMinutes / 60)).padStart(2, '0');
    const mm = String(totalMinutes % 60).padStart(2, '0');
    return `${hh}:${mm}`;
  }
  if (val instanceof Date && !Number.isNaN(val.getTime())) {
    const hh = String(val.getHours()).padStart(2, '0');
    const mm = String(val.getMinutes()).padStart(2, '0');
    return `${hh}:${mm}`;
  }
  const raw = String(val ?? '').trim();
  if (!raw || /^#+$/.test(raw)) return '-';
  // Handle "8/4/2026 12.40.00" or "12:40"
  const afterSpace = raw.includes(' ') ? raw.split(/\s+/).pop() ?? raw : raw;
  const normalized = afterSpace.replace(/\./g, ':');
  const match = normalized.match(/(\d{1,2}):(\d{2})/);
  if (match) {
    return `${match[1].padStart(2, '0')}:${match[2]}`;
  }
  return raw;
}

const MONTHS_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

function deriveMonthFromDate(dateStr: string): string {
  const parts = dateStr.split('-');
  if (parts.length === 3) {
    const idx = Number(parts[1]) - 1;
    if (idx >= 0 && idx < 12) {
      return `${MONTHS_ID[idx]} ${parts[0]}`;
    }
  }
  return 'Lainnya';
}

export interface ParseResult {
  records: TripRecord[];
  matchedColumns: number;
  totalColumns: number;
  sheetName: string;
}

export async function parseExcelOrCsvFile(file: File): Promise<ParseResult> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array', cellDates: false });
  const sheetName = workbook.SheetNames[0];
  if (!sheetName) {
    throw new Error('File tidak memiliki sheet yang dapat dibaca.');
  }

  const sheet = workbook.Sheets[sheetName];
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
    defval: '',
    raw: true,
  });

  if (rows.length === 0) {
    throw new Error('File kosong atau tidak memiliki baris data.');
  }

  const rawHeaders = Object.keys(rows[0]);
  const fieldKeys = Object.keys(HEADER_ALIASES) as Array<keyof Omit<TripRecord, 'id'>>;
  const columnMap: Partial<Record<keyof Omit<TripRecord, 'id'>, string>> = {};
  let matchedColumns = 0;

  for (const field of fieldKeys) {
    const matched = findColumnKey(rawHeaders, field);
    if (matched) {
      columnMap[field] = matched;
      matchedColumns += 1;
    }
  }

  if (matchedColumns < 3) {
    throw new Error(
      'Format kolom tidak dikenali. Pastikan file menggunakan header standar (Area, Tanggal, Nama Driver, No Pol, WH, Aktual Total DH, Aktual KM, dll.).'
    );
  }

  const records: TripRecord[] = rows
    .filter((row) => {
      const driver = columnMap.namaDriver ? String(row[columnMap.namaDriver] ?? '').trim() : '';
      const nopol = columnMap.noPol ? String(row[columnMap.noPol] ?? '').trim() : '';
      const area = columnMap.area ? String(row[columnMap.area] ?? '').trim() : '';
      return Boolean(driver || nopol || area);
    })
    .map((row, idx) => {
      const getVal = (field: keyof Omit<TripRecord, 'id'>) =>
        columnMap[field] ? row[columnMap[field]!] : '';

      const tanggal = parseDateValue(getVal('tanggal')) || new Date().toISOString().slice(0, 10);
      const rawBulan = String(getVal('bulan') ?? '').trim();
      const rawNoPol = String(getVal('noPol') ?? '').trim().toUpperCase();
      const normalizedNoPol = rawNoPol
        .replace(/^([A-Z]{1,2})\s*(\d{1,4})\s*([A-Z]{1,3})$/, '$1 $2 $3')
        .replace(/\s+/g, ' ')
        .trim();

      return {
        id: `UPL-${String(idx + 1).padStart(3, '0')}`,
        area: String(getVal('area') ?? '').trim() || 'Tidak Diketahui',
        bulan: rawBulan || deriveMonthFromDate(tanggal),
        tanggal,
        namaDriver: String(getVal('namaDriver') ?? '').trim() || `Driver ${idx + 1}`,
        noPol: normalizedNoPol || '-',
        waktuTungguTripPlan: parseDurationHours(getVal('waktuTungguTripPlan')),
        wh: parseDurationHours(getVal('wh')),
        totalWh: parseDurationHours(getVal('totalWh')) || parseDurationHours(getVal('wh')),
        aktualTotalDh: parseDurationHours(getVal('aktualTotalDh')),
        aktualKm: parseNumeric(getVal('aktualKm')),
        lamaIstirahatOff: parseDurationHours(getVal('lamaIstirahatOff')),
        jamKembaliBekerja: parseTimeValue(getVal('jamKembaliBekerja')) || '-',
        jamKeluarDepo: parseTimeValue(getVal('jamKeluarDepo')) || '-',
        jamTibaLobp: parseTimeValue(getVal('jamTibaLobp')) || '-',
        jamBerangkatWhCustomer: parseTimeValue(getVal('jamBerangkatWhCustomer')) || '-',
        jamTibaPort: parseTimeValue(getVal('jamTibaPort')) || '-',
        jamBerangkatPortKeGarasi: parseTimeValue(getVal('jamBerangkatPortKeGarasi')) || '-',
        jamTibaGarasi: parseTimeValue(getVal('jamTibaGarasi')) || '-',
        jamPulangGarasi: parseTimeValue(getVal('jamPulangGarasi')) || '-',
        kmOutGarasi: parseNumeric(getVal('kmOutGarasi')),
        kmInGarasi: parseNumeric(getVal('kmInGarasi')),
        ...(columnMap.accidentCount
          ? { accidentCount: parseNumeric(getVal('accidentCount')) }
          : {}),
        ...(columnMap.fatalityCount
          ? { fatalityCount: parseNumeric(getVal('fatalityCount')) }
          : {}),
        ...(columnMap.driverTrainingCompliant
          ? { driverTrainingCompliant: parseBooleanCompliant(getVal('driverTrainingCompliant')) }
          : {}),
        ...(columnMap.preTripInspectionCompliant
          ? {
              preTripInspectionCompliant: parseBooleanCompliant(
                getVal('preTripInspectionCompliant')
              ),
            }
          : {}),
        ...(columnMap.speedCompliancePct
          ? { speedCompliancePct: parseNumeric(getVal('speedCompliancePct')) }
          : {}),
        ...(columnMap.journeyPlanCompliant
          ? { journeyPlanCompliant: parseBooleanCompliant(getVal('journeyPlanCompliant')) }
          : {}),
      };
    });

  if (records.length === 0) {
    throw new Error('Tidak ada baris trip valid yang ditemukan di dalam file.');
  }

  return {
    records,
    matchedColumns,
    totalColumns: fieldKeys.length,
    sheetName,
  };
}

export function exportTripsToCsv(trips: EnrichedTripRecord[], filename = 'laporan-operasional-armada.csv'): void {
  const headers = [
    'ID Trip',
    'Area',
    'Bulan',
    'Tanggal',
    'Nama Driver',
    'No Pol',
    'Lama waktu istirahat (off) sebelum bekerja',
    'Status Fatigue',
    'Jam dapat kembali bekerja Selanjutnya',
    'KM Truk keluar dari Garasi (Out)',
    'KM (In) Truk masuk Garasi setelah pengiriman',
    'Jam Keluar dari Depo',
    'Jam Tiba di LOBP',
    'Jam Berangkat dari WH / Customer',
    'Jam Tiba di Port (Jika pengiriman ke Port)',
    'Jam berangkat dari Port menuju Garasi',
    'Jam tiba di garasi',
    'Jam Pulang dari Garasi (Out)',
    'Total Waktu Tunggu (Sesuai Trip Plan)',
    'WH',
    'Total WH',
    'Aktual Total DH',
    'Aktual KM yang ditempuh',
    'Titik Kritis Terlama',
    'Selisih Odometer (KM)',
    'Deviasi vs Aktual KM yang ditempuh',
    'Status Validasi KM',
    'Catatan Anomali',
  ];

  const escapeCsv = (v: unknown) => {
    const str = String(v ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const lines = [
    headers.map(escapeCsv).join(','),
    ...trips.map((t) =>
      [
        t.id,
        t.area,
        t.bulan,
        t.tanggal,
        t.namaDriver,
        t.noPol,
        t.lamaIstirahatOff,
        t.fatigueStatus,
        t.jamKembaliBekerja,
        t.kmOutGarasi,
        t.kmInGarasi,
        t.jamKeluarDepo,
        t.jamTibaLobp,
        t.jamBerangkatWhCustomer,
        t.jamTibaPort,
        t.jamBerangkatPortKeGarasi,
        t.jamTibaGarasi,
        t.jamPulangGarasi,
        t.waktuTungguTripPlan,
        t.wh,
        t.totalWh,
        t.aktualTotalDh,
        t.aktualKm,
        t.bottleneckSegment ? `${t.bottleneckSegment.shortLabel} (${t.bottleneckSegment.minutes} mnt)` : '-',
        t.selisihOdometer,
        t.deviasiKm,
        t.kmAuditStatus,
        t.anomalyReasons.join(' | ') || 'Normal',
      ]
        .map(escapeCsv)
        .join(',')
    ),
  ];

  const csvContent = '\uFEFF' + lines.join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function downloadExcelTemplate(sampleRows: TripRecord[]): void {
  const formatted = sampleRows.slice(0, 8).map((t) => ({
    Area: t.area,
    Bulan: t.bulan,
    Tanggal: t.tanggal,
    'Nama Driver': t.namaDriver,
    'No Pol': t.noPol,
    'Total Waktu Tunggu (Sesuai Trip Plan)': t.waktuTungguTripPlan,
    WH: t.wh,
    'Total WH': t.totalWh,
    'Aktual Total DH': t.aktualTotalDh,
    'Aktual KM': t.aktualKm,
    'Lama waktu istirahat (off) sebelum bekerja': t.lamaIstirahatOff,
    'Jam dapat kembali bekerja Selanjutnya': t.jamKembaliBekerja,
    'Jam Keluar dari Depo': t.jamKeluarDepo,
    'Jam Tiba di LOBP': t.jamTibaLobp,
    'Jam Berangkat dari WH / Customer': t.jamBerangkatWhCustomer,
    'Jam Tiba di Port': t.jamTibaPort,
    'Jam berangkat dari Port menuju Garasi': t.jamBerangkatPortKeGarasi,
    'Jam tiba di garasi': t.jamTibaGarasi,
    'Jam Pulang dari Garasi': t.jamPulangGarasi,
    'KM Truk keluar dari Garasi (Out)': t.kmOutGarasi,
    'KM (In) Truk masuk Garasi setelah pengiriman': t.kmInGarasi,
  }));

  const ws = XLSX.utils.json_to_sheet(formatted);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Data Pengiriman');
  XLSX.writeFile(wb, 'Template_Operasional_Logistik_DH_WH.xlsx');
}
