import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  createDefaultProfile,
  createSeedShifts,
  createSeedTransactions,
} from '../data/seedData';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import type {
  FinanceTransaction,
  ScanLog,
  UserProfile,
  WorkShift,
} from '../types/kerjaku';
import { sanitizeId } from '../utils/formatters';

const LOCAL_STORAGE_KEY = 'kerjaku_workspace_v1';

export interface LocalWorkspaceState {
  profile: UserProfile;
  shifts: WorkShift[];
  transactions: FinanceTransaction[];
  scanLogs: ScanLog[];
}

export function loadLocalWorkspace(): LocalWorkspaceState {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<LocalWorkspaceState>;
      if (parsed.profile && Array.isArray(parsed.shifts) && Array.isArray(parsed.transactions)) {
        return {
          profile: parsed.profile,
          shifts: parsed.shifts,
          transactions: parsed.transactions,
          scanLogs: Array.isArray(parsed.scanLogs) ? parsed.scanLogs : [],
        };
      }
    }
  } catch {
    // Fallback to initial seed state
  }
  return {
    profile: createDefaultProfile('local-user', 'Raka Pratama'),
    shifts: createSeedShifts('local-user'),
    transactions: createSeedTransactions('local-user'),
    scanLogs: [],
  };
}

export function saveLocalWorkspace(state: LocalWorkspaceState): void {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors in private browsing
  }
}

export function loadCustomAvatar(userId: string): string | null {
  try {
    return localStorage.getItem(`kerjaku_avatar_${sanitizeId(userId)}`);
  } catch {
    return null;
  }
}

export function saveCustomAvatar(userId: string, dataUrl: string | null): void {
  try {
    const key = `kerjaku_avatar_${sanitizeId(userId)}`;
    if (!dataUrl) {
      localStorage.removeItem(key);
    } else {
      localStorage.setItem(key, dataUrl);
    }
  } catch {
    // Ignore storage quota errors
  }
}

export async function compressAvatarFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca berkas foto profil.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Format gambar tidak didukung.'));
      img.onload = () => {
        const size = 192;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Kanvas gambar tidak tersedia.'));
          return;
        }
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        resolve(canvas.toDataURL('image/jpeg', 0.84));
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

export async function ensureUserProfile(
  uid: string,
  displayName?: string | null
): Promise<UserProfile> {
  const safeUid = sanitizeId(uid);
  const path = `users/${safeUid}`;
  const ref = doc(db, 'users', safeUid);

  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data() as Partial<UserProfile>;
      return {
        userId: safeUid,
        displayName: (data.displayName || displayName || 'Pengguna KerjaKu').slice(0, 80),
        hourlyRate: typeof data.hourlyRate === 'number' ? data.hourlyRate : 30611,
        monthlyTargetHours:
          typeof data.monthlyTargetHours === 'number' ? data.monthlyTargetHours : 160,
        monthlySavingTarget:
          typeof data.monthlySavingTarget === 'number' ? data.monthlySavingTarget : 2000000,
        avatarPreset:
          typeof data.avatarPreset === 'string' && data.avatarPreset.length > 0
            ? data.avatarPreset.slice(0, 32)
            : 'default',
      };
    }

    const fallbackName = (displayName || 'Raka Pratama').trim().slice(0, 80) || 'Raka Pratama';
    const profile = createDefaultProfile(safeUid, fallbackName);
    await setDoc(ref, {
      ...profile,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return profile;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserProfileInFirestore(
  uid: string,
  updates: Pick<
    UserProfile,
    'displayName' | 'hourlyRate' | 'monthlyTargetHours' | 'monthlySavingTarget' | 'avatarPreset'
  >
): Promise<void> {
  const safeUid = sanitizeId(uid);
  const path = `users/${safeUid}`;
  const ref = doc(db, 'users', safeUid);

  const rawPreset = (updates.avatarPreset || 'default').replace(/[^a-zA-Z0-9_-]/g, '');
  const cleanUpdates = {
    displayName: updates.displayName.trim().slice(0, 80) || 'Raka Pratama',
    hourlyRate: Math.max(0, Math.min(10000000, Math.round(updates.hourlyRate))),
    monthlyTargetHours: Math.max(1, Math.min(744, Math.round(updates.monthlyTargetHours))),
    monthlySavingTarget: Math.max(
      0,
      Math.min(1000000000, Math.round(updates.monthlySavingTarget))
    ),
    avatarPreset: (rawPreset || 'default').slice(0, 32),
    updatedAt: serverTimestamp(),
  };

  try {
    await updateDoc(ref, cleanUpdates);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveShiftToFirestore(uid: string, shift: WorkShift, isNew: boolean): Promise<void> {
  const safeUid = sanitizeId(uid);
  const safeShiftId = sanitizeId(shift.id);
  const path = `users/${safeUid}/shifts/${safeShiftId}`;
  const ref = doc(db, 'users', safeUid, 'shifts', safeShiftId);

  const clampedHours = Math.max(0.5, Math.min(24, Number(shift.hours.toFixed(1))));
  const clampedRate = Math.max(0, Math.min(10000000, Math.round(shift.hourlyRate)));
  const clampedPay = Math.max(0, Math.min(240000000, Math.round(clampedHours * clampedRate)));
  const safeDate = /^\d{4}-\d{2}-\d{2}$/.test(shift.date) ? shift.date : '2026-12-14';
  const safeMonthKey = safeDate.slice(0, 7);

  try {
    if (isNew) {
      await setDoc(ref, {
        ownerId: safeUid,
        date: safeDate,
        monthKey: safeMonthKey,
        title: shift.title.trim().slice(0, 60) || 'Shift Kerja',
        shiftType: shift.shiftType,
        startTime: shift.startTime,
        endTime: shift.endTime,
        hours: clampedHours,
        hourlyRate: clampedRate,
        estimatedPay: clampedPay,
        source: shift.source,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        date: safeDate,
        monthKey: safeMonthKey,
        title: shift.title.trim().slice(0, 60) || 'Shift Kerja',
        shiftType: shift.shiftType,
        startTime: shift.startTime,
        endTime: shift.endTime,
        hours: clampedHours,
        hourlyRate: clampedRate,
        estimatedPay: clampedPay,
        source: shift.source,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteShiftFromFirestore(uid: string, shiftId: string): Promise<void> {
  const safeUid = sanitizeId(uid);
  const safeShiftId = sanitizeId(shiftId);
  const path = `users/${safeUid}/shifts/${safeShiftId}`;
  try {
    await deleteDoc(doc(db, 'users', safeUid, 'shifts', safeShiftId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveTransactionToFirestore(
  uid: string,
  tx: FinanceTransaction,
  isNew: boolean
): Promise<void> {
  const safeUid = sanitizeId(uid);
  const safeTxId = sanitizeId(tx.id);
  const path = `users/${safeUid}/transactions/${safeTxId}`;
  const ref = doc(db, 'users', safeUid, 'transactions', safeTxId);
  const safeDate = /^\d{4}-\d{2}-\d{2}$/.test(tx.date) ? tx.date : '2026-12-14';
  const safeMonthKey = safeDate.slice(0, 7);

  try {
    if (isNew) {
      await setDoc(ref, {
        ownerId: safeUid,
        monthKey: safeMonthKey,
        date: safeDate,
        title: tx.title.trim().slice(0, 80) || 'Transaksi',
        type: tx.type,
        category: tx.category,
        amount: Math.max(1, Math.min(1000000000, Math.round(tx.amount))),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        monthKey: safeMonthKey,
        date: safeDate,
        title: tx.title.trim().slice(0, 80) || 'Transaksi',
        type: tx.type,
        category: tx.category,
        amount: Math.max(1, Math.min(1000000000, Math.round(tx.amount))),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteTransactionFromFirestore(
  uid: string,
  transactionId: string
): Promise<void> {
  const safeUid = sanitizeId(uid);
  const safeTxId = sanitizeId(transactionId);
  const path = `users/${safeUid}/transactions/${safeTxId}`;
  try {
    await deleteDoc(doc(db, 'users', safeUid, 'transactions', safeTxId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveScannedBatchToFirestore(
  uid: string,
  shifts: WorkShift[],
  log: ScanLog
): Promise<void> {
  const safeUid = sanitizeId(uid);
  const path = `users/${safeUid}/shifts`;
  try {
    const batch = writeBatch(db);
    for (const shift of shifts.slice(0, 31)) {
      const safeShiftId = sanitizeId(shift.id);
      const ref = doc(db, 'users', safeUid, 'shifts', safeShiftId);
      const clampedHours = Math.max(0.5, Math.min(24, Number(shift.hours.toFixed(1))));
      const clampedRate = Math.max(0, Math.min(10000000, Math.round(shift.hourlyRate)));
      const clampedPay = Math.max(0, Math.min(240000000, Math.round(clampedHours * clampedRate)));
      batch.set(ref, {
        ownerId: safeUid,
        date: shift.date,
        monthKey: shift.date.slice(0, 7),
        title: shift.title.trim().slice(0, 60) || 'Shift Scan',
        shiftType: shift.shiftType,
        startTime: shift.startTime,
        endTime: shift.endTime,
        hours: clampedHours,
        hourlyRate: clampedRate,
        estimatedPay: clampedPay,
        source: 'scan',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    const safeScanId = sanitizeId(log.id);
    const logRef = doc(db, 'users', safeUid, 'scanLogs', safeScanId);
    batch.set(logRef, {
      ownerId: safeUid,
      monthKey: log.monthKey,
      summary: log.summary.trim().slice(0, 200),
      detectedCount: Math.max(0, Math.min(31, log.detectedCount)),
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function seedSampleMonthToFirestore(uid: string): Promise<void> {
  const safeUid = sanitizeId(uid);
  const path = `users/${safeUid}/shifts`;
  try {
    const sampleShifts = createSeedShifts(safeUid).filter((s) => s.monthKey === '2026-12').slice(0, 6);
    const sampleTxs = createSeedTransactions(safeUid).filter((t) => t.monthKey === '2026-12');
    const batch = writeBatch(db);
    for (const s of sampleShifts) {
      const ref = doc(db, 'users', safeUid, 'shifts', sanitizeId(s.id));
      batch.set(ref, {
        ownerId: safeUid,
        date: s.date,
        monthKey: s.monthKey,
        title: s.title,
        shiftType: s.shiftType,
        startTime: s.startTime,
        endTime: s.endTime,
        hours: s.hours,
        hourlyRate: s.hourlyRate,
        estimatedPay: s.estimatedPay,
        source: 'seed',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    for (const tx of sampleTxs) {
      const ref = doc(db, 'users', safeUid, 'transactions', sanitizeId(tx.id));
      batch.set(ref, {
        ownerId: safeUid,
        monthKey: tx.monthKey,
        date: tx.date,
        title: tx.title,
        type: tx.type,
        category: tx.category,
        amount: tx.amount,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeUserShifts(
  uid: string,
  onData: (shifts: WorkShift[]) => void
): () => void {
  const safeUid = sanitizeId(uid);
  const path = `users/${safeUid}/shifts`;
  const q = query(
    collection(db, 'users', safeUid, 'shifts'),
    where('ownerId', '==', safeUid),
    limit(150)
  );
  return onSnapshot(
    q,
    (snap) => {
      const items: WorkShift[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          ownerId: String(data.ownerId ?? safeUid),
          date: String(data.date ?? '2026-12-14'),
          monthKey: String(data.monthKey ?? '2026-12'),
          title: String(data.title ?? 'Shift Kerja'),
          shiftType: (data.shiftType as WorkShift['shiftType']) ?? 'pagi',
          startTime: String(data.startTime ?? '08:00'),
          endTime: String(data.endTime ?? '16:00'),
          hours: Number(data.hours ?? 8),
          hourlyRate: Number(data.hourlyRate ?? 30611),
          estimatedPay: Number(data.estimatedPay ?? 0),
          source: (data.source as WorkShift['source']) ?? 'manual',
        };
      });
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeUserTransactions(
  uid: string,
  onData: (transactions: FinanceTransaction[]) => void
): () => void {
  const safeUid = sanitizeId(uid);
  const path = `users/${safeUid}/transactions`;
  const q = query(
    collection(db, 'users', safeUid, 'transactions'),
    where('ownerId', '==', safeUid),
    limit(150)
  );
  return onSnapshot(
    q,
    (snap) => {
      const items: FinanceTransaction[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          ownerId: String(data.ownerId ?? safeUid),
          monthKey: String(data.monthKey ?? '2026-12'),
          date: String(data.date ?? '2026-12-14'),
          title: String(data.title ?? 'Transaksi'),
          type: (data.type as FinanceTransaction['type']) ?? 'out',
          category: (data.category as FinanceTransaction['category']) ?? 'lainnya',
          amount: Number(data.amount ?? 0),
        };
      });
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}
