import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AlertCircle, ArrowLeft, ArrowRight, Check, X } from 'lucide-react';
import { CATEGORIES } from '../data/mockData';
import { CATEGORY_LABELS, COPY } from '../i18n/translations';
import {
  translateConditionToDarija,
  type CreateEquipmentInput,
} from '../lib/krilService';
import { MAX_LISTING_PHOTOS, photoStore } from '../lib/photoStore';
import type { CategoryId, EquipmentItem, Language } from '../types';
import { MultiPhotoUploader } from './MultiPhotoUploader';

interface ListEquipmentModalProps {
  isOpen: boolean;
  language: Language;
  cities: string[];
  defaultCity?: string;
  ownerUid?: string;
  editingItem?: EquipmentItem | null;
  onClose: () => void;
  onCreateListing: (input: CreateEquipmentInput) => Promise<void>;
  onSaveEdit?: (
    equipmentId: string,
    input: CreateEquipmentInput
  ) => Promise<void>;
}

const CONDITIONS = ['Comme neuf', 'Excellent état', 'Bon état'] as const;

export function ListEquipmentModal({
  isOpen,
  language,
  cities,
  defaultCity,
  ownerUid,
  editingItem,
  onClose,
  onCreateListing,
  onSaveEdit,
}: ListEquipmentModalProps) {
  const t = COPY[language];
  const isEditing = Boolean(editingItem);

  const [step, setStep] = useState<0 | 1 | 2>(0);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<CategoryId>('Photography equipment');
  const [selectedCity, setSelectedCity] = useState(
    defaultCity && cities.includes(defaultCity) ? defaultCity : (cities[0] ?? 'Casablanca')
  );
  const [useNewCity, setUseNewCity] = useState(false);
  const [newCity, setNewCity] = useState('');
  const [dailyPriceMad, setDailyPriceMad] = useState('150');
  const [cautionMad, setCautionMad] = useState('1500');
  const [availableUnits, setAvailableUnits] = useState('1');
  const [condition, setCondition] = useState<string>('Excellent état');
  const [description, setDescription] = useState('');
  const [specsText, setSpecsText] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [photoUrls, setPhotoUrls] = useState<string[]>([]);
  const [coverThumb, setCoverThumb] = useState<string | undefined>(undefined);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg(null);
    setStep(0);

    if (editingItem) {
      setTitle(editingItem.title);
      setCategory(editingItem.category);
      if (cities.includes(editingItem.city)) {
        setSelectedCity(editingItem.city);
        setUseNewCity(false);
        setNewCity('');
      } else {
        setUseNewCity(true);
        setNewCity(editingItem.city);
      }
      setDailyPriceMad(String(editingItem.dailyPriceMad));
      setCautionMad(String(editingItem.cautionMad));
      setAvailableUnits(String(Math.max(1, editingItem.availableUnits)));
      setCondition(editingItem.condition || 'Excellent état');
      setDescription(editingItem.description || '');
      setSpecsText((editingItem.specs ?? []).join('\n'));
      setImageUrl('');
      setCoverThumb(editingItem.coverThumb ?? editingItem.imageUrl);

      const fallbackPhotos =
        editingItem.imageUrls && editingItem.imageUrls.length > 0
          ? editingItem.imageUrls
          : editingItem.imageUrl
            ? [editingItem.imageUrl]
            : [];
      setPhotoUrls(fallbackPhotos.slice(0, MAX_LISTING_PHOTOS));

      let cancelled = false;
      void photoStore
        .loadListingPhotos(editingItem.id)
        .then((records) => {
          if (cancelled || records.length === 0) return;
          const loadedUrls = records
            .map((r) => r.dataUrl)
            .filter(Boolean)
            .slice(0, MAX_LISTING_PHOTOS);
          if (loadedUrls.length > 0) {
            setPhotoUrls(loadedUrls);
          }
        })
        .catch(() => {
          // keep fallback photos
        });

      return () => {
        cancelled = true;
      };
    } else {
      setTitle('');
      setCategory('Photography equipment');
      setUseNewCity(false);
      setNewCity('');
      if (defaultCity && cities.includes(defaultCity)) {
        setSelectedCity(defaultCity);
      } else if (cities.length > 0) {
        setSelectedCity(cities[0]);
      }
      setDailyPriceMad('150');
      setCautionMad('1500');
      setAvailableUnits('1');
      setCondition('Excellent état');
      setDescription('');
      setSpecsText('');
      setImageUrl('');
      setPhotoUrls([]);
      setCoverThumb(undefined);
    }
  }, [isOpen, editingItem, defaultCity, cities]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, submitting, onClose]);

  const validateStep = (targetStep: 0 | 1 | 2): string | null => {
    if (targetStep === 0) {
      if (title.trim().length < 4) return t.listing.errors.titleRequired;
      const chosenCity = (useNewCity ? newCity : selectedCity).trim();
      if (chosenCity.length < 2) return t.listing.errors.cityRequired;
      return null;
    }
    if (targetStep === 1) {
      const price = Number(dailyPriceMad);
      const caution = Number(cautionMad);
      const units = Number(availableUnits);
      if (!Number.isFinite(price) || price < 10) return t.listing.errors.priceInvalid;
      if (!Number.isFinite(caution) || caution < 0) return t.listing.errors.cautionInvalid;
      if (!Number.isInteger(units) || units < 1) return t.listing.errors.unitsInvalid;
      return null;
    }
    const trimmedDesc = description.trim();
    const trimmedImage = imageUrl.trim();
    if (trimmedDesc.length < 10) return t.listing.errors.descriptionRequired;
    if (trimmedImage && !/^(https?:\/\/|\/)/i.test(trimmedImage)) {
      return t.listing.errors.imageUrlInvalid;
    }
    return null;
  };

  const handleNextStep = () => {
    setErrorMsg(null);
    const err = validateStep(step);
    if (err) {
      setErrorMsg(err);
      return;
    }
    setStep((prev) => (prev < 2 ? ((prev + 1) as 0 | 1 | 2) : prev));
  };

  const handleSelectStepTab = (nextStep: 0 | 1 | 2) => {
    setErrorMsg(null);
    if (isEditing || nextStep <= step) {
      setStep(nextStep);
      return;
    }
    // Validate intermediate steps before jumping forward in create mode
    for (let s = 0; s < nextStep; s++) {
      const err = validateStep(s as 0 | 1 | 2);
      if (err) {
        setStep(s as 0 | 1 | 2);
        setErrorMsg(err);
        return;
      }
    }
    setStep(nextStep);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (step < 2) {
      handleNextStep();
      return;
    }
    setErrorMsg(null);

    for (const s of [0, 1, 2] as const) {
      const err = validateStep(s);
      if (err) {
        setStep(s);
        setErrorMsg(err);
        return;
      }
    }

    const trimmedTitle = title.trim();
    const chosenCity = (useNewCity ? newCity : selectedCity).trim();
    const price = Number(dailyPriceMad);
    const caution = Number(cautionMad);
    const units = Number(availableUnits);
    const trimmedDesc = description.trim();
    const trimmedImage = imageUrl.trim();

    const combinedGallery = Array.from(
      new Set([...photoUrls, ...(trimmedImage ? [trimmedImage] : [])])
    ).slice(0, MAX_LISTING_PHOTOS);

    const specs = specsText
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line.length > 0);

    const payload: CreateEquipmentInput = {
      title: trimmedTitle,
      category,
      city: chosenCity,
      dailyPriceMad: Math.round(price),
      cautionMad: Math.round(caution),
      availableUnits: Math.round(units),
      condition,
      description: trimmedDesc,
      specs,
      imageUrl: combinedGallery[0] || undefined,
      imageUrls: combinedGallery.length > 0 ? combinedGallery : undefined,
      coverThumb: coverThumb || combinedGallery[0] || undefined,
    };

    setSubmitting(true);
    try {
      if (isEditing && editingItem && onSaveEdit) {
        await onSaveEdit(editingItem.id, payload);
      } else {
        await onCreateListing(payload);
      }
      onClose();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : t.auth.errors.genericAuth
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="list-gear-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#071520]/65 dark:bg-[#071520]/80 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-labelledby="list-gear-title"
          onClick={() => {
            if (!submitting) onClose();
          }}
        >
          <motion.div
            key="list-gear-card"
            initial={{ opacity: 0, y: 14, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 360, damping: 32 }}
            className="w-full max-w-xl bg-white/95 dark:bg-[#0b1f2e]/95 backdrop-blur-xl border border-[#102c40]/15 dark:border-white/16 rounded-[24px] kril-shadow-3 overflow-hidden max-h-[92vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="px-6 py-4 bg-[#102c40] dark:bg-[#071520] text-[#f7fafc] flex items-start justify-between gap-4 border-b border-white/12 shrink-0">
              <div>
                <h2
                  id="list-gear-title"
                  className="font-display text-lg font-bold text-[#f7fafc]"
                >
                  {isEditing ? t.listing.editModalTitle : t.listing.modalTitle}
                </h2>
                <p className="text-xs text-[#f7fafc]/75 mt-0.5">
                  {isEditing ? t.listing.editModalSubtitle : t.listing.modalSubtitle}
                </p>
              </div>
              <button
                type="button"
                disabled={submitting}
                onClick={onClose}
                aria-label={t.modal.close}
                className="w-9 h-9 inline-flex items-center justify-center rounded-[14px] text-[#f7fafc]/80 hover:text-[#102c40] hover:bg-[#dbff00] transition-colors cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* 3-Step Wizard Indicator */}
            <div className="px-6 py-3 bg-[#f7fafc] dark:bg-[#071520]/80 border-b border-[#102c40]/10 dark:border-white/10 grid grid-cols-3 gap-2 shrink-0">
              {t.listing.wizardSteps.map((stepLabel, idx) => {
                const sIdx = idx as 0 | 1 | 2;
                const active = step === sIdx;
                const completed = step > sIdx;
                return (
                  <button
                    key={stepLabel}
                    type="button"
                    onClick={() => handleSelectStepTab(sIdx)}
                    className={`px-2.5 py-2 rounded-[10px] text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#102c40] text-[#dbff00] dark:bg-[#dbff00] dark:text-[#071520]'
                        : completed
                          ? 'bg-[#14907f]/15 text-[#14907f] dark:text-[#a3f5e6]'
                          : 'bg-white/75 dark:bg-white/5 text-[#102c40]/65 dark:text-[#f7fafc]/65'
                    }`}
                  >
                    <span className="font-mono text-[10px] w-4 h-4 rounded-full border border-current inline-flex items-center justify-center shrink-0">
                      {completed ? <Check className="w-2.5 h-2.5" /> : idx + 1}
                    </span>
                    <span className="truncate">{stepLabel}</span>
                  </button>
                );
              })}
            </div>

            <form
              onSubmit={handleSubmit}
              noValidate
              className="p-6 overflow-y-auto space-y-4"
            >
              {errorMsg && (
                <div
                  role="alert"
                  className="flex items-start gap-2 text-xs text-rose-800 dark:text-rose-200 bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-500/40 rounded-[14px] px-3.5 py-2.5"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {/* STEP 0: Info & City */}
              {step === 0 && (
                <div className="space-y-4">
                  <div>
                    <label
                      htmlFor="listing-title"
                      className="block text-xs font-bold text-[#102c40] dark:text-[#f7fafc] mb-1.5"
                    >
                      {t.listing.titleLabel}
                    </label>
                    <input
                      id="listing-title"
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder={t.listing.titlePlaceholder}
                      className="w-full px-3.5 py-2.5 min-h-[44px] text-sm rounded-[14px] border border-[#102c40]/15 dark:border-white/15 bg-[#f7fafc] dark:bg-[#071520] text-[#102c40] dark:text-[#f7fafc] focus:outline-none focus:border-[#102c40] dark:focus:border-[#dbff00] focus:ring-2 focus:ring-[#dbff00]"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label
                        htmlFor="listing-category"
                        className="block text-xs font-bold text-[#102c40] dark:text-[#f7fafc] mb-1.5"
                      >
                        {t.listing.categoryLabel}
                      </label>
                      <select
                        id="listing-category"
                        value={category}
                        onChange={(e) => setCategory(e.target.value as CategoryId)}
                        className="w-full px-3.5 py-2.5 min-h-[44px] text-sm rounded-[14px] border border-[#102c40]/15 dark:border-white/15 bg-[#f7fafc] dark:bg-[#071520] text-[#102c40] dark:text-[#f7fafc] focus:outline-none focus:border-[#102c40] dark:focus:border-[#dbff00] focus:ring-2 focus:ring-[#dbff00]"
                      >
                        {CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {CATEGORY_LABELS[cat][language]}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <label
                          htmlFor="listing-city"
                          className="text-xs font-bold text-[#102c40] dark:text-[#f7fafc]"
                        >
                          {t.listing.cityLabel}
                        </label>
                        <button
                          type="button"
                          onClick={() => setUseNewCity((prev) => !prev)}
                          className="text-[11px] font-bold text-[#14907f] dark:text-[#dbff00] hover:underline cursor-pointer"
                        >
                          {useNewCity
                            ? t.listing.useExistingCityBtn
                            : t.listing.addNewCityBtn}
                        </button>
                      </div>
                      {useNewCity ? (
                        <input
                          id="listing-city"
                          type="text"
                          value={newCity}
                          onChange={(e) => setNewCity(e.target.value)}
                          placeholder={t.listing.newCityPlaceholder}
                          className="w-full px-3.5 py-2.5 min-h-[44px] text-sm rounded-[14px] border border-[#102c40]/15 dark:border-white/15 bg-[#f7fafc] dark:bg-[#071520] text-[#102c40] dark:text-[#f7fafc] focus:outline-none focus:border-[#102c40] dark:focus:border-[#dbff00] focus:ring-2 focus:ring-[#dbff00]"
                        />
                      ) : (
                        <select
                          id="listing-city"
                          value={selectedCity}
                          onChange={(e) => setSelectedCity(e.target.value)}
                          className="w-full px-3.5 py-2.5 min-h-[44px] text-sm rounded-[14px] border border-[#102c40]/15 dark:border-white/15 bg-[#f7fafc] dark:bg-[#071520] text-[#102c40] dark:text-[#f7fafc] focus:outline-none focus:border-[#102c40] dark:focus:border-[#dbff00] focus:ring-2 focus:ring-[#dbff00]"
                        >
                          {cities.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                      )}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="listing-condition"
                      className="block text-xs font-bold text-[#102c40] dark:text-[#f7fafc] mb-1.5"
                    >
                      {t.listing.conditionLabel}
                    </label>
                    <select
                      id="listing-condition"
                      value={condition}
                      onChange={(e) => setCondition(e.target.value)}
                      className="w-full px-3.5 py-2.5 min-h-[44px] text-sm rounded-[14px] border border-[#102c40]/15 dark:border-white/15 bg-[#f7fafc] dark:bg-[#071520] text-[#102c40] dark:text-[#f7fafc] focus:outline-none focus:border-[#102c40] dark:focus:border-[#dbff00] focus:ring-2 focus:ring-[#dbff00]"
                    >
                      {CONDITIONS.map((cond) => (
                        <option key={cond} value={cond}>
                          {language === 'darija'
                            ? translateConditionToDarija(cond)
                            : cond}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              {/* STEP 1: Pricing & Stock */}
              {step === 1 && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                    <div>
                      <label
                        htmlFor="listing-price"
                        className="block text-xs font-bold text-[#102c40] dark:text-[#f7fafc] mb-1.5"
                      >
                        {t.listing.dailyPriceLabel}
                      </label>
                      <input
                        id="listing-price"
                        type="number"
                        min={10}
                        value={dailyPriceMad}
                        onChange={(e) => setDailyPriceMad(e.target.value)}
                        className="w-full px-3.5 py-2.5 min-h-[44px] text-sm font-mono tabular-nums rounded-[14px] border border-[#102c40]/15 dark:border-white/15 bg-[#f7fafc] dark:bg-[#071520] text-[#102c40] dark:text-[#f7fafc] focus:outline-none focus:border-[#102c40] dark:focus:border-[#dbff00] focus:ring-2 focus:ring-[#dbff00]"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="listing-caution"
                        className="block text-xs font-bold text-[#102c40] dark:text-[#f7fafc] mb-1.5"
                      >
                        {t.listing.cautionLabel}
                      </label>
                      <input
                        id="listing-caution"
                        type="number"
                        min={0}
                        value={cautionMad}
                        onChange={(e) => setCautionMad(e.target.value)}
                        className="w-full px-3.5 py-2.5 min-h-[44px] text-sm font-mono tabular-nums rounded-[14px] border border-[#102c40]/15 dark:border-white/15 bg-[#f7fafc] dark:bg-[#071520] text-[#102c40] dark:text-[#f7fafc] focus:outline-none focus:border-[#102c40] dark:focus:border-[#dbff00] focus:ring-2 focus:ring-[#dbff00]"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="listing-units"
                        className="block text-xs font-bold text-[#102c40] dark:text-[#f7fafc] mb-1.5"
                      >
                        {t.listing.unitsLabel}
                      </label>
                      <input
                        id="listing-units"
                        type="number"
                        min={1}
                        value={availableUnits}
                        onChange={(e) => setAvailableUnits(e.target.value)}
                        className="w-full px-3.5 py-2.5 min-h-[44px] text-sm font-mono tabular-nums rounded-[14px] border border-[#102c40]/15 dark:border-white/15 bg-[#f7fafc] dark:bg-[#071520] text-[#102c40] dark:text-[#f7fafc] focus:outline-none focus:border-[#102c40] dark:focus:border-[#dbff00] focus:ring-2 focus:ring-[#dbff00]"
                      />
                    </div>
                  </div>

                  <div className="p-3.5 rounded-[14px] bg-[#dbff00]/20 dark:bg-[#dbff00]/10 border border-[#102c40]/12 dark:border-[#dbff00]/30 text-xs text-[#102c40] dark:text-[#f7fafc]">
                    {t.catalog.discountTierBadge}
                  </div>
                </div>
              )}

              {/* STEP 2: Photos & Details */}
              {step === 2 && (
                <div className="space-y-4">
                  <MultiPhotoUploader
                    language={language}
                    photos={photoUrls}
                    storagePathPrefix={`equipment/${ownerUid || 'member'}`}
                    maxPhotos={MAX_LISTING_PHOTOS}
                    onChange={setPhotoUrls}
                    onCoverThumbChange={setCoverThumb}
                  />

                  <div>
                    <label
                      htmlFor="listing-image"
                      className="block text-xs font-bold text-[#102c40] dark:text-[#f7fafc] mb-1.5"
                    >
                      {t.listing.imageUrlLabel}
                    </label>
                    <input
                      id="listing-image"
                      type="url"
                      dir="ltr"
                      value={imageUrl}
                      onChange={(e) => setImageUrl(e.target.value)}
                      placeholder={t.listing.imageUrlPlaceholder}
                      className="w-full px-3.5 py-2.5 min-h-[44px] text-sm rounded-[14px] border border-[#102c40]/15 dark:border-white/15 bg-[#f7fafc] dark:bg-[#071520] text-[#102c40] dark:text-[#f7fafc] focus:outline-none focus:border-[#102c40] dark:focus:border-[#dbff00] focus:ring-2 focus:ring-[#dbff00]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="listing-description"
                      className="block text-xs font-bold text-[#102c40] dark:text-[#f7fafc] mb-1.5"
                    >
                      {t.listing.descriptionLabel}
                    </label>
                    <textarea
                      id="listing-description"
                      rows={3}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder={t.listing.descriptionPlaceholder}
                      className="w-full px-3.5 py-2.5 text-sm rounded-[14px] border border-[#102c40]/15 dark:border-white/15 bg-[#f7fafc] dark:bg-[#071520] text-[#102c40] dark:text-[#f7fafc] focus:outline-none focus:border-[#102c40] dark:focus:border-[#dbff00] focus:ring-2 focus:ring-[#dbff00]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="listing-specs"
                      className="block text-xs font-bold text-[#102c40] dark:text-[#f7fafc] mb-1.5"
                    >
                      {t.listing.specsLabel}
                    </label>
                    <textarea
                      id="listing-specs"
                      rows={2}
                      value={specsText}
                      onChange={(e) => setSpecsText(e.target.value)}
                      placeholder={t.listing.specsPlaceholder}
                      className="w-full px-3.5 py-2 text-xs font-mono rounded-[14px] border border-[#102c40]/15 dark:border-white/15 bg-[#f7fafc] dark:bg-[#071520] text-[#102c40] dark:text-[#f7fafc] focus:outline-none focus:border-[#102c40] dark:focus:border-[#dbff00] focus:ring-2 focus:ring-[#dbff00]"
                    />
                  </div>
                </div>
              )}

              {/* Wizard Footer Actions */}
              <div className="pt-2 flex items-center justify-between gap-3">
                {step > 0 ? (
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => {
                      setErrorMsg(null);
                      setStep((prev) => (prev > 0 ? ((prev - 1) as 0 | 1 | 2) : prev));
                    }}
                    className="kril-btn inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[44px] text-xs font-bold text-[#102c40] dark:text-[#f7fafc] bg-[#f7fafc] dark:bg-[#071520] border border-[#102c40]/15 dark:border-white/15 rounded-[14px] cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4 rtl:rotate-180" aria-hidden="true" />
                    <span>{t.listing.prevStepBtn}</span>
                  </button>
                ) : (
                  <span />
                )}

                {step < 2 ? (
                  <button
                    type="button"
                    onClick={handleNextStep}
                    className="kril-btn-primary inline-flex items-center gap-1.5 px-6 py-2.5 min-h-[44px] text-sm cursor-pointer ms-auto"
                  >
                    <span>{t.listing.nextStepBtn}</span>
                    <ArrowRight className="w-4 h-4 rtl:rotate-180" aria-hidden="true" />
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={submitting}
                    className="kril-btn-primary px-6 py-3 min-h-[46px] text-sm cursor-pointer disabled:opacity-60 ms-auto"
                  >
                    {submitting
                      ? t.listing.submittingBtn
                      : isEditing
                        ? t.listing.saveEditBtn
                        : t.listing.submitBtn}
                  </button>
                )}
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
