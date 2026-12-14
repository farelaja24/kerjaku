import { AnimatePresence, motion } from 'motion/react';
import { useRef, useState } from 'react';
import { calcShiftHours, SAMPLE_SCHEDULE_PHOTO_URL } from '../data/seedData';
import type { ScannedShiftCandidate } from '../types/kerjaku';
import { formatHours, formatRupiah, formatShortDate } from '../utils/formatters';
import { SMOOTH_EASE, SPRING_SHEET } from '../utils/motion';

interface ScanPhotoModalProps {
  isOpen: boolean;
  targetMonthKey: string;
  hourlyRate: number;
  onClose: () => void;
  onImportShifts: (summary: string, shifts: ScannedShiftCandidate[]) => Promise<void>;
}

export function ScanPhotoModal({
  isOpen,
  targetMonthKey,
  hourlyRate,
  onClose,
  onImportShifts,
}: ScanPhotoModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [previewSrc, setPreviewSrc] = useState<string>(SAMPLE_SCHEDULE_PHOTO_URL);
  const [uploadedBase64, setUploadedBase64] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const [importing, setImporting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [summary, setSummary] = useState('');
  const [candidates, setCandidates] = useState<ScannedShiftCandidate[]>([]);
  const [selectedIndexes, setSelectedIndexes] = useState<number[]>([]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setErrorMsg('Pilih berkas gambar (JPG, PNG, WEBP).');
      return;
    }
    setErrorMsg('');
    setCandidates([]);
    setSummary('');
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (result) {
        setPreviewSrc(result);
        setUploadedBase64(result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleUseSample = () => {
    setErrorMsg('');
    setCandidates([]);
    setSummary('');
    setPreviewSrc(SAMPLE_SCHEDULE_PHOTO_URL);
    setUploadedBase64(null);
  };

  const handleAnalyzePhoto = async () => {
    setScanning(true);
    setErrorMsg('');
    try {
      const payload = uploadedBase64
        ? { imageBase64: uploadedBase64, targetMonthKey }
        : { imageUrl: SAMPLE_SCHEDULE_PHOTO_URL, targetMonthKey };

      const res = await fetch('/api/scan-schedule', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as {
        summary?: string;
        shifts?: ScannedShiftCandidate[];
        error?: string;
      };
      if (!res.ok) {
        throw new Error(data.error || 'Gagal memindai foto jadwal.');
      }
      const list = data.shifts ?? [];
      setSummary(data.summary || `${list.length} tanggal kerja terdeteksi.`);
      setCandidates(list);
      setSelectedIndexes(list.map((_, idx) => idx));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menghubungi server scan.');
    } finally {
      setScanning(false);
    }
  };

  const toggleIndex = (idx: number) => {
    setSelectedIndexes((prev) =>
      prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx]
    );
  };

  const handleConfirmImport = async () => {
    const chosen = candidates.filter((_, idx) => selectedIndexes.includes(idx));
    if (chosen.length === 0) {
      setErrorMsg('Pilih minimal 1 jadwal shift untuk disimpan.');
      return;
    }
    setImporting(true);
    try {
      await onImportShifts(summary, chosen);
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menyimpan jadwal hasil scan.');
    } finally {
      setImporting(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="scan-modal-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18, ease: SMOOTH_EASE }}
          onClick={(e) => {
            if (e.target === e.currentTarget && !scanning && !importing) onClose();
          }}
          className="fixed inset-0 z-50 bg-on-surface/35 backdrop-blur-sm flex items-end sm:items-center justify-center p-4"
        >
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.97 }}
            transition={SPRING_SHEET}
            className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-2xl bg-surface-container-lowest p-5 shadow-xl flex flex-col gap-4 border border-outline-variant"
          >
        <div className="flex items-center justify-between">
          <div className="flex flex-col">
            <h3 id="scan-modal-title" className="font-headline text-[20px] font-semibold text-on-surface">
              Scan Foto Jadwal Kerja
            </h3>
            <span className="font-body text-[12px] text-on-surface-variant">
              Deteksi otomatis tanggal & jam shift dari foto kertas jadwal
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="w-10 h-10 rounded-full bg-surface-container text-on-surface flex items-center justify-center hover:bg-surface-container-high transition-colors shrink-0"
          >
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>

        <div className="rounded-xl bg-surface-container-low border border-outline-variant p-3 flex items-center gap-3">
          <img
            src={previewSrc}
            alt="Pratinjau foto jadwal kerja"
            referrerPolicy="no-referrer"
            className="w-16 h-16 rounded-lg object-cover border border-outline-variant shrink-0 bg-surface-container"
          />
          <div className="flex flex-col gap-2 flex-1 min-w-0">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleFileChange}
              className="hidden"
            />
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="min-h-[36px] px-3 py-1.5 rounded-full bg-primary-soft text-on-primary-soft text-[12px] font-semibold hover:opacity-90 transition-opacity whitespace-nowrap"
              >
                Pilih / Foto Jadwal
              </button>
              {uploadedBase64 && (
                <button
                  type="button"
                  onClick={handleUseSample}
                  className="min-h-[36px] px-3 py-1.5 rounded-full bg-surface-container text-on-surface-variant text-[12px] font-semibold hover:text-on-surface whitespace-nowrap"
                >
                  Pakai Foto Contoh
                </button>
              )}
            </div>
            <span className="text-[11px] text-on-surface-variant truncate">
              {uploadedBase64 ? 'Foto dari perangkat siap dipindai' : 'Menggunakan contoh foto jadwal mingguan'}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={handleAnalyzePhoto}
          disabled={scanning}
          className="w-full min-h-[44px] py-2.5 px-4 rounded-full bg-primary-container text-on-primary-container font-body text-[14px] font-semibold shadow-sm hover:bg-primary transition-colors flex items-center justify-center gap-2 disabled:opacity-60"
        >
          <span className="material-symbols-outlined text-[18px]">document_scanner</span>
          <span>{scanning ? 'Menganalisis Foto Jadwal...' : 'Analisis Foto Jadwal'}</span>
        </button>

        {errorMsg && (
          <p className="text-[12px] font-medium text-error bg-error-container/60 px-3 py-2 rounded-lg">
            {errorMsg}
          </p>
        )}

        {summary && (
          <div className="rounded-xl bg-success-container/60 text-on-success-container px-3.5 py-2.5 text-[12px] font-medium">
            {summary}
          </div>
        )}

        {candidates.length > 0 && (
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between text-[12px] text-on-surface-variant">
              <span>{candidates.length} shift ditemukan</span>
              <span className="tabular-nums">{selectedIndexes.length} dipilih</span>
            </div>
            <div className="max-h-52 overflow-y-auto flex flex-col gap-2 pr-1">
              {candidates.map((item, idx) => {
                const checked = selectedIndexes.includes(idx);
                const hrs = calcShiftHours(item.startTime, item.endTime);
                const pay = Math.round(hrs * hourlyRate);
                return (
                  <button
                    key={`${item.date}-${item.startTime}-${idx}`}
                    type="button"
                    onClick={() => toggleIndex(idx)}
                    className={`w-full text-left rounded-xl p-3 border transition-colors flex items-center justify-between gap-3 ${
                      checked
                        ? 'bg-primary-soft/50 border-primary-container/50'
                        : 'bg-surface-container-low border-outline-variant/60 opacity-75'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`material-symbols-outlined text-[20px] ${
                          checked ? 'text-primary material-symbols-filled' : 'text-outline'
                        }`}
                      >
                        {checked ? 'check_box' : 'check_box_outline_blank'}
                      </span>
                      <div className="flex flex-col min-w-0">
                        <span className="text-[13px] font-semibold text-on-surface truncate">
                          {item.title} · {formatShortDate(item.date)}
                        </span>
                        <span className="text-[12px] text-on-surface-variant tabular-nums">
                          {item.startTime} – {item.endTime} · {formatHours(hrs)} jam
                        </span>
                      </div>
                    </div>
                    <span className="text-[12px] font-semibold text-on-surface tabular-nums shrink-0">
                      {formatRupiah(pay)}
                    </span>
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={handleConfirmImport}
              disabled={importing || selectedIndexes.length === 0}
              className="w-full min-h-[44px] py-2.5 px-4 rounded-full bg-success text-on-success font-body text-[14px] font-semibold shadow-sm hover:opacity-95 transition-opacity disabled:opacity-50"
            >
              {importing
                ? 'Menyimpan ke Jadwal...'
                : `Tambahkan ${selectedIndexes.length} Shift ke Kalender`}
            </button>
          </div>
        )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
