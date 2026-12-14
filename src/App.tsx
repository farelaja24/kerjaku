import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { useCallback, useEffect, useState } from 'react';
import { FloatingNav } from './components/FloatingNav';
import { OfflineIndicator } from './components/OfflineIndicator';
import { ScanPhotoModal } from './components/ScanPhotoModal';
import { SettingsModal } from './components/SettingsModal';
import { ShiftModal } from './components/ShiftModal';
import { TransactionModal } from './components/TransactionModal';
import { calcShiftHours, REFERENCE_TODAY } from './data/seedData';
import { useShiftReminders } from './hooks/useShiftReminders';
import { auth, googleProvider, testConnection } from './lib/firebase';
import {
  deleteShiftFromFirestore,
  deleteTransactionFromFirestore,
  ensureUserProfile,
  loadCustomAvatar,
  loadLocalWorkspace,
  saveCustomAvatar,
  saveLocalWorkspace,
  saveScannedBatchToFirestore,
  saveShiftToFirestore,
  saveTransactionToFirestore,
  seedSampleMonthToFirestore,
  subscribeUserShifts,
  subscribeUserTransactions,
  updateUserProfileInFirestore,
} from './services/kerjakuStore';
import type {
  FinanceTransaction,
  ScannedShiftCandidate,
  ShiftType,
  TabId,
  TransactionCategory,
  TransactionType,
  UserProfile,
  WorkShift,
} from './types/kerjaku';
import { BerandaView } from './views/BerandaView';
import { JadwalKerjaView } from './views/JadwalKerjaView';
import { KeuanganView } from './views/KeuanganView';
import { StatistikView } from './views/StatistikView';
import { PAGE_TRANSITION, POPOVER_TRANSITION, SPRING_SNAPPY } from './utils/motion';

export default function App() {
  const [initialLocal] = useState(() => loadLocalWorkspace());

  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);

  const [profile, setProfile] = useState<UserProfile>(initialLocal.profile);
  const [shifts, setShifts] = useState<WorkShift[]>(initialLocal.shifts);
  const [transactions, setTransactions] = useState<FinanceTransaction[]>(
    initialLocal.transactions
  );
  const [latestScanSummary, setLatestScanSummary] = useState<string | undefined>(
    initialLocal.scanLogs[0]?.summary
  );

  const [activeTab, setActiveTab] = useState<TabId>('beranda');
  const [selectedMonthKey, setSelectedMonthKey] = useState<string>('2026-12');
  const [selectedDate, setSelectedDate] = useState<string>(REFERENCE_TODAY);

  // Modal states
  const [shiftModalOpen, setShiftModalOpen] = useState(false);
  const [editingShift, setEditingShift] = useState<WorkShift | null>(null);
  const [shiftModalDate, setShiftModalDate] = useState<string>(REFERENCE_TODAY);

  const [scanModalOpen, setScanModalOpen] = useState(false);

  const [txModalOpen, setTxModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<FinanceTransaction | null>(null);

  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [customAvatarUrl, setCustomAvatarUrl] = useState<string | null>(() =>
    loadCustomAvatar(initialLocal.profile.userId)
  );

  const isSignedIn = Boolean(user && user.emailVerified);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? null : curr));
    }, 3600);
  }, []);

  const {
    permission: notificationPermission,
    upcomingReminders,
    requestPermission: requestNotificationPermission,
    sendTestNotification,
  } = useShiftReminders(shifts, (fired) => {
    showToast(`${fired.title} — ${fired.startTime}`);
  });

  // Startup Firestore connection check & auth listener
  useEffect(() => {
    void testConnection();
    const unsubAuth = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
    });
    return unsubAuth;
  }, []);

  // Sync Firestore when authenticated; fall back to localStorage when signed out
  useEffect(() => {
    if (!authReady) return;

    if (!user || !user.emailVerified) {
      const local = loadLocalWorkspace();
      setProfile(local.profile);
      setCustomAvatarUrl(loadCustomAvatar(local.profile.userId));
      setShifts(local.shifts);
      setTransactions(local.transactions);
      setLatestScanSummary(local.scanLogs[0]?.summary);
      return;
    }

    let unsubShifts: (() => void) | undefined;
    let unsubTxs: (() => void) | undefined;
    let cancelled = false;

    void (async () => {
      const loadedProfile = await ensureUserProfile(user.uid, user.displayName);
      if (cancelled) return;
      setProfile(loadedProfile);
      setCustomAvatarUrl(loadCustomAvatar(loadedProfile.userId));
      unsubShifts = subscribeUserShifts(user.uid, (cloudShifts) => {
        setShifts(cloudShifts);
      });
      unsubTxs = subscribeUserTransactions(user.uid, (cloudTxs) => {
        setTransactions(cloudTxs);
      });
    })();

    return () => {
      cancelled = true;
      unsubShifts?.();
      unsubTxs?.();
    };
  }, [authReady, user]);

  // Persist local workspace when not signed in
  useEffect(() => {
    if (!authReady || isSignedIn) return;
    saveLocalWorkspace({
      profile,
      shifts,
      transactions,
      scanLogs: latestScanSummary
        ? [
            {
              id: 'local-scan-latest',
              ownerId: profile.userId,
              monthKey: selectedMonthKey,
              summary: latestScanSummary,
              detectedCount: 0,
            },
          ]
        : [],
    });
  }, [authReady, isSignedIn, profile, shifts, transactions, latestScanSummary, selectedMonthKey]);

  // Compute current month saving percentage for Beranda hero card
  const monthTxs = transactions.filter((t) => t.monthKey === selectedMonthKey);
  const monthIncome = monthTxs
    .filter((t) => t.type === 'in')
    .reduce((sum, t) => sum + t.amount, 0);
  const monthExpense = monthTxs
    .filter((t) => t.type === 'out')
    .reduce((sum, t) => sum + t.amount, 0);
  const savingPct =
    monthIncome > 0
      ? Math.max(0, Math.round(((monthIncome - monthExpense) / monthIncome) * 100))
      : 0;

  const handleSaveShift = async (payload: {
    id?: string;
    date: string;
    title: string;
    shiftType: ShiftType;
    startTime: string;
    endTime: string;
    hours: number;
    estimatedPay: number;
  }) => {
    const isNew = !payload.id;
    const shiftId = payload.id ?? `shift-${Date.now()}`;
    const newShift: WorkShift = {
      id: shiftId,
      ownerId: isSignedIn && user ? user.uid : profile.userId,
      date: payload.date,
      monthKey: payload.date.slice(0, 7),
      title: payload.title,
      shiftType: payload.shiftType,
      startTime: payload.startTime,
      endTime: payload.endTime,
      hours: payload.hours,
      hourlyRate: profile.hourlyRate,
      estimatedPay: payload.estimatedPay,
      source: 'manual',
    };

    if (isSignedIn && user) {
      await saveShiftToFirestore(user.uid, newShift, isNew);
    } else {
      setShifts((prev) =>
        isNew
          ? [newShift, ...prev]
          : prev.map((s) => (s.id === shiftId ? newShift : s))
      );
    }
    setSelectedMonthKey(newShift.monthKey);
    setSelectedDate(newShift.date);
    showToast(
      isNew
        ? 'Shift tersimpan · Pengingat jam 20:00 (H-1) & 1 jam sebelum aktif otomatis.'
        : 'Jadwal shift diperbarui.'
    );
  };

  const handleDeleteShift = async (shiftId: string) => {
    if (isSignedIn && user) {
      await deleteShiftFromFirestore(user.uid, shiftId);
    } else {
      setShifts((prev) => prev.filter((s) => s.id !== shiftId));
    }
    showToast('Shift kerja dihapus.');
  };

  const handleImportScannedShifts = async (
    summary: string,
    candidates: ScannedShiftCandidate[]
  ) => {
    const ownerId = isSignedIn && user ? user.uid : profile.userId;
    const newShifts: WorkShift[] = candidates.map((c, idx) => {
      const hours = calcShiftHours(c.startTime, c.endTime);
      return {
        id: `scan-${Date.now()}-${idx}`,
        ownerId,
        date: c.date,
        monthKey: c.date.slice(0, 7),
        title: c.title,
        shiftType: c.shiftType,
        startTime: c.startTime,
        endTime: c.endTime,
        hours,
        hourlyRate: profile.hourlyRate,
        estimatedPay: Math.round(hours * profile.hourlyRate),
        source: 'scan',
      };
    });

    if (isSignedIn && user) {
      await saveScannedBatchToFirestore(user.uid, newShifts, {
        id: `scanlog-${Date.now()}`,
        ownerId: user.uid,
        monthKey: selectedMonthKey,
        summary,
        detectedCount: newShifts.length,
      });
    } else {
      setShifts((prev) => [...newShifts, ...prev]);
    }
    setLatestScanSummary(summary);
    if (newShifts[0]) {
      setSelectedMonthKey(newShifts[0].monthKey);
      setSelectedDate(newShifts[0].date);
    }
    showToast(`${newShifts.length} jadwal dari foto berhasil ditambahkan.`);
  };

  const handleSaveTransaction = async (payload: {
    id?: string;
    date: string;
    title: string;
    type: TransactionType;
    category: TransactionCategory;
    amount: number;
  }) => {
    const isNew = !payload.id;
    const txId = payload.id ?? `tx-${Date.now()}`;
    const newTx: FinanceTransaction = {
      id: txId,
      ownerId: isSignedIn && user ? user.uid : profile.userId,
      monthKey: payload.date.slice(0, 7),
      date: payload.date,
      title: payload.title,
      type: payload.type,
      category: payload.category,
      amount: payload.amount,
    };

    if (isSignedIn && user) {
      await saveTransactionToFirestore(user.uid, newTx, isNew);
    } else {
      setTransactions((prev) =>
        isNew ? [newTx, ...prev] : prev.map((t) => (t.id === txId ? newTx : t))
      );
    }
    setSelectedMonthKey(newTx.monthKey);
    showToast(isNew ? 'Transaksi tercatat.' : 'Transaksi diperbarui.');
  };

  const handleDeleteTransaction = async (txId: string) => {
    if (isSignedIn && user) {
      await deleteTransactionFromFirestore(user.uid, txId);
    } else {
      setTransactions((prev) => prev.filter((t) => t.id !== txId));
    }
    showToast('Transaksi dihapus.');
  };

  const handleSaveProfile = async (updates: {
    displayName: string;
    hourlyRate: number;
    monthlyTargetHours: number;
    monthlySavingTarget: number;
    avatarPreset: string;
    customAvatarDataUrl?: string | null;
  }) => {
    const targetUid = isSignedIn && user ? user.uid : profile.userId;
    if (updates.avatarPreset === 'custom' && updates.customAvatarDataUrl) {
      saveCustomAvatar(targetUid, updates.customAvatarDataUrl);
      setCustomAvatarUrl(updates.customAvatarDataUrl);
    } else if (updates.avatarPreset !== 'custom') {
      saveCustomAvatar(targetUid, null);
      setCustomAvatarUrl(null);
    }

    const profileUpdates = {
      displayName: updates.displayName,
      hourlyRate: updates.hourlyRate,
      monthlyTargetHours: updates.monthlyTargetHours,
      monthlySavingTarget: updates.monthlySavingTarget,
      avatarPreset: updates.avatarPreset,
    };

    if (isSignedIn && user) {
      await updateUserProfileInFirestore(user.uid, profileUpdates);
    }
    setProfile((prev) => ({
      ...prev,
      ...profileUpdates,
    }));
    showToast('Profil, logo & tarif kerja diperbarui.');
  };

  const handleSignInGoogle = async () => {
    await signInWithPopup(auth, googleProvider);
    showToast('Berhasil masuk dengan akun Google.');
  };

  const handleSignOut = async () => {
    await signOut(auth);
    showToast('Keluar dari akun Google.');
  };

  const handleSeedSample = async () => {
    if (!isSignedIn || !user) return;
    await seedSampleMonthToFirestore(user.uid);
    showToast('Data contoh Des 2026 ditambahkan ke akun.');
  };

  const openAddShift = (dateStr = selectedDate) => {
    setEditingShift(null);
    setShiftModalDate(dateStr);
    setShiftModalOpen(true);
  };

  const openEditShift = (shift: WorkShift) => {
    setEditingShift(shift);
    setShiftModalDate(shift.date);
    setShiftModalOpen(true);
  };

  const openAddTx = () => {
    setEditingTx(null);
    setTxModalOpen(true);
  };

  const openEditTx = (tx: FinanceTransaction) => {
    setEditingTx(tx);
    setTxModalOpen(true);
  };

  const desktopNavItems: Array<{ id: TabId; label: string; icon: string }> = [
    { id: 'beranda', label: 'Beranda', icon: 'home' },
    { id: 'jadwal', label: 'Jadwal Kerja', icon: 'calendar_month' },
    { id: 'statistik', label: 'Statistik', icon: 'bar_chart' },
    { id: 'keuangan', label: 'Keuangan', icon: 'account_balance_wallet' },
  ];

  return (
    <MotionConfig reducedMotion="user">
    <div className="min-h-screen w-full bg-gradient-to-b from-primary-soft/60 via-warning-container/30 to-surface text-on-surface">
      <div className="min-h-screen w-full max-w-md lg:max-w-6xl mx-auto px-4 lg:px-8 pt-5 lg:pt-8 pb-32 lg:pb-12 flex flex-col lg:flex-row gap-6">
        {/* Desktop Navigation Rail */}
        <aside className="hidden lg:flex lg:w-64 shrink-0 flex-col gap-5 sticky top-8 self-start">
          <div className="rounded-[28px] bg-surface-container-lowest/85 backdrop-blur-md border border-surface-container-lowest p-5 shadow-sm flex flex-col gap-5">
            <div className="flex items-center justify-between">
              <span className="font-display text-[26px] font-bold tracking-tight text-primary">
                KerjaKu
              </span>
            </div>

            <nav aria-label="Navigasi desktop" className="flex flex-col gap-1.5">
              {desktopNavItems.map((item) => {
                const active = activeTab === item.id;
                return (
                  <motion.button
                    key={item.id}
                    type="button"
                    whileTap={{ scale: 0.97 }}
                    onClick={() => setActiveTab(item.id)}
                    aria-current={active ? 'page' : undefined}
                    className={`relative w-full min-h-[44px] px-3.5 rounded-2xl flex items-center gap-3 text-[14px] font-semibold transition-colors whitespace-nowrap ${
                      active
                        ? 'text-primary'
                        : 'text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="desktop-nav-pill"
                        transition={SPRING_SNAPPY}
                        className="absolute inset-0 rounded-2xl bg-primary-soft"
                      />
                    )}
                    <span
                      className={`relative z-10 material-symbols-outlined text-[20px] ${
                        active ? 'material-symbols-filled' : ''
                      }`}
                    >
                      {item.icon}
                    </span>
                    <span className="relative z-10">{item.label}</span>
                  </motion.button>
                );
              })}
            </nav>

            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={() => openAddShift(selectedDate)}
              className="w-full min-h-[44px] px-4 rounded-full bg-primary-container text-on-primary-container font-body text-[14px] font-semibold shadow-sm hover:bg-primary transition-colors flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-[18px]">add</span>
              <span>Catat Jam Kerja</span>
            </motion.button>
          </div>

          <motion.button
            type="button"
            whileTap={{ scale: 0.98 }}
            onClick={() => setSettingsModalOpen(true)}
            className="rounded-[24px] bg-surface-container-lowest/85 backdrop-blur-md border border-surface-container-lowest p-4 shadow-sm flex items-center justify-between gap-3 hover:bg-surface-container-lowest transition-colors text-left"
          >
            <div className="flex flex-col min-w-0">
              <span className="text-[13px] font-semibold text-on-surface truncate">
                {isSignedIn ? 'Cloud Sync Aktif' : 'Mode Penyimpanan Lokal'}
              </span>
              <span className="text-[12px] text-on-surface-variant truncate">
                {isSignedIn ? user?.email || profile.displayName : 'Masuk Google untuk sinkronisasi'}
              </span>
            </div>
            <span className="material-symbols-outlined text-[20px] text-primary shrink-0">
              {isSignedIn ? 'cloud_done' : 'login'}
            </span>
          </motion.button>
        </aside>

        {/* Active Screen Viewport */}
        <main className="flex-1 min-w-0 flex flex-col gap-5">
          {isSignedIn && shifts.length === 0 && (
            <div className="rounded-[20px] bg-surface-container-lowest/90 border border-outline-variant p-4 shadow-sm flex items-center justify-between gap-3 flex-wrap">
              <span className="text-[13px] text-on-surface">
                Akun cloud Anda masih kosong. Mulai catat shift atau muat contoh jadwal Des 2026.
              </span>
              <button
                type="button"
                onClick={handleSeedSample}
                className="min-h-[36px] px-4 rounded-full bg-primary-container text-on-primary-container text-[12px] font-semibold hover:bg-primary transition-colors whitespace-nowrap"
              >
                Muat Data Contoh
              </button>
            </div>
          )}

          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={PAGE_TRANSITION}
            >
              {activeTab === 'beranda' && (
                <BerandaView
                  profile={profile}
                  customAvatarUrl={customAvatarUrl}
                  selectedMonthKey={selectedMonthKey}
                  onChangeMonth={setSelectedMonthKey}
                  shifts={shifts}
                  savingPct={savingPct}
                  isSignedIn={isSignedIn}
                  notificationPermission={notificationPermission}
                  upcomingReminders={upcomingReminders}
                  onRequestNotificationPermission={requestNotificationPermission}
                  onSendTestNotification={async () => {
                    const nextShift = shifts.find((s) => s.date >= REFERENCE_TODAY) ?? shifts[0];
                    const res = await sendTestNotification(nextShift);
                    if (res.deliveredSystem) {
                      showToast('Notifikasi uji coba dikirim ke perangkat Anda!');
                    } else {
                      showToast('Izinkan notifikasi browser agar pengingat tampil di layar HP.');
                    }
                  }}
                  onNavigate={setActiveTab}
                  onOpenScan={() => {
                    setActiveTab('jadwal');
                    setScanModalOpen(true);
                  }}
                  onOpenAddShift={() => openAddShift(selectedDate)}
                  onEditShift={openEditShift}
                  onOpenSettings={() => setSettingsModalOpen(true)}
                />
              )}

              {activeTab === 'jadwal' && (
                <JadwalKerjaView
                  profile={profile}
                  selectedMonthKey={selectedMonthKey}
                  onChangeMonth={setSelectedMonthKey}
                  selectedDate={selectedDate}
                  onSelectDate={setSelectedDate}
                  shifts={shifts}
                  latestScanSummary={latestScanSummary}
                  onBack={() => setActiveTab('beranda')}
                  onOpenScan={() => setScanModalOpen(true)}
                  onAddShiftForDate={openAddShift}
                  onEditShift={openEditShift}
                />
              )}

              {activeTab === 'statistik' && (
                <StatistikView
                  profile={profile}
                  selectedMonthKey={selectedMonthKey}
                  onChangeMonth={setSelectedMonthKey}
                  shifts={shifts}
                  onBack={() => setActiveTab('beranda')}
                  onOpenSettings={() => setSettingsModalOpen(true)}
                />
              )}

              {activeTab === 'keuangan' && (
                <KeuanganView
                  profile={profile}
                  selectedMonthKey={selectedMonthKey}
                  onChangeMonth={setSelectedMonthKey}
                  transactions={transactions}
                  onBack={() => setActiveTab('beranda')}
                  onAddTransaction={openAddTx}
                  onEditTransaction={openEditTx}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* Floating Frosted Bottom Navigation (Mobile) */}
      <FloatingNav
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onOpenQuickAdd={() => openAddShift(selectedDate)}
      />

      {/* Offline Indicator */}
      <OfflineIndicator />

      {/* Toast Feedback */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            key={toastMessage}
            role="status"
            initial={{ opacity: 0, y: -12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.96 }}
            transition={POPOVER_TRANSITION}
            className="fixed top-5 left-1/2 -translate-x-1/2 z-50 max-w-[90vw] px-4 py-2.5 rounded-full bg-on-surface text-surface text-[13px] font-medium shadow-lg text-center"
          >
            {toastMessage}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modals */}
      <ShiftModal
        isOpen={shiftModalOpen}
        hourlyRate={profile.hourlyRate}
        initialDate={shiftModalDate}
        editingShift={editingShift}
        onClose={() => setShiftModalOpen(false)}
        onSave={handleSaveShift}
        onDelete={handleDeleteShift}
      />

      <ScanPhotoModal
        isOpen={scanModalOpen}
        targetMonthKey={selectedMonthKey}
        hourlyRate={profile.hourlyRate}
        onClose={() => setScanModalOpen(false)}
        onImportShifts={handleImportScannedShifts}
      />

      <TransactionModal
        isOpen={txModalOpen}
        defaultMonthKey={selectedMonthKey}
        editingTx={editingTx}
        onClose={() => setTxModalOpen(false)}
        onSave={handleSaveTransaction}
        onDelete={handleDeleteTransaction}
      />

      <SettingsModal
        isOpen={settingsModalOpen}
        profile={profile}
        customAvatarUrl={customAvatarUrl}
        isSignedIn={isSignedIn}
        userEmail={user?.email}
        hasNoCloudData={shifts.length === 0 && transactions.length === 0}
        notificationPermission={notificationPermission}
        onRequestNotificationPermission={async () => {
          const perm = await requestNotificationPermission();
          showToast(
            perm === 'granted'
              ? 'Notifikasi otomatis aktif untuk semua jadwal!'
              : 'Izin notifikasi ditolak browser.'
          );
          return perm;
        }}
        onSendTestNotification={async () => {
          const nextShift = shifts.find((s) => s.date >= REFERENCE_TODAY) ?? shifts[0];
          const res = await sendTestNotification(nextShift);
          showToast(
            res.deliveredSystem
              ? 'Notifikasi uji coba dikirim!'
              : 'Izinkan notifikasi di pengaturan browser terlebih dahulu.'
          );
        }}
        onClose={() => setSettingsModalOpen(false)}
        onSaveProfile={handleSaveProfile}
        onSignInGoogle={handleSignInGoogle}
        onSignOut={handleSignOut}
        onSeedSample={handleSeedSample}
      />
    </div>
    </MotionConfig>
  );
}
