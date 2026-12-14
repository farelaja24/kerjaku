import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { ProfileAvatar } from '../components/ProfileAvatar';
import { MONTH_OPTIONS, REFERENCE_TODAY } from '../data/seedData';
import {
  formatReminderTriggerTime,
  type ScheduledReminder,
} from '../services/reminderService';
import type { TabId, UserProfile, WorkShift } from '../types/kerjaku';
import {
  formatCompactDayBadge,
  formatHours,
  formatRupiah,
} from '../utils/formatters';
import { POPOVER_TRANSITION, SMOOTH_EASE, SPRING_SNAPPY } from '../utils/motion';

interface BerandaViewProps {
  profile: UserProfile;
  customAvatarUrl: string | null;
  selectedMonthKey: string;
  onChangeMonth: (monthKey: string) => void;
  shifts: WorkShift[];
  savingPct: number;
  isSignedIn: boolean;
  notificationPermission: NotificationPermission;
  upcomingReminders: ScheduledReminder[];
  onRequestNotificationPermission: () => Promise<NotificationPermission>;
  onSendTestNotification: () => Promise<void>;
  onNavigate: (tab: TabId) => void;
  onOpenScan: () => void;
  onOpenAddShift: () => void;
  onEditShift: (shift: WorkShift) => void;
  onOpenSettings: () => void;
}

export function BerandaView({
  profile,
  customAvatarUrl,
  selectedMonthKey,
  onChangeMonth,
  shifts,
  savingPct,
  isSignedIn,
  notificationPermission,
  upcomingReminders,
  onRequestNotificationPermission,
  onSendTestNotification,
  onNavigate,
  onOpenScan,
  onOpenAddShift,
  onEditShift,
  onOpenSettings,
}: BerandaViewProps) {
  const [showNotifPopover, setShowNotifPopover] = useState(false);
  const [monthDropdownOpen, setMonthDropdownOpen] = useState(false);

  const monthDropdownRef = useRef<HTMLDivElement | null>(null);
  const notifPopoverRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!monthDropdownOpen && !showNotifPopover) return;

    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (
        monthDropdownOpen &&
        monthDropdownRef.current &&
        target &&
        !monthDropdownRef.current.contains(target)
      ) {
        setMonthDropdownOpen(false);
      }
      if (
        showNotifPopover &&
        notifPopoverRef.current &&
        target &&
        !notifPopoverRef.current.contains(target)
      ) {
        setShowNotifPopover(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMonthDropdownOpen(false);
        setShowNotifPopover(false);
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [monthDropdownOpen, showNotifPopover]);

  const monthOption =
    MONTH_OPTIONS.find((m) => m.key === selectedMonthKey) ?? MONTH_OPTIONS[0];
  const monthIdx = MONTH_OPTIONS.findIndex((m) => m.key === selectedMonthKey);
  const prevMonthOption =
    MONTH_OPTIONS[monthIdx + 1] ?? MONTH_OPTIONS[MONTH_OPTIONS.length - 1];

  const monthShifts = shifts
    .filter((s) => s.monthKey === selectedMonthKey)
    .sort((a, b) => a.date.localeCompare(b.date));

  const prevMonthShifts = shifts.filter((s) => s.monthKey === prevMonthOption.key);

  const totalHours = monthShifts.reduce((acc, s) => acc + s.hours, 0);
  const prevTotalHours = prevMonthShifts.reduce((acc, s) => acc + s.hours, 0);
  const deltaHours = totalHours - prevTotalHours;
  const totalEstimatedPay = Math.round(totalHours * profile.hourlyRate);

  const upcomingShifts = monthShifts
    .filter((s) => s.date >= REFERENCE_TODAY)
    .slice(0, 4);
  const displayedShifts =
    upcomingShifts.length > 0 ? upcomingShifts : monthShifts.slice(-3).reverse();

  const getShiftVisual = (shift: WorkShift) => {
    if (shift.shiftType === 'siang') {
      return {
        icon: 'partly_cloudy_day',
        bgClass: 'bg-success-container text-on-success-container',
      };
    }
    if (shift.shiftType === 'malam') {
      return {
        icon: 'nights_stay',
        bgClass: 'bg-warning-container text-on-warning-container',
      };
    }
    return {
      icon: 'wb_sunny',
      bgClass: 'bg-primary-soft text-primary',
    };
  };

  const getDayTag = (dateStr: string) => {
    if (dateStr === REFERENCE_TODAY) {
      return {
        label: 'HARI INI',
        cls: 'bg-warning-container text-on-warning-container',
      };
    }
    if (dateStr === '2026-12-15') {
      return {
        label: 'BESOK',
        cls: 'bg-secondary-container text-on-secondary-container',
      };
    }
    return {
      label: formatCompactDayBadge(dateStr),
      cls: 'bg-surface-container text-on-surface-variant',
    };
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Header */}
      <header ref={notifPopoverRef} className="flex items-center justify-between gap-3 relative">
        <motion.button
          type="button"
          whileTap={{ scale: 0.97 }}
          onClick={onOpenSettings}
          title="Ubah foto profil & tarif kerja"
          className="flex items-center gap-3 text-left group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-full pr-2 min-w-0"
        >
          <ProfileAvatar
            displayName={profile.displayName}
            avatarPreset={profile.avatarPreset}
            customAvatarUrl={customAvatarUrl}
            size="md"
          />
          <div className="flex flex-col min-w-0">
            <span className="font-body text-[12px] text-on-surface-variant">
              Selamat Pagi
            </span>
            <span className="font-body text-[16px] font-semibold text-on-surface group-hover:text-primary transition-colors truncate">
              {profile.displayName}
            </span>
          </div>
        </motion.button>

        <div className="flex items-center gap-2 shrink-0">
          <motion.button
            type="button"
            whileTap={{ scale: 0.96 }}
            onClick={onOpenSettings}
            aria-label="Pengaturan profil dan akun"
            className="hidden sm:inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-full bg-surface-container-lowest/90 backdrop-blur-md border border-surface-container-lowest text-on-surface text-[12px] font-semibold shadow-sm hover:bg-surface-container-low transition-colors whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[16px]">
              {isSignedIn ? 'cloud_done' : 'person'}
            </span>
            <span>{isSignedIn ? 'Tersinkron' : 'Profil & Tarif'}</span>
          </motion.button>

          <motion.button
            type="button"
            whileTap={{ scale: 0.92 }}
            onClick={() => setShowNotifPopover((prev) => !prev)}
            aria-label="Notifikasi & pengingat jadwal otomatis"
            aria-expanded={showNotifPopover}
            className="relative inline-flex items-center justify-center w-11 h-11 rounded-full bg-surface-container-lowest/90 backdrop-blur-md border border-surface-container-lowest text-on-surface shadow-sm hover:bg-surface-container-low transition-colors"
          >
            <span className="material-symbols-outlined text-[20px]">notifications</span>
            {(upcomingReminders.length > 0 || notificationPermission !== 'granted') && (
              <span className="absolute top-2.5 right-2.5 w-2 h-2 rounded-full bg-primary-container" />
            )}
          </motion.button>
        </div>

        <AnimatePresence>
          {showNotifPopover && (
            <motion.div
              initial={{ opacity: 0, y: -8, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.96 }}
              transition={POPOVER_TRANSITION}
              style={{ transformOrigin: 'top right' }}
              className="absolute right-0 top-14 z-30 w-80 max-w-[calc(100vw-32px)] rounded-2xl bg-surface-container-lowest border border-outline-variant shadow-xl p-4 flex flex-col gap-3"
            >
            <div className="flex items-center justify-between">
              <span className="font-body text-[14px] font-semibold text-on-surface">
                Pengingat Jadwal Otomatis
              </span>
              <button
                type="button"
                onClick={() => setShowNotifPopover(false)}
                className="text-[12px] text-primary font-semibold"
              >
                Tutup
              </button>
            </div>

            <p className="text-[12px] text-on-surface-variant leading-relaxed">
              Setiap jadwal kerja otomatis mengingatkan Anda <strong>pukul 20:00 malam sebelumnya</strong> dan <strong>1 jam sebelum shift dimulai</strong>.
            </p>

            {notificationPermission !== 'granted' ? (
              <button
                type="button"
                onClick={onRequestNotificationPermission}
                className="w-full min-h-[38px] rounded-full bg-primary-container text-on-primary-container text-[12px] font-semibold hover:bg-primary transition-colors"
              >
                Aktifkan Notifikasi Pengingat
              </button>
            ) : (
              <button
                type="button"
                onClick={onSendTestNotification}
                className="w-full min-h-[38px] rounded-full bg-success-container text-on-success-container text-[12px] font-semibold hover:opacity-90 transition-opacity"
              >
                Notifikasi Aktif · Kirim Uji Coba
              </button>
            )}

            {upcomingReminders.length > 0 && (
              <div className="flex flex-col gap-1.5 max-h-48 overflow-y-auto pt-1 border-t border-outline-variant/60">
                <span className="text-[11px] font-semibold uppercase tracking-wide text-on-surface-variant">
                  Jadwal Pengingat Terdekat
                </span>
                {upcomingReminders.slice(0, 4).map((rem) => (
                  <div
                    key={rem.id}
                    className="rounded-xl bg-surface-container-low p-2.5 flex items-center justify-between gap-2"
                  >
                    <div className="flex flex-col min-w-0">
                      <span className="text-[12px] font-semibold text-on-surface truncate">
                        {rem.shiftTitle} ({rem.startTime})
                      </span>
                      <span className="text-[11px] text-on-surface-variant">
                        {rem.kind === 'night_before'
                          ? 'Pengingat jam 20:00 (H-1)'
                          : 'Pengingat 1 jam sebelum'}
                      </span>
                    </div>
                    <span className="text-[11px] font-mono font-medium text-primary shrink-0 tabular-nums">
                      {formatReminderTriggerTime(rem.triggerAt)}
                    </span>
                  </div>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                setShowNotifPopover(false);
                onOpenSettings();
              }}
              className="w-full min-h-[36px] rounded-full bg-primary-soft text-on-primary-soft text-[12px] font-semibold"
            >
              Kelola Profil, Foto &amp; Akun
            </button>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Main Content Responsive Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-6 flex flex-col gap-5">
          {/* Hero Bento Card: Perkiraan Gaji & Jam Kerja */}
          <section aria-label="Ringkasan gaji bulan ini">
            <article className="relative rounded-[28px] bg-surface-container-lowest/85 backdrop-blur-md border border-surface-container-lowest p-5 shadow-sm flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-body text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant">
                  PERKIRAAN GAJI
                </span>
                <div ref={monthDropdownRef} className="relative">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setMonthDropdownOpen((prev) => !prev)}
                    aria-label="Pilih bulan ringkasan"
                    aria-haspopup="listbox"
                    aria-expanded={monthDropdownOpen}
                    className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-primary-container text-on-primary-container shadow-sm hover:bg-primary transition-colors min-h-[32px]"
                  >
                    <span className="font-body text-[11px] font-semibold whitespace-nowrap">
                      {monthOption.commaLabel}
                    </span>
                    <motion.span
                      animate={{ rotate: monthDropdownOpen ? 180 : 0 }}
                      transition={{ duration: 0.2, ease: SMOOTH_EASE }}
                      className="material-symbols-outlined text-[14px]"
                      aria-hidden="true"
                    >
                      expand_more
                    </motion.span>
                  </motion.button>

                  <AnimatePresence>
                    {monthDropdownOpen && (
                      <motion.div
                        role="listbox"
                        aria-label="Daftar pilihan bulan"
                        initial={{ opacity: 0, y: -6, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -6, scale: 0.95 }}
                        transition={POPOVER_TRANSITION}
                        style={{ transformOrigin: 'top right' }}
                        className="absolute right-0 top-10 z-30 w-48 rounded-2xl bg-surface-container-lowest border border-outline-variant shadow-xl p-1.5 flex flex-col gap-0.5"
                      >
                        {MONTH_OPTIONS.map((opt) => {
                          const isSelected = opt.key === selectedMonthKey;
                          return (
                            <button
                              key={opt.key}
                              type="button"
                              role="option"
                              aria-selected={isSelected}
                              onClick={() => {
                                onChangeMonth(opt.key);
                                setMonthDropdownOpen(false);
                              }}
                              className={`w-full min-h-[40px] px-3 py-2 rounded-xl flex items-center justify-between gap-2 text-left transition-colors ${
                                isSelected
                                  ? 'bg-primary-soft text-primary font-semibold'
                                  : 'text-on-surface hover:bg-surface-container-low font-medium'
                              }`}
                            >
                              <div className="flex flex-col min-w-0">
                                <span className="font-body text-[13px] truncate">
                                  {opt.fullLabel}
                                </span>
                                <span className="font-body text-[11px] text-on-surface-variant">
                                  {opt.commaLabel}
                                </span>
                              </div>
                              {isSelected && (
                                <span
                                  className="material-symbols-outlined text-[18px] text-primary shrink-0"
                                  aria-hidden="true"
                                >
                                  check
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>

              <AnimatePresence mode="wait">
                <motion.div
                  key={selectedMonthKey}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.2, ease: SMOOTH_EASE }}
                  className="flex flex-col gap-3"
                >
                  <div className="flex items-end justify-between gap-3">
                    <div className="flex flex-col gap-1 min-w-0">
                      <h1 className="font-display text-[32px] leading-[36px] font-bold tracking-[-0.5px] text-on-surface tabular-nums">
                        {formatRupiah(totalEstimatedPay)}
                      </h1>
                      <p className="font-body text-[12px] text-on-surface-variant tabular-nums">
                        {formatHours(totalHours)} jam × {formatRupiah(profile.hourlyRate)}/jam
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-1 shrink-0">
                      <div className="inline-flex items-center gap-1 px-2 py-1 rounded-[10px] bg-secondary-container text-primary">
                        <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                          schedule
                        </span>
                        <span className="font-body text-[11px] font-semibold tabular-nums whitespace-nowrap">
                          {monthShifts.length} shift
                        </span>
                      </div>
                      <span className="font-body text-[12px] text-on-surface-variant">tercatat</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-outline-variant/50 gap-2 flex-wrap">
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-success-container/70 text-on-success-container font-body text-[11px] font-semibold tabular-nums">
                      <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                        {deltaHours >= 0 ? 'trending_up' : 'trending_down'}
                      </span>
                      {selectedMonthKey !== '2026-10'
                        ? `${deltaHours >= 0 ? '+' : ''}${formatHours(deltaHours)} jam dari ${
                            prevMonthOption.commaLabel
                          }`
                        : `${formatHours(totalHours)} jam tercatat`}
                    </span>
                    <span className="font-mono text-[12px] font-medium text-on-surface-variant tabular-nums">
                      Sisa Hemat {savingPct}%
                    </span>
                  </div>
                </motion.div>
              </AnimatePresence>
            </article>
          </section>

          {/* 4 Quick Action Tiles */}
          <section aria-label="Aksi cepat" className="grid grid-cols-4 gap-3">
            <motion.button
              type="button"
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.94 }}
              transition={SPRING_SNAPPY}
              onClick={onOpenScan}
              className="flex flex-col items-center gap-1.5 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-2xl"
            >
              <div className="w-full aspect-square rounded-[24px] bg-surface-container-lowest/85 backdrop-blur-md border border-surface-container-lowest shadow-sm flex items-center justify-center group-hover:bg-surface-container-lowest transition-colors">
                <div className="w-10 h-10 rounded-full bg-primary-soft text-primary flex items-center justify-center">
                  <span className="material-symbols-outlined text-[20px]">document_scanner</span>
                </div>
              </div>
              <span className="font-body text-[12px] text-on-surface text-center whitespace-nowrap">
                Scan Foto
              </span>
            </motion.button>

            <motion.button
              type="button"
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.94 }}
              transition={SPRING_SNAPPY}
              onClick={onOpenAddShift}
              className="flex flex-col items-center gap-1.5 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-2xl"
            >
              <div className="w-full aspect-square rounded-[24px] bg-surface-container-lowest/85 backdrop-blur-md border border-surface-container-lowest shadow-sm flex items-center justify-center group-hover:bg-surface-container-lowest transition-colors">
                <div className="w-10 h-10 rounded-full bg-success-container text-on-success-container flex items-center justify-center">
                  <span className="material-symbols-outlined text-[20px]">edit_calendar</span>
                </div>
              </div>
              <span className="font-body text-[12px] text-on-surface text-center whitespace-nowrap">
                Buat Jadwal
              </span>
            </motion.button>

            <motion.button
              type="button"
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.94 }}
              transition={SPRING_SNAPPY}
              onClick={() => onNavigate('statistik')}
              className="flex flex-col items-center gap-1.5 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-2xl"
            >
              <div className="w-full aspect-square rounded-[24px] bg-surface-container-lowest/85 backdrop-blur-md border border-surface-container-lowest shadow-sm flex items-center justify-center group-hover:bg-surface-container-lowest transition-colors">
                <div className="w-10 h-10 rounded-full bg-warning-container text-on-warning-container flex items-center justify-center">
                  <span className="material-symbols-outlined text-[20px]">bar_chart</span>
                </div>
              </div>
              <span className="font-body text-[12px] text-on-surface text-center whitespace-nowrap">
                Statistik
              </span>
            </motion.button>

            <motion.button
              type="button"
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.94 }}
              transition={SPRING_SNAPPY}
              onClick={() => onNavigate('keuangan')}
              className="flex flex-col items-center gap-1.5 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-2xl"
            >
              <div className="w-full aspect-square rounded-[24px] bg-surface-container-lowest/85 backdrop-blur-md border border-surface-container-lowest shadow-sm flex items-center justify-center group-hover:bg-surface-container-lowest transition-colors">
                <div className="w-10 h-10 rounded-full bg-surface-container-high text-on-surface flex items-center justify-center">
                  <span className="material-symbols-outlined text-[20px]">
                    account_balance_wallet
                  </span>
                </div>
              </div>
              <span className="font-body text-[12px] text-on-surface text-center whitespace-nowrap">
                Keuangan
              </span>
            </motion.button>
          </section>
        </div>

        {/* Right Column on Desktop: Upcoming & Recent Shifts */}
        <section
          aria-label="Jadwal kerja terdekat"
          className="lg:col-span-6 flex flex-col gap-3"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-headline text-[20px] leading-[26px] font-semibold text-on-surface">
              Jadwal Kerja Terdekat
            </h2>
            <motion.button
              type="button"
              whileTap={{ scale: 0.95 }}
              onClick={() => onNavigate('jadwal')}
              className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-primary-container text-on-primary-container shadow-sm hover:bg-primary transition-colors min-h-[32px]"
            >
              <span className="font-body text-[11px] font-semibold whitespace-nowrap">
                Lihat semua
              </span>
              <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                chevron_right
              </span>
            </motion.button>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={selectedMonthKey}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: SMOOTH_EASE }}
              className="flex flex-col gap-3"
            >
              {displayedShifts.length === 0 ? (
                <div className="rounded-[24px] bg-surface-container-lowest/90 border border-surface-container-lowest p-6 text-center flex flex-col items-center gap-2 shadow-sm">
                  <p className="text-[14px] text-on-surface-variant">
                    Belum ada jadwal shift tercatat di {monthOption.fullLabel}.
                  </p>
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.96 }}
                    onClick={onOpenAddShift}
                    className="min-h-[40px] px-4 rounded-full bg-primary-container text-on-primary-container text-[13px] font-semibold"
                  >
                    Tambah Shift Pertama
                  </motion.button>
                </div>
              ) : (
                displayedShifts.map((shift, index) => {
                  const visual = getShiftVisual(shift);
                  const dayTag = getDayTag(shift.date);
                  const pay = Math.round(shift.hours * profile.hourlyRate);
                  return (
                    <motion.button
                      key={shift.id}
                      type="button"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        duration: 0.22,
                        delay: Math.min(index * 0.04, 0.16),
                        ease: SMOOTH_EASE,
                      }}
                      whileHover={{ y: -1 }}
                      whileTap={{ scale: 0.985 }}
                      onClick={() => onEditShift(shift)}
                      className="w-full text-left rounded-[24px] bg-surface-container-lowest/90 backdrop-blur-md border border-surface-container-lowest p-4 shadow-sm flex items-center justify-between gap-3 hover:bg-surface-container-lowest transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-11 h-11 rounded-[16px] flex items-center justify-center shrink-0 ${visual.bgClass}`}
                        >
                          <span className="material-symbols-outlined text-[20px]">
                            {visual.icon}
                          </span>
                        </div>
                        <div className="flex flex-col gap-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-body text-[16px] font-semibold text-on-surface truncate">
                              {shift.title}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-[8px] font-body text-[11px] font-semibold whitespace-nowrap ${dayTag.cls}`}
                            >
                              {dayTag.label}
                            </span>
                          </div>
                          <span className="font-body text-[12px] text-on-surface-variant tabular-nums">
                            {shift.startTime} – {shift.endTime} • {formatHours(shift.hours)} jam
                          </span>
                        </div>
                      </div>
                      <div className="flex flex-col items-end shrink-0">
                        <span className="font-body text-[14px] font-semibold text-on-surface tabular-nums">
                          {formatRupiah(pay)}
                        </span>
                        <span className="font-body text-[12px] text-on-surface-variant">
                          estimasi
                        </span>
                      </div>
                    </motion.button>
                  );
                })
              )}
            </motion.div>
          </AnimatePresence>
        </section>
      </div>
    </div>
  );
}
