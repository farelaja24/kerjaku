import type {
  FinanceTransaction,
  MonthOption,
  UserProfile,
  WorkShift,
} from '../types/kerjaku';

export const AVATAR_URL =
  'https://lh3.googleusercontent.com/aida/ALJJyrD0O1Qe-oeyVZYH7m9bENiVTHKVyzepJQDpck1V2atxzR1cReLKFYpekjOQYA4N6750j_HocFiXh_H7iN0mNupkkpnbzrzaSRBeiMyKRkpI7UA9-6C8rcYNlmEsFpVMPh80yRzoEl6Mse3XuCZChm1_YTcaTdaSXGVMvzaiAbOnRrOw3W-lKQ0oex3aYsYRZfO8itMNM9mfAvuFurI64Zw4IzikfqRVd0yiLkn-Od1mKox_';

export const SAMPLE_SCHEDULE_PHOTO_URL =
  'https://lh3.googleusercontent.com/aida/ALJJyrCA_1w7Pq-NzmVtOU4VPOzcutt9knzW9dgRQIQZxxUj25yaG5-1XwfZ3pJY1qaCVN0Y9ZFUxemQq-Pk4SKEpA8dzavAT2kErlKVIemoU7s7p3_fgJ3m3ynaXJOiyKevqgLdy54ZypnEMecCvpUZ_36yBl9kB-KKQ0NOuAr2p1kObilQaKLoJL7KzvLIEEr-c2GgC_GTq5wV3yNH_CjntBJSTYGAPjVbCsWeqfN3n1mmWK2ejKFD';

export const DEFAULT_HOURLY_RATE = 30611;
export const DEFAULT_TARGET_HOURS = 160;
export const DEFAULT_SAVING_TARGET = 2000000;
export const REFERENCE_TODAY = '2026-12-14';

export const MONTH_OPTIONS: MonthOption[] = [
  {
    key: '2026-12',
    shortLabel: 'Des 2026',
    commaLabel: 'Des, 2026',
    fullLabel: 'Desember 2026',
  },
  {
    key: '2026-11',
    shortLabel: 'Nov 2026',
    commaLabel: 'Nov, 2026',
    fullLabel: 'November 2026',
  },
  {
    key: '2026-10',
    shortLabel: 'Okt 2026',
    commaLabel: 'Okt, 2026',
    fullLabel: 'Oktober 2026',
  },
];

export const HISTORICAL_MONTH_HOURS: Record<string, { label: string; hours: number }> = {
  '2026-07': { label: 'Jul', hours: 108 },
  '2026-08': { label: 'Agu', hours: 114 },
  '2026-09': { label: 'Sep', hours: 112 },
};

export function createDefaultProfile(userId = 'local-user', displayName = 'Raka Pratama'): UserProfile {
  return {
    userId,
    displayName,
    hourlyRate: DEFAULT_HOURLY_RATE,
    monthlyTargetHours: DEFAULT_TARGET_HOURS,
    monthlySavingTarget: DEFAULT_SAVING_TARGET,
    avatarPreset: 'default',
  };
}

export function calcShiftHours(startTime: string, endTime: string): number {
  const [sh, sm] = startTime.split(':').map(Number);
  const [eh, em] = endTime.split(':').map(Number);
  if ([sh, sm, eh, em].some((n) => Number.isNaN(n))) return 8;
  let diffMins = eh * 60 + em - (sh * 60 + sm);
  if (diffMins <= 0) diffMins += 24 * 60;
  return Math.round((diffMins / 60) * 10) / 10;
}

export function createSeedShifts(ownerId = 'local-user'): WorkShift[] {
  const rate = DEFAULT_HOURLY_RATE;
  const raw: Array<Omit<WorkShift, 'ownerId' | 'hourlyRate' | 'estimatedPay'>> = [
    // Desember 2026 — 18 shifts totaling 130.0 jam = Rp 3.979.430
    { id: 'dec-01', date: '2026-12-01', monthKey: '2026-12', title: 'Shift Siang', shiftType: 'siang', startTime: '13:00', endTime: '20:00', hours: 7.0, source: 'seed' },
    { id: 'dec-02', date: '2026-12-02', monthKey: '2026-12', title: 'Shift Pagi', shiftType: 'pagi', startTime: '08:00', endTime: '15:00', hours: 7.0, source: 'seed' },
    { id: 'dec-03', date: '2026-12-03', monthKey: '2026-12', title: 'Shift Pagi', shiftType: 'pagi', startTime: '08:00', endTime: '15:00', hours: 7.0, source: 'seed' },
    { id: 'dec-04', date: '2026-12-04', monthKey: '2026-12', title: 'Shift Siang', shiftType: 'siang', startTime: '13:00', endTime: '20:00', hours: 7.0, source: 'seed' },
    { id: 'dec-05', date: '2026-12-05', monthKey: '2026-12', title: 'Shift Malam', shiftType: 'malam', startTime: '17:00', endTime: '00:30', hours: 7.5, source: 'seed' },
    { id: 'dec-07', date: '2026-12-07', monthKey: '2026-12', title: 'Shift Pagi', shiftType: 'pagi', startTime: '08:00', endTime: '15:00', hours: 7.0, source: 'seed' },
    { id: 'dec-08', date: '2026-12-08', monthKey: '2026-12', title: 'Shift Pagi', shiftType: 'pagi', startTime: '08:00', endTime: '15:00', hours: 7.0, source: 'seed' },
    { id: 'dec-09', date: '2026-12-09', monthKey: '2026-12', title: 'Shift Siang', shiftType: 'siang', startTime: '13:00', endTime: '20:00', hours: 7.0, source: 'seed' },
    { id: 'dec-11', date: '2026-12-11', monthKey: '2026-12', title: 'Shift Pagi', shiftType: 'pagi', startTime: '08:00', endTime: '15:00', hours: 7.0, source: 'seed' },
    { id: 'dec-12', date: '2026-12-12', monthKey: '2026-12', title: 'Shift Malam', shiftType: 'malam', startTime: '17:00', endTime: '00:00', hours: 7.0, source: 'seed' },
    { id: 'dec-14', date: '2026-12-14', monthKey: '2026-12', title: 'Shift Pagi', shiftType: 'pagi', startTime: '08:00', endTime: '16:30', hours: 8.5, source: 'seed' },
    { id: 'dec-15', date: '2026-12-15', monthKey: '2026-12', title: 'Shift Siang', shiftType: 'siang', startTime: '13:00', endTime: '21:00', hours: 8.0, source: 'seed' },
    { id: 'dec-16', date: '2026-12-16', monthKey: '2026-12', title: 'Shift Pagi', shiftType: 'pagi', startTime: '08:00', endTime: '16:00', hours: 8.0, source: 'seed' },
    { id: 'dec-17', date: '2026-12-17', monthKey: '2026-12', title: 'Shift Pagi', shiftType: 'pagi', startTime: '08:00', endTime: '15:00', hours: 7.0, source: 'seed' },
    { id: 'dec-18', date: '2026-12-18', monthKey: '2026-12', title: 'Shift Siang', shiftType: 'siang', startTime: '13:00', endTime: '20:00', hours: 7.0, source: 'seed' },
    { id: 'dec-19', date: '2026-12-19', monthKey: '2026-12', title: 'Shift Malam', shiftType: 'malam', startTime: '17:00', endTime: '00:00', hours: 7.0, source: 'seed' },
    { id: 'dec-21', date: '2026-12-21', monthKey: '2026-12', title: 'Shift Pagi', shiftType: 'pagi', startTime: '08:00', endTime: '15:00', hours: 7.0, source: 'seed' },
    { id: 'dec-22', date: '2026-12-22', monthKey: '2026-12', title: 'Shift Pagi', shiftType: 'pagi', startTime: '08:00', endTime: '15:00', hours: 7.0, source: 'seed' },

    // November 2026 — 16 shifts totaling 115.5 jam
    ...Array.from({ length: 16 }, (_, idx) => {
      const day = String(idx * 2 + 1).padStart(2, '0');
      const dayNum = Math.min(Number(day), 30);
      const safeDay = String(dayNum > 28 ? idx + 1 : dayNum).padStart(2, '0');
      const hours = idx === 0 ? 10.5 : 7.0;
      const endTime = idx === 0 ? '18:30' : '15:00';
      return {
        id: `nov-${String(idx + 1).padStart(2, '0')}`,
        date: `2026-11-${safeDay}`,
        monthKey: '2026-11',
        title: idx % 3 === 1 ? 'Shift Siang' : 'Shift Pagi',
        shiftType: (idx % 3 === 1 ? 'siang' : 'pagi') as 'pagi' | 'siang',
        startTime: '08:00',
        endTime,
        hours,
        source: 'seed' as const,
      };
    }),

    // Oktober 2026 — 17 shifts totaling 122.0 jam
    ...Array.from({ length: 17 }, (_, idx) => {
      const day = String(Math.min(idx + 2, 30)).padStart(2, '0');
      const hours = idx < 3 ? 8.0 : 7.0;
      const endTime = idx < 3 ? '16:00' : '15:00';
      return {
        id: `okt-${String(idx + 1).padStart(2, '0')}`,
        date: `2026-10-${day}`,
        monthKey: '2026-10',
        title: idx % 2 === 0 ? 'Shift Pagi' : 'Shift Siang',
        shiftType: (idx % 2 === 0 ? 'pagi' : 'siang') as 'pagi' | 'siang',
        startTime: '08:00',
        endTime,
        hours,
        source: 'seed' as const,
      };
    }),
  ];

  return raw.map((s) => ({
    ...s,
    ownerId,
    hourlyRate: rate,
    estimatedPay: Math.round(s.hours * rate),
  }));
}

export function createSeedTransactions(ownerId = 'local-user'): FinanceTransaction[] {
  return [
    // Desember 2026 -> Masuk 3.980.000, Keluar 1.835.000, Net 2.145.000 (54% Dihemat)
    {
      id: 'tx-des-01',
      ownerId,
      monthKey: '2026-12',
      date: '2026-12-01',
      title: 'Gaji Jam Kerja',
      type: 'in',
      category: 'gaji',
      amount: 3980000,
    },
    {
      id: 'tx-des-02',
      ownerId,
      monthKey: '2026-12',
      date: '2026-12-12',
      title: 'Belanja Kebutuhan',
      type: 'out',
      category: 'belanja',
      amount: 850000,
    },
    {
      id: 'tx-des-03',
      ownerId,
      monthKey: '2026-12',
      date: '2026-12-13',
      title: 'Transport & Bensin',
      type: 'out',
      category: 'transport',
      amount: 485000,
    },
    {
      id: 'tx-des-04',
      ownerId,
      monthKey: '2026-12',
      date: '2026-12-14',
      title: 'Listrik & Internet',
      type: 'out',
      category: 'tagihan',
      amount: 500000,
    },
    // November 2026 -> Masuk 3.535.000, Keluar 1.915.000, Net 1.620.000 (46% Dihemat)
    {
      id: 'tx-nov-01',
      ownerId,
      monthKey: '2026-11',
      date: '2026-11-01',
      title: 'Gaji Jam Kerja',
      type: 'in',
      category: 'gaji',
      amount: 3535000,
    },
    {
      id: 'tx-nov-02',
      ownerId,
      monthKey: '2026-11',
      date: '2026-11-10',
      title: 'Belanja Kebutuhan',
      type: 'out',
      category: 'belanja',
      amount: 940000,
    },
    {
      id: 'tx-nov-03',
      ownerId,
      monthKey: '2026-11',
      date: '2026-11-15',
      title: 'Transport & Bensin',
      type: 'out',
      category: 'transport',
      amount: 475000,
    },
    {
      id: 'tx-nov-04',
      ownerId,
      monthKey: '2026-11',
      date: '2026-11-20',
      title: 'Listrik & Internet',
      type: 'out',
      category: 'tagihan',
      amount: 500000,
    },
    // Oktober 2026 -> Masuk 3.735.000, Keluar 1.845.000, Net 1.890.000 (51% Dihemat)
    {
      id: 'tx-okt-01',
      ownerId,
      monthKey: '2026-10',
      date: '2026-10-01',
      title: 'Gaji Jam Kerja',
      type: 'in',
      category: 'gaji',
      amount: 3735000,
    },
    {
      id: 'tx-okt-02',
      ownerId,
      monthKey: '2026-10',
      date: '2026-10-11',
      title: 'Belanja Kebutuhan',
      type: 'out',
      category: 'belanja',
      amount: 880000,
    },
    {
      id: 'tx-okt-03',
      ownerId,
      monthKey: '2026-10',
      date: '2026-10-16',
      title: 'Transport & Bensin',
      type: 'out',
      category: 'transport',
      amount: 465000,
    },
    {
      id: 'tx-okt-04',
      ownerId,
      monthKey: '2026-10',
      date: '2026-10-20',
      title: 'Listrik & Internet',
      type: 'out',
      category: 'tagihan',
      amount: 500000,
    },
  ];
}
