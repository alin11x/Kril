import type {
  BookingStatus,
  CategoryId,
  CautionStatus,
  DisputeRecord,
  EquipmentItem,
  Language,
  PaymentStatus,
  VerificationStatus,
} from '../types';
import { EN_COPY } from './en';

export function formatMad(amount: number): string {
  return `${amount.toLocaleString('fr-MA')} MAD`;
}

/**
 * Darija Translation Rule:
 * Preserve specific equipment/product titles and people's proper names untranslated,
 * while translating UI labels, general descriptions, and specifications.
 */
export function getEquipmentTitle(item: Pick<EquipmentItem, 'title'>): string {
  return item.title;
}

export function getPersonName(name: string): string {
  return name;
}

export function getEquipmentDescription(
  item: EquipmentItem,
  language: Language
): string {
  return language === 'darija' ? item.descriptionDarija : item.description;
}

export function getEquipmentCondition(
  item: EquipmentItem,
  language: Language
): string {
  return language === 'darija' ? item.conditionDarija : item.condition;
}

export function getEquipmentSpecs(
  item: EquipmentItem,
  language: Language
): string[] {
  return language === 'darija' ? item.specsDarija : item.specs;
}

export const CATEGORY_LABELS: Record<CategoryId, { fr: string; en: string; darija: string }> = {
  'Photography equipment': {
    fr: 'Photo & Vidéo',
    en: 'Photo & Video',
    darija: 'التصوير والفيديو',
  },
  'DIY and construction tools': {
    fr: 'Bricolage & Chantier',
    en: 'DIY & Construction',
    darija: 'البريكولاج والشانتي',
  },
  Electronics: {
    fr: 'Électronique',
    en: 'Electronics',
    darija: 'الإلكترونيات',
  },
  'Camping equipment': {
    fr: 'Camping & Rando',
    en: 'Camping & Hiking',
    darija: 'التخييم والرحلات',
  },
  'Event equipment': {
    fr: 'Événementiel',
    en: 'Events',
    darija: 'تجهيزات الحفلات',
  },
};

export const STATUS_LABELS: Record<BookingStatus, { fr: string; en: string; darija: string }> = {
  'En attente': {
    fr: 'En attente',
    en: 'Pending',
    darija: 'كتسنا التأكيد',
  },
  Confirmée: {
    fr: 'Confirmée',
    en: 'Confirmed',
    darija: 'مأكدة',
  },
  'En cours (remise faite)': {
    fr: 'En cours (remise faite)',
    en: 'In progress (handed over)',
    darija: 'جارية (تسلّم الماتريال)',
  },
  Remise: {
    fr: 'Matériel remis',
    en: 'Equipment handed over',
    darija: 'تسلّم الماتريال',
  },
  'À vérifier': {
    fr: 'À vérifier',
    en: 'To review',
    darija: 'خاصها مراجعة',
  },
  Terminée: {
    fr: 'Terminée',
    en: 'Completed',
    darija: 'سالات',
  },
  Refusée: {
    fr: 'Refusée',
    en: 'Declined',
    darija: 'مرفوضة',
  },
  Annulée: {
    fr: 'Annulée',
    en: 'Cancelled',
    darija: 'ملغاة',
  },
};

export const CAUTION_STATUS_LABELS: Record<
  CautionStatus,
  { fr: string; en: string; darija: string }
> = {
  non_perçue: {
    fr: 'Caution non perçue',
    en: 'Deposit not collected',
    darija: 'الضمانة باقا ما تخلصاتش',
  },
  perçue: {
    fr: 'Caution perçue',
    en: 'Deposit collected',
    darija: 'الضمانة مستلمة',
  },
  restituée: {
    fr: 'Caution restituée',
    en: 'Deposit returned',
    darija: 'الضمانة مرجعة',
  },
  retenue: {
    fr: 'Caution retenue',
    en: 'Deposit withheld',
    darija: 'الضمانة محجوزة',
  },
  en_attente: {
    fr: 'Caution en attente',
    en: 'Deposit pending',
    darija: 'الضمانة كتسنا',
  },
  recue: {
    fr: 'Caution reçue',
    en: 'Deposit received',
    darija: 'الضمانة مستلمة',
  },
  restituee: {
    fr: 'Caution restituée',
    en: 'Deposit returned',
    darija: 'الضمانة مرجعة',
  },
  retenue_partielle: {
    fr: 'Retenue partielle',
    en: 'Partial deduction',
    darija: 'اقتطاع جزئي',
  },
};

export const VERIFICATION_STATUS_LABELS: Record<
  VerificationStatus,
  { fr: string; en: string; darija: string }
> = {
  none: {
    fr: 'Non vérifié',
    en: 'Not verified',
    darija: 'ماشي مأكد',
  },
  pending: {
    fr: 'En cours de vérification',
    en: 'Verification in progress',
    darija: 'قيد المراجعة',
  },
  verified: {
    fr: 'Vérifié',
    en: 'Verified',
    darija: 'موثق (Vérifié)',
  },
  rejected: {
    fr: 'Document refusé',
    en: 'Document rejected',
    darija: 'الوثيقة مرفوضة',
  },
};

export const PAYMENT_STATUS_LABELS: Record<
  PaymentStatus,
  { fr: string; en: string; darija: string }
> = {
  unpaid: {
    fr: 'Non payé',
    en: 'Unpaid',
    darija: 'مازال ما تخلصش',
  },
  pending: {
    fr: 'À régler à la remise',
    en: 'Pay on handover',
    darija: 'الأداء عند الاستلام',
  },
  authorized: {
    fr: 'Pré-autorisé (démo)',
    en: 'Pre-authorized (demo)',
    darija: 'محجوز مبدئياً (تجريبي)',
  },
  paid_demo: {
    fr: 'Payé — Passerelle démo',
    en: 'Paid — demo gateway',
    darija: 'مخلص — بوابة تجريبية',
  },
  paid: {
    fr: 'Payé',
    en: 'Paid',
    darija: 'مخلص',
  },
  refunded_demo: {
    fr: 'Remboursé (démo)',
    en: 'Refunded (demo)',
    darija: 'مرجع (تجريبي)',
  },
  refunded: {
    fr: 'Remboursé',
    en: 'Refunded',
    darija: 'مرجع',
  },
};

export interface CopyBundle {
  theme: {
    toggleLabel: string;
    dayLabel: string;
    nightLabel: string;
    switchToDark: string;
    switchToLight: string;
  };
  intro: {
    skipBtn: string;
    skipAria: string;
  };
  firebaseBanner: {
    previewModeTitle: string;
    previewModeBody: string;
    dismissLabel: string;
    seedCatalogBtn: string;
    seedingLabel: string;
    emptyFirestoreTitle: string;
    emptyFirestoreBody: string;
    offlineNotice: string;
    serviceDisabledNotice: string;
    seedSuccessToast: string;
  };
  nav: {
    marketplace: string;
    about: string;
    catalog: string;
    howItWorks: string;
    faq: string;
    listGear: string;
    ownerDashboard: string;
    favorites: string;
    account: string;
    signIn: string;
    admin: string;
    founder: string;
    cartButton: string;
    openMenu: string;
    closeMenu: string;
  };
  hero: {
    tagline: string;
    arabicTagline: string;
    title: string;
    subtitle: string;
    browseCta: string;
    listGearCta: string;
    adminCta: string;
    founderCta: string;
    langLabel: string;
    quickJumpLabel: string;
    allCategories: string;
    quickSearch: {
      keywordPlaceholder: string;
      allCities: string;
      allCategories: string;
      submitBtn: string;
    };
    metrics: {
      verifiedGear: string;
      verifiedGearSub: string;
      moroccanCities: string;
      moroccanCitiesSub: string;
      depositProtected: string;
      depositProtectedSub: string;
      localPickup: string;
      localPickupSub: string;
    };
  };
  about: {
    kicker: string;
    heading: string;
    lead: string;
    forRentersTitle: string;
    forRentersBody: string;
    forOwnersTitle: string;
    forOwnersBody: string;
    highlights: { label: string; value: string; detail: string }[];
  };
  categoriesShowcase: {
    heading: string;
    subheading: string;
    itemsCount: (n: number) => string;
    unitsCount: (n: number) => string;
    exploreBtn: string;
  };
  catalog: {
    heading: string;
    subheading: string;
    searchPlaceholder: string;
    clearSearch: string;
    allCategories: string;
    allCities: string;
    sortLabel: string;
    sortFeatured: string;
    sortPriceAsc: string;
    sortPriceDesc: string;
    sortStockDesc: string;
    sortDistanceAsc: string;
    nearMeBtn: string;
    nearMeLoading: string;
    nearMeActive: string;
    nearMeDenied: string;
    nearMeUnsupported: string;
    distanceAway: (km: number) => string;
    verifiedBadge: string;
    favoriteAdd: string;
    favoriteRemove: string;
    reviewsCount: (count: number) => string;
    noReviewsYet: string;
    resultsCount: (count: number) => string;
    perDay: string;
    caution: string;
    cautionRefundable: string;
    unitsAvailable: (n: number) => string;
    outOfStock: string;
    lowStock: string;
    viewDetails: string;
    quickAdd: string;
    inCartTag: (qty: number) => string;
    emptyTitle: string;
    emptyBody: string;
    resetFilters: string;
    availableOnlyLabel: string;
    maxPriceLabel: string;
    maxPriceAny: string;
    loadMoreBtn: (remaining: number) => string;
    showingCount: (shown: number, total: number) => string;
    discountTierBadge: string;
  };
  howItWorks: {
    heading: string;
    subheading: string;
    renterTab: string;
    ownerTab: string;
    renterCta: string;
    ownerCta: string;
    renterSteps: { index: string; title: string; desc: string }[];
    ownerSteps: { index: string; title: string; desc: string }[];
  };
  trust: {
    kicker: string;
    heading: string;
    subheading: string;
    pillars: { title: string; desc: string }[];
  };
  testimonials: {
    kicker: string;
    heading: string;
    subheading: string;
    items: {
      name: string;
      role: string;
      city: string;
      equipmentName: string;
      quote: string;
    }[];
  };
  faq: {
    kicker: string;
    heading: string;
    subheading: string;
    supportTitle: string;
    supportBody: string;
    supportEmailLabel: string;
    supportPhoneLabel: string;
    supportHours: string;
    items: { question: string; answer: string }[];
  };
  modal: {
    close: string;
    dailyRate: string;
    caution: string;
    availability: string;
    condition: string;
    owner: string;
    city: string;
    specsTitle: string;
    estimatorTitle: string;
    estimatorDays: (n: number) => string;
    estimatorRental: string;
    estimatorCaution: string;
    estimatorTotal: string;
    relatedTitle: string;
    quantity: string;
    decreaseQty: string;
    increaseQty: string;
    addToRequest: string;
    addedFeedback: string;
    viewCartCta: string;
    unavailableBtn: string;
    outOfStockNotice: string;
    alreadyInCart: (qty: number) => string;
    whatsappContactBtn: string;
    whatsappUnlockedHint: string;
    whatsappLockedHint: string;
    reviewsTitle: string;
    ownerRatingLabel: string;
    itemRatingLabel: string;
    galleryZoom: string;
    galleryCloseZoom: string;
    galleryPrev: string;
    galleryNext: string;
    galleryPhotoOf: (index: number, total: number) => string;
    shareBtn: string;
    shareCopiedToast: string;
    reportBtn: string;
    reportModalTitle: string;
    reportReasonLabel: string;
    reportReasons: string[];
    reportDetailsLabel: string;
    reportDetailsPlaceholder: string;
    reportSubmitBtn: string;
    reportSuccessToast: string;
    reportAuthRequired: string;
    durationDiscountBadge: (percent: number) => string;
    rawSubtotalLabel: string;
    discountSavedLabel: (percent: number) => string;
  };
  calendar: {
    title: string;
    months: string[];
    weekdaysShort: string[];
    selectStartHint: string;
    selectEndHint: string;
    selectedRangeSummary: (start: string, end: string, days: number) => string;
    bookedLabel: string;
    previousMonth: string;
    nextMonth: string;
    unavailableRangeError: string;
    discountHint7: string;
    discountHint30: string;
  };
  cart: {
    title: string;
    subtitle: string;
    emptyTitle: string;
    emptyBody: string;
    browseBtn: string;
    selectedItems: string;
    remove: string;
    decreaseQty: string;
    increaseQty: string;
    rentalDays: string;
    daysUnit: (n: number) => string;
    rawSubtotalLabel: string;
    discountLabel: (percent: number) => string;
    subtotalLabel: string;
    cautionLabel: string;
    cautionHint: string;
    totalLabel: string;
    endDateLabel: string;
    paymentMethodLabel: string;
    paymentPlaceholderNote: string;
    demoGatewayBanner: string;
    demoCardLabel: string;
    demoCardNumberPlaceholder: string;
    demoCardExpiryLabel: string;
    demoCardCvcLabel: string;
    demoCardLast4Error: string;
    paymentStatusLabel: string;
    formTitle: string;
    fullName: string;
    fullNamePlaceholder: string;
    phone: string;
    phonePlaceholder: string;
    phoneHint: string;
    city: string;
    startDate: string;
    submitBtn: string;
    errors: {
      emptyCart: string;
      fullNameRequired: string;
      phoneInvalid: string;
      cityRequired: string;
      dateRequired: string;
      datePast: string;
      daysRange: string;
      dateOverlap: (titles: string) => string;
      listingPausedError: string;
      mixedOwners: string;
    };
    singleOwnerModalTitle: string;
    singleOwnerModalBody: (currentOwner: string, newOwner: string) => string;
    singleOwnerReplaceBtn: string;
    singleOwnerKeepBtn: string;
    confirmationTitle: string;
    confirmationBadge: string;
    confirmationBody: string;
    referenceLabel: string;
    printContractBtn: string;
    viewInManagerBtn: string;
    viewMyBookingsBtn: string;
    continueBtn: string;
  };
  contract: {
    modalTitle: string;
    subtitle: string;
    referenceLabel: string;
    issuedAtLabel: string;
    statusLabel: string;
    ownerLabel: string;
    renterLabel: string;
    cityLabel: string;
    periodLabel: string;
    itemsHeading: string;
    itemCol: string;
    qtyCol: string;
    rateCol: string;
    subtotalCol: string;
    rawSubtotalLabel: string;
    discountLabel: (percent: number) => string;
    netRentalLabel: string;
    cautionLabel: string;
    totalLabel: string;
    paymentMethodLabel: string;
    clausesTitle: string;
    clauses: string[];
    ownerSignature: string;
    renterSignature: string;
    printBtn: string;
    closeBtn: string;
  };
  favoritesView: {
    title: string;
    subtitle: string;
    emptyTitle: string;
    emptyBody: string;
    browseBtn: string;
    backBtn: string;
  };
  admin: {
    roleTag: string;
    title: string;
    subtitle: string;
    backToStorefront: string;
    openFounderBtn: string;
    kpis: {
      totalBookings: string;
      totalBookingsHint: string;
      pendingBookings: string;
      pendingBookingsHint: string;
      totalUnits: string;
      totalUnitsHint: string;
      lowStock: string;
      lowStockHint: string;
    };
    tabs: {
      bookings: string;
      inventory: string;
      cities: string;
      verifications: string;
      moderation: string;
      users: string;
      messages: string;
      audit: string;
    };
    accessDenied: {
      title: string;
      body: string;
      uidLabel: string;
      signInBtn: string;
      previewAdminBtn: string;
      previewFounderBtn: string;
      backBtn: string;
    };
    seedBtn: string;
    bookings: {
      heading: string;
      searchPlaceholder: string;
      filterAll: string;
      emptyTitle: string;
      emptyBody: string;
      customerCol: string;
      itemsCol: string;
      scheduleCol: string;
      amountsCol: string;
      statusCol: string;
      cautionCol: string;
      daysShort: (n: number) => string;
      cautionShort: string;
    };
    inventory: {
      heading: string;
      subheading: string;
      filterAll: string;
      filterLow: string;
      filterOut: string;
      emptyTitle: string;
      emptyBody: string;
      showAllBtn: string;
      lowStockBadge: string;
      outOfStockBadge: string;
      inStockBadge: string;
      unitsLabel: string;
      quickRestock: string;
      editItem: string;
      saveEdit: string;
      cancelEdit: string;
      deleteItem: string;
      confirmDelete: string;
      decreaseStock: string;
      increaseStock: string;
    };
    cities: {
      heading: string;
      subheading: string;
      inputPlaceholder: string;
      addBtn: string;
      addingBtn: string;
      itemsCol: string;
      bookingsCol: string;
      emptyError: string;
    };
    verifications: {
      heading: string;
      subheading: string;
      emptyTitle: string;
      emptyBody: string;
      cinLabel: string;
      approveBtn: string;
      rejectBtn: string;
      approvedToast: string;
      rejectedToast: string;
    };
    moderation: {
      reportsHeading: string;
      reportsSubheading: string;
      reportsEmpty: string;
      disputesHeading: string;
      disputesSubheading: string;
      disputesEmpty: string;
      filterAll: string;
      filterOpen: string;
      filterResolved: string;
      filterDismissed: string;
      notePlaceholder: string;
      resolveBtn: string;
      dismissBtn: string;
      reopenBtn: string;
      pauseListingBtn: string;
      underReviewBtn: string;
      resolveRenterBtn: string;
      resolveOwnerBtn: string;
      closeDisputeBtn: string;
      releaseCautionBtn: string;
      holdCautionBtn: string;
      reportStatusLabels: {
        open: string;
        resolved: string;
        dismissed: string;
      };
      targetTypeLabels: {
        listing: string;
        user: string;
        review: string;
      };
      reportUpdatedToast: string;
      disputeUpdatedToast: string;
    };
    users: {
      heading: string;
      subheading: string;
      searchPlaceholder: string;
      empty: string;
      bannedBadge: string;
      activeBadge: string;
      banReasonPlaceholder: string;
      banBtn: string;
      unbanBtn: string;
      banSuccessToast: string;
      unbanSuccessToast: string;
      founderProtected: string;
    };
    messages: {
      heading: string;
      subheading: string;
      empty: string;
      filterAll: string;
      filterNew: string;
      filterRead: string;
      filterArchived: string;
      markReadBtn: string;
      archiveBtn: string;
      deleteBtn: string;
      statusLabels: {
        new: string;
        read: string;
        archived: string;
      };
      updatedToast: string;
      deletedToast: string;
    };
    audit: {
      heading: string;
      subheading: string;
      searchPlaceholder: string;
      empty: string;
      actorCol: string;
      actionCol: string;
      targetCol: string;
      summaryCol: string;
      dateCol: string;
    };
  };
  auth: {
    signInTab: string;
    signUpTab: string;
    titleSignIn: string;
    titleSignUp: string;
    subtitleDefault: string;
    subtitleBookingGate: string;
    subtitleListingGate: string;
    previewNotice: string;
    fullNameLabel: string;
    fullNamePlaceholder: string;
    emailLabel: string;
    emailPlaceholder: string;
    passwordLabel: string;
    passwordPlaceholder: string;
    cityLabel: string;
    addNewCityToggle: string;
    newCityPlaceholder: string;
    submitSignIn: string;
    submitSignUp: string;
    submitting: string;
    orDivider: string;
    googleBtn: string;
    emailVerificationSignupHint: string;
    verificationEmailSentToast: string;
    verificationResentToast: string;
    verificationConfirmedToast: string;
    errors: {
      fullNameRequired: string;
      emailInvalid: string;
      passwordLength: string;
      cityRequired: string;
      genericAuth: string;
    };
  };
  listing: {
    modalTitle: string;
    modalSubtitle: string;
    editModalTitle: string;
    editModalSubtitle: string;
    wizardSteps: string[];
    nextStepBtn: string;
    prevStepBtn: string;
    titleLabel: string;
    titlePlaceholder: string;
    categoryLabel: string;
    cityLabel: string;
    addNewCityBtn: string;
    useExistingCityBtn: string;
    newCityPlaceholder: string;
    dailyPriceLabel: string;
    cautionLabel: string;
    unitsLabel: string;
    conditionLabel: string;
    descriptionLabel: string;
    descriptionPlaceholder: string;
    specsLabel: string;
    specsPlaceholder: string;
    imageUrlLabel: string;
    imageUrlPlaceholder: string;
    photosTitle: string;
    photosHint: string;
    addPhotosBtn: string;
    setCoverBtn: string;
    coverBadge: string;
    removePhotoBtn: string;
    moveLeftBtn: string;
    moveRightBtn: string;
    uploadingLabel: string;
    maxPhotosError: string;
    submitBtn: string;
    saveEditBtn: string;
    submittingBtn: string;
    successToast: string;
    editSuccessToast: string;
    pauseSuccessToast: string;
    resumeSuccessToast: string;
    errors: {
      titleRequired: string;
      cityRequired: string;
      priceInvalid: string;
      cautionInvalid: string;
      unitsInvalid: string;
      descriptionRequired: string;
      imageUrlInvalid: string;
    };
  };
  account: {
    title: string;
    subtitle: string;
    backToStorefront: string;
    signOutBtn: string;
    roleUser: string;
    roleAdmin: string;
    roleFounder: string;
    cityLabel: string;
    emailLabel: string;
    emailVerifiedBadge: string;
    emailUnverifiedTitle: string;
    emailUnverifiedBody: string;
    resendVerificationBtn: string;
    refreshVerificationBtn: string;
    founderBootstrapHintTitle: string;
    founderBootstrapHintBody: string;
    tabs: {
      overview: string;
      favorites: string;
    };
    favoritesTitle: string;
    favoritesEmpty: string;
    phoneLabel: string;
    phonePlaceholder: string;
    phonePrivacyHint: string;
    savePhoneBtn: string;
    phoneSavedToast: string;
    phoneInvalidError: string;
    verificationTitle: string;
    verificationSubtitle: string;
    cinNumberLabel: string;
    cinNumberPlaceholder: string;
    cinPhotoLabel: string;
    cinSubmitBtn: string;
    cinPendingNote: string;
    cinVerifiedNote: string;
    cinRejectedNote: string;
    cinSubmitToast: string;
    cinError: string;
    leaveReviewBtn: string;
    editReviewBtn: string;
    reviewEditWindowHint: string;
    reviewedBadge: string;
    whatsappContactBtn: string;
    printContractBtn: string;
    openChatBtn: string;
    openDisputeBtn: string;
    cancelBookingBtn: string;
    cancelConfirmTitle: string;
    cancelReasonPlaceholder: string;
    cancelConfirmAction: string;
    cancelSuccessToast: string;
    timelineTitle: string;
    notificationPrefsTitle: string;
    notifPrefs: {
      inApp: string;
      email: string;
      bookingUpdates: string;
      messages: string;
      savedToast: string;
    };
    blockedUsersTitle: string;
    unblockBtn: string;
    noBlockedUsers: string;
    bannedBannerTitle: string;
    bannedBannerBody: string;
    bannedActionBlockedToast: string;
    ownerDashboardCta: string;
    myListingsTitle: string;
    myListingsEmpty: string;
    listNowBtn: string;
    myBookingsTitle: string;
    myBookingsEmpty: string;
    browseNowBtn: string;
    editBtn: string;
    pauseBtn: string;
    resumeBtn: string;
    pausedBadge: string;
    deleteConfirmBtn: string;
    deleteBtn: string;
    cancelBtn: string;
    notSignedInTitle: string;
    notSignedInBody: string;
    signInBtn: string;
  };
  reviews: {
    modalTitle: string;
    editModalTitle: string;
    editWindowNotice: string;
    itemRatingLabel: string;
    ownerRatingLabel: string;
    commentLabel: string;
    commentPlaceholder: string;
    submitBtn: string;
    saveEditBtn: string;
    submittingBtn: string;
    successToast: string;
    updateSuccessToast: string;
    errorMinComment: string;
  };
  notifications: {
    bellAria: string;
    title: string;
    markAllRead: string;
    emptyTitle: string;
    emptyBody: string;
  };
  ownerDashboard: {
    title: string;
    subtitle: string;
    backToStorefront: string;
    totalEarningsLabel: string;
    activeRequestsLabel: string;
    listingsCountLabel: string;
    requestsTitle: string;
    emptyRequestsTitle: string;
    emptyRequestsBody: string;
    acceptBtn: string;
    declineBtn: string;
    handoffBtn: string;
    completeBtn: string;
    inspectBtn: string;
    contactRenterBtn: string;
    printContractBtn: string;
    openChatBtn: string;
    openDisputeBtn: string;
    cautionLabel: string;
    cautionUpdatedToast: string;
    timelineTitle: string;
    listingsTitle: string;
    emptyListingsBody: string;
    editListingBtn: string;
    pauseBtn: string;
    resumeBtn: string;
    pausedBadge: string;
    editPhotosBtn: string;
    savePhotosBtn: string;
  };
  chat: {
    title: string;
    subtitle: string;
    emptyTitle: string;
    emptyBody: string;
    inputPlaceholder: string;
    sendBtn: string;
    blockUserBtn: string;
    unblockUserBtn: string;
    blockedBanner: string;
    blockedByOtherBanner: string;
    youLabel: string;
    userBlockedToast: string;
    userUnblockedToast: string;
  };
  disputes: {
    modalTitle: string;
    subtitle: string;
    reasonLabel: string;
    reasons: string[];
    detailsLabel: string;
    detailsPlaceholder: string;
    submitBtn: string;
    errorDetailsRequired: string;
    successToast: string;
    alreadyOpenBadge: string;
    statusLabels: Record<DisputeRecord['status'], string>;
  };
  founder: {
    roleTag: string;
    title: string;
    subtitle: string;
    backToStorefront: string;
    openAdminBtn: string;
    kpis: {
      revenue: string;
      revenueSub: (confirmed: number, pending: number) => string;
      cautionVolume: string;
      cautionVolumeSub: (totalAll: number) => string;
      activeBookings: string;
      activeBookingsSub: (pending: number, inspect: number) => string;
      availabilityRate: string;
      availabilityRateSub: (inStock: number, total: number, units: number) => string;
    };
    breakdowns: {
      categoryTitle: string;
      categorySub: string;
      cityTitle: string;
      citySub: string;
      itemsUnit: (n: number) => string;
      unitsUnit: (n: number) => string;
      bookingsUnit: (n: number) => string;
      noData: string;
    };
    topGear: {
      title: string;
      subtitle: string;
      equipmentCol: string;
      cityCol: string;
      rentedCol: string;
      revenueCol: string;
      stockCol: string;
      emptyTitle: string;
      emptyBody: string;
    };
    alerts: {
      title: string;
      subtitle: string;
      allClearTitle: string;
      allClearBody: string;
      outOfStockTitle: (count: number) => string;
      outOfStockDesc: (names: string) => string;
      outOfStockAction: string;
      verifyTitle: (count: number) => string;
      verifyDesc: string;
      verifyAction: string;
      pendingTitle: (count: number) => string;
      pendingDesc: string;
      pendingAction: string;
      lowStockTitle: (count: number) => string;
      lowStockDesc: (names: string) => string;
      lowStockAction: string;
    };
    accessDenied: {
      title: string;
      body: string;
      uidLabel: string;
      signInBtn: string;
      previewFounderBtn: string;
      backBtn: string;
    };
    adminMgmt: {
      heading: string;
      subheading: string;
      adminsCountLabel: string;
      membersCountLabel: string;
      searchPlaceholder: string;
      lookupPlaceholder: string;
      lookupBtn: string;
      lookupNotFound: string;
      roleFounder: string;
      roleAdmin: string;
      roleUser: string;
      promoteBtn: string;
      demoteBtn: string;
      confirmBtn: string;
      cancelBtn: string;
      selfProtected: string;
      founderProtected: string;
      promoteSuccess: (name: string) => string;
      demoteSuccess: (name: string) => string;
      actionError: string;
      emptyUsers: string;
    };
  };
  errorBoundary: {
    title: string;
    body: string;
    retryBtn: string;
  };
  footer: {
    tagline: string;
    cities: string;
    citiesMore: (count: number) => string;
    navigationTitle: string;
    categoriesTitle: string;
    citiesTitle: string;
    legalTitle: string;
    cgu: string;
    privacy: string;
    legal: string;
    contact: string;
    supportTitle: string;
    supportEmail: string;
    supportHours: string;
    copyright: string;
  };
  legalPages: {
    backBtn: string;
    cgu: {
      title: string;
      updated: string;
      sections: { heading: string; body: string }[];
    };
    privacy: {
      title: string;
      updated: string;
      sections: { heading: string; body: string }[];
    };
    legal: {
      title: string;
      updated: string;
      sections: { heading: string; body: string }[];
    };
    contact: {
      title: string;
      subtitle: string;
      nameLabel: string;
      emailLabel: string;
      subjectLabel: string;
      subjectPlaceholder: string;
      messageLabel: string;
      submitBtn: string;
      submittingBtn: string;
      sentMessage: string;
      errorMessage: string;
    };
  };
  assistant: {
    launcherLabel: string;
    title: string;
    subtitle: string;
    modeGemini: string;
    modeFallback: string;
    quotaRemaining: (remaining: number, limit: number) => string;
    quotaReached: string;
    newChatBtn: string;
    closeAria: string;
    welcomeTitle: string;
    welcomeBody: string;
    quickPrompts: string[];
    inputPlaceholder: string;
    sendAria: string;
    stopLabel: string;
    thinkingLabel: string;
    viewListingBtn: string;
    addToRequestBtn: string;
    quoteSummary: (days: number, rentalMad: number, cautionMad: number, discountPercent: number) => string;
    feedbackHelpful: string;
    feedbackNotHelpful: string;
    feedbackThanks: string;
    rateLimitError: string;
    genericError: string;
  };
  pwa: {
    installBtn: string;
    installIosBtn: string;
    iosModalTitle: string;
    iosStep1: string;
    iosStep2: string;
    iosStep3: string;
    iosCloseBtn: string;
    offlineNotice: string;
    updateReadyLabel: string;
    updateActionBtn: string;
  };
  accessibility: {
    skipToContent: string;
  };
}

export const COPY: Record<Language, CopyBundle> = {
  en: EN_COPY,
  fr: {
    theme: {
      toggleLabel: 'Apparence',
      dayLabel: 'Nhar',
      nightLabel: 'Lil',
      switchToDark: 'Passer en mode Nuit (Lil)',
      switchToLight: 'Passer en mode Jour (Nhar)',
    },
    intro: {
      skipBtn: 'Passer',
      skipAria: 'Passer l’animation d’ouverture',
    },
    firebaseBanner: {
      previewModeTitle: 'Mode Aperçu Local (Firebase .env non configuré)',
      previewModeBody:
        'Ajoutez vos variables VITE_FIREBASE_* dans un fichier .env pour activer Auth & Firestore en production. En attendant, vous pouvez tester toutes les fonctionnalités localement.',
      dismissLabel: 'Masquer la bannière',
      seedCatalogBtn: 'Initialiser le catalogue (10 équipements)',
      seedingLabel: 'Initialisation…',
      emptyFirestoreTitle: 'Votre collection Firestore « equipment » est vide',
      emptyFirestoreBody:
        'Chargez les 10 équipements marocains de démonstration dans Firestore en un clic ou publiez votre premier équipement.',
      offlineNotice:
        'Firestore est inaccessible pour ce projet. Vérifiez VITE_FIREBASE_PROJECT_ID et assurez-vous que Cloud Firestore est créé et activé dans votre console Firebase.',
      serviceDisabledNotice:
        'Cloud Firestore n’est pas encore activé (ou la clé API bloque firestore.googleapis.com) sur ce projet Firebase. Activez l’API Cloud Firestore, créez la base (default) dans Firebase Console et vérifiez les restrictions de votre clé API.',
      seedSuccessToast: 'Catalogue et villes marocaines initialisés dans Firestore !',
    },
    nav: {
      marketplace: 'Marketplace',
      about: 'À propos',
      catalog: 'Catalogue',
      howItWorks: 'Comment ça marche',
      faq: 'FAQ',
      listGear: 'Louer mon matériel',
      ownerDashboard: 'Mes annonces et demandes',
      favorites: 'Favoris',
      account: 'Mon compte',
      signIn: 'Connexion',
      admin: 'Admin Panel',
      founder: 'Founder Dashboard',
      cartButton: 'Ma demande',
      openMenu: 'Ouvrir le menu',
      closeMenu: 'Fermer le menu',
    },
    hero: {
      tagline: 'Ce que tu as sert aux autres.',
      arabicTagline: 'لي عندك ينفع غيرك',
      title: 'Louez le meilleur. Sans acheter.',
      subtitle:
        'Caméras, perceuses, stations EcoFlow, tentes ou sono : louez entre particuliers vérifiés au Maroc, en MAD, avec caution transparente.',
      browseCta: 'Explorer le matériel',
      listGearCta: 'Louer mon matériel',
      adminCta: 'Admin Panel',
      founderCta: 'Founder Dashboard',
      langLabel: 'Langue',
      quickJumpLabel: 'Accès direct par univers',
      allCategories: 'Tout voir',
      quickSearch: {
        keywordPlaceholder: 'Sony A7, perceuse Bosch, tente…',
        allCities: 'Toutes les villes',
        allCategories: 'Toutes catégories',
        submitBtn: 'Chercher',
      },
      metrics: {
        verifiedGear: '10 équipements',
        verifiedGearSub: '5 univers vérifiés',
        moroccanCities: '43 villes au Maroc',
        moroccanCitiesSub: 'Ajout instantané en ligne',
        depositProtected: 'Caution en MAD',
        depositProtectedSub: 'Remboursée au retour intact',
        localPickup: 'Remise locale',
        localPickupSub: 'Main à main le jour même',
      },
    },
    about: {
      kicker: 'Pourquoi KriL',
      heading: 'Ce que tu as sert aux autres — possédez l’usage, pas l’achat.',
      lead: 'La marketplace marocaine de location P2P : accédez au bon matériel en quelques clics et rentabilisez celui qui dort chez vous.',
      forRentersTitle: 'Louer au juste prix',
      forRentersBody:
        'Équipez un tournage, un chantier ou un trek dès 90 MAD/jour, près de chez vous, sans immobiliser votre budget.',
      forOwnersTitle: 'Rentabiliser votre parc',
      forOwnersBody:
        'Publiez gratuitement en MAD, fixez votre caution et encaissez chaque semaine en toute maîtrise.',
      highlights: [
        {
          label: 'Villes actives',
          value: '43+ villes',
          detail: 'De Tanger à Agadir, plus ajout libre',
        },
        {
          label: 'Devises & cautions',
          value: '100% MAD',
          detail: 'Tarif net et caution affichés d’avance',
        },
        {
          label: 'Catégories phares',
          value: '5 univers',
          detail: 'Photo, Chantier, Énergie, Camping & Son',
        },
      ],
    },
    categoriesShowcase: {
      heading: 'Cinq univers. Prêts aujourd’hui.',
      subheading:
        'Choisissez un univers pour filtrer instantanément le matériel disponible dans votre ville.',
      itemsCount: (n: number) => (n <= 1 ? `${n} article` : `${n} articles`),
      unitsCount: (n: number) => (n <= 1 ? `${n} unité` : `${n} unités`),
      exploreBtn: 'Explorer',
    },
    catalog: {
      heading: 'Catalogue en direct',
      subheading:
        'Tarif journalier, caution remboursable et disponibilité réelle dans chaque ville.',
      searchPlaceholder: 'Chercher une caméra, perceuse, tente, sono…',
      clearSearch: 'Effacer',
      allCategories: 'Toutes catégories',
      allCities: 'Toutes les villes',
      sortLabel: 'Trier',
      sortFeatured: 'Pertinence',
      sortPriceAsc: 'Prix croissant',
      sortPriceDesc: 'Prix décroissant',
      sortStockDesc: 'Disponibilité',
      sortDistanceAsc: 'Plus proche de moi',
      nearMeBtn: 'Près de moi',
      nearMeLoading: 'Localisation…',
      nearMeActive: 'Trié par proximité',
      nearMeDenied: 'Autorisez la géolocalisation pour trier par distance.',
      nearMeUnsupported: 'Géolocalisation non disponible sur ce navigateur.',
      distanceAway: (km: number) => (km < 5 ? 'À proximité' : `~${km} km`),
      verifiedBadge: 'Vérifié',
      favoriteAdd: 'Ajouter aux favoris',
      favoriteRemove: 'Retirer des favoris',
      reviewsCount: (count: number) => (count <= 1 ? `${count} avis` : `${count} avis`),
      noReviewsYet: 'Nouveau',
      resultsCount: (count: number) =>
        count <= 1 ? `${count} équipement` : `${count} équipements`,
      perDay: '/ jour',
      caution: 'Caution',
      cautionRefundable: 'Caution remboursable',
      unitsAvailable: (n: number) =>
        n === 1 ? '1 dispo' : `${n} dispos`,
      outOfStock: 'Épuisé',
      lowStock: 'Dernier ex.',
      viewDetails: 'Fiche',
      quickAdd: 'Réserver',
      inCartTag: (qty: number) => `Ajouté (${qty})`,
      emptyTitle: 'Aucun matériel ne correspond',
      emptyBody:
        'Essayez une autre ville marocaine ou réinitialisez les filtres actifs.',
      resetFilters: 'Tout afficher',
      availableOnlyLabel: 'Disponibles maintenant',
      maxPriceLabel: 'Budget max / jour',
      maxPriceAny: 'Tous les prix',
      loadMoreBtn: (remaining: number) => `Voir plus (${remaining} restants)`,
      showingCount: (shown: number, total: number) =>
        `Affichage ${shown} sur ${total}`,
      discountTierBadge: '-10% dès 7j · -20% dès 30j',
    },
    howItWorks: {
      heading: 'Simple comme un accord local.',
      subheading:
        'Louez un équipement en trois étapes claires ou publiez le vôtre en deux minutes.',
      renterTab: 'Louer',
      ownerTab: 'Mettre en location',
      renterCta: 'Parcourir le catalogue',
      ownerCta: 'Publier mon matériel',
      renterSteps: [
        {
          index: '01',
          title: 'Choisissez ville & dates',
          desc: 'Filtrez parmi plus de 43 villes marocaines, comparez les tarifs journaliers et vérifiez la caution en MAD.',
        },
        {
          index: '02',
          title: 'Réservez en un geste',
          desc: 'Sélectionnez 1 à 30 jours, validez avec votre numéro marocain (05/06/07/+212) : le stock est bloqué aussitôt.',
        },
        {
          index: '03',
          title: 'Retirez localement & restituez',
          desc: 'Contrôle d’état ensemble au retrait. Au retour intact, la caution vous est restituée à 100 %.',
        },
      ],
      ownerSteps: [
        {
          index: '01',
          title: 'Publiez gratuitement',
          desc: 'Connectez-vous par e-mail ou Google, décrivez votre matériel et fixez librement tarif journalier et caution en MAD.',
        },
        {
          index: '02',
          title: 'Pilotez vos disponibilités',
          desc: 'Suivez chaque demande en temps réel et ajustez votre stock en un clic depuis votre espace membre.',
        },
        {
          index: '03',
          title: 'Encaissez en toute sérénité',
          desc: 'Remise en main propre avec vérification contradictoire et couverture par la caution affichée.',
        },
      ],
    },
    trust: {
      kicker: 'Confiance & Sécurité',
      heading: 'Conçu pour se prêter du matériel sans hésiter.',
      subheading:
        'Chaque location repose sur trois garanties vérifiables au Maroc.',
      pillars: [
        {
          title: 'Caution 100 % transparente',
          desc: 'Montant fixé en MAD dès la fiche produit, bloqué au retrait et restitué intégralement au retour intact.',
        },
        {
          title: 'Membres & numéros vérifiés',
          desc: 'Comptes authentifiés par e-mail ou Google et validation stricte des lignes marocaines (05/06/07/+212).',
        },
        {
          title: 'Remise locale & contrôle contradictoire',
          desc: 'État vérifié ensemble face à face lors du retrait, accompagné d’un support réactif FR & Darija.',
        },
      ],
    },
    testimonials: {
      kicker: 'Communauté KriL',
      heading: 'Ils louent et rentabilisent déjà.',
      subheading:
        'Photographes, artisans, étudiants et organisateurs partout au Maroc.',
      items: [
        {
          name: 'Hajar Benali',
          role: 'Réalisatrice freelance',
          city: 'Casablanca',
          equipmentName: 'Sony A7 IV + Objectif 24-70mm GM II',
          quote:
            'Loué 3 jours à Ain Diab au lieu de bloquer 35 000 MAD. Matériel nickel et caution rendue le jour même.',
        },
        {
          name: 'Tariq El Mansouri',
          role: 'Artisan rénovation',
          city: 'Tanger',
          equipmentName: 'Perforateur Sans Fil Bosch GBH 18V + 2 Batteries',
          quote:
            'Mon outil a lâché avant un chantier urgent. Réservé près de chez moi en 10 minutes.',
        },
        {
          name: 'Salma El Idrissi',
          role: 'Propriétaire vérifiée',
          city: 'Rabat',
          equipmentName: 'Stabilisateur DJI RS 4 Pro + Kit Micro Sans Fil',
          quote:
            'Mon gimbal dormait entre deux tournages. Sur KriL, il finance maintenant mes nouveaux objectifs.',
        },
        {
          name: 'Hamza El Khatib',
          role: 'Club étudiant & trek',
          city: 'Tétouan',
          equipmentName: 'Tente Expédition 3 Places Toubkal + Lanterne LED',
          quote:
            'Toute la team équipée pour Akchour à petit budget en MAD, sans rien stocker dans nos chambres.',
        },
        {
          name: 'Youssef Berrada',
          role: 'Organisateur d’événements',
          city: 'Marrakech',
          equipmentName: 'Enceinte Portable JBL PartyBox 310 + 2 Micros UHF',
          quote:
            'Son clair pour 80 invités à Guéliz, prise en main rapide et tarif transparent dès le départ.',
        },
        {
          name: 'Nadia Chraibi',
          role: 'Architecte d’intérieur',
          city: 'Fès',
          equipmentName: 'Niveau Laser Rotatif DeWalt DW089LG + Trépied',
          quote:
            'Précision parfaite pour un relevé de riad, loué pour 2 jours seulement au prix juste.',
        },
      ],
    },
    faq: {
      kicker: 'Questions fréquentes',
      heading: 'Tout savoir en 30 secondes.',
      subheading:
        'Caution, retrait, ajout de ville : nos réponses directes avant votre prochaine location.',
      supportTitle: 'Support direct au Maroc',
      supportBody:
        'Une question sur une caution ou une réservation ? Réponse rapide en français et en darija.',
      supportEmailLabel: 'E-mail',
      supportPhoneLabel: 'Téléphone',
      supportHours: 'Lun – Sam · 09h00 – 19h00 (GMT+1)',
      items: [
        {
          question: 'Comment fonctionne la caution remboursable ?',
          answer:
            'Le montant en MAD affiché sur l’annonce est sécurisé lors de la remise en main propre et restitué à 100 % dès que le matériel revient en bon état.',
        },
        {
          question: 'Que se passe-t-il en cas de casse ou de retard ?',
          answer:
            'Le dossier passe en statut « À vérifier ». Les éventuels frais réels convenus lors du contrôle contradictoire sont ajustés de manière transparente sur la caution.',
        },
        {
          question: 'Comment ajouter ma ville si elle n’est pas encore listée ?',
          answer:
            'Plus de 43 villes marocaines sont actives. Cliquez sur « + Ajouter une ville » lors de l’inscription ou d’une mise en ligne pour la créer instantanément.',
        },
        {
          question: 'Publier un équipement est-il gratuit ?',
          answer:
            'Oui. Créer un compte et publier vos annonces sur KriL est 100 % gratuit.',
        },
        {
          question: 'Comment joindre l’équipe KriL ?',
          answer:
            'Écrivez à support@kril.ma ou appelez le +212 5 39 00 42 10 du lundi au samedi.',
        },
      ],
    },
    modal: {
      close: 'Fermer',
      dailyRate: 'Tarif / jour',
      caution: 'Caution remboursable',
      availability: 'Unités dispos',
      condition: 'État',
      owner: 'Propriétaire vérifié',
      city: 'Ville de retrait',
      specsTitle: 'Éléments inclus & spécifications',
      estimatorTitle: 'Simulateur de location (1 à 90 jours)',
      estimatorDays: (n: number) => (n === 1 ? '1 jour' : `${n} jours`),
      estimatorRental: 'Coût de location',
      estimatorCaution: 'Caution remboursable',
      estimatorTotal: 'Total location + caution',
      relatedTitle: 'Équipements similaires dans cette catégorie',
      quantity: 'Quantité',
      decreaseQty: 'Diminuer la quantité',
      increaseQty: 'Augmenter la quantité',
      addToRequest: 'Ajouter à ma demande',
      addedFeedback: 'Ajouté à votre demande',
      viewCartCta: 'Voir ma demande',
      unavailableBtn: 'Indisponible actuellement',
      outOfStockNotice:
        'Aucune unité n’est disponible pour le moment. Vous pouvez réapprovisionner cet article depuis l’Admin Panel.',
      alreadyInCart: (qty: number) =>
        `${qty} unité(s) déjà sélectionnée(s) dans votre demande`,
      whatsappContactBtn: 'Contacter sur WhatsApp',
      whatsappUnlockedHint: 'Réservation confirmée : échange direct activé via WhatsApp.',
      whatsappLockedHint: 'Le contact WhatsApp est débloqué après confirmation de la réservation.',
      reviewsTitle: 'Avis des locataires vérifiés',
      ownerRatingLabel: 'Propriétaire',
      itemRatingLabel: 'Matériel',
      galleryZoom: 'Agrandir la photo',
      galleryCloseZoom: 'Fermer l’aperçu plein écran',
      galleryPrev: 'Photo précédente',
      galleryNext: 'Photo suivante',
      galleryPhotoOf: (index: number, total: number) => `Photo ${index} sur ${total}`,
      shareBtn: 'Partager',
      shareCopiedToast: 'Lien de l’annonce copié !',
      reportBtn: 'Signaler l’annonce',
      reportModalTitle: 'Signaler cette annonce',
      reportReasonLabel: 'Motif du signalement',
      reportReasons: [
        'Matériel non conforme ou description trompeuse',
        'Prix ou caution abusifs',
        'Contenu inapproprié ou suspect',
        'Doublon ou annonce inactive',
      ],
      reportDetailsLabel: 'Précisions (optionnel)',
      reportDetailsPlaceholder: 'Décrivez brièvement le problème constaté…',
      reportSubmitBtn: 'Envoyer le signalement',
      reportSuccessToast: 'Merci, votre signalement a bien été enregistré.',
      reportAuthRequired: 'Connectez-vous pour signaler une annonce.',
      durationDiscountBadge: (percent: number) => `Remise durée -${percent}%`,
      rawSubtotalLabel: 'Tarif brut',
      discountSavedLabel: (percent: number) => `Remise longue durée (-${percent}%)`,
    },
    calendar: {
      title: 'Disponibilités & choix des dates',
      months: [
        'Janvier',
        'Février',
        'Mars',
        'Avril',
        'Mai',
        'Juin',
        'Juillet',
        'Août',
        'Septembre',
        'Octobre',
        'Novembre',
        'Décembre',
      ],
      weekdaysShort: ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'],
      selectStartHint: 'Cliquez sur une date disponible pour choisir le début.',
      selectEndHint: 'Sélectionnez la date de retour (1 à 90 jours).',
      selectedRangeSummary: (start: string, end: string, days: number) =>
        `Du ${start} au ${end} (${days} j)`,
      bookedLabel: 'Réservé',
      previousMonth: 'Mois précédent',
      nextMonth: 'Mois suivant',
      unavailableRangeError:
        'Ces dates chevauchent une réservation confirmée. Choisissez un autre créneau.',
      discountHint7: '-10% automatique dès 7 jours',
      discountHint30: '-20% automatique dès 30 jours',
    },
    cart: {
      title: 'Votre demande de location',
      subtitle: 'Réglez la durée en jours et confirmez vos coordonnées.',
      emptyTitle: 'Votre demande est vide',
      emptyBody:
        'Ajoutez un ou plusieurs équipements depuis le catalogue pour calculer le montant total et la caution en MAD.',
      browseBtn: 'Voir le catalogue',
      selectedItems: 'Équipements sélectionnés',
      remove: 'Retirer',
      decreaseQty: 'Diminuer la quantité',
      increaseQty: 'Augmenter la quantité',
      rentalDays: 'Durée de location (1 à 90 jours)',
      daysUnit: (n: number) => (n === 1 ? '1 jour' : `${n} jours`),
      rawSubtotalLabel: 'Sous-total brut',
      discountLabel: (percent: number) => `Remise durée (-${percent}%)`,
      subtotalLabel: 'Sous-total location',
      cautionLabel: 'Caution totale remboursable',
      cautionHint: 'Restituée après vérification du matériel au retour',
      totalLabel: 'Total location + caution',
      endDateLabel: 'Date de retour prévue',
      paymentMethodLabel: 'Mode de paiement',
      paymentPlaceholderNote: 'Mode adaptateur prêt · aucun débit en ligne effectué.',
      demoGatewayBanner: 'Passerelle de démonstration — projet académique (aucun débit réel)',
      demoCardLabel: 'Numéro de carte de test (16 chiffres)',
      demoCardNumberPlaceholder: '4242 4242 4242 4242',
      demoCardExpiryLabel: 'Expiration',
      demoCardCvcLabel: 'CVC',
      demoCardLast4Error: 'Saisissez au moins les 4 derniers chiffres de la carte de démonstration.',
      paymentStatusLabel: 'Statut du règlement',
      formTitle: 'Coordonnées du locataire',
      fullName: 'Nom complet',
      fullNamePlaceholder: 'Ex : Youssef El Amrani',
      phone: 'Téléphone (Maroc)',
      phonePlaceholder: 'Ex : 06 61 23 45 67',
      phoneHint: 'Format marocain accepté : 06 / 07 / 05 ou +212',
      city: 'Ville de retrait',
      startDate: 'Date de début',
      submitBtn: 'Confirmer la demande',
      errors: {
        emptyCart: 'Ajoutez au moins un équipement avant de valider.',
        fullNameRequired: 'Veuillez saisir votre nom complet (min. 3 caractères).',
        phoneInvalid:
          'Numéro marocain invalide (ex : 0612345678 ou +212612345678).',
        cityRequired: 'Veuillez choisir une ville.',
        dateRequired: 'Veuillez sélectionner une date de retrait.',
        datePast: 'La date de retrait ne peut pas être dans le passé.',
        daysRange: 'La durée doit être comprise entre 1 et 90 jours.',
        dateOverlap: (titles: string) =>
          `Créneau indisponible pour : ${titles}. Des réservations confirmées se chevauchent.`,
        listingPausedError:
          'Cette annonce est temporairement en pause et ne peut pas être réservée.',
        mixedOwners:
          'Une demande ne peut concerner qu’un seul propriétaire à la fois.',
      },
      singleOwnerModalTitle: 'Un propriétaire à la fois par demande',
      singleOwnerModalBody: (currentOwner: string, newOwner: string) =>
        `Votre demande actuelle contient déjà du matériel appartenant à ${currentOwner}. Voulez-vous la remplacer par l’article de ${newOwner} ?`,
      singleOwnerReplaceBtn: 'Remplacer ma demande',
      singleOwnerKeepBtn: 'Conserver mon panier actuel',
      confirmationTitle: 'Demande enregistrée',
      confirmationBadge: 'En attente',
      confirmationBody:
        'Votre demande a été enregistrée pour validation par le propriétaire. Les unités disponibles ont été mises à jour.',
      referenceLabel: 'Référence',
      printContractBtn: 'Contrat imprimable (PDF)',
      viewInManagerBtn: 'Ouvrir Admin Panel',
      viewMyBookingsBtn: 'Voir mes locations',
      continueBtn: 'Continuer les recherches',
    },
    contract: {
      modalTitle: 'Contrat de Location entre Particuliers (KriL)',
      subtitle: 'Document récapitulatif généré automatiquement — Maroc (MAD)',
      referenceLabel: 'Référence',
      issuedAtLabel: 'Émis le',
      statusLabel: 'Statut',
      ownerLabel: 'Propriétaire (Loueur)',
      renterLabel: 'Locataire',
      cityLabel: 'Ville de remise',
      periodLabel: 'Période convenue',
      itemsHeading: 'Matériel loué',
      itemCol: 'Équipement',
      qtyCol: 'Qté',
      rateCol: 'Tarif / j',
      subtotalCol: 'Montant brut',
      rawSubtotalLabel: 'Sous-total brut',
      discountLabel: (percent: number) => `Remise longue durée (-${percent}%)`,
      netRentalLabel: 'Total location net',
      cautionLabel: 'Caution remboursable',
      totalLabel: 'Total engagé (location + caution)',
      paymentMethodLabel: 'Mode de règlement',
      clausesTitle: 'Conditions générales de remise & restitution',
      clauses: [
        '1. État du matériel : Les deux parties vérifient contradictoirement le fonctionnement et les accessoires lors de la remise en main propre.',
        '2. Caution en MAD : La caution indiquée garantit la restitution du matériel dans l’état initial. Elle est restituée intégralement dès validation du retour.',
        '3. Retards et dommages : Tout retard ou dégât constaté doit être signalé sans délai ; la retenue éventuelle sur caution correspond uniquement aux frais réels convenus.',
        '4. Usage responsable : Le locataire s’engage à ne pas sous-louer le matériel et à respecter les consignes d’utilisation du propriétaire.',
      ],
      ownerSignature: 'Signature Propriétaire',
      renterSignature: 'Signature Locataire',
      printBtn: 'Imprimer / Enregistrer en PDF',
      closeBtn: 'Fermer',
    },
    favoritesView: {
      title: 'Mes équipements favoris',
      subtitle: 'Retrouvez ici tout le matériel sauvegardé pour vos prochains projets au Maroc.',
      emptyTitle: 'Aucun favori enregistré',
      emptyBody: 'Cliquez sur le cœur sur n’importe quelle fiche pour la retrouver instantanément ici.',
      browseBtn: 'Explorer le catalogue',
      backBtn: 'Retour au Marketplace',
    },
    admin: {
      roleTag: 'Opérations & Stock',
      title: 'Admin Panel',
      subtitle:
        'Suivez les demandes de location, actualisez les statuts et pilotez le stock disponible en temps réel.',
      backToStorefront: 'Retour au Marketplace',
      openFounderBtn: 'Ouvrir Founder Dashboard',
      kpis: {
        totalBookings: 'Total réservations',
        totalBookingsHint: 'Demandes enregistrées',
        pendingBookings: 'En attente',
        pendingBookingsHint: 'À confirmer rapidement',
        totalUnits: 'Unités disponibles',
        totalUnitsHint: 'Parc total prêt à louer',
        lowStock: 'Stock critique (< 2)',
        lowStockHint: 'Articles à réapprovisionner',
      },
      tabs: {
        bookings: 'Réservations',
        inventory: 'Gestion du stock',
        cities: 'Villes dynamiques',
        verifications: 'Vérifications CIN',
        moderation: 'Modération & Litiges',
        users: 'Membres',
        messages: 'Boîte Support',
        audit: 'Journal Audit',
      },
      accessDenied: {
        title: 'Accès refusé · Espace réservé aux Admins & Founder',
        body: 'Les opérations de réservation, la gestion du stock et les villes dynamiques ne sont accessibles qu’aux comptes ayant le rôle "admin" ou "founder".',
        uidLabel: 'Document Firestore à vérifier :',
        signInBtn: 'Se connecter avec un compte autorisé',
        previewAdminBtn: 'Activer Aperçu Admin (Local)',
        previewFounderBtn: 'Activer Aperçu Founder (Local)',
        backBtn: 'Retour au Marketplace',
      },
      seedBtn: 'Initialiser les 10 équipements',
      bookings: {
        heading: 'Demandes de location',
        searchPlaceholder: 'Filtrer par référence, nom ou ville…',
        filterAll: 'Toutes',
        emptyTitle: 'Aucune réservation correspondante',
        emptyBody:
          'Les nouvelles demandes soumises depuis le Marketplace apparaîtront ici.',
        customerCol: 'Locataire',
        itemsCol: 'Équipements',
        scheduleCol: 'Retrait & durée',
        amountsCol: 'Montant & caution',
        statusCol: 'Statut',
        cautionCol: 'Suivi caution',
        daysShort: (n: number) => (n === 1 ? '1 jour' : `${n} jours`),
        cautionShort: 'Caution',
      },
      inventory: {
        heading: 'Stock du matériel',
        subheading:
          'Ajustez les unités disponibles, modifiez les fiches ou supprimez un équipement.',
        filterAll: 'Tout le parc',
        filterLow: 'Stock critique (< 2)',
        filterOut: 'Rupture (0)',
        emptyTitle: 'Aucun article dans ce filtre',
        emptyBody: 'Tous les équipements correspondants ont un stock suffisant.',
        showAllBtn: 'Afficher tout le parc',
        lowStockBadge: 'Stock faible',
        outOfStockBadge: 'Rupture',
        inStockBadge: 'Disponible',
        unitsLabel: 'unités',
        quickRestock: 'Réappro +2',
        editItem: 'Modifier',
        saveEdit: 'Enregistrer',
        cancelEdit: 'Annuler',
        deleteItem: 'Supprimer',
        confirmDelete: 'Confirmer suppression',
        decreaseStock: 'Diminuer le stock',
        increaseStock: 'Augmenter le stock',
      },
      cities: {
        heading: 'Villes marocaines actives',
        subheading:
          'Ajoutez une nouvelle ville (ex : Marrakech, Fès, Oujda) pour l’activer immédiatement dans le catalogue et les formulaires.',
        inputPlaceholder: 'Nom de la nouvelle ville…',
        addBtn: 'Ajouter la ville',
        addingBtn: 'Ajout…',
        itemsCol: 'Équipements',
        bookingsCol: 'Demandes',
        emptyError: 'Veuillez saisir un nom de ville valide (min. 2 lettres).',
      },
      verifications: {
        heading: 'Demandes de vérification CIN',
        subheading:
          'Contrôlez les pièces d’identité soumises avant d’attribuer le badge « Vérifié ». Accès strictement réservé aux Admins & Founder.',
        emptyTitle: 'Aucune demande de vérification',
        emptyBody: 'Les dossiers CIN soumis par les membres apparaîtront ici.',
        cinLabel: 'N° CIN',
        approveBtn: 'Approuver (Vérifié)',
        rejectBtn: 'Refuser',
        approvedToast: 'Compte validé avec le badge Vérifié.',
        rejectedToast: 'Demande de vérification refusée.',
      },
      moderation: {
        reportsHeading: 'Signalements d’annonces et membres',
        reportsSubheading: 'Examinez les signalements, mettez en pause une annonce non conforme ou classez le dossier.',
        reportsEmpty: 'Aucun signalement enregistré pour le moment.',
        disputesHeading: 'Litiges de location',
        disputesSubheading: 'Médiation entre locataire et propriétaire avec suivi de la caution en MAD.',
        disputesEmpty: 'Aucun litige ouvert pour le moment.',
        filterAll: 'Tous',
        filterOpen: 'Ouverts',
        filterResolved: 'Résolus',
        filterDismissed: 'Classés',
        notePlaceholder: 'Note de modération ou justification (optionnel)…',
        resolveBtn: 'Résoudre',
        dismissBtn: 'Classer sans suite',
        reopenBtn: 'Rouvrir',
        pauseListingBtn: 'Mettre l’annonce en pause',
        underReviewBtn: 'En cours d’examen',
        resolveRenterBtn: 'Trancher : Locataire',
        resolveOwnerBtn: 'Trancher : Propriétaire',
        closeDisputeBtn: 'Clôturer',
        releaseCautionBtn: 'Restituer caution',
        holdCautionBtn: 'Retenue partielle',
        reportStatusLabels: {
          open: 'Ouvert',
          resolved: 'Résolu',
          dismissed: 'Classé',
        },
        targetTypeLabels: {
          listing: 'Annonce',
          user: 'Membre',
          review: 'Avis',
        },
        reportUpdatedToast: 'Signalement mis à jour.',
        disputeUpdatedToast: 'Litige mis à jour et parties notifiées.',
      },
      users: {
        heading: 'Gouvernance des membres',
        subheading: 'Consultez les membres inscrits et appliquez une suspension en cas d’abus avéré.',
        searchPlaceholder: 'Rechercher par nom, e-mail, ville ou UID…',
        empty: 'Aucun membre trouvé.',
        bannedBadge: 'Suspendu',
        activeBadge: 'Actif',
        banReasonPlaceholder: 'Motif de suspension (visible dans le compte)…',
        banBtn: 'Suspendre',
        unbanBtn: 'Réactiver',
        banSuccessToast: 'Compte suspendu.',
        unbanSuccessToast: 'Compte réactivé.',
        founderProtected: 'Protégé (Fondateur)',
      },
      messages: {
        heading: 'Messages reçus (Contact)',
        subheading: 'Demandes envoyées depuis le formulaire Contact du site.',
        empty: 'Aucun message reçu pour le moment.',
        filterAll: 'Tous',
        filterNew: 'Nouveaux',
        filterRead: 'Lus',
        filterArchived: 'Archivés',
        markReadBtn: 'Marquer lu',
        archiveBtn: 'Archiver',
        deleteBtn: 'Supprimer',
        statusLabels: {
          new: 'Nouveau',
          read: 'Lu',
          archived: 'Archivé',
        },
        updatedToast: 'Message mis à jour.',
        deletedToast: 'Message supprimé.',
      },
      audit: {
        heading: 'Journal d’audit immuable',
        subheading: 'Historique traçable des actions administratives (non modifiable).',
        searchPlaceholder: 'Filtrer par action, cible ou acteur…',
        empty: 'Aucune entrée dans le journal d’audit.',
        actorCol: 'Acteur',
        actionCol: 'Action',
        targetCol: 'Cible',
        summaryCol: 'Résumé',
        dateCol: 'Date',
      },
    },
    auth: {
      signInTab: 'Connexion',
      signUpTab: 'Créer un compte',
      titleSignIn: 'Connexion à KriL',
      titleSignUp: 'Rejoindre KriL Maroc',
      subtitleDefault:
        'Connectez-vous pour louer du matériel ou publier vos équipements.',
      subtitleBookingGate:
        'Connectez-vous pour finaliser votre demande. Votre panier et vos dates sont conservés.',
      subtitleListingGate:
        'Connectez-vous pour publier votre matériel en location sur KriL.',
      previewNotice:
        'Mode Aperçu Local (sans .env Firebase) : la session reste active localement dans votre navigateur.',
      fullNameLabel: 'Nom complet',
      fullNamePlaceholder: 'Ex : Salma El Idrissi',
      emailLabel: 'Adresse e-mail',
      emailPlaceholder: 'vous@exemple.ma',
      passwordLabel: 'Mot de passe',
      passwordPlaceholder: 'Minimum 6 caractères',
      cityLabel: 'Ville au Maroc',
      addNewCityToggle: '+ Nouvelle ville',
      newCityPlaceholder: 'Ex : Meknès',
      submitSignIn: 'Se connecter',
      submitSignUp: 'Créer mon compte',
      submitting: 'Chargement…',
      orDivider: 'ou',
      googleBtn: 'Continuer avec Google',
      emailVerificationSignupHint:
        'Un e-mail de confirmation sera envoyé après l’inscription. Si votre adresse figure dans VITE_FOUNDER_EMAILS, le rôle Fondateur ne s’active qu’après validation de cet e-mail.',
      verificationEmailSentToast:
        'Compte créé ! Vérifiez votre boîte mail pour confirmer votre adresse (requis pour activer le rôle Fondateur).',
      verificationResentToast:
        'E-mail de vérification renvoyé. Consultez votre boîte de réception ou vos spams.',
      verificationConfirmedToast:
        'Adresse e-mail confirmée avec succès !',
      errors: {
        fullNameRequired: 'Veuillez saisir votre nom complet (min. 3 caractères).',
        emailInvalid: 'Veuillez saisir une adresse e-mail valide.',
        passwordLength: 'Le mot de passe doit contenir au moins 6 caractères.',
        cityRequired: 'Veuillez sélectionner ou saisir votre ville.',
        genericAuth: 'Impossible de finaliser l’authentification. Vérifiez vos identifiants.',
      },
    },
    listing: {
      modalTitle: 'Louer mon matériel',
      modalSubtitle:
        'Publiez un équipement vérifié en dirhams (MAD) auprès des membres de votre ville.',
      editModalTitle: 'Modifier mon annonce',
      editModalSubtitle:
        'Actualisez vos tarifs, votre stock ou vos photos en quelques secondes.',
      wizardSteps: ['Infos & Ville', 'Tarifs & Stock', 'Photos & Détails'],
      nextStepBtn: 'Suivant',
      prevStepBtn: 'Précédent',
      titleLabel: 'Nom exact de l’équipement',
      titlePlaceholder: 'Ex : Sony FX3 + Objectif 35mm f/1.4 GM',
      categoryLabel: 'Catégorie',
      cityLabel: 'Ville de retrait',
      addNewCityBtn: '+ Ajouter une ville',
      useExistingCityBtn: 'Choisir dans la liste',
      newCityPlaceholder: 'Ex : Chefchaouen',
      dailyPriceLabel: 'Tarif / jour (MAD)',
      cautionLabel: 'Caution remboursable (MAD)',
      unitsLabel: 'Unités disponibles',
      conditionLabel: 'État du matériel',
      descriptionLabel: 'Description détaillée',
      descriptionPlaceholder:
        'Précisez les accessoires inclus, les conditions de retrait et l’usage recommandé…',
      specsLabel: 'Spécifications (1 par ligne, optionnel)',
      specsPlaceholder: 'Capteur 4K 120fps\n2 batteries + chargeur\nSacoche rigide',
      imageUrlLabel: 'URL photo (optionnel)',
      imageUrlPlaceholder: 'https://… (un visuel technique est généré sinon)',
      photosTitle: 'Galerie photos (jusqu’à 5 photos)',
      photosHint: 'Compressées automatiquement (<= 250 Ko JPEG). La 1re photo sert de couverture.',
      addPhotosBtn: 'Ajouter des photos',
      setCoverBtn: 'Couverture',
      coverBadge: 'Couverture',
      removePhotoBtn: 'Retirer la photo',
      moveLeftBtn: 'Déplacer à gauche',
      moveRightBtn: 'Déplacer à droite',
      uploadingLabel: 'Compression…',
      maxPhotosError: 'Maximum 5 photos par annonce.',
      submitBtn: 'Publier sur KriL',
      saveEditBtn: 'Enregistrer les modifications',
      submittingBtn: 'Publication…',
      successToast: 'Votre équipement est en ligne !',
      editSuccessToast: 'Annonce mise à jour !',
      pauseSuccessToast: 'Annonce mise en pause (masquée du catalogue public).',
      resumeSuccessToast: 'Annonce réactivée dans le catalogue.',
      errors: {
        titleRequired: 'Saisissez un titre d’équipement (min. 4 caractères).',
        cityRequired: 'Indiquez une ville marocaine valide.',
        priceInvalid: 'Le tarif journalier doit être d’au moins 10 MAD.',
        cautionInvalid: 'La caution ne peut pas être négative.',
        unitsInvalid: 'Indiquez au moins 1 unité disponible.',
        descriptionRequired: 'Ajoutez une description (min. 10 caractères).',
        imageUrlInvalid: 'L’URL doit commencer par https://, http:// ou /.',
      },
    },
    account: {
      title: 'Mon compte & Mes locations',
      subtitle:
        'Gérez votre profil, vos favoris, votre vérification CIN et le suivi de vos réservations.',
      backToStorefront: 'Retour au Marketplace',
      signOutBtn: 'Déconnexion',
      roleUser: 'Membre KriL',
      roleAdmin: 'Administrateur',
      roleFounder: 'Fondateur KriL',
      cityLabel: 'Ville',
      emailLabel: 'E-mail',
      emailVerifiedBadge: 'E-mail vérifié',
      emailUnverifiedTitle: 'Adresse e-mail non encore vérifiée',
      emailUnverifiedBody:
        'Cliquez sur le lien reçu par e-mail pour confirmer votre adresse. L’accès Fondateur ne s’active qu’une fois l’e-mail vérifié.',
      resendVerificationBtn: 'Renvoyer l’e-mail',
      refreshVerificationBtn: 'J’ai vérifié (Actualiser)',
      founderBootstrapHintTitle: 'Activation Fondateur en attente dans firestore.rules',
      founderBootstrapHintBody:
        'Votre e-mail est vérifié et présent dans VITE_FOUNDER_EMAILS, mais les règles Firestore doivent encore autoriser votre adresse dans isBootstrapFounder() (ou rôle défini dans Firebase Console).',
      tabs: {
        overview: 'Profil & Locations',
        favorites: 'Favoris',
      },
      favoritesTitle: 'Équipements enregistrés',
      favoritesEmpty: 'Vous n’avez pas encore ajouté d’équipement en favori.',
      phoneLabel: 'Numéro WhatsApp privé (optionnel)',
      phonePlaceholder: 'Ex : 06 61 23 45 67',
      phonePrivacyHint: 'Jamais affiché publiquement. Partagé uniquement via le bouton « Contacter » après confirmation d’une réservation.',
      savePhoneBtn: 'Enregistrer',
      phoneSavedToast: 'Numéro WhatsApp mis à jour en toute confidentialité.',
      phoneInvalidError: 'Numéro marocain invalide (05/06/07/+212).',
      verificationTitle: 'Vérification d’identité (CIN)',
      verificationSubtitle: 'Renforcez la confiance avec le badge « Vérifié ». Vos justificatifs CIN ne sont visibles que par l’administration KriL.',
      cinNumberLabel: 'Numéro de CIN',
      cinNumberPlaceholder: 'Ex : AB123456',
      cinPhotoLabel: 'Photo recto de la CIN',
      cinSubmitBtn: 'Envoyer pour vérification',
      cinPendingNote: 'Votre demande CIN est en cours d’examen par notre équipe.',
      cinVerifiedNote: 'Votre identité est vérifiée : le badge « Vérifié » apparaît sur vos annonces.',
      cinRejectedNote: 'Votre document précédent n’a pas pu être validé. Vous pouvez soumettre une photo plus nette.',
      cinSubmitToast: 'Justificatif CIN transmis de manière sécurisée.',
      cinError: 'Saisissez un numéro CIN valide et joignez une photo nette.',
      leaveReviewBtn: 'Laisser un avis',
      editReviewBtn: 'Modifier l’avis',
      reviewEditWindowHint: 'Modifiable pendant 24h',
      reviewedBadge: 'Avis publié',
      whatsappContactBtn: 'Contacter',
      printContractBtn: 'Contrat PDF',
      openChatBtn: 'Messagerie',
      openDisputeBtn: 'Ouvrir un litige',
      cancelBookingBtn: 'Annuler la demande',
      cancelConfirmTitle: 'Confirmer l’annulation',
      cancelReasonPlaceholder: 'Motif d’annulation (optionnel)…',
      cancelConfirmAction: 'Oui, annuler',
      cancelSuccessToast: 'Réservation annulée et stock restitué.',
      timelineTitle: 'Historique de la réservation',
      notificationPrefsTitle: 'Préférences de notifications',
      notifPrefs: {
        inApp: 'Alertes dans l’application',
        email: 'Récapitulatifs par e-mail',
        bookingUpdates: 'Changements de statut des réservations',
        messages: 'Nouveaux messages dans le chat',
        savedToast: 'Préférences enregistrées.',
      },
      blockedUsersTitle: 'Utilisateurs bloqués',
      unblockBtn: 'Débloquer',
      noBlockedUsers: 'Aucun utilisateur bloqué.',
      bannedBannerTitle: 'Compte temporairement suspendu',
      bannedBannerBody:
        'Votre compte est restreint : vous ne pouvez plus publier d’annonces ni soumettre de nouvelles demandes. Contactez support@kril.ma pour contestation.',
      bannedActionBlockedToast:
        'Action impossible : votre compte est actuellement suspendu.',
      ownerDashboardCta: 'Mes annonces et demandes',
      myListingsTitle: 'Mon matériel publié',
      myListingsEmpty: 'Vous n’avez pas encore publié d’équipement à louer.',
      listNowBtn: 'Louer mon matériel',
      myBookingsTitle: 'Mes demandes de location',
      myBookingsEmpty: 'Vous n’avez pas encore effectué de demande de location.',
      browseNowBtn: 'Explorer le catalogue',
      editBtn: 'Modifier',
      pauseBtn: 'Mettre en pause',
      resumeBtn: 'Réactiver',
      pausedBadge: 'En pause',
      deleteConfirmBtn: 'Confirmer',
      deleteBtn: 'Supprimer',
      cancelBtn: 'Annuler',
      notSignedInTitle: 'Connexion requise',
      notSignedInBody:
        'Connectez-vous pour accéder à vos équipements publiés et suivre vos réservations.',
      signInBtn: 'Se connecter / S’inscrire',
    },
    reviews: {
      modalTitle: 'Évaluer cette location',
      editModalTitle: 'Modifier votre avis',
      editWindowNotice: 'Vous pouvez modifier votre note et commentaire dans les 24h suivant la publication.',
      itemRatingLabel: 'Note du matériel',
      ownerRatingLabel: 'Note du propriétaire',
      commentLabel: 'Votre retour d’expérience',
      commentPlaceholder: 'État du matériel, ponctualité à la remise, conseils…',
      submitBtn: 'Publier mon avis',
      saveEditBtn: 'Mettre à jour l’avis',
      submittingBtn: 'Envoi…',
      successToast: 'Merci ! Votre avis vérifié est maintenant visible.',
      updateSuccessToast: 'Votre avis a bien été mis à jour.',
      errorMinComment: 'Veuillez écrire un court commentaire (min. 5 caractères).',
    },
    notifications: {
      bellAria: 'Notifications',
      title: 'Notifications',
      markAllRead: 'Tout marquer lu',
      emptyTitle: 'Aucune notification',
      emptyBody: 'Les mises à jour de réservations apparaîtront ici.',
    },
    ownerDashboard: {
      title: 'Mes annonces et demandes',
      subtitle: 'Acceptez ou refusez les réservations, suivez les remises et gérez vos galeries photo.',
      backToStorefront: 'Retour au Marketplace',
      totalEarningsLabel: 'Revenus locatifs cumulés',
      activeRequestsLabel: 'Demandes reçues',
      listingsCountLabel: 'Annonces actives',
      requestsTitle: 'Demandes sur mon matériel',
      emptyRequestsTitle: 'Aucune demande reçue',
      emptyRequestsBody: 'Dès qu’un membre réserve un de vos équipements, vous pourrez accepter ou refuser ici.',
      acceptBtn: 'Accepter',
      declineBtn: 'Refuser',
      handoffBtn: 'Confirmer la remise',
      completeBtn: 'Clôturer (Terminée)',
      inspectBtn: 'À vérifier',
      contactRenterBtn: 'Contacter',
      printContractBtn: 'Contrat PDF',
      openChatBtn: 'Messagerie',
      openDisputeBtn: 'Signaler un litige',
      cautionLabel: 'Suivi caution',
      cautionUpdatedToast: 'Statut de la caution mis à jour.',
      timelineTitle: 'Historique',
      listingsTitle: 'Mes annonces publiées',
      emptyListingsBody: 'Publiez votre premier équipement pour commencer à recevoir des demandes.',
      editListingBtn: 'Modifier',
      pauseBtn: 'Pause',
      resumeBtn: 'Réactiver',
      pausedBadge: 'En pause',
      editPhotosBtn: 'Gérer les photos',
      savePhotosBtn: 'Enregistrer les photos',
    },
    chat: {
      title: 'Messagerie réservation',
      subtitle: 'Échangez en direct pour organiser la remise et la restitution.',
      emptyTitle: 'Démarrez la discussion',
      emptyBody: 'Convenez du lieu de rendez-vous, de l’heure et des accessoires inclus.',
      inputPlaceholder: 'Écrire un message…',
      sendBtn: 'Envoyer',
      blockUserBtn: 'Bloquer',
      unblockUserBtn: 'Débloquer',
      blockedBanner: 'Vous avez bloqué cet utilisateur. Débloquez-le pour reprendre l’échange.',
      blockedByOtherBanner: 'Vous ne pouvez plus envoyer de messages à cet utilisateur.',
      youLabel: 'Vous',
      userBlockedToast: 'Utilisateur bloqué.',
      userUnblockedToast: 'Utilisateur débloqué.',
    },
    disputes: {
      modalTitle: 'Ouvrir un litige',
      subtitle: 'Décrivez la situation avec précision. L’équipe de modération KriL examinera le dossier.',
      reasonLabel: 'Motif du litige',
      reasons: [
        'Matériel endommagé ou incomplet',
        'Retard ou non-présentation au rendez-vous',
        'Désaccord sur la restitution de la caution',
        'Matériel non conforme à l’annonce',
        'Autre incident de location',
      ],
      detailsLabel: 'Explications détaillées',
      detailsPlaceholder: 'Précisez les faits, l’état constaté et ce que vous demandez…',
      submitBtn: 'Soumettre le litige',
      errorDetailsRequired: 'Veuillez détailler le litige (min. 5 caractères).',
      successToast: 'Litige enregistré. Le dossier passe en vérification.',
      alreadyOpenBadge: 'Litige ouvert',
      statusLabels: {
        open: 'Ouvert',
        under_review: 'En cours d’examen',
        resolved_renter: 'Résolu (locataire)',
        resolved_owner: 'Résolu (propriétaire)',
        closed: 'Clôturé',
      },
    },
    founder: {
      roleTag: 'Direction & Stratégie',
      title: 'Founder Dashboard',
      subtitle:
        'Vue exécutive en direct sur les revenus locatifs, le volume de cautions, la demande par ville/catégorie et les risques opérationnels.',
      backToStorefront: 'Retour au Marketplace',
      openAdminBtn: 'Traiter dans Admin Panel',
      kpis: {
        revenue: 'Revenu locatif estimé',
        revenueSub: (confirmed: number, pending: number) =>
          `${confirmed.toLocaleString('fr-MA')} MAD validés · ${pending.toLocaleString('fr-MA')} MAD en attente`,
        cautionVolume: 'Volume de cautions actives',
        cautionVolumeSub: (totalAll: number) =>
          `Cumul historique : ${totalAll.toLocaleString('fr-MA')} MAD`,
        activeBookings: 'Réservations actives / en attente',
        activeBookingsSub: (pending: number, inspect: number) =>
          `${pending} en attente · ${inspect} à vérifier`,
        availabilityRate: 'Taux de disponibilité catalogue',
        availabilityRateSub: (inStock: number, total: number, units: number) =>
          `${inStock}/${total} références actives · ${units} unités`,
      },
      breakdowns: {
        categoryTitle: 'Répartition par catégorie',
        categorySub: 'Offre disponible vs demande locative cumulée (MAD)',
        cityTitle: 'Demande par ville marocaine',
        citySub: 'Volume de réservations et parc local dans les villes actives',
        itemsUnit: (n: number) => (n <= 1 ? `${n} réf.` : `${n} réfs.`),
        unitsUnit: (n: number) => (n <= 1 ? `${n} unité` : `${n} unités`),
        bookingsUnit: (n: number) => (n <= 1 ? `${n} demande` : `${n} demandes`),
        noData: 'Aucune donnée disponible',
      },
      topGear: {
        title: 'Équipements les plus performants',
        subtitle: 'Classement calculé en direct selon le revenu locatif généré et la rotation.',
        equipmentCol: 'Équipement',
        cityCol: 'Ville',
        rentedCol: 'Unités louées',
        revenueCol: 'Revenu généré',
        stockCol: 'Stock actuel',
        emptyTitle: 'Aucune location enregistrée',
        emptyBody: 'Les classements apparaîtront dès qu’une demande est soumise.',
      },
      alerts: {
        title: 'Alertes & priorités business',
        subtitle: 'Points de blocage détectés automatiquement avec accès direct aux opérations.',
        allClearTitle: 'Parc sain & opérations fluides',
        allClearBody: 'Aucune rupture de stock ni dossier en attente de contrôle pour le moment.',
        outOfStockTitle: (count: number) =>
          count === 1 ? '1 équipement en rupture de stock' : `${count} équipements en rupture de stock`,
        outOfStockDesc: (names: string) =>
          `Demande bloquée sur : ${names}. Réapprovisionnez pour éviter les annulations.`,
        outOfStockAction: 'Réapprovisionner',
        verifyTitle: (count: number) =>
          count === 1 ? '1 dossier « À vérifier »' : `${count} dossiers « À vérifier »`,
        verifyDesc:
          'Contrôle de retour requis avant libération de la caution au locataire.',
        verifyAction: 'Vérifier les dossiers',
        pendingTitle: (count: number) =>
          count === 1 ? '1 demande en attente de confirmation' : `${count} demandes en attente`,
        pendingDesc:
          'Des clients attendent une validation rapide pour confirmer leur retrait.',
        pendingAction: 'Confirmer les demandes',
        lowStockTitle: (count: number) =>
          count === 1 ? '1 article en stock critique (1 unité)' : `${count} articles en stock critique (1 unité)`,
        lowStockDesc: (names: string) =>
          `Tension de disponibilité sur : ${names}.`,
        lowStockAction: 'Voir le stock',
      },
      accessDenied: {
        title: 'Accès refusé · Réservé au Founder',
        body: 'Le Founder Dashboard, les indicateurs financiers et la gestion des rôles Administrateur sont strictement réservés au compte ayant role: "founder".',
        uidLabel: 'Document Firestore du compte connecté :',
        signInBtn: 'Se connecter en tant que Founder',
        previewFounderBtn: 'Activer Aperçu Founder (Local)',
        backBtn: 'Retour au Marketplace',
      },
      adminMgmt: {
        heading: 'Gestion des Admins & Rôles',
        subheading:
          'Consultez les membres inscrits, recherchez par e-mail ou UID, et promouvez ou rétrogradez des Administrateurs en temps réel.',
        adminsCountLabel: 'Admins actifs',
        membersCountLabel: 'Membres inscrits',
        searchPlaceholder: 'Filtrer la liste par nom, e-mail, ville ou UID…',
        lookupPlaceholder: 'Recherche directe Firestore (e-mail exact ou UID)…',
        lookupBtn: 'Rechercher',
        lookupNotFound: 'Aucun profil utilisateur trouvé pour cette recherche.',
        roleFounder: 'Founder',
        roleAdmin: 'Admin',
        roleUser: 'Membre',
        promoteBtn: 'Promouvoir Admin',
        demoteBtn: 'Rétrograder Membre',
        confirmBtn: 'Confirmer',
        cancelBtn: 'Annuler',
        selfProtected: 'Compte Founder protégé (vous)',
        founderProtected: 'Rôle Founder protégé',
        promoteSuccess: (name: string) =>
          `${name} dispose désormais des droits Admin.`,
        demoteSuccess: (name: string) =>
          `${name} a été rétrogradé au rôle Membre.`,
        actionError:
          'Impossible de modifier ce rôle. Vérifiez les règles Firestore et vos permissions Founder.',
        emptyUsers: 'Aucun compte utilisateur ne correspond à ce filtre.',
      },
    },
    errorBoundary: {
      title: 'Une erreur d’affichage est survenue',
      body: 'L’interface a rencontré un incident inattendu. Vous pouvez réinitialiser la vue sans perdre vos données.',
      retryBtn: 'Recharger l’interface',
    },
    footer: {
      tagline: 'KriL — Ce que tu as sert aux autres. Location d’équipement entre particuliers au Maroc.',
      cities: 'Casablanca · Rabat · Tanger · Tétouan · Marrakech · Agadir',
      citiesMore: (count: number) => `+${count} autres villes au Maroc`,
      navigationTitle: 'Navigation',
      categoriesTitle: '5 Catégories',
      citiesTitle: 'Villes actives',
      legalTitle: 'Informations légales',
      cgu: 'Conditions Générales (CGU)',
      privacy: 'Confidentialité (Loi 09-08)',
      legal: 'Mentions légales',
      contact: 'Contact & Support',
      supportTitle: 'Support Maroc',
      supportEmail: 'support@kril.ma',
      supportHours: 'Lun – Sam · 09h00 – 19h00',
      copyright: '© 2026 KriL Maroc · Tarifs et cautions en MAD (DH)',
    },
    legalPages: {
      backBtn: 'Retour au Marketplace',
      cgu: {
        title: 'Conditions Générales d’Utilisation (CGU)',
        updated: 'Dernière mise à jour : Décembre 2026',
        sections: [
          {
            heading: '1. Objet de la plateforme KriL',
            body: 'KriL (« Ce que tu as sert aux autres. ») est une plateforme de mise en relation entre particuliers et professionnels au Maroc permettant la location temporaire de matériel en dirhams marocains (MAD).',
          },
          {
            heading: '2. Règles de réservation et caution',
            body: 'Chaque annonce indique un tarif journalier et un montant de caution en MAD. La caution garantit la restitution du matériel dans son état initial et doit être restituée intégralement lorsque l’état est conforme au contrôle contradictoire.',
          },
          {
            heading: '3. Responsabilités des membres',
            body: 'Le propriétaire s’engage à fournir un matériel conforme et fonctionnel ; le locataire s’engage à l’utiliser en bon père de famille et à respecter les dates convenues.',
          },
        ],
      },
      privacy: {
        title: 'Politique de Confidentialité (Loi marocaine 09-08 & CNDP)',
        updated: 'Conformité Loi n° 09-08 · Maroc',
        sections: [
          {
            heading: '1. Protection des données personnelles (Loi 09-08)',
            body: 'Conformément à la loi marocaine n° 09-08 promulguée par le Dahir n° 1-09-15 du 18 février 2009 relative à la protection des personnes physiques à l’égard du traitement des données à caractère personnel, KriL traite vos informations uniquement pour la gestion des comptes, des réservations et de la confiance entre membres.',
          },
          {
            heading: '2. Déclaration & droits auprès de la CNDP',
            body: 'Conformément aux dispositions supervisées par la CNDP (Commission Nationale de contrôle de la protection des Données à caractère Personnel), vous disposez d’un droit d’accès, de rectification et d’opposition au traitement de vos données en écrivant à support@kril.ma.',
          },
          {
            heading: '3. Confidentialité des justificatifs CIN et numéros de téléphone',
            body: 'Votre numéro WhatsApp n’est jamais affiché publiquement sur les annonces. Les pièces d’identité (CIN) transmises pour obtenir le badge « Vérifié » sont isolées dans un espace restreint accessible exclusivement aux administrateurs habilités.',
          },
        ],
      },
      legal: {
        title: 'Mentions légales',
        updated: 'Éditeur KriL Maroc · 2026',
        sections: [
          {
            heading: 'Éditeur de la plateforme',
            body: 'KriL Maroc — Plateforme peer-to-peer de location d’équipement (« Ce que tu as sert aux autres. »). Siège opérationnel : Casablanca, Royaume du Maroc.',
          },
          {
            heading: 'Contact officiel & Support',
            body: 'E-mail : support@kril.ma · Téléphone : +212 5 39 00 42 10 (Lun – Sam, 09h00 – 19h00 GMT+1).',
          },
          {
            heading: 'Hébergement & Sécurité',
            body: 'Authentification et base de données sécurisées par contrôle d’accès strict et chiffrement en transit HTTPS.',
          },
        ],
      },
      contact: {
        title: 'Contacter l’équipe KriL Maroc',
        subtitle: 'Une question sur une caution, une vérification CIN ou une ville marocaine ? Écrivez-nous.',
        nameLabel: 'Votre nom complet',
        emailLabel: 'Votre adresse e-mail',
        subjectLabel: 'Objet du message',
        subjectPlaceholder: 'Ex : Question sur une caution ou vérification CIN',
        messageLabel: 'Votre message',
        submitBtn: 'Envoyer le message',
        submittingBtn: 'Envoi en cours…',
        sentMessage: 'Merci ! Votre message a bien été enregistré et transmis à l’équipe support@kril.ma.',
        errorMessage: 'Impossible d’envoyer le message pour le moment. Réessayez ou écrivez à support@kril.ma.',
      },
    },
    assistant: {
      launcherLabel: 'Assistant KriL',
      title: 'Assistant KriL',
      subtitle: 'Conseiller location · Devis en MAD',
      modeGemini: 'IA Gemini',
      modeFallback: 'Recherche catalogue',
      quotaRemaining: (remaining: number, limit: number) =>
        `${remaining}/${limit} aujourd’hui`,
      quotaReached:
        'Quota quotidien atteint pour aujourd’hui. Revenez demain ou parcourez directement le catalogue.',
      newChatBtn: 'Nouvelle discussion',
      closeAria: 'Fermer Assistant KriL',
      welcomeTitle: 'Trouvez le bon matériel au meilleur tarif',
      welcomeBody:
        'Demandez une catégorie, une ville au Maroc ou une durée en jours : je vérifie le catalogue réel, les remises (-10% / -20%) et la caution en MAD.',
      quickPrompts: [
        'Caméra Sony à Casablanca pour 7 jours',
        'Outils de bricolage à moins de 200 MAD/j',
        'Comment fonctionne la caution et le paiement ?',
      ],
      inputPlaceholder: 'Ex : Drone ou sono à Rabat pour 3 jours…',
      sendAria: 'Envoyer la question',
      stopLabel: 'Arrêter',
      thinkingLabel: 'Recherche et rédaction…',
      viewListingBtn: 'Voir l’annonce',
      addToRequestBtn: 'Ajouter',
      quoteSummary: (
        days: number,
        rentalMad: number,
        cautionMad: number,
        discountPercent: number
      ) =>
        `${days}j : ${rentalMad} MAD${discountPercent > 0 ? ` (-${discountPercent}%)` : ''} + ${cautionMad} MAD caution`,
      feedbackHelpful: 'Utile',
      feedbackNotHelpful: 'À améliorer',
      feedbackThanks: 'Merci pour votre avis !',
      rateLimitError: 'Trop de messages envoyés en une minute. Patientez quelques secondes.',
      genericError: 'Impossible de joindre Assistant KriL pour le moment.',
    },
    pwa: {
      installBtn: 'Installer l’app KriL',
      installIosBtn: 'Installer sur iPhone',
      iosModalTitle: 'Installer KriL sur iOS',
      iosStep1: 'Appuyez sur le bouton Partager dans la barre Safari.',
      iosStep2: 'Faites défiler vers le bas puis touchez « Sur l’écran d’accueil ».',
      iosStep3: 'Validez avec « Ajouter » pour lancer KriL comme une application.',
      iosCloseBtn: 'Fermer',
      offlineNotice: 'Mode hors ligne — Données en cache affichées.',
      updateReadyLabel: 'Nouvelle version de KriL prête',
      updateActionBtn: 'Actualiser',
    },
    accessibility: {
      skipToContent: 'Aller au contenu principal',
    },
  },
  darija: {
    theme: {
      toggleLabel: 'المظهر',
      dayLabel: 'نهار',
      nightLabel: 'ليل',
      switchToDark: 'بدل لوضع الليل (Lil)',
      switchToLight: 'بدل لوضع النهار (Nhar)',
    },
    intro: {
      skipBtn: 'تخطي',
      skipAria: 'تخطي شاشة الترحيب',
    },
    firebaseBanner: {
      previewModeTitle: 'وضع المعاينة المحلي (ملف .env ديال Firebase مازال ما مكونفيݣوريش)',
      previewModeBody:
        'زيد متغيرات VITE_FIREBASE_* فملف .env باش تخدم بـ Auth و Firestore الحقيقيين. حاليا تقدر تجرب كاع المزايا محليا.',
      dismissLabel: 'خفي التنبيه',
      seedCatalogBtn: 'عمر الكاطالوغ (10 معدات)',
      seedingLabel: 'كيتعمر…',
      emptyFirestoreTitle: 'مجموعة « equipment » فـ Firestore مازال خاوية',
      emptyFirestoreBody:
        'دخل 10 معدات مغربية تجريبية بكليكة وحدة ولا حط أول ماتريال ديالك للكراء.',
      offlineNotice:
        'Firestore ما قدرش يتواصل مع هاد المشروع. تأكد من VITE_FIREBASE_PROJECT_ID ومن تفعيل Cloud Firestore فـ Firebase Console.',
      serviceDisabledNotice:
        'خدمة Cloud Firestore مازال ما مفعّلاش فهاد المشروع (أولا مفتاح API حابس firestore.googleapis.com). فعّل Cloud Firestore فـ Firebase Console وصاوب قاعدة البيانات (default).',
      seedSuccessToast: 'تم تعمير الكاطالوغ والمدن المغربية بنجاح!',
    },
    nav: {
      marketplace: 'السوق',
      about: 'شكون حنا',
      catalog: 'الماتريال',
      howItWorks: 'كيفاش كتخدم',
      faq: 'أسئلة شائعة',
      listGear: 'كري الماتريال ديالك',
      ownerDashboard: 'إعلاناتي والطلبات',
      favorites: 'المفضلة',
      account: 'الحساب ديالي',
      signIn: 'دخول',
      admin: 'Admin Panel',
      founder: 'Founder Dashboard',
      cartButton: 'الطلب ديالي',
      openMenu: 'حل القائمة',
      closeMenu: 'سد القائمة',
    },
    hero: {
      tagline: 'Li 3andek ynf3 ghirek',
      arabicTagline: 'لي عندك ينفع غيرك',
      title: 'أحسن ماتريال فالمغرب، كريه!',
      subtitle:
        'كاميرات، شنيورات، محطات الطاقة، خيام ولا سونو: كري مباشرة من عند ناس موثوقين فالمغرب بالدرهم (MAD) وبضمانة واضحة.',
      browseCta: 'شوف الماتريال',
      listGearCta: 'حط ماتريالك للكراء',
      adminCta: 'Admin Panel',
      founderCta: 'Founder Dashboard',
      langLabel: 'اللغة',
      quickJumpLabel: 'ختار الصنف مباشرة',
      allCategories: 'كلشي',
      quickSearch: {
        keywordPlaceholder: 'Sony A7، شنيور Bosch، خيمة…',
        allCities: 'جميع المدن',
        allCategories: 'جميع الأصناف',
        submitBtn: 'قلب',
      },
      metrics: {
        verifiedGear: '10 معدات',
        verifiedGearSub: '5 أصناف جاهزة للكراء',
        moroccanCities: '43 مدينة مغربية',
        moroccanCitiesSub: 'تقدر تزيد أي مدينة فالحين',
        depositProtected: 'ضمانة بالدرهم',
        depositProtectedSub: 'كترجع ليك كاملة عند الإرجاع',
        localPickup: 'استلام محلي',
        localPickupSub: 'يد بيد فنفس النهار',
      },
    },
    about: {
      kicker: 'علاش KriL',
      heading: 'الماتريال اللي خاصك، بلا ما تشري.',
      lead: 'منصة مغربية للكراء بين الناس: لقا اللي محتاج حدا دارك، ولا دخّل مدخول من الماتريال اللي محطوط عندك.',
      forRentersTitle: 'كري بثمن مناسب',
      forRentersBody:
        'جهز التصوير، الشانتي ولا التخييم ابتداءً من 90 MAD فاليوم، فمدينتك وبلا ما تحبس فلوسك.',
      forOwnersTitle: 'دخّل مدخول من ماتريالك',
      forOwnersBody:
        'حط إعلانك فابور بالدرهم، حدد الضمانة ديالك، ودخّل مصروف قار بأمان.',
      highlights: [
        {
          label: 'مدن نشطة',
          value: '43+ مدينة',
          detail: 'من طنجة لأكادير مع إضافة حرة',
        },
        {
          label: 'الشفافية بالدرهم',
          value: '100% MAD',
          detail: 'الثمن والضمانة باينين قبل ما تأكد',
        },
        {
          label: 'أصناف متخصصة',
          value: '5 أصناف',
          detail: 'تصوير، بريكولاج، طاقة، تخييم وسونو',
        },
      ],
    },
    categoriesShowcase: {
      heading: 'خمسة أصناف. واجدين اليوم.',
      subheading:
        'كليكي على الصنف باش يبان ليك غير الماتريال المتوفر فمدينتك.',
      itemsCount: (n: number) => (n <= 1 ? `${n} منتوج` : `${n} منتوجات`),
      unitsCount: (n: number) => (n <= 1 ? `${n} وحدة` : `${n} وحدات`),
      exploreBtn: 'شوف',
    },
    catalog: {
      heading: 'الماتريال المتوفر دابا',
      subheading:
        'ثمن اليوم والضمانة بالدرهم والستوك الحقيقي فكل مدينة مغربية.',
      searchPlaceholder: 'قلب على كاميرا، شنيور، خيمة، سونو…',
      clearSearch: 'مسح',
      allCategories: 'جميع الأصناف',
      allCities: 'جميع المدن',
      sortLabel: 'ترتيب',
      sortFeatured: 'المقترح',
      sortPriceAsc: 'من الأرخص',
      sortPriceDesc: 'من الأغلى',
      sortStockDesc: 'الأكثر توفراً',
      sortDistanceAsc: 'الأقرب ليا',
      nearMeBtn: 'حدايا (Près de moi)',
      nearMeLoading: 'كنحددو الموقع…',
      nearMeActive: 'مرتب حسب القرب',
      nearMeDenied: 'عافاك عطي الإذن للموقع باش نرتبو ليك الأقرب.',
      nearMeUnsupported: 'تحديد الموقع ما مدعومش فهاد المتصفح.',
      distanceAway: (km: number) => (km < 5 ? 'قريب بزاف' : `تقريباً ${km} km`),
      verifiedBadge: 'موثق',
      favoriteAdd: 'زيد للمفضلة',
      favoriteRemove: 'حيد من المفضلة',
      reviewsCount: (count: number) => (count <= 1 ? `${count} تقييم` : `${count} تقييمات`),
      noReviewsYet: 'جديد',
      resultsCount: (count: number) =>
        count <= 1 ? `${count} منتوج` : `${count} منتوجات`,
      perDay: '/ لليوم',
      caution: 'الضمانة',
      cautionRefundable: 'ضمانة كترجع',
      unitsAvailable: (n: number) =>
        n === 1 ? '1 متوفر' : `${n} متوفرين`,
      outOfStock: 'سالا',
      lowStock: 'آخر قطعة',
      viewDetails: 'التفاصيل',
      quickAdd: 'احجز دابا',
      inCartTag: (qty: number) => `فالطلب (${qty})`,
      emptyTitle: 'ما لقينا حتى ماتريال بهاد الاختيار',
      emptyBody: 'جرب مدينة أخرى ولا رجع الفلتر للأصل باش تشوف الماتريال كامل.',
      resetFilters: 'بين كلشي',
      availableOnlyLabel: 'متوفر دابا',
      maxPriceLabel: 'أقصى ثمن / يوم',
      maxPriceAny: 'جميع الأثمان',
      loadMoreBtn: (remaining: number) => `شوف كثر (${remaining} باقين)`,
      showingCount: (shown: number, total: number) =>
        `كاين ${shown} من أصل ${total}`,
      discountTierBadge: '-10% من 7 أيام · -20% من 30 يوم',
    },
    howItWorks: {
      heading: 'ساهلة بحال اتفاق حدا الدار.',
      subheading:
        'كري ماتريال فـ 3 خطوات واضحين ولا حط الماتريال ديالك فـ 2 دقايق.',
      renterTab: 'باغي نكري',
      ownerTab: 'باغي نعرض ماتريال',
      renterCta: 'شوف الماتريال',
      ownerCta: 'نشر إعلانك دابا',
      renterSteps: [
        {
          index: '01',
          title: 'ختار المدينة والنهار',
          desc: 'فلتر بين أكثر من 43 مدينة مغربية، قارن ثمن اليوم وشوف الضمانة بالدرهم.',
        },
        {
          index: '02',
          title: 'أكد الحجز فالحين',
          desc: 'ختار المدة من 1 لـ 30 يوم ودخل الرقم المغربي ديالك (05/06/07/+212) باش يتحجز الستوك فالحين.',
        },
        {
          index: '03',
          title: 'استلم ورجّع بالضمانة',
          desc: 'تأكدو من الحالة بجوج عند الاستلام. وملي كيرجع الماتريال سليم كترجع ليك الضمانة 100%.',
        },
      ],
      ownerSteps: [
        {
          index: '01',
          title: 'حط إعلانك فابور',
          desc: 'دخل بالإيميل ولا Google، وصف الماتريال وحدد ثمن اليوم والضمانة بالدرهم كيف ما بغيتي.',
        },
        {
          index: '02',
          title: 'تحكم فالستوك بسهولة',
          desc: 'تبع الطلبات فالحين وزيد ولا نقص الوحدات المتوفرة فوقاش ما بغيتي.',
        },
        {
          index: '03',
          title: 'ربح بأمان تام',
          desc: 'الاستلام يد بيد مع معاينة الحالة فالذهاب والإياب، ومؤمّن بالضمانة اللي حددتي.',
        },
      ],
    },
    trust: {
      kicker: 'الثقة والأمان',
      heading: 'كري وانت مرتاح البال فكل خطوة.',
      subheading:
        'كل كراء فـ KriL كيعتمد على ثلاثة ضمانات حقيقية فالمغرب.',
      pillars: [
        {
          title: 'ضمانة 100% واضحة',
          desc: 'مبلغ الضمانة بالدرهم باين فالإعلان من البداية وكيرجع ليك كامل ملي يرجع الماتريال سليم.',
        },
        {
          title: 'حسابات وأرقام مغربية موثقة',
          desc: 'دخول موثق بالإيميل ولا Google مع التحقق المباشر من الأرقام المغربية (05/06/07/+212).',
        },
        {
          title: 'تسليم مباشر ودعم مغربي',
          desc: 'تأكيد الحالة وجه لوجه عند الاستلام، مع فريق دعم مغربي كيجاوبك بالدارجة والفرنسية.',
        },
      ],
    },
    testimonials: {
      kicker: 'مجتمع KriL',
      heading: 'ناس كيكريو وكيدخلو مصروف دابا.',
      subheading:
        'مصورين، حرفيين، طلبة ومنظمين فمختلف المدن المغربية.',
      items: [
        {
          name: 'Hajar Benali',
          role: 'مخرجة فيديو مستقلة',
          city: 'Casablanca',
          equipmentName: 'Sony A7 IV + Objectif 24-70mm GM II',
          quote:
            'كريتها 3 أيام فعين الذياب بلا ما نحط 35.000 درهم فالشرا. الماتريال نقي والضمانة رجعات لي فنفس النهار.',
        },
        {
          name: 'Tariq El Mansouri',
          role: 'حرفي فالإصلاح والبناء',
          city: 'Tanger',
          equipmentName: 'Perforateur Sans Fil Bosch GBH 18V + 2 Batteries',
          quote:
            'الشنيور تهرس قبل شانتي مستعجل. فـ 10 دقايق حجزت واحد قريب ليا فطنجة.',
        },
        {
          name: 'Salma El Idrissi',
          role: 'مالكة ماتريال موثوقة',
          city: 'Rabat',
          equipmentName: 'Stabilisateur DJI RS 4 Pro + Kit Micro Sans Fil',
          quote:
            'الستابيليزاتور كان غير محطوط بين التصويرات. دابا فـ KriL كيخلص لي العدسات الجداد.',
        },
        {
          name: 'Hamza El Khatib',
          role: 'نادي طلابي للتخييم',
          city: 'Tétouan',
          equipmentName: 'Tente Expédition 3 Places Toubkal + Lanterne LED',
          quote:
            'تجهزنا كاملين لرحلة أقشور بميزانية صغيرة بالدرهم وبلا ما نعمرو البيوت بالخيام.',
        },
        {
          name: 'Youssef Berrada',
          role: 'منظم حفلات ولقاءات',
          city: 'Marrakech',
          equipmentName: 'Enceinte Portable JBL PartyBox 310 + 2 Micros UHF',
          quote:
            'صوت نقي لـ 80 ضيف فكيليز، استلام سريع وثمن واضح من الأول.',
        },
        {
          name: 'Nadia Chraibi',
          role: 'مهندسة ديكور داخلي',
          city: 'Fès',
          equipmentName: 'Niveau Laser Rotatif DeWalt DW089LG + Trépied',
          quote:
            'قياس مضبوط لترميم رياض ففاس، كريت غير يومين بالثمن المناسب.',
        },
      ],
    },
    faq: {
      kicker: 'أسئلة شائعة',
      heading: 'كلشي باين فـ 30 ثانية.',
      subheading:
        'الضمانة، الاستلام، ولا زيادة مدينة: أجوبة واضحة قبل ما تبدا.',
      supportTitle: 'دعم مباشر فالمغرب',
      supportBody:
        'عندك سؤال على الضمانة ولا شي طلب؟ فريقنا كيجاوبك بسرعة بالدارجة والفرنسية.',
      supportEmailLabel: 'الإيميل',
      supportPhoneLabel: 'التليفون',
      supportHours: 'الاثنين – السبت · 09:00 – 19:00',
      items: [
        {
          question: 'كيفاش كتخدم الضمانة (Caution) اللي كترجع؟',
          answer:
            'مبلغ الضمانة بالدرهم باين فالإعلان، كيتحجز عند الاستلام وكيرجع ليك 100% غير يرجع الماتريال فحالة سليمة.',
        },
        {
          question: 'شنو كيوقع إلا تعطل الإرجاع ولا وقع شي عطب؟',
          answer:
            'حالة الطلب كتولي « À vérifier ». أي إصلاح متفق عليه عند المعاينة كيتحسب بشفافية من الضمانة.',
        },
        {
          question: 'كيفاش نزيد مدينتي إلا ما لقيتهاش؟',
          answer:
            'KriL كتغطي أكثر من 43 مدينة مغربية. غير برك على « + زيد مدينة جديدة » وقت التسجيل ولا النشر وغادي تزاد ديك الساعة.',
        },
        {
          question: 'واش نشر الماتريال فابور؟',
          answer:
            'إيه، فتح الحساب ونشر الإعلانات فـ KriL فابور 100%.',
        },
        {
          question: 'كيفاش نتواصل مع فريق KriL؟',
          answer:
            'صيفط لينا فـ support@kril.ma ولا عيط لـ +212 5 39 00 42 10 من الاثنين للسبت.',
        },
      ],
    },
    modal: {
      close: 'سد',
      dailyRate: 'ثمن اليوم',
      caution: 'الضمانة (كتّرجع)',
      availability: 'الوحدات المتوفرة',
      condition: 'الحالة',
      owner: 'المالك الموثوق',
      city: 'المدينة',
      specsTitle: 'المواصفات والملحقات',
      estimatorTitle: 'حاسبة الكراء (1 حتى لـ 90 يوم)',
      estimatorDays: (n: number) => (n === 1 ? 'يوم واحد' : `${n} أيام`),
      estimatorRental: 'مجموع الكراء',
      estimatorCaution: 'الضمانة (كتّرجع)',
      estimatorTotal: 'المجموع مع الضمانة',
      relatedTitle: 'معدات أخرى فنفس الصنف',
      quantity: 'الكمية',
      decreaseQty: 'نقص الكمية',
      increaseQty: 'زيد الكمية',
      addToRequest: 'زيد لطلب الكراء',
      addedFeedback: 'تزاد للطلب ديالك',
      viewCartCta: 'شوف الطلب ديالي',
      unavailableBtn: 'ما متوفرش دابا',
      outOfStockNotice:
        'هاد الماتريال مكري كامل دابا. تقدر تزيد فيه من لوحة الإدارة (Admin Panel).',
      alreadyInCart: (qty: number) => `كاين ديجا ${qty} فالطلب ديالك`,
      whatsappContactBtn: 'تواصل فـ WhatsApp',
      whatsappUnlockedHint: 'الطلب مأكد: تقدر تتواصل مباشرة فـ WhatsApp.',
      whatsappLockedHint: 'رقم التواصل كيتحل غير ملي يتأكد الطلب من المالك.',
      reviewsTitle: 'تقييمات المكترين',
      ownerRatingLabel: 'المالك',
      itemRatingLabel: 'الماتريال',
      galleryZoom: 'كبّر الصورة',
      galleryCloseZoom: 'سد التكبير',
      galleryPrev: 'الصورة السابقة',
      galleryNext: 'الصورة التالية',
      galleryPhotoOf: (index: number, total: number) => `صورة ${index} من ${total}`,
      shareBtn: 'بارطاجي',
      shareCopiedToast: 'تم نسخ رابط الإعلان!',
      reportBtn: 'بلّغ على هاد الإعلان',
      reportModalTitle: 'بلّغ على هاد الإعلان',
      reportReasonLabel: 'سبب التبليغ',
      reportReasons: [
        'الماتريال ماشي مطابق للوصف',
        'الثمن أو الضمانة مبالغ فيها',
        'محتوى مشبوه أو غير لائق',
        'إعلان مكرر أو غير متوفر',
      ],
      reportDetailsLabel: 'تفاصيل إضافية (اختياري)',
      reportDetailsPlaceholder: 'شرح لينا المشكل باختصار…',
      reportSubmitBtn: 'صيفط التبليغ',
      reportSuccessToast: 'شكراً، وصلنا التبليغ ديالك وغادي نراجعوه.',
      reportAuthRequired: 'سجل الدخول باش تبلغ على شي إعلان.',
      durationDiscountBadge: (percent: number) => `تخفيض المدة -${percent}%`,
      rawSubtotalLabel: 'الثمن قبل التخفيض',
      discountSavedLabel: (percent: number) => `تخفيض المدة الطويلة (-${percent}%)`,
    },
    calendar: {
      title: 'الأيام المتوفرة واختيار التاريخ',
      months: [
        'يناير',
        'فبراير',
        'مارس',
        'أبريل',
        'ماي',
        'يونيو',
        'يوليوز',
        'غشت',
        'شتنبر',
        'أكتوبر',
        'نونبر',
        'دجنبر',
      ],
      weekdaysShort: ['إث', 'ثل', 'أر', 'خم', 'جم', 'سب', 'أح'],
      selectStartHint: 'كليكي على نهار متوفر باش تبدا الاختيار.',
      selectEndHint: 'ختار نهار الإرجاع (من 1 حتى لـ 90 يوم).',
      selectedRangeSummary: (start: string, end: string, days: number) =>
        `من ${start} حتى لـ ${end} (${days} ي)`,
      bookedLabel: 'محجوز',
      previousMonth: 'الشهر اللي فات',
      nextMonth: 'الشهر الجاي',
      unavailableRangeError: 'هاد التواريخ متقاطعة مع طلب مأكد. ختار أيام أخرى.',
      discountHint7: '-10% أوتوماتيك من 7 أيام',
      discountHint30: '-20% أوتوماتيك من 30 يوم',
    },
    cart: {
      title: 'طلب الكراء ديالك',
      subtitle: 'حدد عدد الأيام وعمر المعلومات ديالك.',
      emptyTitle: 'الطلب ديالك مازال خاوي',
      emptyBody: 'ختار الماتريال من الكاطالوغ باش تحسب المجموع والضمانة بالدرهم.',
      browseBtn: 'رجع للماتريال',
      selectedItems: 'المعدات المختارة',
      remove: 'حيد',
      decreaseQty: 'نقص الكمية',
      increaseQty: 'زيد الكمية',
      rentalDays: 'مدة الكراء (1 حتى لـ 90 يوم)',
      daysUnit: (n: number) => (n === 1 ? 'يوم واحد' : `${n} أيام`),
      rawSubtotalLabel: 'المجموع قبل التخفيض',
      discountLabel: (percent: number) => `تخفيض المدة (-${percent}%)`,
      subtotalLabel: 'مجموع الكراء',
      cautionLabel: 'مجموع الضمانة (كتّرجع)',
      cautionHint: 'كتّرد ليك بعد ما يتأكد المسير من حالة الماتريال',
      totalLabel: 'المجموع مع الضمانة',
      endDateLabel: 'تاريخ الإرجاع المتوقع',
      paymentMethodLabel: 'طريقة الأداء',
      paymentPlaceholderNote: 'واجهة تجريبية جاهزة · ما كاين حتى اقتطاع بنكي دابا.',
      demoGatewayBanner: 'بوابة أداء تجريبية — مشروع أكاديمي (بلا اقتطاع حقيقي)',
      demoCardLabel: 'رقم البطاقة التجريبية (16 رقم)',
      demoCardNumberPlaceholder: '4242 4242 4242 4242',
      demoCardExpiryLabel: 'تاريخ الانتهاء',
      demoCardCvcLabel: 'CVC',
      demoCardLast4Error: 'دخل على الأقل آخر 4 أرقام ديال البطاقة التجريبية.',
      paymentStatusLabel: 'حالة الأداء',
      formTitle: 'معلومات المكتري',
      fullName: 'الاسم الكامل',
      fullNamePlaceholder: 'مثال: يوسف العمراني',
      phone: 'رقم التليفون المغربي',
      phonePlaceholder: 'مثال: 06 61 23 45 67',
      phoneHint: 'الأرقام المقبولة: 06 / 07 / 05 ولا +212',
      city: 'مدينة الاستلام',
      startDate: 'تاريخ البداية',
      submitBtn: 'أكد طلب الكراء',
      errors: {
        emptyCart: 'زيد على الأقل منتوج واحد قبل ما تأكد الطلب.',
        fullNameRequired: 'عافاك دخل الاسم الكامل ديالك (3 حروف على الأقل).',
        phoneInvalid: 'رقم التليفون ماشي صحيح (مثال: 0612345678).',
        cityRequired: 'عافاك ختار المدينة.',
        dateRequired: 'عافاك ختار تاريخ الاستلام.',
        datePast: 'تاريخ الاستلام ما خاصوش يكون قديم على اليوم.',
        daysRange: 'المدة خاصها تكون بين 1 و 90 يوم.',
        dateOverlap: (titles: string) =>
          `التواريخ ما متوفرينش لـ: ${titles}. كاين حجز مأكد فنفس الأيام.`,
        listingPausedError: 'هاد الإعلان متوقف مؤقتاً وما يمكنش يتكرا دابا.',
        mixedOwners: 'كل طلب خاصو يكون من عند مالك واحد فقط.',
      },
      singleOwnerModalTitle: 'مالك واحد فكل طلب',
      singleOwnerModalBody: (currentOwner: string, newOwner: string) =>
        `الطلب الحالي ديالك فيه ديجا ماتريال ديال ${currentOwner}. واش بغيتي تبدلو بالماتريال ديال ${newOwner}؟`,
      singleOwnerReplaceBtn: 'بدّل الطلب',
      singleOwnerKeepBtn: 'خلي الطلب الحالي',
      confirmationTitle: 'تْسجّل الطلب بنجاح',
      confirmationBadge: 'En attente',
      confirmationBody:
        'الطلب ديالك وصل للمالك، والوحدات المتوفرة تنقصات أوتوماتيكيا.',
      referenceLabel: 'رقم الطلب',
      printContractBtn: 'عقد الكراء (PDF)',
      viewInManagerBtn: 'شوفو فـ Admin Panel',
      viewMyBookingsBtn: 'شوف طلباتي',
      continueBtn: 'كمل التصفح',
    },
    contract: {
      modalTitle: 'عقد كراء المعدات بين الأفراد (KriL)',
      subtitle: 'وثيقة ملخصة تلقائياً — المغرب (MAD)',
      referenceLabel: 'رقم المرجع',
      issuedAtLabel: 'تاريخ الإصدار',
      statusLabel: 'الحالة',
      ownerLabel: 'المالك (المُكري)',
      renterLabel: 'المكتري',
      cityLabel: 'مدينة الاستلام',
      periodLabel: 'مدة الكراء المتفق عليها',
      itemsHeading: 'الماتريال المكرا',
      itemCol: 'الماتريال',
      qtyCol: 'الكمية',
      rateCol: 'ثمن اليوم',
      subtotalCol: 'المجموع الخام',
      rawSubtotalLabel: 'المجموع قبل التخفيض',
      discountLabel: (percent: number) => `تخفيض المدة الطويلة (-${percent}%)`,
      netRentalLabel: 'مجموع الكراء الصافي',
      cautionLabel: 'الضمانة اللي كتّرجع',
      totalLabel: 'المجموع الكلي (الكراء + الضمانة)',
      paymentMethodLabel: 'طريقة الأداء',
      clausesTitle: 'شروط الاستلام والإرجاع المتفق عليها',
      clauses: [
        '1. حالة الماتريال: المالك والمكتري كيراقبو الماتريال والملحقات بجوج عند التسليم يد بيد.',
        '2. الضمانة بالدرهم: مبلغ الضمانة كيضمن يرجع الماتريال فحالتو الأصلية، وكتّرجع 100% مباشرة عند الإرجاع السليم.',
        '3. التأخير أو الأضرار: أي تأخير أو عطب خاصو يتبلّغ فالحين، وأي اقتطاع من الضمانة كيتحسب بشفافية على قد الإصلاح المتفق عليه.',
        '4. الاستعمال المسؤول: المكتري كيلتازم ما يعاودش يكري الماتريال لطرف ثالث ويحترم تعليمات الاستعمال.',
      ],
      ownerSignature: 'توقيع المالك',
      renterSignature: 'توقيع المكتري',
      printBtn: 'طباعة / حفظ كـ PDF',
      closeBtn: 'سد',
    },
    favoritesView: {
      title: 'الماتريال المفضل ديالي',
      subtitle: 'هنا غادي تلقا كاع المعدات اللي حفظتي للمشاريع الجاية فالمغرب.',
      emptyTitle: 'مازال ما حفظتي حتى ماتريال',
      emptyBody: 'برك على أيقونة القلب فأي إعلان باش يرجع يبان ليك هنا بسرعة.',
      browseBtn: 'تصفح الكاطالوغ',
      backBtn: 'رجع للسوق',
    },
    admin: {
      roleTag: 'العمليات والستوك',
      title: 'Admin Panel · لوحة الإدارة',
      subtitle:
        'تبع طلبات الكراء، بدل الحالة ديالها، وتحكم فالستوك المتوفر مباشرة.',
      backToStorefront: 'رجع للسوق',
      openFounderBtn: 'فتح Founder Dashboard',
      kpis: {
        totalBookings: 'مجموع الطلبات',
        totalBookingsHint: 'كاع الطلبات المسجلة',
        pendingBookings: 'كتسنا التأكيد',
        pendingBookingsHint: 'طلبات خاصها تأكيد سريع',
        totalUnits: 'الوحدات الجاهزة',
        totalUnitsHint: 'المجموع فالمخزون',
        lowStock: 'ستوك قليل (< 2)',
        lowStockHint: 'معدات خاصها التزويد',
      },
      tabs: {
        bookings: 'طلبات الكراء',
        inventory: 'تدبير الستوك',
        cities: 'المدن الديناميكية',
        verifications: 'تأكيد الهوية (CIN)',
        moderation: 'التبليغات والنزاعات',
        users: 'الأعضاء',
        messages: 'رسائل الدعم',
        audit: 'سجل المراقبة',
      },
      accessDenied: {
        title: 'الدخول مرفوض · خاص بالمدير أو المؤسس',
        body: 'هاد الواجهة ديال الطلبات والستوك والمدن مفتوحة غير للحسابات اللي عندها صلاحية "admin" ولا "founder".',
        uidLabel: 'الوثيقة فـ Firestore:',
        signInBtn: 'تسجيل الدخول بحساب مرخص',
        previewAdminBtn: 'جرب وضع Admin محليا',
        previewFounderBtn: 'جرب وضع Founder محليا',
        backBtn: 'رجع للسوق',
      },
      seedBtn: 'عمر 10 معدات تجريبية',
      bookings: {
        heading: 'لائحة طلبات الكراء',
        searchPlaceholder: 'قلب برقم الطلب، الاسم ولا المدينة…',
        filterAll: 'الكل',
        emptyTitle: 'ما كاين حتى طلب بهاد الفلتر',
        emptyBody: 'أي طلب جديد تصيفط من السوق غادي يبان هنا مباشرة.',
        customerCol: 'الزبون',
        itemsCol: 'الماتريال',
        scheduleCol: 'التاريخ والمدة',
        amountsCol: 'المبلغ والضمانة',
        statusCol: 'الحالة',
        cautionCol: 'تتبع الضمانة',
        daysShort: (n: number) => (n === 1 ? 'يوم واحد' : `${n} أيام`),
        cautionShort: 'ضمانة',
      },
      inventory: {
        heading: 'وضعية المخزون',
        subheading: 'زيد ولا نقص الوحدات، بدل المعلومات ولا مسح أي ماتريال.',
        filterAll: 'جميع المعدات',
        filterLow: 'ستوك قليل (< 2)',
        filterOut: 'سالا (0)',
        emptyTitle: 'ما كاين حتى ماتريال فهاد الفلتر',
        emptyBody: 'كاع المعدات فهاد الصنف فيها ستوك كافي دابا.',
        showAllBtn: 'بين كاع الماتريال',
        lowStockBadge: 'ستوك قليل',
        outOfStockBadge: 'سالا',
        inStockBadge: 'متوفر',
        unitsLabel: 'وحدات',
        quickRestock: 'زيد +2',
        editItem: 'تعديل',
        saveEdit: 'حفظ',
        cancelEdit: 'إلغاء',
        deleteItem: 'مسح',
        confirmDelete: 'تأكيد المسح',
        decreaseStock: 'نقص الستوك',
        increaseStock: 'زيد الستوك',
      },
      cities: {
        heading: 'المدن المغربية النشطة',
        subheading:
          'زيد مدينة جديدة (مثلا: مراكش، فاس، وجدة) باش تبان فالحين فالسوق والاستمارات.',
        inputPlaceholder: 'سمية المدينة الجديدة…',
        addBtn: 'زيد المدينة',
        addingBtn: 'كيتزاد…',
        itemsCol: 'المعدات',
        bookingsCol: 'الطلبات',
        emptyError: 'عافاك دخل سمية صحيحة ديال المدينة.',
      },
      verifications: {
        heading: 'طلبات توثيق لاكارط (CIN)',
        subheading: 'تحقق من وثائق الأعضاء قبل ما تعطيهم شارة « موثق ». القراءة محجوزة غير للمدراء والمؤسس.',
        emptyTitle: 'ما كاين حتى طلب توثيق دابا',
        emptyBody: 'الطلبات اللي كيصيفطوها الأعضاء غادي تبان هنا.',
        cinLabel: 'رقم لاكارط (CIN)',
        approveBtn: 'تأكيد (موثق)',
        rejectBtn: 'رفض',
        approvedToast: 'تم توثيق الحساب بنجاح.',
        rejectedToast: 'تم رفض الوثيقة.',
      },
      moderation: {
        reportsHeading: 'التبليغات على الإعلانات والحسابات',
        reportsSubheading: 'راجع التبليغات، وقف أي إعلان مخالف مؤقتاً ولا سد الملف.',
        reportsEmpty: 'ما كاين حتى تبليغ دابا.',
        disputesHeading: 'نزاعات الكراء',
        disputesSubheading: 'الوساطة بين المكتري والمالك مع تتبع الضمانة بالدرهم.',
        disputesEmpty: 'ما كاين حتى نزاع مفتوح دابا.',
        filterAll: 'الكل',
        filterOpen: 'مفتوح',
        filterResolved: 'محلول',
        filterDismissed: 'مغلق',
        notePlaceholder: 'ملاحظة الإدارة ولا التبرير (اختياري)…',
        resolveBtn: 'تم الحل',
        dismissBtn: 'إغلاق بلا متابعة',
        reopenBtn: 'عاود فتح',
        pauseListingBtn: 'وقف الإعلان مؤقتاً',
        underReviewBtn: 'قيد المراجعة',
        resolveRenterBtn: 'الحكم للمكتري',
        resolveOwnerBtn: 'الحكم للمالك',
        closeDisputeBtn: 'إغلاق الملف',
        releaseCautionBtn: 'رجّع الضمانة',
        holdCautionBtn: 'اقتطاع جزئي',
        reportStatusLabels: {
          open: 'مفتوح',
          resolved: 'محلول',
          dismissed: 'مغلق',
        },
        targetTypeLabels: {
          listing: 'إعلان',
          user: 'عضو',
          review: 'تقييم',
        },
        reportUpdatedToast: 'تم تحديث التبليغ.',
        disputeUpdatedToast: 'تم تحديث النزاع وإشعار الطرفين.',
      },
      users: {
        heading: 'تدبير الأعضاء',
        subheading: 'راقب الحسابات المسجلة ووقف أي حساب إلا كان فيه خرق واضح.',
        searchPlaceholder: 'قلب بالاسم، الإيميل، المدينة ولا UID…',
        empty: 'ما كاين حتى عضو بهاد البحث.',
        bannedBadge: 'موقوف',
        activeBadge: 'نشيط',
        banReasonPlaceholder: 'سبب التوقيف (كيبان فحساب العضو)…',
        banBtn: 'توقيف الحساب',
        unbanBtn: 'رفع التوقيف',
        banSuccessToast: 'تم توقيف الحساب.',
        unbanSuccessToast: 'تم تفعيل الحساب من جديد.',
        founderProtected: 'محمي (المؤسس)',
      },
      messages: {
        heading: 'رسائل صفحة التواصل',
        subheading: 'الرسائل اللي وصلو من استمارة التواصل فالموقع.',
        empty: 'ما وصلات حتى رسالة دابا.',
        filterAll: 'الكل',
        filterNew: 'جديد',
        filterRead: 'مقروء',
        filterArchived: 'مؤرشف',
        markReadBtn: 'تعليم كمقروء',
        archiveBtn: 'أرشفة',
        deleteBtn: 'مسح',
        statusLabels: {
          new: 'جديد',
          read: 'مقروء',
          archived: 'مؤرشف',
        },
        updatedToast: 'تم تحديث الرسالة.',
        deletedToast: 'تم مسح الرسالة.',
      },
      audit: {
        heading: 'سجل المراقبة الثابت',
        subheading: 'سجل موثق لكل العمليات الإدارية (غير قابل للتعديل أو المسح).',
        searchPlaceholder: 'فلتر بالإجراء، الهدف ولا المسؤول…',
        empty: 'ما كاين حتى سجل دابا.',
        actorCol: 'المسؤول',
        actionCol: 'الإجراء',
        targetCol: 'الهدف',
        summaryCol: 'الملخص',
        dateCol: 'التاريخ',
      },
    },
    auth: {
      signInTab: 'تسجيل الدخول',
      signUpTab: 'حساب جديد',
      titleSignIn: 'الدخول لـ KriL',
      titleSignUp: 'فتح حساب فـ KriL المغرب',
      subtitleDefault:
        'دخل لحسابك باش تكري الماتريال ولا تعرض المعدات ديالك للكراء.',
      subtitleBookingGate:
        'دخل لحسابك باش تكمل طلب الكراء. السلة والتواريخ ديالك مازالين محفوظين.',
      subtitleListingGate:
        'دخل لحسابك باش تنشر الماتريال ديالك للكراء فـ KriL.',
      previewNotice:
        'وضع المعاينة المحلي (بلا .env ديال Firebase): الحساب غادي يبقى خدام محليا فالمتصفح.',
      fullNameLabel: 'الاسم الكامل',
      fullNamePlaceholder: 'مثال: سلمى الإدريسي',
      emailLabel: 'البريد الإلكتروني',
      emailPlaceholder: 'you@example.ma',
      passwordLabel: 'كلمة السر',
      passwordPlaceholder: 'على الأقل 6 حروف',
      cityLabel: 'المدينة فالمغرب',
      addNewCityToggle: '+ مدينة جديدة',
      newCityPlaceholder: 'مثال: مكناس',
      submitSignIn: 'دخول',
      submitSignUp: 'فتح الحساب',
      submitting: 'جاري التحميل…',
      orDivider: 'أو',
      googleBtn: 'كمل مع Google',
      emailVerificationSignupHint:
        'غادي نرسلولك رابط التأكيد فالإيميل من بعد التسجيل. إلا كان الإيميل ديالك فـ VITE_FOUNDER_EMAILS، صلاحيات المؤسس كتتفعل غير من بعد تأكيد الإيميل.',
      verificationEmailSentToast:
        'تفتح الحساب! شوف الإيميل ديالك باش تأكد العنوان (ضروري لتفعيل دور المؤسس).',
      verificationResentToast:
        'عاودنا صيفطنا رابط التأكيد للإيميل ديالك. شوف البريد ولا الـ Spam.',
      verificationConfirmedToast:
        'تم تأكيد البريد الإلكتروني ديالك بنجاح!',
      errors: {
        fullNameRequired: 'عافاك دخل الاسم الكامل (3 حروف على الأقل).',
        emailInvalid: 'البريد الإلكتروني ماشي صحيح.',
        passwordLength: 'كلمة السر خاصها تكون 6 حروف على الأقل.',
        cityRequired: 'عافاك ختار ولا دخل المدينة ديالك.',
        genericAuth: 'ما قدرناش نسجلو الدخول. تأكد من المعلومات وحاول مرة أخرى.',
      },
    },
    listing: {
      modalTitle: 'كري الماتريال ديالك',
      modalSubtitle:
        'حط الماتريال ديالك للكراء بالدرهم (MAD) للناس اللي فمدينتك.',
      editModalTitle: 'عدّل الإعلان ديالك',
      editModalSubtitle:
        'بدّل الأثمنة، الستوك ولا الصور بسرعة وسهولة.',
      wizardSteps: ['المعلومات والمدينة', 'الأثمنة والستوك', 'الصور والتفاصيل'],
      nextStepBtn: 'التالي',
      prevStepBtn: 'اللي قبل',
      titleLabel: 'الاسم الكامل للماتريال',
      titlePlaceholder: 'مثال: Sony FX3 + Objectif 35mm f/1.4 GM',
      categoryLabel: 'الصنف',
      cityLabel: 'مدينة الاستلام',
      addNewCityBtn: '+ زيد مدينة جديدة',
      useExistingCityBtn: 'ختار من اللائحة',
      newCityPlaceholder: 'مثال: شفشاون',
      dailyPriceLabel: 'ثمن اليوم (MAD)',
      cautionLabel: 'الضمانة (MAD)',
      unitsLabel: 'عدد الوحدات المتوفرة',
      conditionLabel: 'حالة الماتريال',
      descriptionLabel: 'الوصف والتفاصيل',
      descriptionPlaceholder:
        'كتب الملحقات اللي معاه، شروط الاستلام والاستعمال المناسب…',
      specsLabel: 'المواصفات (سطر لكل ميزة - اختياري)',
      specsPlaceholder: 'تصوير 4K 120fps\n2 بطاريات + شارجور\nساك قاسح',
      imageUrlLabel: 'رابط الصورة (اختياري)',
      imageUrlPlaceholder: 'https://… (إلا خليتيه خاوي كيدار تصميم تقني أوتوماتيكيا)',
      photosTitle: 'صور الماتريال (حتى لـ 5 صور)',
      photosHint: 'كيتضغطو أوتوماتيكياً (<= 250 Ko JPEG). الصورة الأولى هي الغلاف.',
      addPhotosBtn: 'زيد صور',
      setCoverBtn: 'غلاف',
      coverBadge: 'الغلاف',
      removePhotoBtn: 'حيد الصورة',
      moveLeftBtn: 'حرك لليسار',
      moveRightBtn: 'حرك لليمين',
      uploadingLabel: 'جاري الضغط…',
      maxPhotosError: 'الحد الأقصى هو 5 صور فكل إعلان.',
      submitBtn: 'نشر فـ KriL',
      saveEditBtn: 'حفظ التعديلات',
      submittingBtn: 'جاري النشر…',
      successToast: 'الماتريال ديالك تنشر بنجاح!',
      editSuccessToast: 'تم تحديث الإعلان ديالك!',
      pauseSuccessToast: 'تم توقيف الإعلان مؤقتاً (مخفي من الكاطالوغ).',
      resumeSuccessToast: 'رجع الإعلان للظهور فالكاطالوغ.',
      errors: {
        titleRequired: 'دخل اسم الماتريال (4 حروف على الأقل).',
        cityRequired: 'دخل مدينة مغربية صحيحة.',
        priceInvalid: 'ثمن اليوم خاصو يكون 10 MAD على الأقل.',
        cautionInvalid: 'الضمانة ما خاصهاش تكون سالبة.',
        unitsInvalid: 'دخل وحدة وحدة على الأقل.',
        descriptionRequired: 'زيد وصف واضح (10 حروف على الأقل).',
        imageUrlInvalid: 'الرابط خاصو يبدا بـ https:// ولا http:// ولا /.',
      },
    },
    account: {
      title: 'حسابي والكراء ديالي',
      subtitle:
        'تبع الحساب ديالك، المفضلة، توثيق الهوية، وطلبات الكراء ديالك.',
      backToStorefront: 'رجع للسوق',
      signOutBtn: 'تسجيل الخروج',
      roleUser: 'عضو KriL',
      roleAdmin: 'مدير (Admin)',
      roleFounder: 'مؤسس KriL (Founder)',
      cityLabel: 'المدينة',
      emailLabel: 'الإيميل',
      emailVerifiedBadge: 'الإيميل موثق',
      emailUnverifiedTitle: 'البريد الإلكتروني مازال ما تأكدش',
      emailUnverifiedBody:
        'ضغط على الرابط اللي وصل للإيميل ديالك باش تأكدو. صلاحيات المؤسس كتتفعل غير من بعد تأكيد الإيميل.',
      resendVerificationBtn: 'عاود صيفط الإيميل',
      refreshVerificationBtn: 'تأكدت (تحديث)',
      founderBootstrapHintTitle: 'تفعيل المؤسس كيتسنى التحديث فـ firestore.rules',
      founderBootstrapHintBody:
        'الإيميل ديالك موثق وموجود فـ VITE_FOUNDER_EMAILS، ولكن خاصك تزيدو فـ isBootstrapFounder() داخل firestore.rules وتنشر القواعد (ولا تعدل role من Firebase Console).',
      tabs: {
        overview: 'الحساب والطلبات',
        favorites: 'المفضلة',
      },
      favoritesTitle: 'الماتريال اللي عجبني',
      favoritesEmpty: 'مازال ما زدتي حتى ماتريال للمفضلة.',
      phoneLabel: 'رقم WhatsApp سري (اختياري)',
      phonePlaceholder: 'مثال: 06 61 23 45 67',
      phonePrivacyHint: 'عمرو ما كيبان فالإعلان للعموم. كيتحل غير فزر « تواصل » من بعد ما يتأكد الطلب.',
      savePhoneBtn: 'حفظ الرقم',
      phoneSavedToast: 'تم حفظ رقم WhatsApp ديالك بسرية.',
      phoneInvalidError: 'رقم مغربي ماشي صحيح (05/06/07/+212).',
      verificationTitle: 'توثيق الهوية (CIN)',
      verificationSubtitle: 'زيد ثقة الكليان بشّارة « موثق ». وثائق لاكارط كيشوفوهم غير مسؤولي KriL بوحدهم.',
      cinNumberLabel: 'رقم لاكارط (CIN)',
      cinNumberPlaceholder: 'مثال: AB123456',
      cinPhotoLabel: 'صورة الواجهة الأمامية للاكارط',
      cinSubmitBtn: 'صيفط للتوثيق',
      cinPendingNote: 'طلب التوثيق ديالك راه قيد المراجعة عند الإدارة.',
      cinVerifiedNote: 'الهوية ديالك موثقة: شارة « موثق » كتبان على الإعلانات ديالك.',
      cinRejectedNote: 'الوثيقة اللي فاتت ترفضات. تقدر تصيفط صورة واضحة أكثر.',
      cinSubmitToast: 'تم إرسال طلب التوثيق بأمان.',
      cinError: 'دخل رقم لاكارط صحيح وزيد صورة واضحة.',
      leaveReviewBtn: 'خلي تقييم',
      editReviewBtn: 'عدّل التقييم',
      reviewEditWindowHint: 'يتبدّل خلال 24 ساعة',
      reviewedBadge: 'تْقَيّم',
      whatsappContactBtn: 'تواصل',
      printContractBtn: 'عقد الكراء (PDF)',
      openChatBtn: 'المحادثة',
      openDisputeBtn: 'فتح نزاع',
      cancelBookingBtn: 'لغي الطلب',
      cancelConfirmTitle: 'تأكيد الإلغاء',
      cancelReasonPlaceholder: 'سبب الإلغاء (اختياري)…',
      cancelConfirmAction: 'إيه، لغي الطلب',
      cancelSuccessToast: 'تم إلغاء الطلب ورجوع الستوك.',
      timelineTitle: 'سجل مراحل الطلب',
      notificationPrefsTitle: 'إعدادات الإشعارات',
      notifPrefs: {
        inApp: 'إشعارات داخل التطبيق',
        email: 'ملخصات عبر الإيميل',
        bookingUpdates: 'تحديثات حالة الطلبات',
        messages: 'الرسائل الجديدة فالشات',
        savedToast: 'تم حفظ الإعدادات.',
      },
      blockedUsersTitle: 'الحسابات المحظورة',
      unblockBtn: 'فك الحظر',
      noBlockedUsers: 'ما عندك حتى حساب محظور.',
      bannedBannerTitle: 'الحساب موقوف مؤقتاً',
      bannedBannerBody:
        'هاد الحساب مقيّد دابا: ما تقدرش تحط إعلانات ولا تدير طلبات جديدة. تواصل مع support@kril.ma للاستفسار.',
      bannedActionBlockedToast: 'العملية مرفوضة: الحساب ديالك موقوف مؤقتاً.',
      ownerDashboardCta: 'إعلاناتي والطلبات',
      myListingsTitle: 'الماتريال اللي حاط للكراء',
      myListingsEmpty: 'مازال ما نشرتي حتى ماتريال للكراء.',
      listNowBtn: 'كري الماتريال ديالك',
      myBookingsTitle: 'طلبات الكراء ديالي',
      myBookingsEmpty: 'مازال ما درتي حتى طلب كراء.',
      browseNowBtn: 'تصفح الماتريال',
      editBtn: 'تعديل',
      pauseBtn: 'توقيف مؤقت',
      resumeBtn: 'إعادة التفعيل',
      pausedBadge: 'متوقف',
      deleteConfirmBtn: 'تأكيد',
      deleteBtn: 'مسح',
      cancelBtn: 'إلغاء',
      notSignedInTitle: 'خاصك تسجيل الدخول',
      notSignedInBody:
        'سجل الدخول باش تشوف الماتريال اللي حاط للكراء وتتبع الطلبات ديالك.',
      signInBtn: 'دخول / حساب جديد',
    },
    reviews: {
      modalTitle: 'قيّم هاد الكراء',
      editModalTitle: 'عدّل التقييم ديالك',
      editWindowNotice: 'تقدر تبدّل النجوم والتعليق خلال 24 ساعة من النشر.',
      itemRatingLabel: 'تقييم الماتريال',
      ownerRatingLabel: 'تقييم المالك',
      commentLabel: 'التجربة ديالك',
      commentPlaceholder: 'كيفاش كان الماتريال، التعامل، واحترام الوقت…',
      submitBtn: 'نشر التقييم',
      saveEditBtn: 'حفظ التعديلات',
      submittingBtn: 'جاري الإرسال…',
      successToast: 'شكراً! التقييم ديالك ولا باين للجميع.',
      updateSuccessToast: 'تم تحديث التقييم ديالك بنجاح.',
      errorMinComment: 'كتب تعليق قصير (5 حروف على الأقل).',
    },
    notifications: {
      bellAria: 'الإشعارات',
      title: 'الإشعارات',
      markAllRead: 'علّم كلشي مقروء',
      emptyTitle: 'ما كاين حتى إشعار',
      emptyBody: 'أي تغيير فحالة الطلبات ديالك غادي يبان هنا.',
    },
    ownerDashboard: {
      title: 'إعلاناتي والطلبات',
      subtitle: 'قبل ولا رفض الطلبات، تبع التسليم وحسّن صور الماتريال ديالك.',
      backToStorefront: 'رجع للسوق',
      totalEarningsLabel: 'مجموع المداخيل بالدرهم',
      activeRequestsLabel: 'الطلبات المستلمة',
      listingsCountLabel: 'الإعلانات ديالي',
      requestsTitle: 'طلبات الكراء على الماتريال ديالي',
      emptyRequestsTitle: 'مازال ما جاك حتى طلب',
      emptyRequestsBody: 'غير يطلب شي واحد الماتريال ديالك، غادي تقدر تأكد ولا ترفض من هنا.',
      acceptBtn: 'قبول',
      declineBtn: 'رفض',
      handoffBtn: 'تأكيد التسليم',
      completeBtn: 'سالا الكراء (Terminée)',
      inspectBtn: 'خاصها مراجعة',
      contactRenterBtn: 'تواصل',
      printContractBtn: 'عقد الكراء (PDF)',
      openChatBtn: 'المحادثة',
      openDisputeBtn: 'فتح نزاع',
      cautionLabel: 'الضمانة',
      cautionUpdatedToast: 'تم تحديث حالة الضمانة.',
      timelineTitle: 'سجل الطلب',
      listingsTitle: 'الماتريال اللي عارض للكراء',
      emptyListingsBody: 'نشر أول ماتريال ديالك باش تبدا تستقبل الطلبات.',
      editListingBtn: 'تعديل',
      pauseBtn: 'توقيف',
      resumeBtn: 'تفعيل',
      pausedBadge: 'متوقف',
      editPhotosBtn: 'تعديل الصور',
      savePhotosBtn: 'حفظ الصور',
    },
    chat: {
      title: 'محادثة الطلب',
      subtitle: 'تواصل مباشرة باش تنظمو وقت ومكان التسليم والإرجاع.',
      emptyTitle: 'بدا المحادثة',
      emptyBody: 'تافقو على مكان اللقاء، التوقيت والملحقات.',
      inputPlaceholder: 'كتب رسالة…',
      sendBtn: 'صيفط',
      blockUserBtn: 'حظر',
      unblockUserBtn: 'فك الحظر',
      blockedBanner: 'راكم حظرتو هاد الحساب. فك الحظر باش تعاود تتواصل.',
      blockedByOtherBanner: 'ما تقدرش تصيفط رسائل لهاد الحساب حالياً.',
      youLabel: 'نتا',
      userBlockedToast: 'تم حظر الحساب.',
      userUnblockedToast: 'تم فك الحظر على الحساب.',
    },
    disputes: {
      modalTitle: 'فتح نزاع',
      subtitle: 'شرح لينا المشكل بوضوح. فريق KriL غادي يراجع الملف.',
      reasonLabel: 'سبب النزاع',
      reasons: [
        'الماتريال مهرس ولا ناقص شي ملحق',
        'تأخير ولا ما حضرش للموعد',
        'اختلاف على إرجاع الضمانة',
        'الماتريال ماشي بحال اللي فالإعلان',
        'مشكل آخر فالكراء',
      ],
      detailsLabel: 'تفاصيل إضافية',
      detailsPlaceholder: 'وصف الوقائع والحالة اللي لقيتيها وشنو كتطلب…',
      submitBtn: 'صيفط النزاع',
      errorDetailsRequired: 'عافاك شرح المشكل (5 حروف على الأقل).',
      successToast: 'تم تسجيل النزاع. الملف تحول للمراجعة.',
      alreadyOpenBadge: 'نزاع مفتوح',
      statusLabels: {
        open: 'مفتوح',
        under_review: 'قيد المراجعة',
        resolved_renter: 'تحل (لصالح المكتري)',
        resolved_owner: 'تحل (لصالح المالك)',
        closed: 'مغلق',
      },
    },
    founder: {
      roleTag: 'القيادة والرؤية الاستراتيجية',
      title: 'Founder Dashboard · لوحة المؤسس',
      subtitle:
        'نظرة شاملة ومباشرة على مداخيل الكراء، حجم الضمانات، الطلب حسب المدن والأصناف، وتنبيهات البزنس.',
      backToStorefront: 'رجع للسوق',
      openAdminBtn: 'عالجها فـ Admin Panel',
      kpis: {
        revenue: 'تقدير مداخيل الكراء',
        revenueSub: (confirmed: number, pending: number) =>
          `${confirmed.toLocaleString('fr-MA')} MAD مأكد · ${pending.toLocaleString('fr-MA')} MAD كتسنا`,
        cautionVolume: 'حجم الضمانات الجارية',
        cautionVolumeSub: (totalAll: number) =>
          `المجموع الكلي: ${totalAll.toLocaleString('fr-MA')} MAD`,
        activeBookings: 'الطلبات النشطة / المنتظرة',
        activeBookingsSub: (pending: number, inspect: number) =>
          `${pending} كتسنا · ${inspect} خاصها مراجعة`,
        availabilityRate: 'نسبة توفر الكاطالوغ',
        availabilityRateSub: (inStock: number, total: number, units: number) =>
          `${inStock}/${total} معدات متوفرة · ${units} وحدة`,
      },
      breakdowns: {
        categoryTitle: 'التوزيع حسب الصنف',
        categorySub: 'الماتريال المتوفر مقابل الطلب المسجل بالدرهم',
        cityTitle: 'الطلب حسب المدن المغربية',
        citySub: 'حجم الطلبات والعرض المحلي فالمدن المغربية النشطة',
        itemsUnit: (n: number) => (n <= 1 ? `${n} منتوج` : `${n} منتوجات`),
        unitsUnit: (n: number) => (n <= 1 ? `${n} وحدة` : `${n} وحدات`),
        bookingsUnit: (n: number) => (n <= 1 ? `${n} طلب` : `${n} طلبات`),
        noData: 'ما كايناش معطيات دابا',
      },
      topGear: {
        title: 'المعدات الأكثر طلبا ومدخولا',
        subtitle: 'ترتيب مباشر حسب مداخيل الكراء والوحدات المكراة.',
        equipmentCol: 'الماتريال',
        cityCol: 'المدينة',
        rentedCol: 'الوحدات المكراة',
        revenueCol: 'المداخيل',
        stockCol: 'الستوك الحالي',
        emptyTitle: 'مازال ما كاين حتى كراء مسجل',
        emptyBody: 'الترتيب غادي يبان غير يدخل أول طلب.',
      },
      alerts: {
        title: 'تنبيهات وأولويات البزنس',
        subtitle: 'مشاكل الستوك والملفات اللي خاصها تدخل سريع من الإدارة.',
        allClearTitle: 'الستوك والعمليات مزيانين',
        allClearBody: 'ما كاين لا نقص حاد فالستوك ولا ملفات معلقة حاليا.',
        outOfStockTitle: (count: number) =>
          count === 1 ? 'ماتريال واحد سالا من الستوك' : `${count} معدات سالاو من الستوك`,
        outOfStockDesc: (names: string) =>
          `الكراء حابس دابا على: ${names}. زيد الستوك باش ما يضيعوش الكليان.`,
        outOfStockAction: 'تزويد الستوك',
        verifyTitle: (count: number) =>
          count === 1 ? 'طلب واحد خاصو المراجعة (À vérifier)' : `${count} طلبات خاصهم مراجعة`,
        verifyDesc:
          'خاص التحقق من حالة الماتريال عند الاسترجاع قبل ما تّرد الضمانة.',
        verifyAction: 'مراجعة الطلبات',
        pendingTitle: (count: number) =>
          count === 1 ? 'طلب واحد كيتسنا التأكيد' : `${count} طلبات كيتسناو التأكيد`,
        pendingDesc:
          'كاينين زبناء كيتسناو تأكيد موعد الاستلام.',
        pendingAction: 'تأكيد الطلبات',
        lowStockTitle: (count: number) =>
          count === 1 ? 'ماتريال واحد فيه وحدة وحدة' : `${count} معدات بقات فيهم وحدة وحدة`,
        lowStockDesc: (names: string) =>
          `ضغط قريب على: ${names}.`,
        lowStockAction: 'شوف الستوك',
      },
      accessDenied: {
        title: 'الدخول مرفوض · خاص بالمؤسس (Founder)',
        body: 'لوحة المؤسس والإحصائيات المالية وتدبير صلاحيات المدراء محجوزة حصريا للحساب اللي عندو role: "founder".',
        uidLabel: 'الوثيقة فـ Firestore للحساب الحالي:',
        signInBtn: 'سجل الدخول كـ Founder',
        previewFounderBtn: 'جرب وضع Founder محليا',
        backBtn: 'رجع للسوق',
      },
      adminMgmt: {
        heading: 'تدبير المدراء والصلاحيات',
        subheading:
          'شوف الحسابات المسجلة، قلب بالإيميل ولا بالـ UID، وعطي أو حيد صلاحية Admin فالحين.',
        adminsCountLabel: 'المدراء الحاليين',
        membersCountLabel: 'الأعضاء المسجلين',
        searchPlaceholder: 'فلتر بالاسم، الإيميل، المدينة ولا UID…',
        lookupPlaceholder: 'بحث مباشر فـ Firestore (إيميل كامل ولا UID)…',
        lookupBtn: 'بحث',
        lookupNotFound: 'ما لقينا حتى حساب بهاد المعلومات.',
        roleFounder: 'Founder',
        roleAdmin: 'Admin',
        roleUser: 'عضو',
        promoteBtn: 'رقّي لـ Admin',
        demoteBtn: 'رجع لعضو',
        confirmBtn: 'تأكيد',
        cancelBtn: 'إلغاء',
        selfProtected: 'حساب المؤسس محمي (نتا)',
        founderProtected: 'صلاحية المؤسس محمية',
        promoteSuccess: (name: string) => `${name} ولا عندو صلاحيات Admin دابا.`,
        demoteSuccess: (name: string) => `${name} رجع لعضو عادي.`,
        actionError:
          'ما قدرناش نبدلو هاد الصلاحية. تأكد من قواعد Firestore وصلاحيات Founder.',
        emptyUsers: 'ما كاين حتى حساب مطابق لهاد البحث.',
      },
    },
    errorBoundary: {
      title: 'وقع مشكل بسيط فالعرض',
      body: 'الصفحة وقع فيها خطأ غير متوقع. تقدر تعاود تحملها بلا ما يضيعو المعطيات.',
      retryBtn: 'عاود حل الصفحة',
    },
    footer: {
      tagline: 'KriL — لي عندك ينفع غيرك منصة كراء المعدات بين الناس فالمغرب.',
      cities: 'الدار البيضاء · الرباط · طنجة · تطوان · مراكش · أكادير',
      citiesMore: (count: number) => `+${count} مدن مغربية أخرى`,
      navigationTitle: 'روابط سريعة',
      categoriesTitle: 'الأصناف الخمسة',
      citiesTitle: 'المدن النشطة',
      legalTitle: 'معلومات قانونية',
      cgu: 'شروط الاستعمال (CGU)',
      privacy: 'الخصوصية (قانون 09-08)',
      legal: 'إشعارات قانونية',
      contact: 'تواصل معانا',
      supportTitle: 'الدعم فالمغرب',
      supportEmail: 'support@kril.ma',
      supportHours: 'الاثنين – السبت · 09:00 – 19:00',
      copyright: '© 2026 KriL المغرب · الأداء والضمانة بالدرهم (MAD / DH)',
    },
    legalPages: {
      backBtn: 'رجع للسوق',
      cgu: {
        title: 'الشروط العامة للاستعمال (CGU)',
        updated: 'آخر تحديث: دجنبر 2026',
        sections: [
          {
            heading: '1. دور منصة KriL',
            body: 'KriL (« لي عندك ينفع غيرك ») منصة مغربية كتربط بين ملاك المعدات والناس اللي محتاجين يكريوهم بالدرهم المغربي (MAD).',
          },
          {
            heading: '2. الكراء والضمانة (Caution)',
            body: 'كل إعلان كيحدد ثمن اليوم والضمانة بالدرهم. الضمانة كتضمن يرجع الماتريال سليم وكتّرجع كاملة 100% فالمعاينة عند الإرجاع.',
          },
          {
            heading: '3. التزامات الطرفين',
            body: 'المالك كيلتازم يعطي ماتريال خدام مزيان، والمكتري كيلتازم يحافظ عليه ويرجعو فالوقت المتفق عليه.',
          },
        ],
      },
      privacy: {
        title: 'سياسة الخصوصية (القانون المغربي 09-08 و CNDP)',
        updated: 'مطابقة لقانون حماية المعطيات 09-08',
        sections: [
          {
            heading: '1. حماية المعطيات الشخصية (القانون 09-08)',
            body: 'طبقا للقانون المغربي رقم 09-08 المتعلق بحماية الأشخاص الذاتيين تجاه معالجة المعطيات ذات الطابع الشخصي، المعطيات ديالك كتستعمل غير لتسيير الحسابات والطلبات وتأمين الثقة بين الأعضاء.',
          },
          {
            heading: '2. حقوقك مع اللجنة الوطنية (CNDP)',
            body: 'تحت مراقبة اللجنة الوطنية لمراقبة حماية المعطيات ذات الطابع الشخصي (CNDP)، عندك الحق الكامل باش تطلب تشوف، تصحح ولا تحيد المعطيات ديالك عبر الإيميل support@kril.ma.',
          },
          {
            heading: '3. سرية رقم WhatsApp ووثائق لاكارط (CIN)',
            body: 'رقم التليفون ديالك عمرو ما كيتنشر للعموم فالكاطالوغ. وصور لاكارط (CIN) محمية فمساحة خاصة كيشوفوها غير مسؤولي KriL بوحدهم.',
          },
        ],
      },
      legal: {
        title: 'الإشعارات القانونية',
        updated: 'KriL المغرب · 2026',
        sections: [
          {
            heading: 'الناشر',
            body: 'منصة KriL المغرب للكراء بين الناس (Li 3andek ynf3 ghirek) — الدار البيضاء، المملكة المغربية.',
          },
          {
            heading: 'التواصل الرسمي',
            body: 'الإيميل: support@kril.ma · الهاتف: +212 5 39 00 42 10 (الاثنين – السبت، 09:00 – 19:00).',
          },
          {
            heading: 'الحماية والأمان',
            body: 'كاع العمليات مؤمنة بتشفير HTTPS وصلاحيات صارمة للمعطيات.',
          },
        ],
      },
      contact: {
        title: 'تواصل مع فريق KriL المغرب',
        subtitle: 'عندك شي سؤال على الضمانة، توثيق لاكارط ولا شي مدينة؟ صيفط لينا رسالة.',
        nameLabel: 'الاسم الكامل',
        emailLabel: 'البريد الإلكتروني',
        subjectLabel: 'موضوع الرسالة',
        subjectPlaceholder: 'مثال: سؤال على الضمانة ولا توثيق لاكارط',
        messageLabel: 'الرسالة ديالك',
        submitBtn: 'صيفط الرسالة',
        submittingBtn: 'جاري الإرسال…',
        sentMessage: 'شكراً! الرسالة ديالك تسجلات ووصلات لفريق support@kril.ma.',
        errorMessage: 'ما قدرناش نصيفطو الرسالة دابا. عاود جرب ولا كتب لـ support@kril.ma.',
      },
    },
    assistant: {
      launcherLabel: 'مساعد KriL',
      title: 'مساعد KriL',
      subtitle: 'مستشار الكراء · الحساب بالدرهم',
      modeGemini: 'ذكاء Gemini',
      modeFallback: 'بحث فالكاطالوغ',
      quotaRemaining: (remaining: number, limit: number) =>
        `${remaining}/${limit} اليوم`,
      quotaReached:
        'وصلتي للحد اليومي ديال الأسئلة اليوم. تقدر تكمل تقلب مباشرة فالكاطالوغ أو ترجع غداً.',
      newChatBtn: 'محادثة جديدة',
      closeAria: 'سد مساعد KriL',
      welcomeTitle: 'لقى الماتريال المناسب بأحسن ثمن',
      welcomeBody:
        'سولني على الماتريال، المدينة فالمغرب أو عدد الأيام: غادي نقلب ليك فالمعدات المتوفرة ونحسب ليك الكراء بالتخفيض (-10% / -20%) والضمانة بالدرهم.',
      quickPrompts: [
        'كاميرا فـ الدار البيضاء لـ 7 أيام',
        'شنيور أو بريكولاج بأقل من 200 درهم',
        'كيفاش كتخدم الضمانة والأداء؟',
      ],
      inputPlaceholder: 'مثال: خيمة للتخييم فـ مراكش لـ 3 أيام…',
      sendAria: 'صيفط السؤال',
      stopLabel: 'حبّس',
      thinkingLabel: 'كيقلب وكيكتب الجواب…',
      viewListingBtn: 'شوف الإعلان',
      addToRequestBtn: 'زيد للطلب',
      quoteSummary: (
        days: number,
        rentalMad: number,
        cautionMad: number,
        discountPercent: number
      ) =>
        `${days} يوم: ${rentalMad} درهم${discountPercent > 0 ? ` (-${discountPercent}%)` : ''} + ${cautionMad} درهم ضمانة`,
      feedbackHelpful: 'مفيد',
      feedbackNotHelpful: 'ناقص',
      feedbackThanks: 'شكراً على التقييم ديالك!',
      rateLimitError: 'صيفطتي بزاف د الأسئلة فدقيقة وحدة. تسنا شوية وعود جرب.',
      genericError: 'ما قدرناش نتواصلو مع مساعد KriL دابا.',
    },
    pwa: {
      installBtn: 'تثبيت تطبيق KriL',
      installIosBtn: 'التثبيت على iPhone',
      iosModalTitle: 'تثبيت KriL على iOS',
      iosStep1: 'كليكي على زر المشاركة (Partager) فأسفل متصفح Safari.',
      iosStep2: 'هبط لتحت واختار « إضافة إلى الشاشة الرئيسية ».',
      iosStep3: 'أكد بـ « إضافة » باش تفتح KriL بحال تطبيق عادي.',
      iosCloseBtn: 'إغلاق',
      offlineNotice: 'أنت غير متصل — كنعرضو البيانات المحفوظة مؤقتاً.',
      updateReadyLabel: 'نسخة جديدة من KriL واجدة',
      updateActionBtn: 'تحديث',
    },
    accessibility: {
      skipToContent: 'انتقل إلى المحتوى الرئيسي',
    },
  },
};
