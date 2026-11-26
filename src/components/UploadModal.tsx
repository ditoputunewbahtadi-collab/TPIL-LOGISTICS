import { useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, Upload, X } from 'lucide-react';
import { ParseResult, parseExcelOrCsvFile } from '../utils/excelParser';

interface UploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImportSuccess: (result: ParseResult, filename: string) => void;
}

export function UploadModal({
  isOpen,
  onClose,
  onImportSuccess,
}: UploadModalProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successInfo, setSuccessInfo] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleFile = async (file: File) => {
    setErrorMsg(null);
    setSuccessInfo(null);

    const ext = file.name.split('.').pop()?.toLowerCase();
    if (!ext || !['xlsx', 'xls', 'csv'].includes(ext)) {
      setErrorMsg('Format file tidak didukung. Harap pilih file .xlsx, .xls, atau .csv.');
      return;
    }

    setIsLoading(true);
    try {
      const result = await parseExcelOrCsvFile(file);
      setSuccessInfo(
        `Berhasil memuat ${result.records.length} baris trip (${result.matchedColumns} kolom terpetakan dari sheet "${result.sheetName}").`
      );
      onImportSuccess(result, file.name);
      setTimeout(() => {
        onClose();
        setSuccessInfo(null);
      }, 900);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal membaca file Excel/CSV. Periksa format kolom.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="upload-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
          <h2 id="upload-modal-title" className="font-display text-base font-bold text-slate-900">
            Upload Data Pengiriman (.xlsx / .csv)
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup jendela upload"
            className="p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              const file = e.dataTransfer.files?.[0];
              if (file) void handleFile(file);
            }}
            onClick={() => inputRef.current?.click()}
            className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-colors ${
              isDragging
                ? 'border-blue-600 bg-blue-50/70'
                : 'border-slate-300 bg-slate-50 hover:border-slate-400 hover:bg-slate-100/70'
            }`}
          >
            <input
              ref={inputRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleFile(file);
                e.target.value = '';
              }}
            />
            <Upload className="w-8 h-8 text-blue-700 mx-auto mb-2" aria-hidden="true" />
            <p className="text-sm font-semibold text-slate-900">
              {isLoading ? 'Memproses file...' : 'Klik untuk pilih file atau tarik ke area ini'}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Mendukung file Excel (.xlsx, .xls) dan CSV (.csv) langsung di browser
            </p>
          </div>

          {errorMsg && (
            <div className="flex items-start gap-2.5 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successInfo && (
            <div className="flex items-start gap-2.5 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
              <CheckCircle2
                className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <span>{successInfo}</span>
            </div>
          )}

          <div className="pt-2 border-t border-slate-200">
            <p className="text-xs font-semibold text-slate-800 mb-1.5">
              Kolom Operasional yang Didukung Otomatis:
            </p>
            <p className="text-xs text-slate-600 leading-relaxed">
              Area · Bulan · Tanggal · Nama Driver · No Pol · Lama waktu istirahat (off) sebelum
              bekerja · Jam dapat kembali bekerja Selanjutnya · KM Truk keluar dari Garasi (Out) ·
              KM (In) Truk masuk Garasi setelah pengiriman · Jam Keluar dari Depo · Jam Tiba di
              LOBP · Jam Berangkat dari WH / Customer · Jam Tiba di Port (Jika pengiriman ke Port) ·
              Jam berangkat dari Port menuju Garasi · Jam tiba di garasi · Jam Pulang dari Garasi
              (Out) · Total Waktu Tunggu (Sesuai Trip Plan) · WH · Total WH · Aktual Total DH ·
              Aktual KM yang ditempuh.
            </p>
          </div>
        </div>

        <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-700 hover:text-slate-900 rounded-lg cursor-pointer"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}
