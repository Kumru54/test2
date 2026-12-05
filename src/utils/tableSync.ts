import type { User } from 'firebase/auth';
import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { FirestoreTableDoc, MatchConfig } from '../types/scoreboard';
import { normalizeTableId } from './billiardsEngine';

const TABLES_COLLECTION = 'tables';
const BOOTSTRAPPED_ADMIN_EMAIL = 'eennessakaoglu@gmail.com';

export function sanitizeMatchConfig(input: MatchConfig): MatchConfig {
  const cleanStr = (val: string, maxLen: number, fallback = '') =>
    (val ?? '').trim().replace(/\s+/g, ' ').slice(0, maxLen).toUpperCase() || fallback;

  const targetScore =
    input.targetScore === null
      ? null
      : Math.min(200, Math.max(5, Math.round(Number(input.targetScore) || 40)));

  const shotClockSeconds = Math.min(
    180,
    Math.max(10, Math.round(Number(input.shotClockSeconds) || 40))
  );

  return {
    player1Name: cleanStr(input.player1Name, 24, 'OYUNCU 1'),
    player2Name: cleanStr(input.player2Name, 24, 'OYUNCU 2'),
    clubPrefix: (input.clubPrefix ?? '').trim().slice(0, 12).toUpperCase(),
    clubNumber: (input.clubNumber ?? '').trim().slice(0, 6).toUpperCase(),
    clubSuffix: (input.clubSuffix ?? '').trim().slice(0, 14).toUpperCase(),
    targetScore,
    equalizingInning: Boolean(input.equalizingInning),
    starter: input.starter === 2 ? 2 : 1,
    shotClockEnabled: Boolean(input.shotClockEnabled),
    shotClockSeconds,
    decimalSeparator: input.decimalSeparator === '.' ? '.' : ',',
  };
}

function toTimestampMs(val: unknown): number {
  if (val instanceof Timestamp) {
    return val.toMillis();
  }
  if (val && typeof val === 'object' && 'toMillis' in val && typeof (val as { toMillis: () => number }).toMillis === 'function') {
    return (val as { toMillis: () => number }).toMillis();
  }
  return Date.now();
}

function mapDocToTablePayload(
  tableId: string,
  data: Record<string, unknown>
): FirestoreTableDoc {
  return {
    tableId,
    ownerUid: typeof data.ownerUid === 'string' ? data.ownerUid : '',
    updatedBy: typeof data.updatedBy === 'string' ? data.updatedBy : '',
    player1Name: typeof data.player1Name === 'string' ? data.player1Name : 'OYUNCU 1',
    player2Name: typeof data.player2Name === 'string' ? data.player2Name : 'OYUNCU 2',
    clubPrefix: typeof data.clubPrefix === 'string' ? data.clubPrefix : 'STUDIO',
    clubNumber: typeof data.clubNumber === 'string' ? data.clubNumber : '54',
    clubSuffix: typeof data.clubSuffix === 'string' ? data.clubSuffix : 'BİLARDO',
    targetScore:
      data.targetScore === null || typeof data.targetScore === 'number'
        ? data.targetScore
        : 40,
    equalizingInning:
      typeof data.equalizingInning === 'boolean' ? data.equalizingInning : true,
    starter: data.starter === 2 ? 2 : 1,
    shotClockEnabled:
      typeof data.shotClockEnabled === 'boolean' ? data.shotClockEnabled : false,
    shotClockSeconds:
      typeof data.shotClockSeconds === 'number' ? data.shotClockSeconds : 40,
    decimalSeparator: data.decimalSeparator === '.' ? '.' : ',',
    resetNonce: typeof data.resetNonce === 'number' ? data.resetNonce : 0,
    createdAtMs: toTimestampMs(data.createdAt),
    updatedAtMs: toTimestampMs(data.updatedAt),
  };
}

export function subscribeToTableConfig(
  rawTableId: string,
  onTableData: (docData: FirestoreTableDoc) => void,
  onSyncError?: (err: Error) => void
): () => void {
  const tableId = normalizeTableId(rawTableId);
  const path = `${TABLES_COLLECTION}/${tableId}`;
  const docRef = doc(db, TABLES_COLLECTION, tableId);

  return onSnapshot(
    docRef,
    (snapshot) => {
      if (!snapshot.exists()) return;
      const raw = snapshot.data() as Record<string, unknown>;
      onTableData(mapDocToTablePayload(tableId, raw));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (wrapped) {
        if (onSyncError && wrapped instanceof Error) {
          onSyncError(wrapped);
        }
      }
    }
  );
}

export async function listAdminTables(user: User): Promise<FirestoreTableDoc[]> {
  const isRoot = user.email === BOOTSTRAPPED_ADMIN_EMAIL && user.emailVerified;
  const colRef = collection(db, TABLES_COLLECTION);
  const q = isRoot ? query(colRef) : query(colRef, where('ownerUid', '==', user.uid));

  try {
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapDocToTablePayload(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => a.tableId.localeCompare(b.tableId));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, TABLES_COLLECTION);
  }
}

export async function saveTableConfigToFirestore(
  rawTableId: string,
  rawConfig: MatchConfig,
  user: User,
  triggerReset = false
): Promise<FirestoreTableDoc> {
  const tableId = normalizeTableId(rawTableId);
  const path = `${TABLES_COLLECTION}/${tableId}`;
  const docRef = doc(db, TABLES_COLLECTION, tableId);
  const config = sanitizeMatchConfig(rawConfig);

  try {
    const existingSnap = await getDoc(docRef);

    if (!existingSnap.exists()) {
      const payload = {
        tableId,
        ownerUid: user.uid,
        updatedBy: user.uid,
        ...config,
        resetNonce: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      await setDoc(docRef, payload);
      const refreshed = await getDoc(docRef);
      return mapDocToTablePayload(
        tableId,
        (refreshed.data() as Record<string, unknown>) || payload
      );
    }

    const existingData = existingSnap.data() as Record<string, unknown>;
    const prevNonce =
      typeof existingData.resetNonce === 'number' ? existingData.resetNonce : 0;

    const updatePayload: Record<string, unknown> = {
      ...config,
      updatedBy: user.uid,
      updatedAt: serverTimestamp(),
    };

    if (triggerReset) {
      updatePayload.resetNonce = prevNonce + 1;
    }

    await updateDoc(docRef, updatePayload);
    const refreshed = await getDoc(docRef);
    return mapDocToTablePayload(
      tableId,
      (refreshed.data() as Record<string, unknown>) || existingData
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteTableFromFirestore(rawTableId: string): Promise<void> {
  const tableId = normalizeTableId(rawTableId);
  const path = `${TABLES_COLLECTION}/${tableId}`;
  try {
    await deleteDoc(doc(db, TABLES_COLLECTION, tableId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
