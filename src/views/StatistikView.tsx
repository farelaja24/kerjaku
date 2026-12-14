import { AnimatePresence, motion } from 'motion/react';
import { HISTORICAL_MONTH_HOURS, MONTH_OPTIONS } from '../data/seedData';
import type { UserProfile, WorkShift } from '../types/kerjaku';
import { formatHours, formatRupiah } from '../utils/formatters';
import { SMOOTH_EASE } from '../utils/motion';

interface StatistikViewProps {
  profile: UserProfile;
  selectedMonthKey: string;
  onChangeMonth: (monthKey: string) => void;
  shifts: WorkShift[];
  onBack: () => void;
  onOpenSettings: () => void;
}

export function StatistikView({
  profile,
  selectedMonthKey,
  onChangeMonth,
  shifts,
  onBack,
  onOpenSettings,
}: StatistikViewProps) {
  const monthShifts = shifts.filter((s) => s.monthKey === selectedMonthKey);
  const totalHours = monthShifts.reduce((sum, s) => sum + s.hours, 0);
  const totalPay = Math.round(totalHours * profile.hourlyRate);
  const shiftCount = monthShifts.length;
  const avgHours = shiftCount > 0 ? totalHours / shiftCount : 0;
  const targetPct = Math.min(
    200,
    Math.round((totalHours / Math.max(1, profile.monthlyTargetHours)) * 100)
  );

  const sumHoursFor = (key: string) =>
    Math.round(
      shifts
        .filter((s) => s.monthKey === key)
        .reduce((acc, s) => acc + s.hours, 0)
    );

  const trendBars = [
    { key: '2026-07', label: 'Jul', hours: HISTORICAL_MONTH_HOURS['2026-07'].hours },
    { key: '2026-08', label: 'Agu', hours: HISTORICAL_MONTH_HOURS['2026-08'].hours },
    { key: '2026-09', label: 'Sep', hours: HISTORICAL_MONTH_HOURS['2026-09'].hours },
    { key: '2026-10', label: 'Okt', hours: sumHoursFor('2026-10') || 122 },
    { key: '2026-11', label: 'Nov', hours: sumHoursFor('2026-11') || 115 },
    { key: '2026-12', label: 'Des', hours: sumHoursFor('2026-12') || 130 },
  ];

  const maxTrendHours = Math.max(...trendBars.map((b) => b.hours), 130);

  return (
    <div className="flex flex-col gap-4">
      {/* Header */}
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
          Statistik Bulanan
        </h1>

        <select
          aria-label="Pilih bulan statistik"
          value={selectedMonthKey}
          onChange={(e) => onChangeMonth(e.target.value)}
          className="min-h-[38px] rounded-full bg-primary-container text-on-primary-container border-0 px-3.5 py-1.5 font-body text-[12px] font-semibold shadow-sm focus:outline-none focus:ring-2 focus:ring-primary"
        >
          {MONTH_OPTIONS.map((opt) => (
            <option key={opt.key} value={opt.key}>
              {opt.shortLabel}
            </option>
          ))}
        </select>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-6 flex flex-col gap-4">
          {/* Hero Summary Card */}
          <section aria-label="Akumulasi jam kerja dan estimasi gaji">
            <article className="rounded-[28px] bg-surface-container-lowest/85 backdrop-blur-md border border-surface-container-lowest p-5 shadow-sm flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <span className="px-2.5 py-1 rounded-[8px] bg-success-container text-on-success-container font-body text-[11px] font-semibold">
                  AKUMULASI AKTIF
                </span>
                <button
                  type="button"
                  onClick={onOpenSettings}
                  className="font-body text-[12px] text-on-surface-variant hover:text-primary transition-colors tabular-nums"
                >
                  Tarif: {formatRupiah(profile.hourlyRate)}/jam
                </button>
              </div>
              <AnimatePresence mode="wait">
                <motion.div
                  key={selectedMonthKey}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.2, ease: SMOOTH_EASE }}
                  className="flex flex-col gap-1"
                >
                  <span className="font-display text-[32px] leading-[36px] font-bold tracking-[-0.5px] text-on-surface tabular-nums">
                    {formatHours(totalHours)} Jam Kerja
                  </span>
                  <p className="font-headline text-[20px] font-semibold text-primary tabular-nums">
                    Est. Gaji: {formatRupiah(totalPay)}
                  </p>
                </motion.div>
              </AnimatePresence>
            </article>
          </section>

          {/* 2x2 Bento Stat Grid */}
          <section aria-label="Rincian statistik kerja" className="grid grid-cols-2 gap-3">
            <div className="rounded-[24px] bg-surface-container-lowest/90 backdrop-blur-md border border-surface-container-lowest p-4 shadow-sm flex flex-col gap-1">
              <div className="flex items-center gap-1.5 text-on-surface-variant">
                <span className="material-symbols-outlined text-[16px]">calendar_today</span>
                <span className="font-body text-[11px] font-semibold uppercase">TOTAL SHIFT</span>
              </div>
              <span className="font-headline text-[20px] font-semibold text-on-surface tabular-nums">
                {shiftCount} Hari
              </span>
              <span className="font-body text-[12px] text-on-surface-variant">
                Dari 22 hari kerja
              </span>
            </div>

            <div className="rounded-[24px] bg-surface-container-lowest/90 backdrop-blur-md border border-surface-container-lowest p-4 shadow-sm flex flex-col gap-1">
              <div className="flex items-center gap-1.5 text-on-surface-variant">
                <span className="material-symbols-outlined text-[16px]">av_timer</span>
                <span className="font-body text-[11px] font-semibold uppercase">RATA-RATA</span>
              </div>
              <span className="font-headline text-[20px] font-semibold text-on-surface tabular-nums">
                {formatHours(avgHours)} Jam
              </span>
              <span className="font-body text-[12px] text-on-surface-variant">
                Per hari masuk
              </span>
            </div>

            <button
              type="button"
              onClick={onOpenSettings}
              className="text-left rounded-[24px] bg-surface-container-lowest/90 backdrop-blur-md border border-surface-container-lowest p-4 shadow-sm flex flex-col gap-1 hover:bg-surface-container-lowest transition-colors"
            >
              <div className="flex items-center gap-1.5 text-on-surface-variant">
                <span className="material-symbols-outlined text-[16px]">payments</span>
                <span className="font-body text-[11px] font-semibold uppercase">TARIF / JAM</span>
              </div>
              <span className="font-headline text-[20px] font-semibold text-on-surface tabular-nums">
                {formatRupiah(profile.hourlyRate)}
              </span>
              <span className="font-body text-[12px] text-on-surface-variant">
                Upah pokok per jam
              </span>
            </button>

            <div className="rounded-[24px] bg-surface-container-lowest/90 backdrop-blur-md border border-surface-container-lowest p-4 shadow-sm flex flex-col gap-1">
              <div className="flex items-center gap-1.5 text-on-surface-variant">
                <span className="material-symbols-outlined text-[16px]">flag</span>
                <span className="font-body text-[11px] font-semibold uppercase">TARGET BULAN</span>
              </div>
              <span className="font-headline text-[20px] font-semibold text-on-surface tabular-nums">
                {targetPct}%
              </span>
              <span className="font-body text-[12px] text-success tabular-nums">
                Dari {profile.monthlyTargetHours} jam
              </span>
            </div>
          </section>
        </div>

        {/* Right: 6-Month Bar Trend */}
        <section
          aria-label="Grafik tren jam kerja 6 bulan"
          className="lg:col-span-6 rounded-[24px] bg-surface-container-lowest/90 backdrop-blur-md border border-surface-container-lowest p-4 lg:p-5 shadow-sm flex flex-col gap-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-body text-[16px] font-semibold text-on-surface">
              Tren Jam Kerja (6 Bulan)
            </h2>
            <span className="font-body text-[12px] text-on-surface-variant">Jam / bln</span>
          </div>

          <div className="grid grid-cols-6 gap-2.5 items-end h-44 pt-4">
            {trendBars.map((bar, index) => {
              const isSelected = bar.key === selectedMonthKey;
              const heightRatio = Math.max(0.24, Math.min(1, bar.hours / maxTrendHours));
              const canSelect = MONTH_OPTIONS.some((m) => m.key === bar.key);

              return (
                <motion.button
                  key={bar.key}
                  type="button"
                  whileTap={canSelect ? { scale: 0.95 } : undefined}
                  disabled={!canSelect}
                  onClick={() => canSelect && onChangeMonth(bar.key)}
                  className="flex flex-col items-center gap-1.5 h-full justify-end group disabled:cursor-default"
                >
                  <span
                    className={`font-body text-[11px] font-semibold tabular-nums transition-colors ${
                      isSelected ? 'text-primary' : 'text-on-surface-variant'
                    }`}
                  >
                    {bar.hours}
                  </span>
                  <div className="w-full flex-1 flex items-end overflow-hidden rounded-t-[14px]">
                    <motion.div
                      initial={{ scaleY: 0 }}
                      animate={{ scaleY: heightRatio }}
                      transition={{
                        duration: 0.45,
                        delay: index * 0.04,
                        ease: SMOOTH_EASE,
                      }}
                      style={{ height: '100%', transformOrigin: 'bottom' }}
                      className={`w-full rounded-t-[14px] transition-colors duration-200 ${
                        isSelected
                          ? 'bg-primary-container shadow-sm'
                          : 'bg-primary-soft group-hover:bg-primary-soft/80'
                      }`}
                    />
                  </div>
                  <span
                    className={`font-body text-[12px] transition-colors ${
                      isSelected ? 'font-semibold text-primary' : 'text-on-surface-variant'
                    }`}
                  >
                    {bar.label}
                  </span>
                </motion.button>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
