import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { calcShiftHours } from '../data/seedData';
import type { ShiftType, WorkShift } from '../types/kerjaku';
import { formatHours, formatRupiah } from '../utils/formatters';
import { SMOOTH_EASE, SPRING_SHEET } from '../utils/motion';

interface ShiftModalProps {
  isOpen: boolean;
  hourlyRate: number;
  initialDate: string;
  editingShift?: WorkShift | null;
  onClose: () => void;
  onSave: (payload: {
    id?: string;
    date: string;
    title: string;
    shiftType: ShiftType;
    startTime: string;
    endTime: string;
    hours: number;
    estimatedPay: number;
  }) => Promise<void>;
  onDelete?: (shiftId: string) => Promise<void>;
}

const PRESET_SHIFTS: Array<{
  type: ShiftType;
  label: string;
  title: string;
  start: string;
  end: string;
}> = [
  { type: 'pagi', label: 'Pagi', title: 'Shift Pagi', start: '08:00', end: '16:30' },
  { type: 'siang', label: 'Siang', title: 'Shift Siang', start: '13:00', end: '21:00' },
  { type: 'malam', label: 'Malam', title: 'Shift Malam', start: '17:00', end: '00:30' },
  { type: 'custom', label: 'Kustom', title: 'Shift Baru', start: '09:00', end: '17:00' },
];

export function ShiftModal({
  isOpen,
  hourlyRate,
  initialDate,
  editingShift,
  onClose,
  onSave,
  onDelete,
}: ShiftModalProps) {
  const [date, setDate] = useState(initialDate);
  const [shiftType, setShiftType] = useState<ShiftType>('pagi');
  const [title, setTitle] = useState('Shift Pagi');
  const [startTime, setStartTime] = useState('08:00');
  const [endTime, setEndTime] = useState('16:30');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg('');
    if (editingShift) {
      setDate(editingShift.date);
      setShiftType(editingShift.shiftType);
      setTitle(editingShift.title);
      setStartTime(editingShift.startTime);
      setEndTime(editingShift.endTime);
    } else {
      setDate(initialDate);
      setShiftType('pagi');
      setTitle('Shift Pagi');
      setStartTime('08:00');
      setEndTime('16:30');
    }
  }, [isOpen, editingShift, initialDate]);

  const hours = calcShiftHours(startTime, endTime);
  const estimatedPay = Math.round(hours * hourlyRate);

  const handleSelectPreset = (preset: (typeof PRESET_SHIFTS)[number]) => {
    setShiftType(preset.type);
    setTitle(preset.title);
    setStartTime(preset.start);
    setEndTime(preset.end);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      setErrorMsg('Pilih tanggal shift yang valid.');
      return;
    }
    setSubmitting(true);
    setErrorMsg('');
    try {
      await onSave({
        id: editingShift?.id,
        date,
        title: title.trim() || 'Shift Kerja',
        shiftType,
        startTime,
        endTime,
        hours,
        estimatedPay,
      });
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menyimpan shift.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!editingShift || !onDelete) return;
    setSubmitting(true);
    try {
      await onDelete(editingShift.id);
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menghapus shift.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="shift-modal-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18, ease: SMOOTH_EASE }}
          onClick={(e) => {
            if (e.target === e.currentTarget && !submitting) onClose();
          }}
          className="fixed inset-0 z-50 bg-on-surface/35 backdrop-blur-sm flex items-end sm:items-center justify-center p-4"
        >
          <motion.form
            onSubmit={handleSubmit}
            initial={{ opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.97 }}
            transition={SPRING_SHEET}
            className="w-full max-w-md rounded-2xl bg-surface-container-lowest p-5 shadow-xl flex flex-col gap-4 border border-outline-variant"
          >
        <div className="flex items-center justify-between">
          <h3 id="shift-modal-title" className="font-headline text-[20px] font-semibold text-on-surface">
            {editingShift ? 'Ubah Jadwal Kerja' : 'Catat Jam Kerja'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="w-10 h-10 rounded-full bg-surface-container text-on-surface flex items-center justify-center hover:bg-surface-container-high transition-colors"
          >
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>

        <div className="grid grid-cols-4 gap-1.5 p-1 rounded-xl bg-surface-container-low border border-outline-variant/60">
          {PRESET_SHIFTS.map((preset) => (
            <button
              key={preset.type}
              type="button"
              onClick={() => handleSelectPreset(preset)}
              className={`min-h-[38px] rounded-lg text-[13px] font-semibold transition-colors whitespace-nowrap ${
                shiftType === preset.type
                  ? 'bg-primary-container text-on-primary-container shadow-sm'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <label className="flex flex-col gap-1">
            <span className="font-body text-[11px] font-semibold text-on-surface-variant uppercase tracking-wide">
              Tanggal
            </span>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
              className="rounded-xl border border-outline-variant bg-surface-container-low px-3 py-2.5 font-mono text-[13px] text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-body text-[11px] font-semibold text-on-surface-variant uppercase tracking-wide">
              Nama Shift
            </span>
            <input
              type="text"
              maxLength={60}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              placeholder="Shift Pagi"
              className="rounded-xl border border-outline-variant bg-surface-container-low px-3 py-2.5 font-body text-[14px] text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </label>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <label className="flex flex-col gap-1">
            <span className="font-body text-[11px] font-semibold text-on-surface-variant uppercase tracking-wide">
              Jam Masuk
            </span>
            <input
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              required
              className="rounded-xl border border-outline-variant bg-surface-container-low px-3 py-2.5 font-mono text-[13px] text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-body text-[11px] font-semibold text-on-surface-variant uppercase tracking-wide">
              Jam Pulang
            </span>
            <input
              type="time"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              required
              className="rounded-xl border border-outline-variant bg-surface-container-low px-3 py-2.5 font-mono text-[13px] text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </label>
        </div>

        <div className="rounded-xl bg-secondary-container p-3.5 flex items-center justify-between gap-2">
          <span className="font-body text-[12px] text-on-secondary-container">
            Perkiraan Gaji (@ {formatRupiah(hourlyRate)}/jam)
          </span>
          <span className="font-body text-[15px] font-semibold text-primary tabular-nums whitespace-nowrap">
            {formatRupiah(estimatedPay)} ({formatHours(hours)} jam)
          </span>
        </div>

        {errorMsg && (
          <p className="text-[12px] font-medium text-error bg-error-container/60 px-3 py-2 rounded-lg">
            {errorMsg}
          </p>
        )}

        <div className="flex items-center gap-2">
          {editingShift && onDelete && (
            <button
              type="button"
              disabled={submitting}
              onClick={handleDelete}
              className="min-h-[44px] px-4 rounded-full bg-error-container text-on-error-container font-body text-[13px] font-semibold hover:opacity-90 transition-opacity disabled:opacity-50"
            >
              Hapus
            </button>
          )}
          <button
            type="submit"
            disabled={submitting}
            className="flex-1 min-h-[44px] py-3 px-4 rounded-full bg-primary-container text-on-primary-container font-body text-[14px] font-semibold shadow-sm hover:bg-primary transition-colors disabled:opacity-50"
          >
            {submitting
              ? 'Menyimpan...'
              : editingShift
              ? 'Perbarui Jadwal'
              : 'Simpan ke Rekap Bulan Ini'}
          </button>
        </div>
          </motion.form>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
