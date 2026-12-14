import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';
import type {
  FinanceTransaction,
  TransactionCategory,
  TransactionType,
} from '../types/kerjaku';
import { SMOOTH_EASE, SPRING_SHEET } from '../utils/motion';

interface TransactionModalProps {
  isOpen: boolean;
  defaultMonthKey: string;
  editingTx?: FinanceTransaction | null;
  onClose: () => void;
  onSave: (payload: {
    id?: string;
    date: string;
    title: string;
    type: TransactionType;
    category: TransactionCategory;
    amount: number;
  }) => Promise<void>;
  onDelete?: (txId: string) => Promise<void>;
}

const CATEGORY_OPTIONS: Array<{ value: TransactionCategory; label: string }> = [
  { value: 'gaji', label: 'Gaji' },
  { value: 'belanja', label: 'Belanja' },
  { value: 'transport', label: 'Transport' },
  { value: 'tagihan', label: 'Tagihan' },
  { value: 'tabungan', label: 'Tabungan' },
  { value: 'lainnya', label: 'Lainnya' },
];

export function TransactionModal({
  isOpen,
  defaultMonthKey,
  editingTx,
  onClose,
  onSave,
  onDelete,
}: TransactionModalProps) {
  const [type, setType] = useState<TransactionType>('out');
  const [category, setCategory] = useState<TransactionCategory>('belanja');
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(`${defaultMonthKey}-14`);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg('');
    if (editingTx) {
      setType(editingTx.type);
      setCategory(editingTx.category);
      setTitle(editingTx.title);
      setAmount(String(editingTx.amount));
      setDate(editingTx.date);
    } else {
      setType('out');
      setCategory('belanja');
      setTitle('');
      setAmount('');
      setDate(`${defaultMonthKey}-14`);
    }
  }, [isOpen, editingTx, defaultMonthKey]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = Number(amount);
    if (!title.trim()) {
      setErrorMsg('Masukkan keterangan transaksi.');
      return;
    }
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setErrorMsg('Masukkan nominal lebih dari Rp 0.');
      return;
    }
    setSubmitting(true);
    setErrorMsg('');
    try {
      await onSave({
        id: editingTx?.id,
        date,
        title: title.trim(),
        type,
        category,
        amount: Math.round(numericAmount),
      });
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menyimpan transaksi.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!editingTx || !onDelete) return;
    setSubmitting(true);
    try {
      await onDelete(editingTx.id);
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menghapus transaksi.');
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
          aria-labelledby="tx-modal-title"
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
          <h3 id="tx-modal-title" className="font-headline text-[20px] font-semibold text-on-surface">
            {editingTx ? 'Ubah Transaksi' : 'Catat Uang Masuk / Keluar'}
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

        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-full bg-surface-container-low border border-outline-variant">
          <button
            type="button"
            onClick={() => {
              setType('in');
              setCategory('gaji');
            }}
            className={`min-h-[40px] rounded-full text-[13px] font-semibold transition-colors ${
              type === 'in'
                ? 'bg-success text-on-success shadow-sm'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            Uang Masuk
          </button>
          <button
            type="button"
            onClick={() => {
              setType('out');
              setCategory('belanja');
            }}
            className={`min-h-[40px] rounded-full text-[13px] font-semibold transition-colors ${
              type === 'out'
                ? 'bg-error text-on-error shadow-sm'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            Uang Keluar
          </button>
        </div>

        <label className="flex flex-col gap-1">
          <span className="text-[11px] font-semibold text-on-surface-variant uppercase tracking-wide">
            Keterangan
          </span>
          <input
            type="text"
            maxLength={80}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={type === 'in' ? 'Contoh: Bonus Lembur' : 'Contoh: Belanja Mingguan'}
            required
            className="rounded-xl border border-outline-variant bg-surface-container-low px-3 py-2.5 text-[14px] text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </label>

        <div className="grid grid-cols-2 gap-3">
          <label className="flex flex-col gap-1">
            <span className="text-[11px] font-semibold text-on-surface-variant uppercase tracking-wide">
              Nominal (Rp)
            </span>
            <input
              type="number"
              min={1}
              max={1000000000}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="250000"
              required
              className="rounded-xl border border-outline-variant bg-surface-container-low px-3 py-2.5 font-mono text-[13px] text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-[11px] font-semibold text-on-surface-variant uppercase tracking-wide">
              Kategori
            </span>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as TransactionCategory)}
              className="rounded-xl border border-outline-variant bg-surface-container-low px-3 py-2.5 text-[14px] text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
            >
              {CATEGORY_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        <label className="flex flex-col gap-1">
          <span className="text-[11px] font-semibold text-on-surface-variant uppercase tracking-wide">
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

        {errorMsg && (
          <p className="text-[12px] font-medium text-error bg-error-container/60 px-3 py-2 rounded-lg">
            {errorMsg}
          </p>
        )}

        <div className="flex items-center gap-2">
          {editingTx && onDelete && (
            <button
              type="button"
              disabled={submitting}
              onClick={handleDelete}
              className="min-h-[44px] px-4 rounded-full bg-error-container text-on-error-container text-[13px] font-semibold hover:opacity-90"
            >
              Hapus
            </button>
          )}
          <button
            type="submit"
            disabled={submitting}
            className="flex-1 min-h-[44px] py-2.5 px-4 rounded-full bg-primary-container text-on-primary-container text-[14px] font-semibold shadow-sm hover:bg-primary transition-colors disabled:opacity-50"
          >
            {submitting ? 'Menyimpan...' : editingTx ? 'Perbarui Transaksi' : 'Simpan Transaksi'}
          </button>
        </div>
          </motion.form>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
