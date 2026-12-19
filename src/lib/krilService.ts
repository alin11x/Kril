import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { INITIAL_CITIES, INITIAL_EQUIPMENT } from '../data/mockData';
import {
  ACTIVE_RESERVATION_STATUSES,
  computeEndDate,
  dateRangesOverlap,
} from './availability';
import {
  calculateBookingPricing,
  clampRentalDays,
  generateBookingReference,
} from './pricing';
import { MAX_LISTING_PHOTOS } from './photoStore';
import {
  auth,
  buildFirestoreErrorInfo,
  db,
  isEmailInFounderAllowlist,
  isFirebaseConfigured,
  OperationType,
} from './firebase';
import type {
  AppNotification,
  AuditLogRecord,
  Booking,
  BookingItemLine,
  BookingStatus,
  CategoryId,
  CautionStatus,
  ChatMessage,
  CityRecord,
  ContactMessageRecord,
  DisputeRecord,
  EquipmentItem,
  NotificationPrefs,
  PaymentMethod,
  PaymentStatus,
  ReportRecord,
  Review,
  StatusHistoryEntry,
  UserProfile,
  UserRole,
  VerificationRequest,
  IdentityDocumentType,
  VerificationStatus,
} from '../types';

export function normalizeRole(val: unknown): UserRole {
  if (val === 'founder') return 'founder';
  if (val === 'admin') return 'admin';
  return 'user';
}

export function normalizeVerificationStatus(val: unknown): VerificationStatus {
  if (val === 'pending' || val === 'verified' || val === 'rejected') {
    return val;
  }
  return 'none';
}

export function normalizeCautionStatus(val: unknown): CautionStatus {
  if (
    val === 'recue' ||
    val === 'restituee' ||
    val === 'retenue_partielle' ||
    val === 'non_perçue' ||
    val === 'perçue' ||
    val === 'restituée' ||
    val === 'retenue' ||
    val === 'en_attente'
  ) {
    return val;
  }
  return 'en_attente';
}

export function normalizePaymentMethod(val: unknown): PaymentMethod {
  if (
    val === 'cmi' ||
    val === 'payzone' ||
    val === 'cash' ||
    val === 'demo_card' ||
    val === 'card' ||
    val === 'bank_transfer' ||
    val === 'cash_agency' ||
    val === 'cash_on_handoff'
  ) {
    return val;
  }
  return 'cash_on_handoff';
}

export function normalizePaymentStatus(val: unknown): PaymentStatus {
  if (
    val === 'authorized' ||
    val === 'paid' ||
    val === 'refunded' ||
    val === 'unpaid' ||
    val === 'paid_demo' ||
    val === 'refunded_demo' ||
    val === 'pending'
  ) {
    return val;
  }
  return 'pending';
}

export function slugifyCity(cityName: string): string {
  const normalized = cityName
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return normalized || `city-${Date.now()}`;
}

export function normalizeCityLabel(cityName: string): string {
  return cityName.trim().replace(/\s+/g, ' ');
}

function timestampToIso(value: unknown): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (typeof value === 'string' && value.length > 0) {
    return value;
  }
  return new Date().toISOString();
}

export const CONDITION_DARIJA_MAP: Record<string, string> = {
  'Comme neuf': 'شبه جديد',
  'Excellent état': 'حالة ممتازة',
  'Bon état': 'حالة جيدة',
  'En révision': 'فالصيانة',
};

export function translateConditionToDarija(condition: string): string {
  return CONDITION_DARIJA_MAP[condition] ?? condition;
}

/**
 * Migrates legacy Booking objects on read without crashing when new fields
 * (endDate, cautionStatus, paymentMethod, paymentStatus, discount breakdown) are absent.
 */
export function migrateBookingOnRead(booking: Booking): Booking {
  const startDate = booking.startDate || new Date().toISOString().slice(0, 10);
  const rentalDays = clampRentalDays(Number(booking.rentalDays || 1));
  return {
    ...booking,
    referenceCode: booking.referenceCode || booking.id,
    startDate,
    rentalDays,
    endDate: booking.endDate || computeEndDate(startDate, rentalDays),
    cautionStatus: normalizeCautionStatus(booking.cautionStatus),
    paymentMethod: normalizePaymentMethod(booking.paymentMethod),
    paymentStatus: normalizePaymentStatus(booking.paymentStatus),
  };
}

const DEFAULT_NOTIFICATION_PREFS: NotificationPrefs = {
  inApp: true,
  email: true,
  bookingUpdates: true,
  messages: true,
};

function mapNotificationPrefs(raw: unknown): NotificationPrefs {
  if (!raw || typeof raw !== 'object') return DEFAULT_NOTIFICATION_PREFS;
  const r = raw as Record<string, unknown>;
  return {
    inApp: r.inApp !== false,
    email: r.email !== false,
    bookingUpdates: r.bookingUpdates !== false,
    messages: r.messages !== false,
  };
}

function mapUserProfileRecord(
  id: string,
  d: Record<string, unknown>
): UserProfile {
  return {
    uid: typeof d.uid === 'string' && d.uid.length > 0 ? d.uid : id,
    displayName: String(d.displayName ?? 'Membre KriL'),
    email: String(d.email ?? ''),
    city: String(d.city ?? 'Casablanca'),
    phone: typeof d.phone === 'string' && d.phone.trim() ? d.phone.trim() : undefined,
    role: normalizeRole(d.role),
    isVerified: Boolean(d.isVerified),
    verificationStatus: normalizeVerificationStatus(d.verificationStatus),
    isBanned: Boolean(d.isBanned),
    banReason: typeof d.banReason === 'string' && d.banReason ? d.banReason : undefined,
    blockedUids: Array.isArray(d.blockedUids)
      ? d.blockedUids.map(String).filter(Boolean)
      : [],
    notificationPrefs: mapNotificationPrefs(d.notificationPrefs),
    createdAt: timestampToIso(d.createdAt),
    updatedAt: timestampToIso(d.updatedAt),
  };
}

const ensureProfileInFlight = new Map<string, Promise<UserProfile>>();

/**
 * Single-flight per uid: sign-up triggers both onAuthStateChanged and the sign-up
 * handler. Two concurrent first-time writes made the second one an "update" that
 * firestore.rules rejects (Missing or insufficient permissions).
 */
export function ensureUserProfile(
  user: User,
  overrides?: { displayName?: string; city?: string }
): Promise<UserProfile> {
  const running = ensureProfileInFlight.get(user.uid);
  if (running) return running;
  const promise = ensureUserProfileOnce(user, overrides).finally(() => {
    ensureProfileInFlight.delete(user.uid);
  });
  ensureProfileInFlight.set(user.uid, promise);
  return promise;
}

async function ensureUserProfileOnce(
  user: User,
  overrides?: { displayName?: string; city?: string }
): Promise<UserProfile> {
  if (!db || !isFirebaseConfigured) {
    throw new Error('FIREBASE_NOT_CONFIGURED');
  }
  const ref = doc(db, 'users', user.uid);
  const canBootstrapFounder =
    user.emailVerified === true && isEmailInFounderAllowlist(user.email);
  if (canBootstrapFounder) {
    try {
      // The ID token must carry email_verified=true for isBootstrapFounder() in the rules.
      await user.getIdToken(true);
    } catch {
      // Non-fatal: bootstrap below degrades gracefully to a standard user.
    }
  }

  try {
    const snap = await getDoc(ref);
    const nowIso = new Date().toISOString();

    if (!snap.exists()) {
      const displayName =
        overrides?.displayName?.trim() ||
        user.displayName?.trim() ||
        user.email?.split('@')[0] ||
        'Membre KriL';
      const city = overrides?.city?.trim() || 'Casablanca';
      const basePayload = {
        uid: user.uid,
        displayName,
        email: (user.email ?? '').trim().toLowerCase(),
        city,
        isVerified: false,
        verificationStatus: 'none' as const,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      let resolvedRole: UserRole = 'user';
      if (canBootstrapFounder) {
        try {
          await setDoc(ref, { ...basePayload, role: 'founder' });
          resolvedRole = 'founder';
        } catch {
          // If firestore.rules does not yet contain this email in isBootstrapFounder(),
          // create a standard user profile so sign-in never fails.
          await setDoc(ref, { ...basePayload, role: 'user' });
          resolvedRole = 'user';
        }
      } else {
        await setDoc(ref, { ...basePayload, role: 'user' });
      }

      return {
        uid: user.uid,
        displayName,
        email: (user.email ?? '').trim().toLowerCase(),
        city,
        role: resolvedRole,
        isVerified: false,
        verificationStatus: 'none',
        createdAt: nowIso,
        updatedAt: nowIso,
      };
    }

    const existing = snap.data();
    const nextDisplayName =
      overrides?.displayName?.trim() ||
      existing.displayName ||
      user.displayName ||
      'Membre KriL';
    const nextCity = overrides?.city?.trim() || existing.city || 'Casablanca';
    let currentRole = normalizeRole(existing.role);

    if (currentRole === 'user' && canBootstrapFounder) {
      try {
        await updateDoc(ref, {
          role: 'founder',
          updatedAt: serverTimestamp(),
        });
        currentRole = 'founder';
      } catch {
        // Gracefully remain 'user' until isBootstrapFounder() in firestore.rules includes this email
      }
    }

    if (overrides?.displayName || overrides?.city) {
      await updateDoc(ref, {
        displayName: nextDisplayName,
        city: nextCity,
        updatedAt: serverTimestamp(),
      });
    }

    return mapUserProfileRecord(user.uid, {
      ...existing,
      role: currentRole,
      displayName: nextDisplayName,
      city: nextCity,
      updatedAt: nowIso,
    });
  } catch (err) {
    buildFirestoreErrorInfo(err, OperationType.WRITE, `users/${user.uid}`);
    throw err;
  }
}

export async function updateUserPhoneInFirestore(
  uid: string,
  phone: string
): Promise<void> {
  if (!db || !isFirebaseConfigured) return;
  try {
    await updateDoc(doc(db, 'users', uid), {
      phone: phone.trim(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    buildFirestoreErrorInfo(err, OperationType.UPDATE, `users/${uid}`);
    throw err;
  }
}

export async function updateUserNotificationPrefsInFirestore(
  uid: string,
  notificationPrefs: NotificationPrefs
): Promise<void> {
  if (!db || !isFirebaseConfigured) return;
  try {
    await updateDoc(doc(db, 'users', uid), {
      notificationPrefs,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    buildFirestoreErrorInfo(err, OperationType.UPDATE, `users/${uid}`);
    throw err;
  }
}

export async function updateBlockedUsersInFirestore(
  uid: string,
  blockedUids: string[]
): Promise<void> {
  if (!db || !isFirebaseConfigured) return;
  try {
    await updateDoc(doc(db, 'users', uid), {
      blockedUids: Array.from(new Set(blockedUids.filter(Boolean))).slice(0, 100),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    buildFirestoreErrorInfo(err, OperationType.UPDATE, `users/${uid}`);
    throw err;
  }
}

export function subscribeToUserProfile(
  uid: string,
  onData: (profile: UserProfile | null) => void,
  onError: (err: Error) => void
): Unsubscribe {
  if (!db || !isFirebaseConfigured) {
    return () => {};
  }
  const path = `users/${uid}`;
  return onSnapshot(
    doc(db, 'users', uid),
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      onData(mapUserProfileRecord(snap.id, snap.data()));
    },
    (error) => {
      const info = buildFirestoreErrorInfo(error, OperationType.GET, path);
      console.error('Firestore User Profile Error:', JSON.stringify(info));
      onError(error);
    }
  );
}

const ROLE_SORT_ORDER: Record<UserRole, number> = {
  founder: 0,
  admin: 1,
  user: 2,
};

export function subscribeToAllUsers(
  onData: (users: UserProfile[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  if (!db || !isFirebaseConfigured) {
    return () => {};
  }
  const q = query(collection(db, 'users'), limit(200));
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs.map((docSnap) =>
        mapUserProfileRecord(docSnap.id, docSnap.data())
      );
      list.sort(
        (a, b) =>
          ROLE_SORT_ORDER[a.role] - ROLE_SORT_ORDER[b.role] ||
          a.displayName.localeCompare(b.displayName)
      );
      onData(list);
    },
    (error) => {
      const info = buildFirestoreErrorInfo(error, OperationType.LIST, 'users');
      console.error('Firestore Users List Error:', JSON.stringify(info));
      onError(error);
    }
  );
}

export async function lookupUserByEmailOrUid(
  rawQuery: string
): Promise<UserProfile | null> {
  if (!db || !isFirebaseConfigured) {
    throw new Error('FIREBASE_NOT_CONFIGURED');
  }
  const trimmed = rawQuery.trim();
  if (!trimmed) return null;

  try {
    if (trimmed.includes('@')) {
      const lowered = trimmed.toLowerCase();
      const qLower = query(
        collection(db, 'users'),
        where('email', '==', lowered),
        limit(1)
      );
      const snapLower = await getDocs(qLower);
      if (!snapLower.empty) {
        const docSnap = snapLower.docs[0];
        return mapUserProfileRecord(docSnap.id, docSnap.data());
      }
      if (trimmed !== lowered) {
        const qExact = query(
          collection(db, 'users'),
          where('email', '==', trimmed),
          limit(1)
        );
        const snapExact = await getDocs(qExact);
        if (!snapExact.empty) {
          const docSnap = snapExact.docs[0];
          return mapUserProfileRecord(docSnap.id, docSnap.data());
        }
      }
      return null;
    }

    const userSnap = await getDoc(doc(db, 'users', trimmed));
    if (!userSnap.exists()) return null;
    return mapUserProfileRecord(userSnap.id, userSnap.data());
  } catch (err) {
    buildFirestoreErrorInfo(err, OperationType.GET, `users/${trimmed}`);
    throw err;
  }
}

export async function updateUserRoleInFirestore(
  targetUid: string,
  nextRole: 'user' | 'admin'
): Promise<void> {
  if (!db || !isFirebaseConfigured) {
    throw new Error('FIREBASE_NOT_CONFIGURED');
  }
  if (auth?.currentUser?.uid === targetUid) {
    throw new Error('SELF_ROLE_PROTECTED');
  }
  const targetRef = doc(db, 'users', targetUid);
  try {
    const snap = await getDoc(targetRef);
    if (!snap.exists()) {
      throw new Error('USER_NOT_FOUND');
    }
    if (normalizeRole(snap.data().role) === 'founder') {
      throw new Error('FOUNDER_ROLE_PROTECTED');
    }
    await updateDoc(targetRef, {
      role: nextRole,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    buildFirestoreErrorInfo(err, OperationType.UPDATE, `users/${targetUid}`);
    throw err;
  }
}

export function subscribeToEquipment(
  onData: (items: EquipmentItem[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  if (!db || !isFirebaseConfigured) {
    return () => {};
  }
  const q = query(collection(db, 'equipment'), limit(120));
  return onSnapshot(
    q,
    (snapshot) => {
      const list: EquipmentItem[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        const condition = String(d.condition ?? 'Bon état');
        const rawImageUrls = Array.isArray(d.imageUrls)
          ? d.imageUrls.map(String).filter((u) => u.length > 0).slice(0, MAX_LISTING_PHOTOS)
          : [];
        const coverThumb =
          typeof d.coverThumb === 'string' && d.coverThumb.trim()
            ? d.coverThumb.trim()
            : undefined;
        const primaryImage = d.imageUrl
          ? String(d.imageUrl)
          : coverThumb || rawImageUrls[0];
        const normalizedImageUrls =
          rawImageUrls.length > 0
            ? rawImageUrls
            : primaryImage
              ? [primaryImage]
              : undefined;

        return {
          id: docSnap.id,
          title: String(d.title ?? ''),
          titleDarija: String(d.titleDarija ?? d.title ?? ''),
          category: d.category as CategoryId,
          city: String(d.city ?? 'Casablanca'),
          dailyPriceMad: Number(d.dailyPriceMad ?? 0),
          cautionMad: Number(d.cautionMad ?? 0),
          availableUnits: Math.max(0, Number(d.availableUnits ?? 0)),
          condition,
          conditionDarija: String(
            d.conditionDarija ?? translateConditionToDarija(condition)
          ),
          ownerId: d.ownerId ? String(d.ownerId) : undefined,
          ownerName: String(d.ownerName ?? 'Propriétaire KriL'),
          ownerVerified: Boolean(d.ownerVerified),
          description: String(d.description ?? ''),
          descriptionDarija: String(d.descriptionDarija ?? d.description ?? ''),
          specs: Array.isArray(d.specs) ? d.specs.map(String) : [],
          specsDarija: Array.isArray(d.specsDarija)
            ? d.specsDarija.map(String)
            : Array.isArray(d.specs)
              ? d.specs.map(String)
              : [],
          imageUrl: primaryImage,
          imageUrls: normalizedImageUrls,
          coverThumb,
          photoCount:
            typeof d.photoCount === 'number'
              ? d.photoCount
              : normalizedImageUrls?.length ?? 0,
          isPaused: Boolean(d.isPaused),
          averageRating:
            typeof d.averageRating === 'number' ? d.averageRating : undefined,
          reviewCount:
            typeof d.reviewCount === 'number' ? d.reviewCount : undefined,
          viewCount: typeof d.viewCount === 'number' ? d.viewCount : undefined,
          seed: Boolean(d.seed),
          illustrationKey: d.illustrationKey,
          createdAt: timestampToIso(d.createdAt),
          updatedAt: timestampToIso(d.updatedAt),
        };
      });
      list.sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? ''));
      onData(list);
    },
    (error) => {
      const info = buildFirestoreErrorInfo(error, OperationType.LIST, 'equipment');
      console.error('Firestore Equipment Error:', JSON.stringify(info));
      onError(error);
    }
  );
}

export function subscribeToCities(
  onData: (cities: CityRecord[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  if (!db || !isFirebaseConfigured) {
    return () => {};
  }
  const q = query(collection(db, 'cities'), limit(100));
  return onSnapshot(
    q,
    (snapshot) => {
      const list: CityRecord[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          name: String(d.name ?? docSnap.id),
          createdAt: timestampToIso(d.createdAt),
          createdBy: d.createdBy ? String(d.createdBy) : undefined,
        };
      });
      onData(list);
    },
    (error) => {
      const info = buildFirestoreErrorInfo(error, OperationType.LIST, 'cities');
      console.error('Firestore Cities Error:', JSON.stringify(info));
      onError(error);
    }
  );
}

function mapBookingDoc(docSnap: {
  id: string;
  data: () => Record<string, unknown>;
}): Booking {
  const d = docSnap.data();
  const customerUid = d.customerUid
    ? String(d.customerUid)
    : d.userId
      ? String(d.userId)
      : undefined;
  const raw: Booking = {
    id: docSnap.id,
    referenceCode:
      typeof d.referenceCode === 'string' && d.referenceCode.trim()
        ? d.referenceCode.trim()
        : docSnap.id,
    customerUid,
    userId: d.userId ? String(d.userId) : customerUid,
    userEmail: d.userEmail ? String(d.userEmail) : undefined,
    ownerIds: Array.isArray(d.ownerIds) ? d.ownerIds.map(String) : [],
    ownerPhone:
      typeof d.ownerPhone === 'string' && d.ownerPhone.trim()
        ? d.ownerPhone.trim()
        : undefined,
    createdAt: timestampToIso(d.createdAt),
    updatedAt: d.updatedAt ? timestampToIso(d.updatedAt) : undefined,
    fullName: String(d.fullName ?? ''),
    phone: String(d.phone ?? ''),
    city: String(d.city ?? 'Casablanca'),
    startDate: String(d.startDate ?? ''),
    endDate: typeof d.endDate === 'string' ? d.endDate : undefined,
    rentalDays: Number(d.rentalDays ?? 1),
    items: Array.isArray(d.items)
      ? d.items.map((line: BookingItemLine) => ({
          equipmentId: String(line.equipmentId ?? ''),
          title: String(line.title ?? ''),
          quantity: Number(line.quantity ?? 1),
          dailyPriceMad: Number(line.dailyPriceMad ?? 0),
          cautionMad: Number(line.cautionMad ?? 0),
        }))
      : [],
    rawSubtotalMad:
      typeof d.rawSubtotalMad === 'number' ? d.rawSubtotalMad : undefined,
    discountPercent:
      typeof d.discountPercent === 'number' ? d.discountPercent : undefined,
    discountMad: typeof d.discountMad === 'number' ? d.discountMad : undefined,
    rentalSubtotalMad: Number(d.rentalSubtotalMad ?? 0),
    totalCautionMad: Number(d.totalCautionMad ?? 0),
    status: (d.status as BookingStatus) ?? 'En attente',
    statusHistory: Array.isArray(d.statusHistory)
      ? (d.statusHistory as StatusHistoryEntry[])
      : undefined,
    cautionStatus: normalizeCautionStatus(d.cautionStatus),
    paymentMethod: normalizePaymentMethod(d.paymentMethod),
    paymentStatus: normalizePaymentStatus(d.paymentStatus),
    paymentProvider:
      typeof d.paymentProvider === 'string' && d.paymentProvider.trim()
        ? d.paymentProvider.trim()
        : undefined,
    paymentLast4:
      typeof d.paymentLast4 === 'string' && d.paymentLast4.trim()
        ? d.paymentLast4.trim()
        : undefined,
    serviceFeeMad:
      typeof d.serviceFeeMad === 'number' ? d.serviceFeeMad : undefined,
    ownerConfirmedAt: d.ownerConfirmedAt
      ? timestampToIso(d.ownerConfirmedAt)
      : undefined,
    cancelledBy:
      typeof d.cancelledBy === 'string' && d.cancelledBy.trim()
        ? d.cancelledBy.trim()
        : undefined,
    cancelReason:
      typeof d.cancelReason === 'string' && d.cancelReason.trim()
        ? d.cancelReason.trim()
        : undefined,
  };
  return migrateBookingOnRead(raw);
}

export function subscribeToBookings(
  uid: string,
  canViewAll: boolean,
  onData: (bookings: Booking[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  if (!db || !isFirebaseConfigured) {
    return () => {};
  }

  if (canViewAll) {
    const qAll = query(collection(db, 'bookings'), limit(150));
    return onSnapshot(
      qAll,
      (snapshot) => {
        const list = snapshot.docs.map(mapBookingDoc);
        list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        onData(list);
      },
      (error) => {
        const info = buildFirestoreErrorInfo(error, OperationType.LIST, 'bookings');
        console.error('Firestore Bookings Error:', JSON.stringify(info));
        onError(error);
      }
    );
  }

  const customerMap = new Map<string, Booking>();
  const legacyUserMap = new Map<string, Booking>();
  const ownerMap = new Map<string, Booking>();

  const emitMerged = () => {
    const merged = new Map<string, Booking>();
    for (const b of customerMap.values()) merged.set(b.id, b);
    for (const b of legacyUserMap.values()) merged.set(b.id, b);
    for (const b of ownerMap.values()) merged.set(b.id, b);
    const list = Array.from(merged.values());
    list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    onData(list);
  };

  const handleErr = (error: Error) => {
    const info = buildFirestoreErrorInfo(error, OperationType.LIST, 'bookings');
    console.error('Firestore Bookings Error:', JSON.stringify(info));
    onError(error);
  };

  const unsubCustomer = onSnapshot(
    query(collection(db, 'bookings'), where('customerUid', '==', uid), limit(100)),
    (snapshot) => {
      customerMap.clear();
      for (const docSnap of snapshot.docs) {
        const mapped = mapBookingDoc(docSnap);
        customerMap.set(mapped.id, mapped);
      }
      emitMerged();
    },
    handleErr
  );

  const unsubLegacy = onSnapshot(
    query(collection(db, 'bookings'), where('userId', '==', uid), limit(100)),
    (snapshot) => {
      legacyUserMap.clear();
      for (const docSnap of snapshot.docs) {
        const mapped = mapBookingDoc(docSnap);
        legacyUserMap.set(mapped.id, mapped);
      }
      emitMerged();
    },
    handleErr
  );

  const unsubOwner = onSnapshot(
    query(
      collection(db, 'bookings'),
      where('ownerIds', 'array-contains', uid),
      limit(100)
    ),
    (snapshot) => {
      ownerMap.clear();
      for (const docSnap of snapshot.docs) {
        const mapped = mapBookingDoc(docSnap);
        ownerMap.set(mapped.id, mapped);
      }
      emitMerged();
    },
    handleErr
  );

  return () => {
    unsubCustomer();
    unsubLegacy();
    unsubOwner();
  };
}

export async function addCityToFirestore(
  rawCityName: string,
  createdBy?: string
): Promise<string> {
  const cleaned = normalizeCityLabel(rawCityName);
  if (!cleaned) throw new Error('EMPTY_CITY');
  if (!db || !isFirebaseConfigured) return cleaned;

  const slug = slugifyCity(cleaned);
  const cityRef = doc(db, 'cities', slug);
  try {
    const existing = await getDoc(cityRef);
    if (!existing.exists()) {
      await setDoc(cityRef, {
        name: cleaned,
        createdBy: createdBy ?? 'system',
        createdAt: serverTimestamp(),
      });
    }
    return existing.exists() ? String(existing.data().name ?? cleaned) : cleaned;
  } catch (err) {
    buildFirestoreErrorInfo(err, OperationType.WRITE, `cities/${slug}`);
    throw err;
  }
}

export async function seedInitialCatalogAndCities(
  currentUid?: string
): Promise<void> {
  if (!db || !isFirebaseConfigured) return;

  try {
    const existingEq = await getDocs(query(collection(db, 'equipment'), limit(1)));
    const batch = writeBatch(db);

    for (const cityName of INITIAL_CITIES) {
      const slug = slugifyCity(cityName);
      batch.set(
        doc(db, 'cities', slug),
        {
          name: cityName,
          createdBy: currentUid ?? 'seed',
          createdAt: serverTimestamp(),
        },
        { merge: true }
      );
    }

    if (existingEq.empty) {
      for (const item of INITIAL_EQUIPMENT) {
        batch.set(doc(db, 'equipment', item.id), {
          ...item,
          ownerId: currentUid ?? item.ownerId ?? 'kril-seed-owner',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }

    await batch.commit();
  } catch (err) {
    buildFirestoreErrorInfo(err, OperationType.WRITE, 'equipment');
    throw err;
  }
}

export interface CreateEquipmentInput {
  title: string;
  category: CategoryId;
  city: string;
  dailyPriceMad: number;
  cautionMad: number;
  availableUnits: number;
  condition: string;
  description: string;
  specs: string[];
  imageUrl?: string;
  imageUrls?: string[];
  coverThumb?: string;
  isPaused?: boolean;
}

function isInlineDataUrl(url: string): boolean {
  return /^data:image\//i.test(url.trim());
}

export async function syncEquipmentPhotosInFirestore(
  equipmentId: string,
  ownerUid: string,
  photos: string[],
  coverThumbOverride?: string
): Promise<{ coverThumb?: string; remoteUrls: string[]; photoCount: number }> {
  const clean = photos
    .map((u) => u.trim())
    .filter((u) => u.length > 0)
    .slice(0, MAX_LISTING_PHOTOS);

  const inlinePhotos = clean.filter(isInlineDataUrl);
  const remoteUrls = clean.filter((u) => !isInlineDataUrl(u));
  const coverCandidate =
    coverThumbOverride?.trim() ||
    (inlinePhotos[0] && inlinePhotos[0].length <= 60000 ? inlinePhotos[0] : undefined) ||
    remoteUrls[0];

  if (!db || !isFirebaseConfigured || !equipmentId) {
    return {
      coverThumb: coverCandidate,
      remoteUrls,
      photoCount: clean.length,
    };
  }

  const firestore = db;
  const photosCol = collection(firestore, 'equipment', equipmentId, 'photos');
  const existingSnap = await getDocs(photosCol);
  const batch = writeBatch(firestore);
  for (const existingDoc of existingSnap.docs) {
    batch.delete(existingDoc.ref);
  }

  clean.forEach((dataOrUrl, index) => {
    const photoId = `photo_${index}_${Date.now()}`;
    batch.set(doc(firestore, 'equipment', equipmentId, 'photos', photoId), {
      equipmentId,
      dataUrl: dataOrUrl,
      width: 1280,
      height: 960,
      sizeBytes: dataOrUrl.length,
      order: index,
      createdBy: ownerUid,
      createdAt: serverTimestamp(),
    });
  });

  batch.update(doc(firestore, 'equipment', equipmentId), {
    ...(coverCandidate ? { coverThumb: coverCandidate, imageUrl: coverCandidate } : {}),
    imageUrls: remoteUrls.length > 0 ? remoteUrls : coverCandidate ? [coverCandidate] : [],
    photoCount: clean.length,
    updatedAt: serverTimestamp(),
  });

  await batch.commit();

  return {
    coverThumb: coverCandidate,
    remoteUrls,
    photoCount: clean.length,
  };
}

export async function createEquipmentListing(
  input: CreateEquipmentInput,
  owner: { uid: string; displayName: string; isVerified?: boolean }
): Promise<string> {
  if (!db || !isFirebaseConfigured) {
    throw new Error('FIREBASE_NOT_CONFIGURED');
  }

  const cityName = await addCityToFirestore(input.city, owner.uid);
  const title = input.title.trim();
  const description = input.description.trim();
  const gallery = (input.imageUrls ?? [])
    .map((u) => u.trim())
    .filter((u) => u.length > 0)
    .slice(0, MAX_LISTING_PHOTOS);

  const remoteGallery = gallery.filter((u) => !isInlineDataUrl(u));
  const rawCoverUrl = input.imageUrl?.trim();
  const safeRemoteCover =
    rawCoverUrl && !isInlineDataUrl(rawCoverUrl) ? rawCoverUrl : remoteGallery[0];
  const coverThumb =
    input.coverThumb?.trim() ||
    (rawCoverUrl && isInlineDataUrl(rawCoverUrl) && rawCoverUrl.length <= 60000
      ? rawCoverUrl
      : undefined) ||
    safeRemoteCover;
  const lightweightUrls =
    remoteGallery.length > 0
      ? remoteGallery
      : coverThumb
        ? [coverThumb]
        : undefined;

  try {
    const docRef = await addDoc(collection(db, 'equipment'), {
      title,
      titleDarija: title,
      category: input.category,
      city: cityName,
      dailyPriceMad: Math.max(1, Math.round(input.dailyPriceMad)),
      cautionMad: Math.max(0, Math.round(input.cautionMad)),
      availableUnits: Math.max(1, Math.round(input.availableUnits)),
      condition: input.condition,
      conditionDarija: translateConditionToDarija(input.condition),
      ownerId: owner.uid,
      ownerName: owner.displayName,
      ownerVerified: Boolean(owner.isVerified),
      description,
      descriptionDarija: description,
      specs: input.specs,
      specsDarija: input.specs,
      isPaused: Boolean(input.isPaused),
      photoCount: gallery.length,
      ...(coverThumb ? { coverThumb, imageUrl: coverThumb } : {}),
      ...(lightweightUrls ? { imageUrls: lightweightUrls } : {}),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    if (gallery.length > 0) {
      await syncEquipmentPhotosInFirestore(
        docRef.id,
        owner.uid,
        gallery,
        input.coverThumb
      );
    }

    return docRef.id;
  } catch (err) {
    buildFirestoreErrorInfo(err, OperationType.CREATE, 'equipment');
    throw err;
  }
}

export async function updateEquipmentFields(
  equipmentId: string,
  patch: Partial<
    Pick<
      EquipmentItem,
      | 'title'
      | 'category'
      | 'city'
      | 'dailyPriceMad'
      | 'cautionMad'
      | 'availableUnits'
      | 'condition'
      | 'description'
      | 'specs'
      | 'imageUrl'
      | 'imageUrls'
      | 'coverThumb'
      | 'photoCount'
      | 'isPaused'
    >
  >
): Promise<void> {
  if (!db || !isFirebaseConfigured) return;

  const updates: Record<string, unknown> = {
    ...patch,
    updatedAt: serverTimestamp(),
  };

  if (patch.title) {
    updates.titleDarija = patch.title;
  }
  if (patch.description) {
    updates.descriptionDarija = patch.description;
  }
  if (Array.isArray(patch.specs)) {
    updates.specsDarija = patch.specs;
  }
  if (patch.condition) {
    updates.conditionDarija = translateConditionToDarija(patch.condition);
  }
  if (patch.city) {
    updates.city = await addCityToFirestore(patch.city);
  }
  if (Array.isArray(patch.imageUrls)) {
    const clean = patch.imageUrls.filter(Boolean).slice(0, MAX_LISTING_PHOTOS);
    const remoteOnly = clean.filter((u) => !isInlineDataUrl(u));
    const safeThumb =
      patch.coverThumb ||
      remoteOnly[0] ||
      (clean[0] && clean[0].length <= 60000 ? clean[0] : undefined);
    updates.imageUrls =
      remoteOnly.length > 0 ? remoteOnly : safeThumb ? [safeThumb] : [];
    if (safeThumb) {
      updates.imageUrl = safeThumb;
      updates.coverThumb = safeThumb;
    }
    updates.photoCount = clean.length;
  }

  try {
    await updateDoc(doc(db, 'equipment', equipmentId), updates);
  } catch (err) {
    buildFirestoreErrorInfo(err, OperationType.UPDATE, `equipment/${equipmentId}`);
    throw err;
  }
}

export async function toggleEquipmentPauseInFirestore(
  equipmentId: string,
  isPaused: boolean
): Promise<void> {
  if (!db || !isFirebaseConfigured) return;
  await updateEquipmentFields(equipmentId, { isPaused });
}

export async function deleteEquipmentListing(equipmentId: string): Promise<void> {
  if (!db || !isFirebaseConfigured) return;
  try {
    const photosSnap = await getDocs(
      collection(db, 'equipment', equipmentId, 'photos')
    );
    if (!photosSnap.empty) {
      const batch = writeBatch(db);
      for (const pDoc of photosSnap.docs) {
        batch.delete(pDoc.ref);
      }
      await batch.commit();
    }
    await deleteDoc(doc(db, 'equipment', equipmentId));
  } catch (err) {
    buildFirestoreErrorInfo(err, OperationType.DELETE, `equipment/${equipmentId}`);
    throw err;
  }
}

export async function incrementEquipmentViewCountInFirestore(
  equipmentId: string
): Promise<void> {
  if (!db || !isFirebaseConfigured || !equipmentId) return;
  try {
    await updateDoc(doc(db, 'equipment', equipmentId), {
      viewCount: increment(1),
    });
  } catch {
    // Non-critical analytics update; ignore permission/offline errors silently
  }
}

export async function syncEquipmentRatingInFirestore(
  equipmentId: string,
  averageRating: number,
  reviewCount: number
): Promise<void> {
  if (!db || !isFirebaseConfigured || !equipmentId) return;
  try {
    await updateDoc(doc(db, 'equipment', equipmentId), {
      averageRating: Math.max(0, Math.min(5, Math.round(averageRating * 10) / 10)),
      reviewCount: Math.max(0, Math.round(reviewCount)),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    console.warn('Could not sync equipment rating aggregate:', err);
  }
}

export async function createAtomicBooking(
  payload: {
    fullName: string;
    phone: string;
    city: string;
    startDate: string;
    rentalDays: number;
    paymentMethod?: PaymentMethod;
    paymentStatus?: PaymentStatus;
    paymentProvider?: string;
    paymentLast4?: string;
  },
  cartLines: { equipmentId: string; quantity: number }[],
  user: { uid: string; email?: string | null },
  existingBookings: Booking[] = []
): Promise<Booking> {
  if (!db || !isFirebaseConfigured) {
    throw new Error('FIREBASE_NOT_CONFIGURED');
  }
  const firestore = db;

  const bookingCode = generateBookingReference();
  const bookingRef = doc(firestore, 'bookings', bookingCode);
  const safeDays = clampRentalDays(payload.rentalDays);
  const endDate = computeEndDate(payload.startDate, safeDays);
  const paymentMethod = payload.paymentMethod ?? 'cash_on_handoff';
  const paymentStatus = payload.paymentStatus ?? 'pending';
  const nowIso = new Date().toISOString();

  try {
    const result = await runTransaction(firestore, async (tx) => {
      const lineSnapshots: {
        ref: ReturnType<typeof doc>;
        currentUnits: number;
        line: BookingItemLine;
        quantity: number;
      }[] = [];
      const ownerIdSet = new Set<string>();

      for (const entry of cartLines) {
        const eqRef = doc(firestore, 'equipment', entry.equipmentId);
        const eqSnap = await tx.get(eqRef);
        if (!eqSnap.exists()) {
          throw new Error(`ITEM_NOT_FOUND:${entry.equipmentId}`);
        }
        const eqData = eqSnap.data();
        if (eqData.isPaused) {
          throw new Error(`LISTING_PAUSED:${String(eqData.title ?? entry.equipmentId)}`);
        }
        const availableUnits = Number(eqData.availableUnits ?? 0);
        if (availableUnits < entry.quantity) {
          throw new Error(
            `INSUFFICIENT_STOCK:${String(eqData.title ?? entry.equipmentId)}`
          );
        }

        const overlappingReserved = existingBookings.reduce((sum, b) => {
          if (!ACTIVE_RESERVATION_STATUSES.has(b.status)) return sum;
          const bEnd = b.endDate || computeEndDate(b.startDate, b.rentalDays);
          if (!dateRangesOverlap(payload.startDate, endDate, b.startDate, bEnd)) {
            return sum;
          }
          const matchedLine = b.items.find(
            (l) => l.equipmentId === entry.equipmentId
          );
          return sum + (matchedLine?.quantity ?? 0);
        }, 0);

        const activeConfirmedTotal = existingBookings.reduce((sum, b) => {
          if (!ACTIVE_RESERVATION_STATUSES.has(b.status)) return sum;
          const matchedLine = b.items.find(
            (l) => l.equipmentId === entry.equipmentId
          );
          return sum + (matchedLine?.quantity ?? 0);
        }, 0);

        const poolCapacity = availableUnits + activeConfirmedTotal;
        if (overlappingReserved + entry.quantity > poolCapacity) {
          throw new Error(
            `DATE_OVERLAP:${String(eqData.title ?? entry.equipmentId)}`
          );
        }

        if (typeof eqData.ownerId === 'string' && eqData.ownerId.trim()) {
          ownerIdSet.add(eqData.ownerId.trim());
        }

        lineSnapshots.push({
          ref: eqRef,
          currentUnits: availableUnits,
          quantity: entry.quantity,
          line: {
            equipmentId: entry.equipmentId,
            title: String(eqData.title ?? ''),
            quantity: entry.quantity,
            dailyPriceMad: Number(eqData.dailyPriceMad ?? 0),
            cautionMad: Number(eqData.cautionMad ?? 0),
          },
        });
      }

      if (ownerIdSet.size > 1) {
        throw new Error('MIXED_OWNERS');
      }

      const items = lineSnapshots.map((s) => s.line);
      const ownerIds = Array.from(ownerIdSet);
      const pricing = calculateBookingPricing(items, safeDays);
      const initialHistory: StatusHistoryEntry[] = [
        {
          status: 'En attente',
          at: nowIso,
          byUid: user.uid,
        },
      ];

      for (const snapInfo of lineSnapshots) {
        tx.update(snapInfo.ref, {
          availableUnits: Math.max(0, snapInfo.currentUnits - snapInfo.quantity),
          updatedAt: serverTimestamp(),
        });
      }

      const bookingDocData = {
        referenceCode: bookingCode,
        customerUid: user.uid,
        userId: user.uid,
        userEmail: user.email ?? '',
        ownerIds,
        fullName: payload.fullName.trim(),
        phone: payload.phone,
        city: normalizeCityLabel(payload.city),
        startDate: payload.startDate,
        endDate,
        rentalDays: safeDays,
        items,
        rawSubtotalMad: pricing.rawSubtotalMad,
        discountPercent: pricing.discountPercent,
        discountMad: pricing.discountMad,
        rentalSubtotalMad: pricing.rentalSubtotalMad,
        totalCautionMad: pricing.totalCautionMad,
        status: 'En attente' as BookingStatus,
        statusHistory: initialHistory,
        cautionStatus: 'en_attente' as CautionStatus,
        paymentMethod,
        paymentStatus,
        ...(payload.paymentProvider ? { paymentProvider: payload.paymentProvider } : {}),
        ...(payload.paymentLast4 ? { paymentLast4: payload.paymentLast4 } : {}),
        serviceFeeMad: pricing.serviceFeeMad,
        createdAt: serverTimestamp(),
      };

      tx.set(bookingRef, bookingDocData);

      return {
        id: bookingCode,
        referenceCode: bookingCode,
        customerUid: user.uid,
        userId: user.uid,
        userEmail: user.email ?? '',
        ownerIds,
        createdAt: nowIso,
        fullName: bookingDocData.fullName,
        phone: bookingDocData.phone,
        city: bookingDocData.city,
        startDate: bookingDocData.startDate,
        endDate,
        rentalDays: safeDays,
        items,
        rawSubtotalMad: pricing.rawSubtotalMad,
        discountPercent: pricing.discountPercent,
        discountMad: pricing.discountMad,
        rentalSubtotalMad: pricing.rentalSubtotalMad,
        totalCautionMad: pricing.totalCautionMad,
        status: 'En attente' as BookingStatus,
        statusHistory: initialHistory,
        cautionStatus: 'en_attente' as CautionStatus,
        paymentMethod,
        paymentStatus,
        ...(payload.paymentProvider ? { paymentProvider: payload.paymentProvider } : {}),
        ...(payload.paymentLast4 ? { paymentLast4: payload.paymentLast4 } : {}),
        serviceFeeMad: pricing.serviceFeeMad,
      };
    });

    return result;
  } catch (err) {
    buildFirestoreErrorInfo(err, OperationType.WRITE, `bookings/${bookingCode}`);
    throw err;
  }
}

export async function updateBookingStatusInFirestore(
  bookingId: string,
  status: BookingStatus,
  extras?: {
    ownerPhone?: string;
    paymentStatus?: PaymentStatus;
    cautionStatus?: CautionStatus;
    statusHistory?: StatusHistoryEntry[];
    ownerConfirmedAt?: string;
    cancelledBy?: string;
    cancelReason?: string;
  }
): Promise<void> {
  if (!db || !isFirebaseConfigured) return;
  try {
    const patch: Record<string, unknown> = {
      status,
      updatedAt: serverTimestamp(),
    };
    if (extras?.ownerPhone) {
      patch.ownerPhone = extras.ownerPhone;
    }
    if (extras?.paymentStatus) {
      patch.paymentStatus = extras.paymentStatus;
    }
    if (extras?.cautionStatus) {
      patch.cautionStatus = extras.cautionStatus;
    }
    if (Array.isArray(extras?.statusHistory)) {
      patch.statusHistory = extras.statusHistory;
    }
    if (extras?.ownerConfirmedAt) {
      patch.ownerConfirmedAt = extras.ownerConfirmedAt;
    }
    if (extras?.cancelledBy) {
      patch.cancelledBy = extras.cancelledBy;
    }
    if (extras?.cancelReason) {
      patch.cancelReason = extras.cancelReason.trim().slice(0, 500);
    }
    await updateDoc(doc(db, 'bookings', bookingId), patch);
  } catch (err) {
    buildFirestoreErrorInfo(err, OperationType.UPDATE, `bookings/${bookingId}`);
    throw err;
  }
}

export async function updateBookingCautionInFirestore(
  bookingId: string,
  cautionStatus: CautionStatus
): Promise<void> {
  if (!db || !isFirebaseConfigured) return;
  try {
    await updateDoc(doc(db, 'bookings', bookingId), {
      cautionStatus,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    buildFirestoreErrorInfo(err, OperationType.UPDATE, `bookings/${bookingId}`);
    throw err;
  }
}

// =========================================================================
// Reviews
// =========================================================================

export function subscribeToReviews(
  onData: (reviews: Review[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  if (!db || !isFirebaseConfigured) {
    return () => {};
  }
  const q = query(collection(db, 'reviews'), limit(200));
  return onSnapshot(
    q,
    (snapshot) => {
      const list: Review[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          bookingId: String(d.bookingId ?? ''),
          equipmentId: String(d.equipmentId ?? ''),
          equipmentTitle: String(d.equipmentTitle ?? ''),
          ownerId: String(d.ownerId ?? ''),
          ownerName: String(d.ownerName ?? ''),
          authorUid: String(d.authorUid ?? ''),
          authorName: String(d.authorName ?? 'Membre KriL'),
          authorCity: d.authorCity ? String(d.authorCity) : undefined,
          itemRating: Math.max(1, Math.min(5, Number(d.itemRating ?? 5))),
          ownerRating: Math.max(1, Math.min(5, Number(d.ownerRating ?? 5))),
          comment: String(d.comment ?? ''),
          createdAt: timestampToIso(d.createdAt),
          updatedAt: d.updatedAt ? timestampToIso(d.updatedAt) : undefined,
        };
      });
      list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      onData(list);
    },
    (error) => {
      const info = buildFirestoreErrorInfo(error, OperationType.LIST, 'reviews');
      console.error('Firestore Reviews Error:', JSON.stringify(info));
      onError(error);
    }
  );
}

export async function createReviewInFirestore(
  input: Omit<Review, 'id' | 'createdAt'>
): Promise<Review> {
  if (!db || !isFirebaseConfigured) {
    throw new Error('FIREBASE_NOT_CONFIGURED');
  }
  const reviewId = `${input.bookingId}_${input.authorUid}`;
  const reviewRef = doc(db, 'reviews', reviewId);
  try {
    await setDoc(reviewRef, {
      ...input,
      itemRating: Math.max(1, Math.min(5, Math.round(input.itemRating))),
      ownerRating: Math.max(1, Math.min(5, Math.round(input.ownerRating))),
      comment: input.comment.trim(),
      createdAt: serverTimestamp(),
    });
    return {
      ...input,
      id: reviewId,
      createdAt: new Date().toISOString(),
    };
  } catch (err) {
    buildFirestoreErrorInfo(err, OperationType.CREATE, `reviews/${reviewId}`);
    throw err;
  }
}

export async function updateReviewInFirestore(
  reviewId: string,
  patch: {
    itemRating: number;
    ownerRating: number;
    comment: string;
  }
): Promise<void> {
  if (!db || !isFirebaseConfigured) return;
  try {
    await updateDoc(doc(db, 'reviews', reviewId), {
      itemRating: Math.max(1, Math.min(5, Math.round(patch.itemRating))),
      ownerRating: Math.max(1, Math.min(5, Math.round(patch.ownerRating))),
      comment: patch.comment.trim().slice(0, 1200),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    buildFirestoreErrorInfo(err, OperationType.UPDATE, `reviews/${reviewId}`);
    throw err;
  }
}

// =========================================================================
// Notifications
// =========================================================================

export function subscribeToNotifications(
  uid: string,
  onData: (notifications: AppNotification[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  if (!db || !isFirebaseConfigured) {
    return () => {};
  }
  const q = query(
    collection(db, 'notifications'),
    where('recipientUid', '==', uid),
    limit(60)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const list: AppNotification[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          recipientUid: String(d.recipientUid ?? uid),
          type: d.type as AppNotification['type'],
          titleFr: String(d.titleFr ?? ''),
          titleDarija: String(d.titleDarija ?? ''),
          bodyFr: String(d.bodyFr ?? ''),
          bodyDarija: String(d.bodyDarija ?? ''),
          bookingId: d.bookingId ? String(d.bookingId) : undefined,
          targetView: d.targetView as AppNotification['targetView'],
          read: Boolean(d.read),
          createdAt: timestampToIso(d.createdAt),
        };
      });
      list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      onData(list);
    },
    (error) => {
      const info = buildFirestoreErrorInfo(
        error,
        OperationType.LIST,
        'notifications'
      );
      console.error('Firestore Notifications Error:', JSON.stringify(info));
      onError(error);
    }
  );
}

export async function createNotificationInFirestore(
  input: Omit<AppNotification, 'id' | 'createdAt' | 'read'>
): Promise<void> {
  if (!db || !isFirebaseConfigured || !input.recipientUid) return;
  try {
    await addDoc(collection(db, 'notifications'), {
      ...input,
      read: false,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    console.warn('Could not write notification:', err);
  }
}

export async function markNotificationReadInFirestore(
  notificationId: string
): Promise<void> {
  if (!db || !isFirebaseConfigured) return;
  try {
    await updateDoc(doc(db, 'notifications', notificationId), { read: true });
  } catch (err) {
    buildFirestoreErrorInfo(
      err,
      OperationType.UPDATE,
      `notifications/${notificationId}`
    );
  }
}

export async function markAllNotificationsReadInFirestore(
  notificationIds: string[]
): Promise<void> {
  if (!db || !isFirebaseConfigured || notificationIds.length === 0) return;
  const firestore = db;
  try {
    const batch = writeBatch(firestore);
    for (const id of notificationIds) {
      batch.update(doc(firestore, 'notifications', id), { read: true });
    }
    await batch.commit();
  } catch (err) {
    console.warn('Batch mark notifications read failed:', err);
  }
}

// =========================================================================
// Favorites (root favorites/{uid}_{equipmentId})
// =========================================================================

export function subscribeToFavorites(
  uid: string,
  onData: (ids: string[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  if (!db || !isFirebaseConfigured) {
    return () => {};
  }
  const q = query(
    collection(db, 'favorites'),
    where('userId', '==', uid),
    limit(200)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const ids = snapshot.docs
        .map((d) => {
          const data = d.data();
          return typeof data.equipmentId === 'string' && data.equipmentId
            ? data.equipmentId
            : d.id.replace(`${uid}_`, '');
        })
        .filter(Boolean);
      onData(ids);
    },
    (error) => {
      const info = buildFirestoreErrorInfo(
        error,
        OperationType.LIST,
        'favorites'
      );
      console.error('Firestore Favorites Error:', JSON.stringify(info));
      onError(error);
    }
  );
}

export async function toggleFavoriteInFirestore(
  uid: string,
  equipmentId: string,
  isFavorite: boolean
): Promise<void> {
  if (!db || !isFirebaseConfigured) return;
  const favId = `${uid}_${equipmentId}`;
  const favRef = doc(db, 'favorites', favId);
  try {
    if (isFavorite) {
      await setDoc(favRef, {
        userId: uid,
        equipmentId,
        createdAt: serverTimestamp(),
      });
    } else {
      await deleteDoc(favRef);
    }
  } catch (err) {
    buildFirestoreErrorInfo(err, OperationType.WRITE, `favorites/${favId}`);
    throw err;
  }
}

export async function syncGuestFavoritesToFirestore(
  uid: string,
  equipmentIds: string[]
): Promise<void> {
  if (!db || !isFirebaseConfigured || equipmentIds.length === 0) return;
  const firestore = db;
  try {
    const batch = writeBatch(firestore);
    for (const eqId of equipmentIds) {
      const favId = `${uid}_${eqId}`;
      batch.set(
        doc(firestore, 'favorites', favId),
        {
          userId: uid,
          equipmentId: eqId,
          createdAt: serverTimestamp(),
        },
        { merge: true }
      );
    }
    await batch.commit();
  } catch (err) {
    console.warn('Guest favorites sync skipped:', err);
  }
}

// =========================================================================
// Listing & Moderation Reports (reports/{reportId})
// =========================================================================

export async function createReportInFirestore(input: {
  reporterUid: string;
  targetType: 'listing' | 'user' | 'review';
  targetId: string;
  reason: string;
  details?: string;
}): Promise<ReportRecord> {
  const reportId = `rep_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const nowIso = new Date().toISOString();
  const cleanReason = input.reason.trim().slice(0, 1000);
  const cleanDetails = input.details?.trim().slice(0, 1000);

  if (!db || !isFirebaseConfigured) {
    return {
      id: reportId,
      reporterUid: input.reporterUid,
      targetType: input.targetType,
      targetId: input.targetId,
      reason: cleanReason,
      ...(cleanDetails ? { details: cleanDetails } : {}),
      status: 'open',
      createdAt: nowIso,
    };
  }

  try {
    await setDoc(doc(db, 'reports', reportId), {
      reporterUid: input.reporterUid,
      targetType: input.targetType,
      targetId: input.targetId,
      reason: cleanReason,
      ...(cleanDetails ? { details: cleanDetails } : {}),
      status: 'open',
      createdAt: serverTimestamp(),
    });
    return {
      id: reportId,
      reporterUid: input.reporterUid,
      targetType: input.targetType,
      targetId: input.targetId,
      reason: cleanReason,
      ...(cleanDetails ? { details: cleanDetails } : {}),
      status: 'open',
      createdAt: nowIso,
    };
  } catch (err) {
    buildFirestoreErrorInfo(err, OperationType.CREATE, `reports/${reportId}`);
    throw err;
  }
}

// =========================================================================
// CIN Identity Verification (admin-only reads) & Verified Owner Badges
// =========================================================================

export async function submitCinVerificationInFirestore(params: {
  uid: string;
  displayName: string;
  email: string;
  city: string;
  cinNumber: string;
  cinPhotoUrl: string;
  documentType?: IdentityDocumentType;
}): Promise<void> {
  if (!db || !isFirebaseConfigured) return;
  const firestore = db;
  try {
    const batch = writeBatch(firestore);
    batch.set(doc(firestore, 'verifications', params.uid), {
      uid: params.uid,
      displayName: params.displayName,
      email: params.email,
      city: params.city,
      cinNumber: params.cinNumber.trim().toUpperCase(),
      cinPhotoUrl: params.cinPhotoUrl,
      documentType: params.documentType ?? 'cin',
      status: 'pending',
      submittedAt: serverTimestamp(),
    });
    batch.update(doc(firestore, 'users', params.uid), {
      verificationStatus: 'pending',
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (err) {
    buildFirestoreErrorInfo(
      err,
      OperationType.WRITE,
      `verifications/${params.uid}`
    );
    throw err;
  }
}

export function subscribeToVerifications(
  onData: (list: VerificationRequest[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  if (!db || !isFirebaseConfigured) {
    return () => {};
  }
  const q = query(collection(db, 'verifications'), limit(100));
  return onSnapshot(
    q,
    (snapshot) => {
      const list: VerificationRequest[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          uid: String(d.uid ?? docSnap.id),
          displayName: String(d.displayName ?? ''),
          email: String(d.email ?? ''),
          city: String(d.city ?? ''),
          cinNumber: String(d.cinNumber ?? ''),
          cinPhotoUrl: String(d.cinPhotoUrl ?? ''),
          documentType:
            d.documentType === 'permis' || d.documentType === 'etudiant'
              ? d.documentType
              : 'cin',
          status:
            d.status === 'verified' || d.status === 'rejected'
              ? d.status
              : 'pending',
          adminNote: d.adminNote ? String(d.adminNote) : undefined,
          submittedAt: timestampToIso(d.submittedAt),
          reviewedAt: d.reviewedAt ? timestampToIso(d.reviewedAt) : undefined,
          reviewedBy: d.reviewedBy ? String(d.reviewedBy) : undefined,
        };
      });
      list.sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
      onData(list);
    },
    (error) => {
      const info = buildFirestoreErrorInfo(
        error,
        OperationType.LIST,
        'verifications'
      );
      console.error('Firestore Verifications Error:', JSON.stringify(info));
      onError(error);
    }
  );
}

export async function reviewCinVerificationInFirestore(params: {
  targetUid: string;
  decision: 'verified' | 'rejected';
  reviewerUid: string;
  adminNote?: string;
}): Promise<void> {
  if (!db || !isFirebaseConfigured) return;
  const firestore = db;
  const isApproved = params.decision === 'verified';
  try {
    const batch = writeBatch(firestore);
    batch.update(doc(firestore, 'verifications', params.targetUid), {
      status: params.decision,
      reviewedBy: params.reviewerUid,
      reviewedAt: serverTimestamp(),
      ...(params.adminNote ? { adminNote: params.adminNote } : {}),
    });
    batch.update(doc(firestore, 'users', params.targetUid), {
      isVerified: isApproved,
      verificationStatus: params.decision,
      updatedAt: serverTimestamp(),
    });
    batch.set(
      doc(firestore, 'verifiedOwners', params.targetUid),
      {
        uid: params.targetUid,
        verified: isApproved,
        verifiedAt: serverTimestamp(),
      },
      { merge: true }
    );
    await batch.commit();

    // Sync ownerVerified flag across the user's listings
    const ownedSnap = await getDocs(
      query(
        collection(firestore, 'equipment'),
        where('ownerId', '==', params.targetUid),
        limit(50)
      )
    );
    if (!ownedSnap.empty) {
      const eqBatch = writeBatch(firestore);
      for (const eqDoc of ownedSnap.docs) {
        eqBatch.update(eqDoc.ref, {
          ownerVerified: isApproved,
          updatedAt: serverTimestamp(),
        });
      }
      await eqBatch.commit();
    }
  } catch (err) {
    buildFirestoreErrorInfo(
      err,
      OperationType.UPDATE,
      `verifications/${params.targetUid}`
    );
    throw err;
  }
}

export function subscribeToVerifiedOwners(
  onData: (verifiedIds: Set<string>) => void,
  onError: (err: Error) => void
): Unsubscribe {
  if (!db || !isFirebaseConfigured) {
    return () => {};
  }
  const q = query(collection(db, 'verifiedOwners'), limit(300));
  return onSnapshot(
    q,
    (snapshot) => {
      const set = new Set<string>();
      for (const docSnap of snapshot.docs) {
        if (docSnap.data().verified === true) {
          set.add(docSnap.id);
        }
      }
      onData(set);
    },
    (error) => {
      const info = buildFirestoreErrorInfo(
        error,
        OperationType.LIST,
        'verifiedOwners'
      );
      console.error('Firestore VerifiedOwners Error:', JSON.stringify(info));
      onError(error);
    }
  );
}

// =========================================================================
// Real-Time Booking Chat (chats/{bookingId}/messages/{messageId})
// =========================================================================

export function subscribeToBookingChat(
  bookingId: string,
  onData: (messages: ChatMessage[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  if (!db || !isFirebaseConfigured || !bookingId) {
    return () => {};
  }
  const q = query(
    collection(db, 'chats', bookingId, 'messages'),
    limit(200)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const list: ChatMessage[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          bookingId: String(d.bookingId ?? bookingId),
          senderUid: String(d.senderUid ?? ''),
          senderName: String(d.senderName ?? 'Membre KriL'),
          text: String(d.text ?? ''),
          createdAt: timestampToIso(d.createdAt),
          seed: Boolean(d.seed),
        };
      });
      list.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
      onData(list);
    },
    (error) => {
      const info = buildFirestoreErrorInfo(
        error,
        OperationType.LIST,
        `chats/${bookingId}/messages`
      );
      console.error('Firestore Booking Chat Error:', JSON.stringify(info));
      onError(error);
    }
  );
}

export async function sendBookingChatMessageInFirestore(input: {
  bookingId: string;
  senderUid: string;
  senderName: string;
  text: string;
}): Promise<ChatMessage> {
  const cleanText = input.text.trim().slice(0, 2000);
  if (!cleanText) {
    throw new Error('EMPTY_MESSAGE');
  }
  const msgId = `msg_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const nowIso = new Date().toISOString();

  if (!db || !isFirebaseConfigured) {
    return {
      id: msgId,
      bookingId: input.bookingId,
      senderUid: input.senderUid,
      senderName: input.senderName,
      text: cleanText,
      createdAt: nowIso,
    };
  }

  try {
    await setDoc(
      doc(db, 'chats', input.bookingId, 'messages', msgId),
      {
        bookingId: input.bookingId,
        senderUid: input.senderUid,
        senderName: input.senderName.trim().slice(0, 120) || 'Membre KriL',
        text: cleanText,
        createdAt: serverTimestamp(),
      }
    );
    return {
      id: msgId,
      bookingId: input.bookingId,
      senderUid: input.senderUid,
      senderName: input.senderName,
      text: cleanText,
      createdAt: nowIso,
    };
  } catch (err) {
    buildFirestoreErrorInfo(
      err,
      OperationType.CREATE,
      `chats/${input.bookingId}/messages/${msgId}`
    );
    throw err;
  }
}

// =========================================================================
// Booking Disputes (disputes/{disputeId})
// =========================================================================

function mapDisputeDoc(docSnap: {
  id: string;
  data: () => Record<string, unknown>;
}): DisputeRecord {
  const d = docSnap.data();
  const rawStatus = d.status;
  const status: DisputeRecord['status'] =
    rawStatus === 'under_review' ||
    rawStatus === 'resolved_renter' ||
    rawStatus === 'resolved_owner' ||
    rawStatus === 'closed'
      ? rawStatus
      : 'open';

  return {
    id: docSnap.id,
    bookingId: String(d.bookingId ?? ''),
    openedByUid: String(d.openedByUid ?? ''),
    participantUids: Array.isArray(d.participantUids)
      ? d.participantUids.map(String)
      : [],
    reason: String(d.reason ?? ''),
    details: String(d.details ?? ''),
    status,
    resolutionNote: d.resolutionNote ? String(d.resolutionNote) : undefined,
    reviewedBy: d.reviewedBy ? String(d.reviewedBy) : undefined,
    createdAt: timestampToIso(d.createdAt),
    updatedAt: d.updatedAt ? timestampToIso(d.updatedAt) : undefined,
    seed: Boolean(d.seed),
  };
}

export function subscribeToDisputes(
  uid: string,
  canViewAll: boolean,
  onData: (disputes: DisputeRecord[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  if (!db || !isFirebaseConfigured) {
    return () => {};
  }

  if (canViewAll) {
    return onSnapshot(
      query(collection(db, 'disputes'), limit(150)),
      (snapshot) => {
        const list = snapshot.docs.map(mapDisputeDoc);
        list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        onData(list);
      },
      (error) => {
        const info = buildFirestoreErrorInfo(error, OperationType.LIST, 'disputes');
        console.error('Firestore Disputes Error:', JSON.stringify(info));
        onError(error);
      }
    );
  }

  const openedMap = new Map<string, DisputeRecord>();
  const participantMap = new Map<string, DisputeRecord>();

  const emitMerged = () => {
    const merged = new Map<string, DisputeRecord>();
    for (const d of openedMap.values()) merged.set(d.id, d);
    for (const d of participantMap.values()) merged.set(d.id, d);
    const list = Array.from(merged.values());
    list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    onData(list);
  };

  const handleErr = (error: Error) => {
    const info = buildFirestoreErrorInfo(error, OperationType.LIST, 'disputes');
    console.error('Firestore Disputes Error:', JSON.stringify(info));
    onError(error);
  };

  const unsubOpened = onSnapshot(
    query(collection(db, 'disputes'), where('openedByUid', '==', uid), limit(60)),
    (snap) => {
      openedMap.clear();
      for (const d of snap.docs) {
        const mapped = mapDisputeDoc(d);
        openedMap.set(mapped.id, mapped);
      }
      emitMerged();
    },
    handleErr
  );

  const unsubParticipant = onSnapshot(
    query(
      collection(db, 'disputes'),
      where('participantUids', 'array-contains', uid),
      limit(60)
    ),
    (snap) => {
      participantMap.clear();
      for (const d of snap.docs) {
        const mapped = mapDisputeDoc(d);
        participantMap.set(mapped.id, mapped);
      }
      emitMerged();
    },
    handleErr
  );

  return () => {
    unsubOpened();
    unsubParticipant();
  };
}

export async function createDisputeInFirestore(input: {
  bookingId: string;
  openedByUid: string;
  participantUids: string[];
  reason: string;
  details: string;
}): Promise<DisputeRecord> {
  const disputeId = `disp_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const nowIso = new Date().toISOString();
  const cleanReason = input.reason.trim().slice(0, 500);
  const cleanDetails = input.details.trim().slice(0, 2000);
  const participantUids = Array.from(
    new Set([input.openedByUid, ...input.participantUids].filter(Boolean))
  );

  if (!db || !isFirebaseConfigured) {
    return {
      id: disputeId,
      bookingId: input.bookingId,
      openedByUid: input.openedByUid,
      participantUids,
      reason: cleanReason,
      details: cleanDetails,
      status: 'open',
      createdAt: nowIso,
    };
  }

  try {
    await setDoc(doc(db, 'disputes', disputeId), {
      bookingId: input.bookingId,
      openedByUid: input.openedByUid,
      participantUids,
      reason: cleanReason,
      details: cleanDetails,
      status: 'open',
      createdAt: serverTimestamp(),
    });
    return {
      id: disputeId,
      bookingId: input.bookingId,
      openedByUid: input.openedByUid,
      participantUids,
      reason: cleanReason,
      details: cleanDetails,
      status: 'open',
      createdAt: nowIso,
    };
  } catch (err) {
    buildFirestoreErrorInfo(err, OperationType.CREATE, `disputes/${disputeId}`);
    throw err;
  }
}

export const AI_DAILY_USER_LIMIT = 40;
export const AI_DAILY_GUEST_LIMIT = 15;

export function getTodayAiDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}${m}${d}`;
}

export async function getTodayAiUsageInFirestore(uid: string): Promise<number> {
  if (!db || !isFirebaseConfigured) return 0;
  const dateKey = getTodayAiDateKey();
  const usageId = `${uid}_${dateKey}`;
  try {
    const snap = await getDoc(doc(db, 'aiUsage', usageId));
    if (!snap.exists()) return 0;
    const raw = snap.data().count;
    return typeof raw === 'number' && Number.isFinite(raw) ? Math.max(0, Math.round(raw)) : 0;
  } catch {
    return 0;
  }
}

export async function consumeAiUsageInFirestore(uid: string): Promise<{
  allowed: boolean;
  count: number;
  limit: number;
}> {
  if (!db || !isFirebaseConfigured) {
    return { allowed: true, count: 0, limit: AI_DAILY_USER_LIMIT };
  }
  const dateKey = getTodayAiDateKey();
  const usageId = `${uid}_${dateKey}`;
  const ref = doc(db, 'aiUsage', usageId);

  try {
    return await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      const current = snap.exists()
        ? Math.max(0, Math.round(Number(snap.data().count) || 0))
        : 0;
      if (current >= AI_DAILY_USER_LIMIT) {
        return { allowed: false, count: current, limit: AI_DAILY_USER_LIMIT };
      }
      const nextCount = current + 1;
      tx.set(ref, {
        uid,
        dateKey,
        count: nextCount,
        updatedAt: serverTimestamp(),
      });
      return { allowed: true, count: nextCount, limit: AI_DAILY_USER_LIMIT };
    });
  } catch (err) {
    buildFirestoreErrorInfo(err, OperationType.WRITE, `aiUsage/${usageId}`);
    throw err;
  }
}

export async function submitAiFeedbackInFirestore(input: {
  uid: string;
  messageId: string;
  rating: 'up' | 'down';
  comment?: string;
}): Promise<void> {
  if (!db || !isFirebaseConfigured) return;
  const feedbackId = `fb_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const cleanComment = input.comment?.trim().slice(0, 500);
  try {
    await setDoc(doc(db, 'aiFeedback', feedbackId), {
      uid: input.uid,
      messageId: input.messageId.slice(0, 128),
      rating: input.rating,
      ...(cleanComment ? { comment: cleanComment } : {}),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    buildFirestoreErrorInfo(err, OperationType.CREATE, `aiFeedback/${feedbackId}`);
    throw err;
  }
}

// =============================================================================
// Phase 5 — Moderation, User Ban Governance, Contact Inbox & Audit Logs
// =============================================================================

export async function updateUserBanInFirestore(
  targetUid: string,
  params: { isBanned: boolean; banReason?: string }
): Promise<void> {
  if (!db || !isFirebaseConfigured) return;
  const cleanReason = params.isBanned
    ? (params.banReason ?? '').trim().slice(0, 500)
    : '';
  try {
    await updateDoc(doc(db, 'users', targetUid), {
      isBanned: Boolean(params.isBanned),
      banReason: cleanReason,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    buildFirestoreErrorInfo(err, OperationType.UPDATE, `users/${targetUid}`);
    throw err;
  }
}

function mapReportDoc(id: string, d: Record<string, unknown>): ReportRecord {
  const targetType =
    d.targetType === 'user' || d.targetType === 'review'
      ? d.targetType
      : 'listing';
  const status =
    d.status === 'resolved' || d.status === 'dismissed' ? d.status : 'open';
  return {
    id,
    reporterUid: typeof d.reporterUid === 'string' ? d.reporterUid : '',
    targetType,
    targetId: typeof d.targetId === 'string' ? d.targetId : '',
    reason: typeof d.reason === 'string' ? d.reason : '',
    details: typeof d.details === 'string' && d.details ? d.details : undefined,
    status,
    reviewedBy:
      typeof d.reviewedBy === 'string' && d.reviewedBy ? d.reviewedBy : undefined,
    resolutionNote:
      typeof d.resolutionNote === 'string' && d.resolutionNote
        ? d.resolutionNote
        : undefined,
    createdAt: timestampToIso(d.createdAt),
    updatedAt: d.updatedAt ? timestampToIso(d.updatedAt) : undefined,
    seed: Boolean(d.seed),
  };
}

export function subscribeToReports(
  onData: (reports: ReportRecord[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  if (!db || !isFirebaseConfigured) return () => {};
  const q = query(collection(db, 'reports'), limit(150));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((docSnap) =>
          mapReportDoc(docSnap.id, docSnap.data() as Record<string, unknown>)
        )
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      onData(items);
    },
    (error) => {
      const info = buildFirestoreErrorInfo(error, OperationType.LIST, 'reports');
      onError?.(new Error(info.error));
    }
  );
}

export async function updateReportStatusInFirestore(
  reportId: string,
  params: {
    status: 'open' | 'resolved' | 'dismissed';
    reviewedBy: string;
    resolutionNote?: string;
  }
): Promise<void> {
  if (!db || !isFirebaseConfigured) return;
  const cleanNote = params.resolutionNote?.trim().slice(0, 500);
  try {
    await updateDoc(doc(db, 'reports', reportId), {
      status: params.status,
      reviewedBy: params.reviewedBy,
      ...(cleanNote !== undefined ? { resolutionNote: cleanNote } : {}),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    buildFirestoreErrorInfo(err, OperationType.UPDATE, `reports/${reportId}`);
    throw err;
  }
}

export async function updateDisputeInFirestore(
  disputeId: string,
  params: {
    status: DisputeRecord['status'];
    reviewedBy: string;
    resolutionNote?: string;
  }
): Promise<void> {
  if (!db || !isFirebaseConfigured) return;
  const cleanNote = params.resolutionNote?.trim().slice(0, 500);
  try {
    await updateDoc(doc(db, 'disputes', disputeId), {
      status: params.status,
      reviewedBy: params.reviewedBy,
      ...(cleanNote !== undefined ? { resolutionNote: cleanNote } : {}),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    buildFirestoreErrorInfo(err, OperationType.UPDATE, `disputes/${disputeId}`);
    throw err;
  }
}

function mapContactMessageDoc(
  id: string,
  d: Record<string, unknown>
): ContactMessageRecord {
  const status =
    d.status === 'read' || d.status === 'archived' ? d.status : 'new';
  return {
    id,
    name: typeof d.name === 'string' ? d.name : '',
    email: typeof d.email === 'string' ? d.email : '',
    subject: typeof d.subject === 'string' ? d.subject : '',
    message: typeof d.message === 'string' ? d.message : '',
    status,
    createdAt: timestampToIso(d.createdAt),
  };
}

export async function createContactMessageInFirestore(input: {
  name: string;
  email: string;
  subject: string;
  message: string;
}): Promise<ContactMessageRecord> {
  const msgId = `msg_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const nowIso = new Date().toISOString();
  const cleanName = input.name.trim().slice(0, 120);
  const cleanEmail = input.email.trim().slice(0, 160);
  const cleanSubject = input.subject.trim().slice(0, 200);
  const cleanMessage = input.message.trim().slice(0, 3000);

  if (!db || !isFirebaseConfigured) {
    return {
      id: msgId,
      name: cleanName,
      email: cleanEmail,
      subject: cleanSubject,
      message: cleanMessage,
      status: 'new',
      createdAt: nowIso,
    };
  }

  try {
    await setDoc(doc(db, 'contactMessages', msgId), {
      name: cleanName,
      email: cleanEmail,
      subject: cleanSubject,
      message: cleanMessage,
      status: 'new',
      createdAt: serverTimestamp(),
    });
    return {
      id: msgId,
      name: cleanName,
      email: cleanEmail,
      subject: cleanSubject,
      message: cleanMessage,
      status: 'new',
      createdAt: nowIso,
    };
  } catch (err) {
    buildFirestoreErrorInfo(
      err,
      OperationType.CREATE,
      `contactMessages/${msgId}`
    );
    throw err;
  }
}

export function subscribeToContactMessages(
  onData: (messages: ContactMessageRecord[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  if (!db || !isFirebaseConfigured) return () => {};
  const q = query(collection(db, 'contactMessages'), limit(150));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((docSnap) =>
          mapContactMessageDoc(docSnap.id, docSnap.data() as Record<string, unknown>)
        )
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      onData(items);
    },
    (error) => {
      const info = buildFirestoreErrorInfo(
        error,
        OperationType.LIST,
        'contactMessages'
      );
      onError?.(new Error(info.error));
    }
  );
}

export async function updateContactMessageStatusInFirestore(
  messageId: string,
  status: ContactMessageRecord['status']
): Promise<void> {
  if (!db || !isFirebaseConfigured) return;
  try {
    await updateDoc(doc(db, 'contactMessages', messageId), { status });
  } catch (err) {
    buildFirestoreErrorInfo(
      err,
      OperationType.UPDATE,
      `contactMessages/${messageId}`
    );
    throw err;
  }
}

export async function deleteContactMessageInFirestore(
  messageId: string
): Promise<void> {
  if (!db || !isFirebaseConfigured) return;
  try {
    await deleteDoc(doc(db, 'contactMessages', messageId));
  } catch (err) {
    buildFirestoreErrorInfo(
      err,
      OperationType.DELETE,
      `contactMessages/${messageId}`
    );
    throw err;
  }
}

function mapAuditLogDoc(id: string, d: Record<string, unknown>): AuditLogRecord {
  return {
    id,
    actorUid: typeof d.actorUid === 'string' ? d.actorUid : '',
    actorEmail:
      typeof d.actorEmail === 'string' && d.actorEmail ? d.actorEmail : undefined,
    action: typeof d.action === 'string' ? d.action : '',
    targetCollection:
      typeof d.targetCollection === 'string' ? d.targetCollection : '',
    targetId: typeof d.targetId === 'string' ? d.targetId : '',
    summary: typeof d.summary === 'string' ? d.summary : '',
    createdAt: timestampToIso(d.createdAt),
  };
}

export async function createAuditLogInFirestore(input: {
  actorUid: string;
  actorEmail?: string;
  action: string;
  targetCollection: string;
  targetId: string;
  summary: string;
}): Promise<AuditLogRecord> {
  const logId = `aud_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const nowIso = new Date().toISOString();
  const record: AuditLogRecord = {
    id: logId,
    actorUid: input.actorUid.slice(0, 128),
    actorEmail: input.actorEmail?.trim().slice(0, 160),
    action: input.action.trim().slice(0, 120),
    targetCollection: input.targetCollection.trim().slice(0, 64),
    targetId: input.targetId.trim().slice(0, 128),
    summary: input.summary.trim().slice(0, 500),
    createdAt: nowIso,
  };

  if (!db || !isFirebaseConfigured) {
    return record;
  }

  try {
    await setDoc(doc(db, 'auditLogs', logId), {
      actorUid: record.actorUid,
      ...(record.actorEmail ? { actorEmail: record.actorEmail } : {}),
      action: record.action,
      targetCollection: record.targetCollection,
      targetId: record.targetId,
      summary: record.summary,
      createdAt: serverTimestamp(),
    });
    return record;
  } catch (err) {
    buildFirestoreErrorInfo(err, OperationType.CREATE, `auditLogs/${logId}`);
    throw err;
  }
}

export function subscribeToAuditLogs(
  onData: (logs: AuditLogRecord[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  if (!db || !isFirebaseConfigured) return () => {};
  const q = query(collection(db, 'auditLogs'), limit(200));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((docSnap) =>
          mapAuditLogDoc(docSnap.id, docSnap.data() as Record<string, unknown>)
        )
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      onData(items);
    },
    (error) => {
      const info = buildFirestoreErrorInfo(error, OperationType.LIST, 'auditLogs');
      onError?.(new Error(info.error));
    }
  );
}




// ---------------------------------------------------------------------------
// Demo data (seed / reset). Everything written here carries `seed: true`.
// Only admin/founder accounts pass the Firestore rules for these writes.
// ---------------------------------------------------------------------------

function seedDocData<T extends object>(record: T): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(record)) {
    if (value === undefined) continue;
    if ((key === 'createdAt' || key === 'updatedAt') && typeof value === 'string') {
      out[key] = Timestamp.fromDate(new Date(value));
    } else {
      out[key] = value;
    }
  }
  out.seed = true;
  return out;
}

async function commitInChunks(
  ops: Array<(batch: ReturnType<typeof writeBatch>) => void>
): Promise<void> {
  if (!db) throw new Error('FIREBASE_NOT_CONFIGURED');
  const size = 400;
  for (let i = 0; i < ops.length; i += size) {
    const batch = writeBatch(db);
    for (const op of ops.slice(i, i + size)) op(batch);
    await batch.commit();
  }
}

export interface DemoSeedResult {
  counts: Record<string, number>;
}

export async function seedDemoDataInFirestore(): Promise<DemoSeedResult> {
  if (!db || !isFirebaseConfigured) throw new Error('FIREBASE_NOT_CONFIGURED');
  const firestore = db;
  const { buildDemoSeedPlan, demoSeedCounts, DEMO_SEED_VERSION } = await import(
    '../data/demoSeed'
  );
  const { DEMO_ACCOUNTS } = await import('../data/demoAccounts');

  let demoRenterUid: string | undefined;
  let demoOwnerUid: string | undefined;
  try {
    demoRenterUid = (await lookupUserByEmailOrUid(DEMO_ACCOUNTS.renter.email))?.uid;
    demoOwnerUid = (await lookupUserByEmailOrUid(DEMO_ACCOUNTS.owner.email))?.uid;
  } catch {
    // demo accounts not created yet: fall back to fake uids
  }

  const plan = buildDemoSeedPlan({ demoRenterUid, demoOwnerUid });
  const ops: Array<(batch: ReturnType<typeof writeBatch>) => void> = [];

  for (const city of plan.cities) {
    const slug = slugifyCity(city);
    ops.push((b) =>
      b.set(
        doc(firestore, 'cities', slug),
        { name: city, createdBy: 'seed', createdAt: serverTimestamp() },
        { merge: true }
      )
    );
  }
  for (const item of plan.equipment) {
    ops.push((b) => b.set(doc(firestore, 'equipment', item.id), seedDocData(item)));
  }
  for (const bk of plan.bookings) {
    ops.push((b) => b.set(doc(firestore, 'bookings', bk.id), seedDocData(bk)));
  }
  for (const r of plan.reviews) {
    ops.push((b) => b.set(doc(firestore, 'reviews', r.id), seedDocData(r)));
  }
  for (const m of plan.chatMessages) {
    ops.push((b) =>
      b.set(doc(firestore, 'chats', m.bookingId, 'messages', m.id), seedDocData(m))
    );
  }
  for (const r of plan.reports) {
    ops.push((b) => b.set(doc(firestore, 'reports', r.id), seedDocData(r)));
  }
  for (const d of plan.disputes) {
    ops.push((b) => b.set(doc(firestore, 'disputes', d.id), seedDocData(d)));
  }
  const counts = demoSeedCounts(plan);
  ops.push((b) =>
    b.set(doc(firestore, 'meta', 'demo'), {
      seededAt: new Date().toISOString(),
      version: DEMO_SEED_VERSION,
      listingCount: counts.equipment,
      bookingCount: counts.bookings,
    })
  );

  try {
    await commitInChunks(ops);
  } catch (err) {
    buildFirestoreErrorInfo(err, OperationType.WRITE, 'demo-seed');
    throw err;
  }
  return { counts };
}

export async function resetDemoDataInFirestore(): Promise<{ deleted: number }> {
  if (!db || !isFirebaseConfigured) throw new Error('FIREBASE_NOT_CONFIGURED');
  const firestore = db;
  const { DEMO_CHAT_MESSAGE_ID_PREFIX, DEMO_MAX_CHAT_MESSAGES_PER_BOOKING } = await import(
    '../data/demoSeed'
  );
  const refs: Array<ReturnType<typeof doc>> = [];

  try {
    const bookingIds: string[] = [];
    for (const col of ['equipment', 'bookings', 'reviews', 'reports', 'disputes']) {
      const snap = await getDocs(query(collection(firestore, col), where('seed', '==', true)));
      snap.forEach((d) => {
        refs.push(d.ref);
        if (col === 'bookings') bookingIds.push(d.id);
      });
    }
    for (const bookingId of bookingIds) {
      for (let n = 0; n < DEMO_MAX_CHAT_MESSAGES_PER_BOOKING; n++) {
        refs.push(
          doc(
            firestore,
            'chats',
            bookingId,
            'messages',
            `${DEMO_CHAT_MESSAGE_ID_PREFIX}${bookingId}_${n}`
          )
        );
      }
    }
    refs.push(doc(firestore, 'meta', 'demo'));

    await commitInChunks(refs.map((ref) => (b) => b.delete(ref)));
  } catch (err) {
    buildFirestoreErrorInfo(err, OperationType.DELETE, 'demo-reset');
    throw err;
  }
  return { deleted: refs.length };
}

export async function getDemoMetaFromFirestore(): Promise<{
  seededAt: string;
  version: number;
  listingCount: number;
  bookingCount: number;
} | null> {
  if (!db || !isFirebaseConfigured) return null;
  const snap = await getDoc(doc(db, 'meta', 'demo'));
  if (!snap.exists()) return null;
  const d = snap.data();
  return {
    seededAt: String(d.seededAt ?? ''),
    version: Number(d.version ?? 0),
    listingCount: Number(d.listingCount ?? 0),
    bookingCount: Number(d.bookingCount ?? 0),
  };
}

export interface AdminCollectionCounts {
  users: number;
  equipment: number;
  bookings: number;
  reviews: number;
  reports: number;
  disputes: number;
}

/** Server-side counts (no document download). Admin/founder only. */
export async function getAdminCollectionCounts(): Promise<AdminCollectionCounts> {
  if (!db || !isFirebaseConfigured) throw new Error('FIREBASE_NOT_CONFIGURED');
  const { getCountFromServer } = await import('firebase/firestore');
  const firestore = db;
  const count = async (name: string) =>
    (await getCountFromServer(collection(firestore, name))).data().count;
  const [users, equipment, bookings, reviews, reports, disputes] = await Promise.all([
    count('users'),
    count('equipment'),
    count('bookings'),
    count('reviews'),
    count('reports'),
    count('disputes'),
  ]);
  return { users, equipment, bookings, reviews, reports, disputes };
}
