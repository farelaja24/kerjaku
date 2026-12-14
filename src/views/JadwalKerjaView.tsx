import { AnimatePresence, motion } from 'motion/react';
import { useMemo, useState } from 'react';
import {
  MONTH_OPTIONS,
  REFERENCE_TODAY,
  SAMPLE_SCHEDULE_PHOTO_URL,
} from '../data/seedData';
import type { UserProfile, WorkShift } from '../types/kerjaku';
import {
  formatHours,
  formatIndonesianDateHeader,
  formatRupiah,
} from '../utils/formatters';
import { SMOOTH_EASE, SPRING_SNAPPY } from '../utils/motion';

interface JadwalKerjaViewProps {
  profile: UserProfile;
  selectedMonthKey: string;
  onChangeMonth: (monthKey: string) => void;
  selectedDate: string;
  onSelectDate: (dateStr: string) => void;
  shifts: WorkShift[];
  latestScanSummary?: string;
  onBack: () => void;
  onOpenScan: () => void;
  onAddShiftForDate: (dateStr: string) => void;
  onEditShift: (shift: WorkShift) => void;
}

const WEEKDAYS = ['MIN', 'SEN', 'SEL', 'RAB', 'KAM', 'JUM', 'SAB'];

export function JadwalKerjaView({
  profile,
  selectedMonthKey,
  onChangeMonth,
  selectedDate,
  onSelectDate,
  shifts,
  latestScanSummary,
  onBack,
  onOpenScan,
  onAddShiftForDate,
  onEditShift,
}: JadwalKerjaViewProps) {
  const [photoError, setPhotoError] = useState(false);

  const monthIdx = MONTH_OPTIONS.findIndex((m) => m.key === selectedMonthKey);
  const monthOption = MONTH_OPTIONS[monthIdx] ?? MONTH_OPTIONS[0];

  const [yearNum, monthNum] = selectedMonthKey.split('-').map(Number);
  const monthShifts = useMemo(
    () => shifts.filter((s) => s.monthKey === selectedMonthKey),
    [shifts, selectedMonthKey]
  );

  const totalHours = monthShifts.reduce((sum, s) => sum + s.hours, 0);
  const uniqueMarkedDays = new Set(monthShifts.map((s) => s.date)).size;

  const calendarCells = useMemo(() => {
    const firstDayOfWeek = new Date(yearNum, monthNum - 1, 1).getDay();
    const daysInMonth = new Date(yearNum, monthNum, 0).getDate();
    const prevMonthDays = new Date(yearNum, monthNum - 1, 0).getDate();

    const cells: Array<{
      label: number;
      dateStr: string | null;
      isCurrentMonth: boolean;
    }> = [];

    for (let i = firstDayOfWeek - 1; i >= 0; i--) {
      cells.push({
        label: prevMonthDays - i,
        dateStr: null,
        isCurrentMonth: false,
      });
    }

    for (let d = 1; d <= daysInMonth; d++) {
      const dd = String(d).padStart(2, '0');
      const mm = String(monthNum).padStart(2, '0');
      cells.push({
        label: d,
        dateStr: `${yearNum}-${mm}-${dd}`,
        isCurrentMonth: true,
      });
    }

    const trailing = (7 - (cells.length % 7)) % 7;
    for (let i = 1; i <= trailing; i++) {
      cells.push({
        label: i,
        dateStr: null,
        isCurrentMonth: false,
      });
    }
    return cells;
  }, [yearNum, monthNum]);

  const handlePrevMonth = () => {
    const nextIdx = Math.min(MONTH_OPTIONS.length - 1, monthIdx + 1);
    const nextKey = MONTH_OPTIONS[nextIdx].key;
    onChangeMonth(nextKey);
    onSelectDate(`${nextKey}-14`);
  };

  const handleNextMonth = () => {
    const nextIdx = Math.max(0, monthIdx - 1);
    const nextKey = MONTH_OPTIONS[nextIdx].key;
    onChangeMonth(nextKey);
    onSelectDate(`${nextKey}-14`);
  };

  const getDotColor = (dateStr: string): string | null => {
    const dayShifts = monthShifts.filter((s) => s.date === dateStr);
    if (dayShifts.length === 0) return null;
    const primaryShift = dayShifts[0];
    if (primaryShift.shiftType === 'siang') return 'bg-success';
    if (primaryShift.shiftType === 'malam' || primaryShift.shiftType === 'custom') {
      return 'bg-warning';
    }
    return 'bg-primary-container';
  };

  const selectedDateShifts = monthShifts.filter((s) => s.date === selectedDate);
  const nextScheduledShift = monthShifts
    .filter((s) => s.date > selectedDate)
    .sort((a, b) => a.date.localeCompare(b.date))[0];

  const getShiftVisual = (shift: WorkShift) => {
    if (shift.shiftType === 'siang') {
      return {
        icon: 'partly_cloudy_day',
        badge: 'bg-success-container text-on-success-container',
        ring: 'border-success',
      };
    }
    if (shift.shiftType === 'malam') {
      return {
        icon: 'nights_stay',
        badge: 'bg-warning-container text-on-warning-container',
        ring: 'border-warning',
      };
    }
    return {
      icon: 'wb_sunny',
      badge: 'bg-primary-soft text-primary',
      ring: 'border-primary-container',
    };
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Top Contextual Header */}
      <header className="flex items-center justify-between gap-3">
        <motion.button
          type="button"
          whileTap={{ scale: 0.92 }}
          onClick={onBack}
          aria-label="Kembali ke Beranda"
          className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-surface-container-lowest/90 backdrop-blur-md border border-surface-container-lowest text-on-surface shadow-sm hover:bg-surface-container-low transition-colors"
        >
          <span className="material-symbols-outlined text-[20px]">arrow_back</span>
        </motion.button>

        <h1 className="font-headline text-[20px] font-semibold text-on-surface">
          Jadwal Kerja
        </h1>

        <div className="flex items-center gap-1.5">
          <motion.button
            type="button"
            whileTap={{ scale: 0.9 }}
            onClick={handlePrevMonth}
            disabled={monthIdx >= MONTH_OPTIONS.length - 1}
            aria-label="Bulan sebelumnya"
            className="w-10 h-10 rounded-full bg-surface-container-lowest/90 border border-surface-container-lowest text-on-surface flex items-center justify-center shadow-sm disabled:opacity-40 hover:bg-surface-container-low"
          >
            <span className="material-symbols-outlined text-[18px]">chevron_left</span>
          </motion.button>
          <motion.button
            type="button"
            whileTap={{ scale: 0.9 }}
            onClick={handleNextMonth}
            disabled={monthIdx <= 0}
            aria-label="Bulan berikutnya"
            className="w-10 h-10 rounded-full bg-surface-container-lowest/90 border border-surface-container-lowest text-on-surface flex items-center justify-center shadow-sm disabled:opacity-40 hover:bg-surface-container-low"
          >
            <span className="material-symbols-outlined text-[18px]">chevron_right</span>
          </motion.button>
        </div>
      </header>

      {/* Month Summary Row */}
      <div className="flex items-center justify-between gap-3 px-1">
        <span className="font-body text-[16px] font-semibold text-on-surface">
          {monthOption.fullLabel}
        </span>
        <span className="font-body text-[12px] text-on-surface-variant tabular-nums">
          {uniqueMarkedDays} hari ditandai • {Math.round(totalHours)} jam
        </span>
      </div>

      {/* Responsive 2-column layout on Desktop */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Calendar + Scan Foto Card */}
        <div className="lg:col-span-7 flex flex-col gap-4">
          {/* Frosted Calendar Card */}
          <section aria-label="Kalender jadwal kerja bulanan">
            <div className="rounded-[28px] bg-surface-container-lowest/85 backdrop-blur-md border border-surface-container-lowest p-4 shadow-sm flex flex-col gap-3">
              <div className="grid grid-cols-7 gap-1 text-center">
                {WEEKDAYS.map((day) => (
                  <span
                    key={day}
                    className="font-body text-[11px] font-semibold text-on-surface-variant"
                  >
                    {day}
                  </span>
                ))}
              </div>

              <AnimatePresence mode="wait">
                <motion.div
                  key={selectedMonthKey}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.18, ease: SMOOTH_EASE }}
                  className="grid grid-cols-7 gap-y-1.5 gap-x-1 text-center"
                >
                  {calendarCells.map((cell, idx) => {
                    if (!cell.isCurrentMonth || !cell.dateStr) {
                      return (
                        <span
                          key={`muted-${idx}`}
                          className="py-1.5 flex items-center justify-center text-[12px] text-on-surface-variant/60 tabular-nums"
                        >
                          {cell.label}
                        </span>
                      );
                    }

                    const isSelected = cell.dateStr === selectedDate;
                    const dotColor = getDotColor(cell.dateStr);

                    return (
                      <motion.button
                        key={cell.dateStr}
                        type="button"
                        whileTap={{ scale: 0.9 }}
                        onClick={() => onSelectDate(cell.dateStr!)}
                        className="flex flex-col items-center gap-1 py-1 rounded-[12px] hover:bg-surface-container-low/70 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                      >
                        <span
                          className={`relative w-8 h-8 rounded-full flex items-center justify-center text-[14px] tabular-nums transition-colors ${
                            isSelected ? 'text-on-primary-container font-semibold' : 'text-on-surface'
                          }`}
                        >
                          {isSelected && (
                            <motion.span
                              layoutId="calendar-selected-day"
                              transition={SPRING_SNAPPY}
                              className="absolute inset-0 rounded-full bg-primary-container shadow-sm"
                            />
                          )}
                          <span className="relative z-10">{cell.label}</span>
                        </span>
                        <span
                          className={`w-1.5 h-1.5 rounded-full transition-colors duration-200 ${
                            dotColor ? dotColor : 'bg-transparent'
                          }`}
                        />
                      </motion.button>
                    );
                  })}
                </motion.div>
              </AnimatePresence>
            </div>
          </section>

          {/* Scan Foto Jadwal Card */}
          <section aria-label="Pindai foto jadwal kerja">
            <article className="rounded-[24px] bg-surface-container-lowest/90 backdrop-blur-md border border-surface-container-lowest p-4 shadow-sm flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                {!photoError ? (
                  <img
                    src={SAMPLE_SCHEDULE_PHOTO_URL}
                    alt="Contoh foto jadwal kerja mingguan"
                    referrerPolicy="no-referrer"
                    onError={() => setPhotoError(true)}
                    className="w-14 h-14 rounded-[14px] object-cover border border-outline-variant shrink-0 bg-surface-container"
                  />
                ) : (
                  <div className="w-14 h-14 rounded-[14px] bg-primary-soft text-primary flex items-center justify-center border border-outline-variant shrink-0">
                    <span className="material-symbols-outlined text-[24px]">receipt_long</span>
                  </div>
                )}
                <div className="flex flex-col gap-0.5 min-w-0">
                  <h2 className="font-body text-[16px] font-semibold text-on-surface">
                    Foto Jadwal Terdeteksi
                  </h2>
                  <p className="font-body text-[12px] text-on-surface-variant">
                    {latestScanSummary ||
                      `${uniqueMarkedDays} tanggal otomatis ditandai dari foto mingguan & bulanan.`}
                  </p>
                </div>
              </div>

              <motion.button
                type="button"
                whileTap={{ scale: 0.94 }}
                onClick={onOpenScan}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-full bg-primary-container text-on-primary-container shadow-sm shrink-0 hover:bg-primary transition-colors"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  add_a_photo
                </span>
                <span className="font-body text-[12px] font-semibold whitespace-nowrap">
                  Scan
                </span>
              </motion.button>
            </article>
          </section>
        </div>

        {/* Right: Timeline Daftar Shift */}
        <section
          aria-label="Daftar shift tanggal terpilih"
          className="lg:col-span-5 flex flex-col gap-3"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="font-body text-[14px] font-semibold uppercase text-on-surface">
              {formatIndonesianDateHeader(selectedDate)}
            </span>
            <span className="font-body text-[12px] text-on-surface-variant">
              {selectedDate === REFERENCE_TODAY ? 'Hari ini' : 'Dipilih'}
            </span>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={selectedDate}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18, ease: SMOOTH_EASE }}
              className="flex flex-col gap-3"
            >
              {selectedDateShifts.length === 0 ? (
                <div className="rounded-[24px] bg-surface-container-lowest/90 border border-surface-container-lowest p-4 shadow-sm flex items-center justify-between gap-3">
                  <div className="flex flex-col">
                    <span className="text-[14px] font-semibold text-on-surface">
                      Hari Libur / Kosong
                    </span>
                    <span className="text-[12px] text-on-surface-variant">
                      Belum ada shift di tanggal ini
                    </span>
                  </div>
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.95 }}
                    onClick={() => onAddShiftForDate(selectedDate)}
                    className="min-h-[38px] px-3.5 rounded-full bg-primary-soft text-primary text-[12px] font-semibold hover:opacity-90 whitespace-nowrap"
                  >
                    + Tambah Shift
                  </motion.button>
                </div>
              ) : (
                selectedDateShifts.map((shift, idx) => {
                  const visual = getShiftVisual(shift);
                  const pay = Math.round(shift.hours * profile.hourlyRate);
                  return (
                    <motion.div
                      key={shift.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.2, delay: idx * 0.04, ease: SMOOTH_EASE }}
                      className="flex items-center gap-3"
                    >
                      <span
                        className={`w-4 h-4 rounded-full border-2 bg-surface-container-lowest shrink-0 ${visual.ring}`}
                      />
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.985 }}
                        onClick={() => onEditShift(shift)}
                        className="flex-1 text-left rounded-[24px] bg-surface-container-lowest/90 backdrop-blur-md border border-surface-container-lowest p-4 shadow-sm flex items-center justify-between gap-3 hover:bg-surface-container-lowest transition-colors"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={`w-10 h-10 rounded-[14px] flex items-center justify-center shrink-0 ${visual.badge}`}
                          >
                            <span className="material-symbols-outlined text-[20px]">
                              {visual.icon}
                            </span>
                          </div>
                          <div className="flex flex-col gap-0.5 min-w-0">
                            <span className="font-body text-[16px] font-semibold text-on-surface truncate">
                              {shift.title}
                            </span>
                            <span className="font-body text-[12px] text-on-surface-variant tabular-nums">
                              {shift.startTime} – {shift.endTime} • {formatHours(shift.hours)} jam
                            </span>
                          </div>
                        </div>
                        <div className="flex flex-col items-end shrink-0">
                          <span className="font-body text-[14px] font-semibold text-on-surface tabular-nums">
                            {formatRupiah(pay)}
                          </span>
                          <span className="font-body text-[12px] text-on-surface-variant tabular-nums">
                            {profile.hourlyRate.toLocaleString('id-ID')}/jam
                          </span>
                        </div>
                      </motion.button>
                    </motion.div>
                  );
                })
              )}
            </motion.div>
          </AnimatePresence>

          {nextScheduledShift && (
            <>
              <div className="flex items-center justify-between pt-2">
                <span className="font-body text-[14px] font-semibold uppercase text-on-surface">
                  {formatIndonesianDateHeader(nextScheduledShift.date)}
                </span>
                <span className="font-body text-[12px] text-on-surface-variant">Terjadwal</span>
              </div>

              <div className="flex items-center gap-3">
                <span
                  className={`w-4 h-4 rounded-full border-2 bg-surface-container-lowest shrink-0 ${
                    getShiftVisual(nextScheduledShift).ring
                  }`}
                />
                <button
                  type="button"
                  onClick={() => onEditShift(nextScheduledShift)}
                  className="flex-1 text-left rounded-[24px] bg-surface-container-lowest/90 backdrop-blur-md border border-surface-container-lowest p-4 shadow-sm flex items-center justify-between gap-3 hover:bg-surface-container-lowest transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-[14px] flex items-center justify-center shrink-0 ${
                        getShiftVisual(nextScheduledShift).badge
                      }`}
                    >
                      <span className="material-symbols-outlined text-[20px]">
                        {getShiftVisual(nextScheduledShift).icon}
                      </span>
                    </div>
                    <div className="flex flex-col gap-0.5 min-w-0">
                      <span className="font-body text-[16px] font-semibold text-on-surface truncate">
                        {nextScheduledShift.title}
                      </span>
                      <span className="font-body text-[12px] text-on-surface-variant tabular-nums">
                        {nextScheduledShift.startTime} – {nextScheduledShift.endTime} •{' '}
                        {formatHours(nextScheduledShift.hours)} jam
                      </span>
                    </div>
                  </div>
                  <div className="flex flex-col items-end shrink-0">
                    <span className="font-body text-[14px] font-semibold text-on-surface tabular-nums">
                      {formatRupiah(
                        Math.round(nextScheduledShift.hours * profile.hourlyRate)
                      )}
                    </span>
                    <span className="font-body text-[12px] text-on-surface-variant tabular-nums">
                      {profile.hourlyRate.toLocaleString('id-ID')}/jam
                    </span>
                  </div>
                </button>
              </div>
            </>
          )}

          {selectedDateShifts.length > 0 && (
            <button
              type="button"
              onClick={() => onAddShiftForDate(selectedDate)}
              className="mt-1 self-end min-h-[38px] px-4 rounded-full bg-surface-container-lowest/90 border border-outline-variant text-primary text-[12px] font-semibold hover:bg-primary-soft/50 transition-colors"
            >
              + Tambah Shift di Tanggal Ini
            </button>
          )}
        </section>
      </div>
    </div>
  );
}
