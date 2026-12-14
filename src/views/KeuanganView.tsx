import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import { MONTH_OPTIONS } from '../data/seedData';
import type { FinanceTransaction, UserProfile } from '../types/kerjaku';
import { formatRupiah, formatShortDate } from '../utils/formatters';
import { SMOOTH_EASE, SPRING_SNAPPY } from '../utils/motion';

interface KeuanganViewProps {
  profile: UserProfile;
  selectedMonthKey: string;
  onChangeMonth: (monthKey: string) => void;
  transactions: FinanceTransaction[];
  onBack: () => void;
  onAddTransaction: () => void;
  onEditTransaction: (tx: FinanceTransaction) => void;
}

type TxFilter = 'all' | 'in' | 'out';

export function KeuanganView({
  profile,
  selectedMonthKey,
  onChangeMonth,
  transactions,
  onBack,
  onAddTransaction,
  onEditTransaction,
}: KeuanganViewProps) {
  const [filter, setFilter] = useState<TxFilter>('all');

  const monthTxs = transactions
    .filter((t) => t.monthKey === selectedMonthKey)
    .sort((a, b) => b.date.localeCompare(a.date));

  const totalIncome = monthTxs
    .filter((t) => t.type === 'in')
    .reduce((sum, t) => sum + t.amount, 0);
  const totalExpense = monthTxs
    .filter((t) => t.type === 'out')
    .reduce((sum, t) => sum + t.amount, 0);
  const netBalance = totalIncome - totalExpense;
  const savingPct =
    totalIncome > 0 ? Math.max(0, Math.round((netBalance / totalIncome) * 100)) : 0;

  const targetAchieved = netBalance >= profile.monthlySavingTarget;
  const progressPct =
    profile.monthlySavingTarget > 0
      ? Math.max(0, Math.min(100, Math.round((netBalance / profile.monthlySavingTarget) * 100)))
      : 100;

  const filteredTxs = monthTxs.filter((tx) =>
    filter === 'all' ? true : tx.type === filter
  );

  const getTxVisual = (tx: FinanceTransaction) => {
    if (tx.type === 'in') {
      return {
        icon: 'payments',
        cls: 'bg-success-container text-on-success-container',
      };
    }
    if (tx.category === 'transport') {
      return {
        icon: 'local_gas_station',
        cls: 'bg-warning-container text-on-warning-container',
      };
    }
    if (tx.category === 'tagihan') {
      return {
        icon: 'wifi',
        cls: 'bg-surface-container-high text-on-surface',
      };
    }
    return {
      icon: 'shopping_bag',
      cls: 'bg-error-container text-on-error-container',
    };
  };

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
          Keuangan &amp; Hemat
        </h1>

        <select
          aria-label="Pilih bulan keuangan"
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
        {/* Left: Hero Card + 2-Column Income vs Expense */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          <section aria-label="Sisa uang dan tabungan bulan ini">
            <article className="rounded-[28px] bg-surface-container-lowest/85 backdrop-blur-md border border-surface-container-lowest p-5 shadow-sm flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-body text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant">
                  SISA UANG BULAN INI
                </span>
                <span className="px-2.5 py-1 rounded-full bg-success-container text-on-success-container font-body text-[11px] font-semibold tabular-nums">
                  {savingPct}% Dihemat
                </span>
              </div>

              <div className="flex flex-col gap-1">
                <h2 className="font-display text-[32px] leading-[36px] font-bold tracking-[-0.5px] text-on-surface tabular-nums">
                  {formatRupiah(netBalance)}
                </h2>
                <p className="font-body text-[12px] text-on-surface-variant">
                  Target tabungan bulanan: {formatRupiah(profile.monthlySavingTarget)} (
                  {targetAchieved ? 'Tercapai' : 'Dalam proses'})
                </p>
              </div>

              <div className="w-full h-2.5 rounded-full bg-surface-container-high overflow-hidden">
                <motion.div
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: progressPct / 100 }}
                  transition={{ duration: 0.45, ease: SMOOTH_EASE }}
                  style={{ transformOrigin: 'left' }}
                  className="w-full h-full rounded-full bg-primary-container"
                />
              </div>
            </article>
          </section>

          <section
            aria-label="Ringkasan uang masuk dan keluar"
            className="grid grid-cols-2 gap-3"
          >
            <div className="rounded-[24px] bg-surface-container-lowest/90 backdrop-blur-md border border-surface-container-lowest p-4 shadow-sm flex flex-col gap-2">
              <div className="flex items-center gap-1.5">
                <span className="w-7 h-7 rounded-full bg-success-container text-on-success-container flex items-center justify-center">
                  <span className="material-symbols-outlined text-[14px]">arrow_downward</span>
                </span>
                <span className="font-body text-[11px] font-semibold text-on-surface-variant">
                  UANG MASUK
                </span>
              </div>
              <span className="font-headline text-[20px] font-semibold text-success tabular-nums">
                {formatRupiah(totalIncome)}
              </span>
            </div>

            <div className="rounded-[24px] bg-surface-container-lowest/90 backdrop-blur-md border border-surface-container-lowest p-4 shadow-sm flex flex-col gap-2">
              <div className="flex items-center gap-1.5">
                <span className="w-7 h-7 rounded-full bg-error-container text-on-error-container flex items-center justify-center">
                  <span className="material-symbols-outlined text-[14px]">arrow_upward</span>
                </span>
                <span className="font-body text-[11px] font-semibold text-on-surface-variant">
                  UANG KELUAR
                </span>
              </div>
              <span className="font-headline text-[20px] font-semibold text-error tabular-nums">
                {formatRupiah(totalExpense)}
              </span>
            </div>
          </section>
        </div>

        {/* Right: Segmented Tabs + Transaction List */}
        <section
          aria-label="Daftar transaksi bulanan"
          className="lg:col-span-7 flex flex-col gap-3"
        >
          <div className="flex items-center justify-between gap-2">
            <div
              role="tablist"
              aria-label="Filter uang masuk dan keluar"
              className="flex-1 grid grid-cols-3 gap-1 p-1 rounded-full bg-surface-container-lowest/80 border border-outline-variant"
            >
              {(
                [
                  { id: 'all', label: 'Semua' },
                  { id: 'in', label: 'Masuk' },
                  { id: 'out', label: 'Keluar' },
                ] as const
              ).map((tab) => {
                const active = filter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setFilter(tab.id)}
                    className={`relative min-h-[38px] px-3 py-1.5 rounded-full font-body text-[13px] font-semibold transition-colors whitespace-nowrap ${
                      active
                        ? 'text-on-primary-container'
                        : 'text-on-surface-variant hover:text-on-surface'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="keuangan-filter-pill"
                        transition={SPRING_SNAPPY}
                        className="absolute inset-0 rounded-full bg-primary-container shadow-sm"
                      />
                    )}
                    <span className="relative z-10">{tab.label}</span>
                  </button>
                );
              })}
            </div>

            <motion.button
              type="button"
              whileTap={{ scale: 0.94 }}
              onClick={onAddTransaction}
              className="min-h-[42px] px-3.5 rounded-full bg-primary-container text-on-primary-container text-[13px] font-semibold shadow-sm hover:bg-primary transition-colors inline-flex items-center gap-1 shrink-0 whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-[16px]">add</span>
              <span>Catat</span>
            </motion.button>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={`${selectedMonthKey}-${filter}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18, ease: SMOOTH_EASE }}
              className="flex flex-col gap-3"
            >
              {filteredTxs.length === 0 ? (
                <div className="rounded-[24px] bg-surface-container-lowest/90 border border-surface-container-lowest p-6 text-center shadow-sm">
                  <p className="text-[14px] text-on-surface-variant">
                    Belum ada transaksi untuk kategori ini.
                  </p>
                </div>
              ) : (
                filteredTxs.map((tx, index) => {
                  const visual = getTxVisual(tx);
                  return (
                    <motion.button
                      key={tx.id}
                      type="button"
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        duration: 0.2,
                        delay: Math.min(index * 0.03, 0.15),
                        ease: SMOOTH_EASE,
                      }}
                      whileTap={{ scale: 0.985 }}
                      onClick={() => onEditTransaction(tx)}
                      className="w-full text-left rounded-[24px] bg-surface-container-lowest/90 backdrop-blur-md border border-surface-container-lowest p-4 shadow-sm flex items-center justify-between gap-3 hover:bg-surface-container-lowest transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-10 h-10 rounded-[14px] flex items-center justify-center shrink-0 ${visual.cls}`}
                        >
                          <span className="material-symbols-outlined text-[20px]">
                            {visual.icon}
                          </span>
                        </div>
                        <div className="flex flex-col gap-0.5 min-w-0">
                          <span className="font-body text-[16px] font-semibold text-on-surface truncate">
                            {tx.title}
                          </span>
                          <span className="font-body text-[12px] text-on-surface-variant">
                            {formatShortDate(tx.date)} •{' '}
                            {tx.type === 'in' ? 'Masuk' : 'Keluar'}
                          </span>
                        </div>
                      </div>
                      <span
                        className={`font-body text-[14px] font-semibold tabular-nums shrink-0 ${
                          tx.type === 'in' ? 'text-success' : 'text-error'
                        }`}
                      >
                        {tx.type === 'in' ? '+' : '-'}
                        {formatRupiah(tx.amount)}
                      </span>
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
