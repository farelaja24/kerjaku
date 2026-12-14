import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { compressAvatarFile } from '../services/kerjakuStore';
import type { UserProfile } from '../types/kerjaku';
import { AVATAR_PRESETS, ProfileAvatar } from './ProfileAvatar';
import { SMOOTH_EASE, SPRING_SHEET } from '../utils/motion';

interface SettingsModalProps {
  isOpen: boolean;
  profile: UserProfile;
  customAvatarUrl: string | null;
  isSignedIn: boolean;
  userEmail?: string | null;
  hasNoCloudData?: boolean;
  notificationPermission: NotificationPermission;
  onRequestNotificationPermission: () => Promise<NotificationPermission>;
  onSendTestNotification: () => Promise<void>;
  onClose: () => void;
  onSaveProfile: (updates: {
    displayName: string;
    hourlyRate: number;
    monthlyTargetHours: number;
    monthlySavingTarget: number;
    avatarPreset: string;
    customAvatarDataUrl?: string | null;
  }) => Promise<void>;
  onSignInGoogle: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onSeedSample?: () => Promise<void>;
}

export function SettingsModal({
  isOpen,
  profile,
  customAvatarUrl,
  isSignedIn,
  userEmail,
  hasNoCloudData,
  notificationPermission,
  onRequestNotificationPermission,
  onSendTestNotification,
  onClose,
  onSaveProfile,
  onSignInGoogle,
  onSignOut,
  onSeedSample,
}: SettingsModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [hourlyRate, setHourlyRate] = useState(String(profile.hourlyRate));
  const [monthlyTargetHours, setMonthlyTargetHours] = useState(String(profile.monthlyTargetHours));
  const [monthlySavingTarget, setMonthlySavingTarget] = useState(String(profile.monthlySavingTarget));
  const [avatarPreset, setAvatarPreset] = useState(profile.avatarPreset || 'default');
  const [draftCustomAvatar, setDraftCustomAvatar] = useState<string | null>(customAvatarUrl);
  const [saving, setSaving] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setDisplayName(profile.displayName);
    setHourlyRate(String(profile.hourlyRate));
    setMonthlyTargetHours(String(profile.monthlyTargetHours));
    setMonthlySavingTarget(String(profile.monthlySavingTarget));
    setAvatarPreset(profile.avatarPreset || 'default');
    setDraftCustomAvatar(customAvatarUrl);
    setErrorMsg('');
  }, [isOpen, profile, customAvatarUrl]);

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg('');
    try {
      const compressed = await compressAvatarFile(file);
      setDraftCustomAvatar(compressed);
      setAvatarPreset('custom');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal memproses foto profil.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const rate = Number(hourlyRate);
    const targetH = Number(monthlyTargetHours);
    const targetS = Number(monthlySavingTarget);
    if (!displayName.trim()) {
      setErrorMsg('Nama tidak boleh kosong.');
      return;
    }
    if (!Number.isFinite(rate) || rate < 0) {
      setErrorMsg('Tarif per jam tidak valid.');
      return;
    }
    setSaving(true);
    setErrorMsg('');
    try {
      await onSaveProfile({
        displayName: displayName.trim(),
        hourlyRate: Math.round(rate),
        monthlyTargetHours: Math.max(1, Math.min(744, Math.round(targetH || 160))),
        monthlySavingTarget: Math.max(0, Math.round(targetS || 0)),
        avatarPreset,
        customAvatarDataUrl: draftCustomAvatar,
      });
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menyimpan pengaturan.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="settings-modal-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18, ease: SMOOTH_EASE }}
          onClick={(e) => {
            if (e.target === e.currentTarget && !saving && !authBusy) onClose();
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
          <h3 id="settings-modal-title" className="font-headline text-[20px] font-semibold text-on-surface">
            Profil, Notifikasi &amp; Tarif
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="w-10 h-10 rounded-full bg-surface-container text-on-surface flex items-center justify-center hover:bg-surface-container-high"
          >
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>

        {/* Editable Logo / Foto Profil */}
        <div className="rounded-xl bg-surface-container-low border border-outline-variant p-3.5 flex flex-col gap-3">
          <div className="flex items-center gap-3.5">
            <ProfileAvatar
              displayName={displayName || profile.displayName}
              avatarPreset={avatarPreset}
              customAvatarUrl={draftCustomAvatar}
              size="lg"
            />
            <div className="flex flex-col gap-1.5 flex-1 min-w-0">
              <span className="text-[13px] font-semibold text-on-surface">
                Logo / Foto Profil
              </span>
              <div className="flex flex-wrap gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="min-h-[34px] px-3 rounded-full bg-primary-container text-on-primary-container text-[12px] font-semibold hover:bg-primary transition-colors whitespace-nowrap"
                >
                  Unggah Foto
                </button>
                {avatarPreset === 'custom' && (
                  <button
                    type="button"
                    onClick={() => {
                      setDraftCustomAvatar(null);
                      setAvatarPreset('default');
                    }}
                    className="min-h-[34px] px-3 rounded-full bg-surface-container text-on-surface-variant text-[12px] font-semibold hover:text-on-surface whitespace-nowrap"
                  >
                    Reset
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            {AVATAR_PRESETS.map((preset) => {
              const active = avatarPreset === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setAvatarPreset(preset.id)}
                  className={`min-h-[32px] px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-primary-soft text-primary border border-primary/40'
                      : 'bg-surface-container-lowest text-on-surface-variant border border-outline-variant hover:text-on-surface'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Automatic Reminder Notifications + Mobile App Install */}
        <div className="rounded-xl bg-surface-container-low border border-outline-variant p-3.5 flex flex-col gap-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex flex-col">
              <span className="text-[13px] font-semibold text-on-surface">
                Pengingat Otomatis Jadwal
              </span>
              <span className="text-[12px] text-on-surface-variant">
                Aktif otomatis jam 20:00 (H-1) &amp; 1 jam sebelum shift dimulai.
              </span>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {notificationPermission !== 'granted' ? (
              <button
                type="button"
                onClick={onRequestNotificationPermission}
                className="flex-1 min-h-[38px] px-3 rounded-full bg-primary-container text-on-primary-container text-[12px] font-semibold hover:bg-primary transition-colors whitespace-nowrap"
              >
                Aktifkan Izin Notifikasi
              </button>
            ) : (
              <button
                type="button"
                onClick={onSendTestNotification}
                className="flex-1 min-h-[38px] px-3 rounded-full bg-success-container text-on-success-container text-[12px] font-semibold hover:opacity-90 transition-opacity whitespace-nowrap"
              >
                Notifikasi Aktif · Uji Coba
              </button>
            )}
          </div>
        </div>

        {/* Cloud Sync / Google Auth Card */}
        <div className="rounded-xl bg-secondary-container p-3.5 flex flex-col gap-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex flex-col min-w-0">
              <span className="text-[13px] font-semibold text-on-secondary-container">
                {isSignedIn ? 'Sinkronisasi Cloud Aktif' : 'Simpan ke Cloud KerjaKu'}
              </span>
              <span className="text-[12px] text-on-surface-variant truncate">
                {isSignedIn
                  ? userEmail || 'Terhubung dengan Akun Google'
                  : 'Masuk Google agar jadwal & tabungan tersimpan lintas perangkat.'}
              </span>
            </div>
            {isSignedIn ? (
              <button
                type="button"
                disabled={authBusy}
                onClick={async () => {
                  setAuthBusy(true);
                  try {
                    await onSignOut();
                  } finally {
                    setAuthBusy(false);
                  }
                }}
                className="min-h-[36px] px-3 py-1.5 rounded-full bg-surface-container-lowest text-on-surface text-[12px] font-semibold border border-outline-variant hover:bg-surface-container shrink-0"
              >
                Keluar
              </button>
            ) : (
              <button
                type="button"
                disabled={authBusy}
                onClick={async () => {
                  setAuthBusy(true);
                  setErrorMsg('');
                  try {
                    await onSignInGoogle();
                  } catch (err) {
                    setErrorMsg(err instanceof Error ? err.message : 'Gagal masuk dengan Google.');
                  } finally {
                    setAuthBusy(false);
                  }
                }}
                className="min-h-[36px] px-3.5 py-1.5 rounded-full bg-primary-container text-on-primary-container text-[12px] font-semibold shadow-sm hover:bg-primary shrink-0 whitespace-nowrap"
              >
                {authBusy ? 'Memproses...' : 'Masuk Google'}
              </button>
            )}
          </div>

          {isSignedIn && hasNoCloudData && onSeedSample && (
            <button
              type="button"
              onClick={onSeedSample}
              className="w-full min-h-[38px] rounded-full bg-surface-container-lowest text-primary text-[12px] font-semibold border border-primary/20 hover:bg-primary-soft/50 transition-colors"
            >
              Isi Data Contoh Bulan Ini (Des 2026)
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <label className="flex flex-col gap-1">
            <span className="text-[11px] font-semibold text-on-surface-variant uppercase tracking-wide">
              Nama Tampilan
            </span>
            <input
              type="text"
              maxLength={80}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              required
              className="rounded-xl border border-outline-variant bg-surface-container-low px-3 py-2.5 text-[14px] text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-[11px] font-semibold text-on-surface-variant uppercase tracking-wide">
              Tarif Upah per Jam (Rp)
            </span>
            <input
              type="number"
              min={0}
              max={10000000}
              value={hourlyRate}
              onChange={(e) => setHourlyRate(e.target.value)}
              required
              className="rounded-xl border border-outline-variant bg-surface-container-low px-3 py-2.5 font-mono text-[13px] text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1">
              <span className="text-[11px] font-semibold text-on-surface-variant uppercase tracking-wide">
                Target Jam / Bln
              </span>
              <input
                type="number"
                min={1}
                max={744}
                value={monthlyTargetHours}
                onChange={(e) => setMonthlyTargetHours(e.target.value)}
                required
                className="rounded-xl border border-outline-variant bg-surface-container-low px-3 py-2.5 font-mono text-[13px] text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[11px] font-semibold text-on-surface-variant uppercase tracking-wide">
                Target Hemat (Rp)
              </span>
              <input
                type="number"
                min={0}
                max={1000000000}
                value={monthlySavingTarget}
                onChange={(e) => setMonthlySavingTarget(e.target.value)}
                required
                className="rounded-xl border border-outline-variant bg-surface-container-low px-3 py-2.5 font-mono text-[13px] text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </label>
          </div>

          {errorMsg && (
            <p className="text-[12px] font-medium text-error bg-error-container/60 px-3 py-2 rounded-lg">
              {errorMsg}
            </p>
          )}

          <button
            type="submit"
            disabled={saving}
            className="w-full min-h-[44px] py-2.5 px-4 rounded-full bg-primary-container text-on-primary-container text-[14px] font-semibold shadow-sm hover:bg-primary transition-colors disabled:opacity-50"
          >
            {saving ? 'Menyimpan...' : 'Simpan Pengaturan'}
          </button>
        </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
