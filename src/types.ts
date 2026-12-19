export type Language = 'fr' | 'darija' | 'en';

export type ThemeMode = 'light' | 'dark';

export type AppView =
  | 'marketplace'
  | 'favorites'
  | 'account'
  | 'owner-dashboard'
  | 'admin'
  | 'founder'
  | 'about'
  | 'pricing'
  | 'faq'
  | 'cgu'
  | 'privacy'
  | 'legal'
  | 'contact';

export type UserRole = 'user' | 'admin' | 'founder';

export type VerificationStatus = 'none' | 'pending' | 'verified' | 'rejected';

export interface NotificationPrefs {
  inApp: boolean;
  email: boolean;
  bookingUpdates: boolean;
  messages: boolean;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  city: string;
  role: UserRole;
  phone?: string;
  isVerified?: boolean;
  verificationStatus?: VerificationStatus;
  isBanned?: boolean;
  banReason?: string;
  blockedUids?: string[];
  notificationPrefs?: NotificationPrefs;
  seed?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CityRecord {
  id: string;
  name: string;
  createdAt?: string;
  createdBy?: string;
}

export interface AdminNavigationIntent {
  tab:
    | 'bookings'
    | 'inventory'
    | 'cities'
    | 'verifications'
    | 'moderation'
    | 'users'
    | 'messages'
    | 'audit';
  statusFilter?: BookingStatus | 'ALL';
  inventoryFilter?: 'all' | 'low' | 'out';
}

export type CategoryId =
  | 'Photography equipment'
  | 'DIY and construction tools'
  | 'Electronics'
  | 'Camping equipment'
  | 'Event equipment';

export type MoroccanCity = string;

export type BookingStatus =
  | 'En attente'
  | 'Confirmée'
  | 'En cours (remise faite)'
  | 'Remise'
  | 'À vérifier'
  | 'Terminée'
  | 'Refusée'
  | 'Annulée';

export type CautionStatus =
  | 'non_perçue'
  | 'perçue'
  | 'restituée'
  | 'retenue'
  | 'en_attente'
  | 'recue'
  | 'restituee'
  | 'retenue_partielle';

export type PaymentMethod =
  | 'cash'
  | 'demo_card'
  | 'cash_on_handoff'
  | 'cmi'
  | 'payzone'
  | 'card'
  | 'bank_transfer'
  | 'cash_agency';

export type PaymentStatus =
  | 'unpaid'
  | 'paid_demo'
  | 'refunded_demo'
  | 'pending'
  | 'authorized'
  | 'paid'
  | 'refunded';

export type SortOption =
  | 'featured'
  | 'price-asc'
  | 'price-desc'
  | 'stock-desc'
  | 'distance-asc'
  | 'rating-desc';

export type IllustrationKey =
  | 'gimbal'
  | 'laser'
  | 'drone'
  | 'bivouac'
  | 'lighting';

export interface ListingPhotoRecord {
  id: string;
  equipmentId: string;
  dataUrl: string;
  width: number;
  height: number;
  sizeBytes: number;
  order: number;
  createdBy: string;
  createdAt: string;
}

export interface EquipmentItem {
  id: string;
  title: string;
  titleDarija: string;
  category: CategoryId;
  city: MoroccanCity;
  dailyPriceMad: number;
  cautionMad: number;
  availableUnits: number;
  condition: string;
  conditionDarija: string;
  ownerId?: string;
  ownerName: string;
  ownerVerified?: boolean;
  description: string;
  descriptionDarija: string;
  specs: string[];
  specsDarija: string[];
  imageUrl?: string;
  imageUrls?: string[];
  coverThumb?: string;
  photoCount?: number;
  isPaused?: boolean;
  averageRating?: number;
  reviewCount?: number;
  viewCount?: number;
  seed?: boolean;
  illustrationKey?: IllustrationKey;
  createdAt?: string;
  updatedAt?: string;
}

export interface CartItem {
  equipmentId: string;
  quantity: number;
}

export interface BookingItemLine {
  equipmentId: string;
  title: string;
  quantity: number;
  dailyPriceMad: number;
  cautionMad: number;
}

export interface StatusHistoryEntry {
  status: BookingStatus;
  at: string;
  byUid?: string;
  note?: string;
}

export interface Booking {
  id: string;
  referenceCode?: string;
  customerUid?: string;
  userId?: string;
  userEmail?: string;
  ownerIds?: string[];
  ownerPhone?: string;
  createdAt: string;
  updatedAt?: string;
  fullName: string;
  phone: string;
  city: MoroccanCity;
  startDate: string;
  endDate?: string;
  rentalDays: number;
  items: BookingItemLine[];
  rawSubtotalMad?: number;
  discountPercent?: number;
  discountMad?: number;
  rentalSubtotalMad: number;
  totalCautionMad: number;
  status: BookingStatus;
  statusHistory?: StatusHistoryEntry[];
  cautionStatus?: CautionStatus;
  paymentMethod?: PaymentMethod;
  paymentStatus?: PaymentStatus;
  paymentProvider?: string;
  paymentLast4?: string;
  serviceFeeMad?: number;
  paymentReference?: string;
  ownerConfirmedAt?: string;
  cancelledBy?: string;
  cancelReason?: string;
  seed?: boolean;
}

export interface Review {
  id: string;
  bookingId: string;
  equipmentId: string;
  equipmentTitle: string;
  ownerId: string;
  ownerName: string;
  authorUid: string;
  authorName: string;
  authorCity?: string;
  itemRating: number;
  ownerRating: number;
  comment: string;
  createdAt: string;
  updatedAt?: string;
  seed?: boolean;
}

export interface AppNotification {
  id: string;
  recipientUid: string;
  type:
    | 'booking_created'
    | 'booking_confirmed'
    | 'booking_declined'
    | 'booking_cancelled'
    | 'booking_handed_over'
    | 'booking_completed'
    | 'booking_verify'
    | 'message_received'
    | 'dispute_opened'
    | 'verification_approved'
    | 'verification_rejected';
  titleFr: string;
  titleDarija: string;
  bodyFr: string;
  bodyDarija: string;
  bookingId?: string;
  targetView?: AppView;
  read: boolean;
  createdAt: string;
}

export type IdentityDocumentType = 'cin' | 'permis' | 'etudiant';

export interface VerificationRequest {
  uid: string;
  displayName: string;
  email: string;
  city: string;
  cinNumber: string;
  cinPhotoUrl: string;
  documentType?: IdentityDocumentType;
  status: 'pending' | 'verified' | 'rejected';
  adminNote?: string;
  submittedAt: string;
  reviewedAt?: string;
  reviewedBy?: string;
}

export interface KycRequestRecord {
  uid: string;
  displayName: string;
  city: string;
  cinLast4: string;
  selfieUrl: string;
  status: 'pending' | 'verified' | 'rejected';
  adminNote?: string;
  submittedAt: string;
  reviewedAt?: string;
  reviewedBy?: string;
}

export interface VerifiedOwnerRecord {
  uid: string;
  verified: boolean;
  verifiedAt: string;
}

export interface ChatMessage {
  id: string;
  bookingId: string;
  senderUid: string;
  senderName: string;
  text: string;
  createdAt: string;
  seed?: boolean;
}

export interface ReportRecord {
  id: string;
  reporterUid: string;
  targetType: 'listing' | 'user' | 'review';
  targetId: string;
  reason: string;
  details?: string;
  status: 'open' | 'resolved' | 'dismissed';
  reviewedBy?: string;
  resolutionNote?: string;
  createdAt: string;
  updatedAt?: string;
  seed?: boolean;
}

export interface DisputeRecord {
  id: string;
  bookingId: string;
  openedByUid: string;
  participantUids: string[];
  reason: string;
  details: string;
  status: 'open' | 'under_review' | 'resolved_renter' | 'resolved_owner' | 'closed';
  resolutionNote?: string;
  reviewedBy?: string;
  createdAt: string;
  updatedAt?: string;
  seed?: boolean;
}

export interface ContactMessageRecord {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: 'new' | 'read' | 'archived';
  createdAt: string;
}

export interface AuditLogRecord {
  id: string;
  actorUid: string;
  actorEmail?: string;
  action: string;
  targetCollection: string;
  targetId: string;
  summary: string;
  createdAt: string;
}

export interface AiUsageRecord {
  id: string;
  uid: string;
  dateKey: string;
  count: number;
  updatedAt: string;
}

export interface AiFeedbackRecord {
  id: string;
  uid: string;
  messageId: string;
  rating: 'up' | 'down';
  comment?: string;
  createdAt: string;
}

export interface DemoMetaRecord {
  id: string;
  seededAt: string;
  version: number;
  listingCount: number;
  bookingCount: number;
}
