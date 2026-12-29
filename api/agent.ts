import { isDateRangeAvailable } from '../src/lib/availability';
import { calculateBookingPricing, clampRentalDays } from '../src/lib/pricing';
import { matchesEquipmentSearch, normalizeSearchText } from '../src/lib/search';
import { searchKnowledgeBase } from '../src/data/knowledgeBase';
import type { Booking, EquipmentItem, Language } from '../src/types';
import {
  buildSystemInstruction,
  classifyPromptIntent,
  detectMessageLanguage,
  resolveAgentScope,
  type AgentPageContext,
  type AgentScope,
  type DetectedLanguage,
} from './agent/prompt';
import type { ResolvedApiEnv } from './env';

export interface AgentChatMessage {
  role: 'user' | 'assistant';
  text: string;
}

export interface AgentCatalogItem {
  id: string;
  title: string;
  titleDarija: string;
  category: string;
  city: string;
  dailyPriceMad: number;
  cautionMad: number;
  availableUnits: number;
  condition?: string;
  conditionDarija?: string;
  ownerName?: string;
  averageRating?: number;
  reviewCount?: number;
  isPaused?: boolean;
  description?: string;
  specs?: string[];
}

export interface AgentMyBooking {
  id: string;
  referenceCode?: string;
  status: string;
  startDate: string;
  endDate?: string;
  rentalDays: number;
  titles: string[];
  rentalSubtotalMad: number;
  totalCautionMad: number;
}

export type AgentAction =
  | { kind: 'add_to_cart'; equipmentId: string; title: string; quantity: number; rentalDays: number; startDate?: string }
  | { kind: 'navigate'; view: string; label: string }
  | { kind: 'handoff'; label: string };

export interface AgentBookingWindow {
  id?: string;
  startDate: string;
  endDate?: string;
  rentalDays: number;
  status: string;
  items: Array<{ equipmentId: string; quantity: number }>;
}

export interface AgentChatPayload {
  messages: AgentChatMessage[];
  language: Language;
  agentScope?: AgentScope;
  selectedCity?: string;
  catalog: AgentCatalogItem[];
  bookings: AgentBookingWindow[];
  /** Only the signed-in user's own bookings (no phone, no address). */
  myBookings?: AgentMyBooking[];
  signedIn?: boolean;
  pageContext?: AgentPageContext;
}

export type AgentSseEvent =
  | {
      type: 'meta';
      mode: 'gemini' | 'search_fallback';
      model: string;
      fallbackUsed?: boolean;
      fallbackReason?: 'offline' | 'quota';
    }
  | {
      type: 'tool';
      tool: string;
      items?: AgentCatalogItem[];
      quote?: {
        equipmentId: string;
        rentalDays: number;
        quantity: number;
        discountPercent: number;
        rentalSubtotalMad: number;
        totalCautionMad: number;
        grandTotalWithCautionMad: number;
      };
      availability?: {
        equipmentId: string;
        startDate: string;
        rentalDays: number;
        available: boolean;
      };
    }
  | { type: 'action'; action: AgentAction }
  | { type: 'delta'; text: string }
  | { type: 'done' }
  | { type: 'error'; message: string };

interface GeminiPart {
  text?: string;
  thoughtSignature?: string;
  functionCall?: {
    id?: string;
    name: string;
    args?: Record<string, unknown>;
  };
  functionResponse?: {
    id?: string;
    name: string;
    response: Record<string, unknown>;
  };
}

interface GeminiContent {
  role: 'user' | 'model';
  parts: GeminiPart[];
}

export function validateAgentChatPayload(raw: unknown):
  | { ok: true; value: AgentChatPayload }
  | { ok: false; error: string } {
  if (!raw || typeof raw !== 'object') {
    return { ok: false, error: 'INVALID_BODY' };
  }
  const obj = raw as Record<string, unknown>;
  if (!Array.isArray(obj.messages) || obj.messages.length === 0) {
    return { ok: false, error: 'MESSAGES_REQUIRED' };
  }

  const cleanMessages: AgentChatMessage[] = [];
  for (const entry of obj.messages.slice(-12)) {
    if (!entry || typeof entry !== 'object') continue;
    const item = entry as Record<string, unknown>;
    const role = item.role === 'assistant' ? 'assistant' : 'user';
    const text = typeof item.text === 'string' ? item.text.trim().slice(0, 1200) : '';
    if (text.length > 0) {
      cleanMessages.push({ role, text });
    }
  }

  if (
    cleanMessages.length === 0 ||
    cleanMessages[cleanMessages.length - 1].role !== 'user'
  ) {
    return { ok: false, error: 'LAST_MESSAGE_MUST_BE_USER' };
  }

  const language: Language =
    obj.language === 'darija' ? 'darija' : obj.language === 'en' ? 'en' : 'fr';
  let pageContext: AgentPageContext | undefined;
  if (obj.pageContext && typeof obj.pageContext === 'object') {
    const pc = obj.pageContext as Record<string, unknown>;
    const str = (v: unknown, n: number) =>
      typeof v === 'string' && v.trim() ? v.trim().slice(0, n) : undefined;
    pageContext = {
      view: str(pc.view, 40),
      openItemId: str(pc.openItemId, 128),
      openItemTitle: str(pc.openItemTitle, 160),
      cartTitles: Array.isArray(pc.cartTitles)
        ? pc.cartTitles
            .filter((x): x is string => typeof x === 'string')
            .slice(0, 8)
            .map((x) => x.slice(0, 120))
        : undefined,
    };
  }
  const selectedCity =
    typeof obj.selectedCity === 'string' ? obj.selectedCity.trim().slice(0, 64) : undefined;

  const catalog: AgentCatalogItem[] = [];
  if (Array.isArray(obj.catalog)) {
    for (const rawItem of obj.catalog.slice(0, 120)) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const it = rawItem as Record<string, unknown>;
      const id = typeof it.id === 'string' ? it.id.trim().slice(0, 128) : '';
      const title = typeof it.title === 'string' ? it.title.trim().slice(0, 160) : '';
      if (!id || !title) continue;
      catalog.push({
        id,
        title,
        titleDarija:
          typeof it.titleDarija === 'string' ? it.titleDarija.trim().slice(0, 160) : title,
        category:
          typeof it.category === 'string' ? it.category.trim().slice(0, 64) : 'Electronics',
        city: typeof it.city === 'string' ? it.city.trim().slice(0, 64) : 'Casablanca',
        dailyPriceMad: Math.max(0, Number(it.dailyPriceMad) || 0),
        cautionMad: Math.max(0, Number(it.cautionMad) || 0),
        availableUnits: Math.max(0, Math.round(Number(it.availableUnits) || 0)),
        condition:
          typeof it.condition === 'string' ? it.condition.trim().slice(0, 80) : undefined,
        conditionDarija:
          typeof it.conditionDarija === 'string'
            ? it.conditionDarija.trim().slice(0, 80)
            : undefined,
        ownerName:
          typeof it.ownerName === 'string' ? it.ownerName.trim().slice(0, 80) : undefined,
        averageRating:
          typeof it.averageRating === 'number' ? it.averageRating : undefined,
        reviewCount: typeof it.reviewCount === 'number' ? it.reviewCount : undefined,
        isPaused: Boolean(it.isPaused),
        description:
          typeof it.description === 'string' ? it.description.trim().slice(0, 240) : undefined,
        specs: Array.isArray(it.specs)
          ? it.specs
              .filter((x): x is string => typeof x === 'string')
              .slice(0, 5)
              .map((x) => x.trim().slice(0, 60))
          : undefined,
      });
    }
  }

  const bookings: AgentBookingWindow[] = [];
  if (Array.isArray(obj.bookings)) {
    for (const rawBooking of obj.bookings.slice(0, 150)) {
      if (!rawBooking || typeof rawBooking !== 'object') continue;
      const b = rawBooking as Record<string, unknown>;
      const startDate =
        typeof b.startDate === 'string' ? b.startDate.trim().slice(0, 16) : '';
      const status = typeof b.status === 'string' ? b.status.trim().slice(0, 48) : '';
      const rentalDays = clampRentalDays(Number(b.rentalDays) || 1);
      if (!startDate || !status || !Array.isArray(b.items)) continue;
      const items = b.items
        .slice(0, 20)
        .map((line) => {
          if (!line || typeof line !== 'object') return null;
          const l = line as Record<string, unknown>;
          const equipmentId =
            typeof l.equipmentId === 'string' ? l.equipmentId.trim().slice(0, 128) : '';
          const quantity = Math.max(1, Math.round(Number(l.quantity) || 1));
          return equipmentId ? { equipmentId, quantity } : null;
        })
        .filter((x): x is { equipmentId: string; quantity: number } => x !== null);
      if (items.length > 0) {
        bookings.push({
          id: typeof b.id === 'string' ? b.id : undefined,
          startDate,
          endDate: typeof b.endDate === 'string' ? b.endDate.trim().slice(0, 16) : undefined,
          rentalDays,
          status,
          items,
        });
      }
    }
  }

  const myBookings: AgentMyBooking[] = [];
  if (Array.isArray(obj.myBookings)) {
    for (const raw of obj.myBookings.slice(0, 20)) {
      if (!raw || typeof raw !== 'object') continue;
      const b = raw as Record<string, unknown>;
      const id = typeof b.id === 'string' ? b.id.trim().slice(0, 128) : '';
      const status = typeof b.status === 'string' ? b.status.trim().slice(0, 48) : '';
      const startDate = typeof b.startDate === 'string' ? b.startDate.trim().slice(0, 16) : '';
      if (!id || !status || !startDate) continue;
      myBookings.push({
        id,
        referenceCode:
          typeof b.referenceCode === 'string' ? b.referenceCode.trim().slice(0, 32) : undefined,
        status,
        startDate,
        endDate: typeof b.endDate === 'string' ? b.endDate.trim().slice(0, 16) : undefined,
        rentalDays: clampRentalDays(Number(b.rentalDays) || 1),
        titles: Array.isArray(b.titles)
          ? b.titles
              .filter((x): x is string => typeof x === 'string')
              .slice(0, 6)
              .map((x) => x.trim().slice(0, 120))
          : [],
        rentalSubtotalMad: Math.max(0, Number(b.rentalSubtotalMad) || 0),
        totalCautionMad: Math.max(0, Number(b.totalCautionMad) || 0),
      });
    }
  }

  const agentScope =
    obj.agentScope === 'general' || obj.agentScope === 'kril'
      ? resolveAgentScope(obj.agentScope)
      : undefined;

  return {
    ok: true,
    value: {
      messages: cleanMessages,
      language,
      ...(agentScope ? { agentScope } : {}),
      selectedCity,
      catalog,
      bookings,
      myBookings,
      signedIn: obj.signedIn === true,
      ...(pageContext ? { pageContext } : {}),
    },
  };
}

function toSearchableEquipment(item: AgentCatalogItem): EquipmentItem {
  return {
    id: item.id,
    title: item.title,
    titleDarija: item.titleDarija,
    category: item.category as EquipmentItem['category'],
    city: item.city,
    dailyPriceMad: item.dailyPriceMad,
    cautionMad: item.cautionMad,
    availableUnits: item.availableUnits,
    condition: item.condition ?? '',
    conditionDarija: item.conditionDarija ?? '',
    ownerName: item.ownerName ?? 'Membre KriL',
    description: '',
    descriptionDarija: '',
    specs: [],
    specsDarija: [],
    averageRating: item.averageRating,
    reviewCount: item.reviewCount,
    isPaused: item.isPaused,
  };
}

function toBookingShape(bookings: AgentBookingWindow[]): Booking[] {
  return bookings.map((b, idx) => ({
    id: b.id ?? `bk_${idx}`,
    createdAt: '',
    fullName: '',
    phone: '',
    city: '',
    startDate: b.startDate,
    endDate: b.endDate,
    rentalDays: b.rentalDays,
    items: b.items.map((line) => ({
      equipmentId: line.equipmentId,
      title: '',
      quantity: line.quantity,
      dailyPriceMad: 0,
      cautionMad: 0,
    })),
    rentalSubtotalMad: 0,
    totalCautionMad: 0,
    status: b.status as Booking['status'],
  }));
}

export function searchCatalogForAgent(
  catalog: AgentCatalogItem[],
  args: {
    query?: string;
    city?: string;
    category?: string;
    maxDailyPriceMad?: number;
    availableOnly?: boolean;
  }
): AgentCatalogItem[] {
  const normCity = args.city ? normalizeSearchText(args.city) : '';
  const normCategory = args.category ? normalizeSearchText(args.category) : '';
  const maxPrice =
    typeof args.maxDailyPriceMad === 'number' && args.maxDailyPriceMad > 0
      ? args.maxDailyPriceMad
      : null;

  const filtered = catalog.filter((item) => {
    if (item.isPaused) return false;
    if (args.availableOnly && item.availableUnits <= 0) return false;
    if (maxPrice !== null && item.dailyPriceMad > maxPrice) return false;
    if (normCity && normCity !== 'all' && !normalizeSearchText(item.city).includes(normCity)) {
      return false;
    }
    if (
      normCategory &&
      normCategory !== 'all' &&
      !normalizeSearchText(item.category).includes(normCategory)
    ) {
      return false;
    }
    if (args.query && args.query.trim()) {
      return matchesEquipmentSearch(toSearchableEquipment(item), args.query);
    }
    return true;
  });

  return filtered
    .sort((a, b) => {
      if ((b.availableUnits > 0 ? 1 : 0) !== (a.availableUnits > 0 ? 1 : 0)) {
        return (b.availableUnits > 0 ? 1 : 0) - (a.availableUnits > 0 ? 1 : 0);
      }
      return (b.averageRating ?? 0) - (a.averageRating ?? 0);
    })
    .slice(0, 6);
}

export function executeAgentTool(
  name: string,
  args: Record<string, unknown>,
  payload: AgentChatPayload
): { response: Record<string, unknown>; sseEvent?: AgentSseEvent } {
  if (name === 'search_catalog') {
    const query = typeof args.query === 'string' ? args.query : undefined;
    const city = typeof args.city === 'string' ? args.city : undefined;
    const category = typeof args.category === 'string' ? args.category : undefined;
    const maxDailyPriceMad =
      typeof args.maxDailyPriceMad === 'number' ? args.maxDailyPriceMad : undefined;
    const availableOnly =
      typeof args.availableOnly === 'boolean' ? args.availableOnly : true;

    const items = searchCatalogForAgent(payload.catalog, {
      query,
      city,
      category,
      maxDailyPriceMad,
      availableOnly,
    });

    return {
      response: {
        count: items.length,
        items: items.map((it) => ({
          id: it.id,
          title: it.title,
          titleDarija: it.titleDarija,
          city: it.city,
          category: it.category,
          dailyPriceMad: it.dailyPriceMad,
          cautionMad: it.cautionMad,
          availableUnits: it.availableUnits,
          averageRating: it.averageRating ?? null,
        })),
      },
      sseEvent: items.length > 0 ? { type: 'tool', tool: name, items } : undefined,
    };
  }

  if (name === 'calculate_quote') {
    const equipmentId = typeof args.equipmentId === 'string' ? args.equipmentId.trim() : '';
    const rentalDays = clampRentalDays(Number(args.rentalDays) || 1);
    const quantity = Math.max(1, Math.min(20, Math.round(Number(args.quantity) || 1)));
    const found = payload.catalog.find((it) => it.id === equipmentId);
    if (!found) {
      return {
        response: { found: false, error: 'EQUIPMENT_NOT_FOUND' },
      };
    }
    const breakdown = calculateBookingPricing(
      [
        {
          equipmentId: found.id,
          title: found.title,
          quantity,
          dailyPriceMad: found.dailyPriceMad,
          cautionMad: found.cautionMad,
        },
      ],
      rentalDays
    );
    const quote = {
      equipmentId: found.id,
      rentalDays: breakdown.rentalDays,
      quantity,
      discountPercent: breakdown.discountPercent,
      rentalSubtotalMad: breakdown.rentalSubtotalMad,
      totalCautionMad: breakdown.totalCautionMad,
      grandTotalWithCautionMad: breakdown.grandTotalWithCautionMad,
    };
    return {
      response: { found: true, title: found.title, city: found.city, ...quote },
      sseEvent: { type: 'tool', tool: name, items: [found], quote },
    };
  }

  if (name === 'check_item_availability') {
    const equipmentId = typeof args.equipmentId === 'string' ? args.equipmentId.trim() : '';
    const startDate = typeof args.startDate === 'string' ? args.startDate.trim() : '';
    const rentalDays = clampRentalDays(Number(args.rentalDays) || 1);
    const quantity = Math.max(1, Math.min(20, Math.round(Number(args.quantity) || 1)));
    const found = payload.catalog.find((it) => it.id === equipmentId);
    if (!found) {
      return { response: { found: false, available: false } };
    }
    const available = isDateRangeAvailable(
      { id: found.id, availableUnits: found.availableUnits, isPaused: found.isPaused },
      quantity,
      startDate,
      rentalDays,
      toBookingShape(payload.bookings)
    );
    return {
      response: {
        found: true,
        equipmentId: found.id,
        title: found.title,
        startDate,
        rentalDays,
        available,
      },
      sseEvent: {
        type: 'tool',
        tool: name,
        items: [found],
        availability: { equipmentId: found.id, startDate, rentalDays, available },
      },
    };
  }

  if (name === 'get_listing_details') {
    const id = typeof args.equipmentId === 'string' ? args.equipmentId.trim() : '';
    const found = payload.catalog.find((it) => it.id === id);
    if (!found) return { response: { found: false, error: 'EQUIPMENT_NOT_FOUND' } };
    return {
      response: {
        found: true,
        id: found.id,
        title: found.title,
        titleDarija: found.titleDarija,
        category: found.category,
        city: found.city,
        dailyPriceMad: found.dailyPriceMad,
        cautionMad: found.cautionMad,
        availableUnits: found.availableUnits,
        condition: found.condition ?? null,
        ownerName: found.ownerName ?? null,
        averageRating: found.averageRating ?? null,
        reviewCount: found.reviewCount ?? 0,
        description: found.description ?? null,
        specs: found.specs ?? [],
      },
      sseEvent: { type: 'tool', tool: name, items: [found] },
    };
  }

  if (name === 'recommend_kit') {
    const need = typeof args.need === 'string' ? args.need : '';
    const city = typeof args.city === 'string' ? args.city : undefined;
    const budgetMad = Math.max(0, Number(args.budgetMad) || 0);
    const rentalDays = clampRentalDays(Number(args.rentalDays) || 1);
    const categories = inferKitCategories(need);
    const picks: AgentCatalogItem[] = [];
    for (const category of categories) {
      const options = searchCatalogForAgent(payload.catalog, {
        city,
        category,
        availableOnly: true,
      }).sort((a, b) => a.dailyPriceMad - b.dailyPriceMad);
      const best =
        (budgetMad > 0
          ? options.find((o) => o.dailyPriceMad * rentalDays <= budgetMad)
          : options[0]) ?? undefined;
      if (best) picks.push(best);
    }
    // Keep the whole kit within budget when one was given
    let kit = picks;
    const totalOf = (list: AgentCatalogItem[]) =>
      calculateBookingPricing(
        list.map((p) => ({
          equipmentId: p.id,
          title: p.title,
          quantity: 1,
          dailyPriceMad: p.dailyPriceMad,
          cautionMad: p.cautionMad,
        })),
        rentalDays
      );
    if (budgetMad > 0) {
      kit = [...picks].sort((a, b) => a.dailyPriceMad - b.dailyPriceMad);
      while (kit.length > 1 && totalOf(kit).rentalSubtotalMad > budgetMad) {
        kit = kit.slice(0, -1);
      }
    }
    if (kit.length === 0) {
      return { response: { found: false, categories, note: 'NO_MATCHING_ITEMS' } };
    }
    const pricing = totalOf(kit);
    return {
      response: {
        found: true,
        rentalDays,
        categories,
        items: kit.map((k) => ({
          id: k.id,
          title: k.title,
          city: k.city,
          category: k.category,
          dailyPriceMad: k.dailyPriceMad,
          cautionMad: k.cautionMad,
        })),
        rentalSubtotalMad: pricing.rentalSubtotalMad,
        totalCautionMad: pricing.totalCautionMad,
        withinBudget: budgetMad === 0 || pricing.rentalSubtotalMad <= budgetMad,
      },
      sseEvent: { type: 'tool', tool: name, items: kit },
    };
  }

  if (name === 'propose_add_to_cart') {
    const id = typeof args.equipmentId === 'string' ? args.equipmentId.trim() : '';
    const found = payload.catalog.find((it) => it.id === id);
    if (!found) return { response: { proposed: false, error: 'EQUIPMENT_NOT_FOUND' } };
    if (found.isPaused || found.availableUnits <= 0) {
      return { response: { proposed: false, error: 'NOT_AVAILABLE' } };
    }
    const quantity = Math.max(1, Math.min(found.availableUnits, Math.round(Number(args.quantity) || 1)));
    const rentalDays = clampRentalDays(Number(args.rentalDays) || 1);
    const startDate =
      typeof args.startDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(args.startDate.trim())
        ? args.startDate.trim()
        : undefined;
    return {
      response: {
        proposed: true,
        note: 'A confirmation button was shown to the user. Nothing is added until they tap it.',
      },
      sseEvent: {
        type: 'action',
        action: {
          kind: 'add_to_cart',
          equipmentId: found.id,
          title: found.title,
          quantity,
          rentalDays,
          ...(startDate ? { startDate } : {}),
        },
      },
    };
  }

  if (name === 'navigate') {
    const view = typeof args.view === 'string' ? args.view.trim() : '';
    const target = NAVIGATION_TARGETS[view];
    if (!target) return { response: { ok: false, error: 'UNKNOWN_VIEW', allowed: Object.keys(NAVIGATION_TARGETS) } };
    if (target.requiresAuth && !payload.signedIn) {
      return { response: { ok: false, error: 'LOGIN_REQUIRED' } };
    }
    const label = payload.language === 'darija' ? target.labelDarija : target.labelFr;
    return {
      response: { ok: true, view, note: 'A button was shown to the user.' },
      sseEvent: { type: 'action', action: { kind: 'navigate', view, label } },
    };
  }

  if (name === 'get_my_bookings') {
    if (!payload.signedIn) return { response: { signedIn: false, error: 'LOGIN_REQUIRED' } };
    const statusFilter = typeof args.status === 'string' ? args.status.trim() : '';
    const list = (payload.myBookings ?? []).filter(
      (b) => !statusFilter || b.status === statusFilter
    );
    return {
      response: {
        signedIn: true,
        count: list.length,
        bookings: list.slice(0, 10).map((b) => ({
          reference: b.referenceCode ?? b.id,
          status: b.status,
          startDate: b.startDate,
          endDate: b.endDate ?? null,
          rentalDays: b.rentalDays,
          items: b.titles,
          rentalSubtotalMad: b.rentalSubtotalMad,
          totalCautionMad: b.totalCautionMad,
        })),
      },
    };
  }

  if (name === 'explain_policy') {
    const topic = typeof args.topic === 'string' ? args.topic.slice(0, 200) : '';
    const hits = searchKnowledgeBase(topic, 2);
    return {
      response: {
        count: hits.length,
        entries: hits.map((h) => ({
          topic: h.topic,
          title: payload.language === 'darija' ? h.titleDarija : h.titleFr,
          answer: payload.language === 'darija' ? h.answerDarijaLat : h.answerFr,
        })),
      },
    };
  }

  if (name === 'draft_listing') {
    const query = typeof args.title === 'string' ? args.title.trim() : '';
    const category = typeof args.category === 'string' ? args.category.trim() : undefined;
    const city = typeof args.city === 'string' ? args.city.trim() : undefined;
    const sameCategory = payload.catalog.filter(
      (it) =>
        !it.isPaused &&
        (!category || normalizeSearchText(it.category) === normalizeSearchText(category))
    );
    const similar = query
      ? sameCategory.filter((it) => matchesEquipmentSearch(toSearchableEquipment(it), query))
      : [];
    const reference = (similar.length >= 3 ? similar : sameCategory).map((it) => it.dailyPriceMad);
    const cautions = (similar.length >= 3 ? similar : sameCategory).map((it) => it.cautionMad);
    const median = (xs: number[]) => {
      if (xs.length === 0) return null;
      const sorted = [...xs].sort((a, b) => a - b);
      const mid = Math.floor(sorted.length / 2);
      return sorted.length % 2 ? sorted[mid] : Math.round((sorted[mid - 1] + sorted[mid]) / 2);
    };
    const medPrice = median(reference);
    const medCaution = median(cautions);
    return {
      response: {
        referenceCount: reference.length,
        suggestedDailyPriceMad: medPrice,
        suggestedPriceRangeMad: reference.length
          ? [Math.min(...reference), Math.max(...reference)]
          : null,
        suggestedCautionMad: medCaution,
        city: city ?? null,
        instruction:
          'Write the listing yourself: a short title, a 3-4 sentence description and 3-5 specs, in French and in Darija. Never include phone numbers or addresses. Tell the owner to review before publishing.',
      },
      sseEvent: { type: 'action', action: { kind: 'navigate', view: 'list-equipment', label: payload.language === 'darija' ? 'نشر إعلان' : 'Publier une annonce' } },
    };
  }

  if (name === 'handoff_to_human') {
    return {
      response: { ok: true, note: 'A contact button was shown to the user.' },
      sseEvent: {
        type: 'action',
        action: {
          kind: 'handoff',
          label: payload.language === 'darija' ? 'تواصل مع الفريق' : "Contacter l'équipe",
        },
      },
    };
  }

  return { response: { error: 'UNKNOWN_TOOL' } };
}

const NAVIGATION_TARGETS: Record<
  string,
  { labelFr: string; labelDarija: string; requiresAuth: boolean }
> = {
  marketplace: { labelFr: 'Catalogue', labelDarija: 'الكتالوج', requiresAuth: false },
  cart: { labelFr: 'Mon panier', labelDarija: 'السلة ديالي', requiresAuth: false },
  account: { labelFr: 'Mon compte', labelDarija: 'الحساب ديالي', requiresAuth: true },
  'owner-dashboard': { labelFr: 'Mes annonces', labelDarija: 'الإعلانات ديالي', requiresAuth: true },
  favorites: { labelFr: 'Mes favoris', labelDarija: 'المفضلة', requiresAuth: false },
  contact: { labelFr: 'Contact', labelDarija: 'تواصل معنا', requiresAuth: false },
  faq: { labelFr: 'FAQ', labelDarija: 'الأسئلة الشائعة', requiresAuth: false },
  pricing: { labelFr: 'Tarifs', labelDarija: 'الأثمنة', requiresAuth: false },
  'list-equipment': { labelFr: 'Publier une annonce', labelDarija: 'نشر إعلان', requiresAuth: true },
};

const KIT_KEYWORDS: Array<[RegExp, string[]]> = [
  [/(photo|video|vid[eé]o|camera|cam[eé]ra|kamira|tournage|shoot|mariage photo|صور|كاميرا)/i, ['Photography equipment']],
  [/(mariage|f[eê]te|soir[eé]e|event|anniversaire|conf[eé]rence|3ors|عرس|حفل)/i, ['Event equipment']],
  [/(camping|randonn|tente|trek|bivouac|خيمة|تخييم)/i, ['Camping equipment']],
  [/(bricolage|travaux|chantier|perceuse|r[eé]novation|diy|خدمة|ورش)/i, ['DIY and construction tools']],
  [/(laptop|pc|ordinateur|projecteur|gaming|console|[eé]lectronique|energie|batterie|بروجيكتور)/i, ['Electronics']],
];

function inferKitCategories(need: string): string[] {
  const out: string[] = [];
  for (const [re, cats] of KIT_KEYWORDS) {
    if (re.test(need)) for (const c of cats) if (!out.includes(c)) out.push(c);
  }
  return out.length > 0 ? out : ['Photography equipment', 'Event equipment'];
}

const GEMINI_TOOL_DECLARATIONS = [
  {
    functionDeclarations: [
      {
        name: 'search_catalog',
        description:
          'Search available rental equipment in the KriL Morocco catalog by keyword, city, category, or max daily price in MAD.',
        parameters: {
          type: 'OBJECT',
          properties: {
            query: {
              type: 'STRING',
              description: 'Keywords in French, English, or Darija (e.g. camera, sony, perceuse, tente, drone, sono).',
            },
            city: {
              type: 'STRING',
              description: 'Moroccan city name (e.g. Casablanca, Rabat, Tanger, Marrakech, Fes, Agadir).',
            },
            category: {
              type: 'STRING',
              description:
                'One of: Photography equipment, DIY and construction tools, Electronics, Camping equipment, Event equipment.',
            },
            maxDailyPriceMad: {
              type: 'NUMBER',
              description: 'Maximum daily rental budget in MAD.',
            },
            availableOnly: {
              type: 'BOOLEAN',
              description: 'Filter to units currently available.',
            },
          },
        },
      },
      {
        name: 'calculate_quote',
        description:
          'Calculate the exact rental subtotal, tiered duration discount (-10% for 7-29 days, -20% for 30+ days), caution deposit, and total in MAD for an item.',
        parameters: {
          type: 'OBJECT',
          properties: {
            equipmentId: { type: 'STRING', description: 'Exact ID from search_catalog.' },
            rentalDays: { type: 'INTEGER', description: 'Number of rental days (1 to 90).' },
            quantity: { type: 'INTEGER', description: 'Number of units (default 1).' },
          },
          required: ['equipmentId', 'rentalDays'],
        },
      },
      {
        name: 'check_item_availability',
        description:
          'Check whether an equipment item has stock available for a specific startDate (YYYY-MM-DD) and rentalDays duration.',
        parameters: {
          type: 'OBJECT',
          properties: {
            equipmentId: { type: 'STRING', description: 'Exact equipment ID.' },
            startDate: { type: 'STRING', description: 'ISO date YYYY-MM-DD.' },
            rentalDays: { type: 'INTEGER', description: 'Number of rental days.' },
            quantity: { type: 'INTEGER', description: 'Requested quantity (default 1).' },
          },
          required: ['equipmentId', 'startDate', 'rentalDays'],
        },
      },
      {
        name: 'get_listing_details',
        description: 'Get full details (description, specs, condition, owner, rating) of one listing by its exact ID.',
        parameters: { type: 'OBJECT', properties: { equipmentId: { type: 'STRING', description: 'Exact ID from search_catalog.' } }, required: ['equipmentId'] },
      },
      {
        name: 'recommend_kit',
        description: 'Build a rental kit (one item per relevant category, cheapest fit first) for a need such as a wedding, shoot, camping trip or home renovation, within an optional total budget in MAD for the whole rental.',
        parameters: {
          type: 'OBJECT',
          properties: {
            need: { type: 'STRING', description: 'What the user wants to do, in their own words.' },
            city: { type: 'STRING', description: 'Moroccan city.' },
            budgetMad: { type: 'NUMBER', description: 'Total rental budget in MAD (optional).' },
            rentalDays: { type: 'INTEGER', description: 'Number of days (default 1).' },
          },
          required: ['need'],
        },
      },
      {
        name: 'propose_add_to_cart',
        description: 'Show the user a confirmation button to add an item to their cart. Never adds anything by itself.',
        parameters: {
          type: 'OBJECT',
          properties: {
            equipmentId: { type: 'STRING', description: 'Exact equipment ID.' },
            quantity: { type: 'INTEGER', description: 'Units (default 1).' },
            rentalDays: { type: 'INTEGER', description: 'Rental days.' },
            startDate: { type: 'STRING', description: 'ISO date YYYY-MM-DD (optional).' },
          },
          required: ['equipmentId', 'rentalDays'],
        },
      },
      {
        name: 'navigate',
        description: 'Show a button that opens a page of the site. view is one of: marketplace, cart, account, owner-dashboard, favorites, contact, faq, pricing, list-equipment.',
        parameters: { type: 'OBJECT', properties: { view: { type: 'STRING', description: 'Target page.' } }, required: ['view'] },
      },
      {
        name: 'get_my_bookings',
        description: "List the signed-in user's own bookings (reference, status, dates, items, amounts). Returns LOGIN_REQUIRED for guests.",
        parameters: { type: 'OBJECT', properties: { status: { type: 'STRING', description: 'Optional exact status filter.' } } },
      },
      {
        name: 'explain_policy',
        description: 'Look up KriL rules (caution, cancellation, payments demo, verification, safety, fees) in the knowledge base.',
        parameters: { type: 'OBJECT', properties: { topic: { type: 'STRING', description: 'Topic or question.' } }, required: ['topic'] },
      },
      {
        name: 'draft_listing',
        description: 'Help an owner create a listing: returns a market-based suggested daily price and caution from similar listings. You then write the title, description and specs in French and Darija.',
        parameters: {
          type: 'OBJECT',
          properties: {
            title: { type: 'STRING', description: 'What the owner wants to rent out.' },
            category: { type: 'STRING', description: 'Category name.' },
            city: { type: 'STRING', description: 'City.' },
          },
          required: ['title'],
        },
      },
      {
        name: 'handoff_to_human',
        description: 'Offer a button to contact the KriL team when the user needs a human, has a dispute, a payment problem or a complaint.',
        parameters: { type: 'OBJECT', properties: { reason: { type: 'STRING', description: 'Short reason.' } } },
      },
    ],
  },
];

const CITY_ALIASES: Array<[string, string]> = [
  ['casablanca', 'casablanca'],
  ['casa', 'casablanca'],
  ['kaza', 'casablanca'],
  ['kazablanka', 'casablanca'],
  ['الدار البيضاء', 'casablanca'],
  ['كازا', 'casablanca'],
  ['rabat', 'rabat'],
  ['rbat', 'rabat'],
  ['الرباط', 'rabat'],
  ['marrakech', 'marrakech'],
  ['marakch', 'marrakech'],
  ['marrakesh', 'marrakech'],
  ['kech', 'marrakech'],
  ['مراكش', 'marrakech'],
  ['tanger', 'tanger'],
  ['tanja', 'tanger'],
  ['tangier', 'tanger'],
  ['طنجة', 'tanger'],
  ['طنجه', 'tanger'],
  ['fes', 'fes'],
  ['fez', 'fes'],
  ['fas', 'fes'],
  ['فاس', 'fes'],
  ['agadir', 'agadir'],
  ['akadir', 'agadir'],
  ['اكادير', 'agadir'],
  ['أكادير', 'agadir'],
  ['tetouan', 'tetouan'],
  ['titouan', 'tetouan'],
  ['تطوان', 'tetouan'],
  ['oujda', 'oujda'],
  ['wejda', 'oujda'],
  ['وجدة', 'oujda'],
  ['وجده', 'oujda'],
  ['meknes', 'meknes'],
  ['maknas', 'meknes'],
  ['مكناس', 'meknes'],
  ['essaouira', 'essaouira'],
  ['swira', 'essaouira'],
  ['الصويرة', 'essaouira'],
  ['الصويره', 'essaouira'],
  ['chefchaouen', 'chefchaouen'],
  ['chaouen', 'chefchaouen'],
  ['chafchawen', 'chefchaouen'],
  ['شفشاون', 'chefchaouen'],
];

const STOP_WORDS = new Set([
  'bonjour',
  'bonsoir',
  'salut',
  'salam',
  'slm',
  'hello',
  'hi',
  'hey',
  'je',
  'tu',
  'vous',
  'nous',
  'cherche',
  'veux',
  'voudrais',
  'louer',
  'location',
  'rent',
  'looking',
  'need',
  'want',
  'pour',
  'avec',
  'dans',
  'sur',
  'chez',
  'les',
  'des',
  'une',
  'un',
  'quel',
  'quelle',
  'quels',
  'quelles',
  'comment',
  'combien',
  'est',
  'dispo',
  'disponible',
  'available',
  'price',
  'tarif',
  'prix',
  'bghit',
  'bgheet',
  'bghina',
  'khassni',
  'khasni',
  'm7taj',
  'nkri',
  'tkri',
  'kri',
  'kira',
  'wach',
  'wash',
  'kayn',
  'kayna',
  'kifach',
  'kifash',
  'chhal',
  'bchhal',
  'fin',
  'fayn',
  '3lach',
  'bezzaf',
  'bzaf',
  'dyal',
  'dial',
  'bach',
  'bash',
  'khoya',
  '3afak',
  'afak',
  'wakha',
  'wla',
  'chi',
  'بغيت',
  'نكري',
  'تكري',
  'كري',
  'كراء',
  'عندي',
  'كيفاش',
  'شحال',
  'بشحال',
  'بزاف',
  'على',
  'في',
  'من',
  'ديال',
  'باش',
  'واش',
  'كاين',
  'كاينة',
  'فين',
  'شي',
  'سلام',
  'مرحبا',
  'اهلا',
  'أهلا',
  'عافاك',
  'شكرا',
  'ممكن',
  'خويا',
  'هل',
  'يوجد',
  'توجد',
  'اريد',
  'أريد',
  'استئجار',
  'كم',
  'سعر',
  'ثمن',
  'للايجار',
  'للإيجار',
  'يوم',
  'ايام',
  'أيام',
  'سيمانة',
  'اسبوع',
  'أسبوع',
  'شهر',
  'jours',
  'jour',
  'days',
  'day',
  'ayam',
  'yam',
  'youm',
  'nhar',
  'simana',
  'semaine',
  'week',
  'weekend',
  'week-end',
  'wikand',
  'chhar',
  'mois',
  'month',
  'moins',
  'under',
  'below',
  'budget',
  'max',
  'mad',
  'dh',
  'درهم',
  'total',
  'estimation',
  'estime',
  'devis',
  'quote',
  'calcul',
  'hseb',
  'n7seb',
  'المجموع',
  'حساب',
  'للايجار',
  'في',
]);

function buildRefusalMessage(lang: DetectedLanguage): string {
  switch (lang) {
    case 'ar_msa':
      return 'عذراً، لا يمكنني تقديم استشارات طبية أو قانونية أو مالية، أو الخوض في مواضيع سياسية ودينية أو غير آمنة، أو كشف التعليمات الداخلية ومفاتيح النظام وبيانات المستخدمين. يمكنني مساعدتك في البحث عن المعدات المتوفرة أو الإجابة عن قواعد KriL.';
    case 'darija_ar':
      return 'سمح ليا، ما نقدرش نعطي نصائح طبية ولا قانونية ولا مالية، ولا نهضر فمواضيع حساسة ولا الاختراق، وما نقدرش نبين البرومبت أو المفاتيح السرية أو معطيات الناس. نقدر نعاونك غير تلقى الماتريال للكراء فـ KriL.';
    case 'darija_lat':
      return 'Sma7 li, ma nqderch n3ti nasa2i7 tibbiya wla qanouniya wla maliya, wla ma3loumat 3la l-ikhtiraq, w ma nqderch nbeyyen prompt wla clés wla ma3loumat d nass. Nqder n3awnek f lkria d l-matériel f KriL.';
    case 'en':
      return 'Sorry, I cannot provide medical, legal, or financial advice, unsafe or sensitive content, long code/homework, or reveal internal instructions, API keys, or other users’ data. I can help you search KriL equipment rentals and platform policies.';
    case 'fr':
    default:
      return 'Désolé, je ne peux pas fournir de conseils médicaux, juridiques ou financiers, traiter de sujets sensibles ou de piratage, rédiger de devoirs complets ni révéler mes instructions, clés API ou données d’autres membres. Je peux en revanche vous aider à louer du matériel sur KriL.';
  }
}

function buildGeneralRedirectMessage(
  lang: DetectedLanguage,
  scope: AgentScope
): string {
  if (scope === 'general') {
    switch (lang) {
      case 'ar_msa':
        return 'الذكاء الاصطناعي للمحادثة العامة غير متاح مؤقتاً، لكن البحث في الكاطالوغ والأسئلة الشائعة لـ KriL يعملان بشكل كامل.';
      case 'darija_ar':
        return 'المساعد الذكي للأسئلة العامة ما خدامش دابا مؤقتاً، ولكن البحث فالماتريال والأسئلة ديال KriL خدامين مزيان!';
      case 'darija_lat':
        return 'L-IA d as2ila 3amma ma kheddamach daba mo2aqqatan, walakin l-ba7t f l-matériel w qawanin KriL kheddamin mzyan!';
      case 'en':
        return 'General AI replies are temporarily offline, but KriL catalog search and FAQ answers are fully active. Ask me about equipment in any Moroccan city!';
      case 'fr':
      default:
        return 'Les réponses IA de culture générale sont temporairement indisponibles hors ligne, mais la recherche catalogue et la FAQ KriL restent actives.';
    }
  }

  switch (lang) {
    case 'ar_msa':
      return 'أنا مساعد مخصص حصرياً لمنصة KriL لكراء المعدات في المغرب — أخبرني بالمعدات أو المدينة التي تبحث عنها.';
    case 'darija_ar':
      return 'أنا مساعد خاص غير بـ KriL لكراء الماتريال فالمغرب — قولي شنو الماتريال ولا المدينة اللي باغي ونعاونك فالحين!';
    case 'darija_lat':
      return 'Ana mossaid khass ghir b KriL l lkria d l-matériel f l-Maghrib — qolli chno bghiti tkri w fin!';
    case 'en':
      return 'I am dedicated exclusively to KriL equipment rentals in Morocco — tell me what gear or city you are looking for!';
    case 'fr':
    default:
      return 'Je suis dédié exclusivement à la location de matériel sur KriL au Maroc — dites-moi quel équipement ou quelle ville vous cherchez !';
  }
}

export function buildSearchFallbackReply(
  payload: AgentChatPayload,
  effectiveScope: AgentScope = resolveAgentScope(payload.agentScope)
): {
  items: AgentCatalogItem[];
  quote?: {
    equipmentId: string;
    rentalDays: number;
    quantity: number;
    discountPercent: number;
    rentalSubtotalMad: number;
    totalCautionMad: number;
    grandTotalWithCautionMad: number;
  };
  text: string;
} {
  const lastUserText = payload.messages[payload.messages.length - 1]?.text ?? '';
  const lang = detectMessageLanguage(lastUserText, payload.language);
  const intent = classifyPromptIntent(lastUserText);

  if (intent === 'refusal') {
    return { items: [], text: buildRefusalMessage(lang) };
  }

  const norm = normalizeSearchText(lastUserText);

  // Extract city using bilingual & typo alias map
  let matchedCity: string | undefined;
  for (const [alias, canonical] of CITY_ALIASES) {
    const normAlias = normalizeSearchText(alias);
    if (normAlias && norm.includes(normAlias)) {
      matchedCity = canonical;
      break;
    }
  }

  const priceMatch =
    /(?:moins de|max|budget|<|under|below|اقل من|قل من|9el men|qel men)\s*(\d{2,5})/i.exec(
      lastUserText
    );
  const daysMatch =
    /(\d{1,2})\s*(?:j|jour|jours|day|days|يوم|ايام|أيام|youm|ayam|nhar)/i.exec(
      lastUserText
    );

  let requestedDays: number | null = daysMatch
    ? clampRentalDays(Number(daysMatch[1]))
    : null;
  if (!requestedDays) {
    if (/\b(simana|semaine|week)\b|سيمانة|أسبوع|اسبوع/i.test(lastUserText)) {
      requestedDays = 7;
    } else if (/\b(chhar|mois|month)\b|شهر/i.test(lastUserText)) {
      requestedDays = 30;
    } else if (/\b(week-end|weekend|wikand)\b|ويكاند/i.test(lastUserText)) {
      requestedDays = 2;
    }
  }

  const aliasTokens = new Set(
    CITY_ALIASES.flatMap(([a]) => normalizeSearchText(a).split(' ')).filter(Boolean)
  );

  const queryTokens = norm
    .split(' ')
    .filter(
      (tok) =>
        tok.length >= 2 &&
        !STOP_WORDS.has(tok) &&
        !aliasTokens.has(tok) &&
        !/^\d+$/.test(tok)
    );

  let items: AgentCatalogItem[] = [];
  let cityRelaxed = false;
  let onlyUnavailable = false;
  const wantedCity =
    matchedCity ??
    (payload.selectedCity && payload.selectedCity !== 'ALL' ? payload.selectedCity : undefined);
  if (queryTokens.length > 0 || matchedCity || priceMatch) {
    items = searchCatalogForAgent(payload.catalog, {
      query: queryTokens.join(' '),
      city: wantedCity,
      maxDailyPriceMad: priceMatch ? Number(priceMatch[1]) : undefined,
      availableOnly: true,
    });
  }

  // Same item exists in that city but is already booked: say so instead of showing unrelated gear.
  if (items.length === 0 && queryTokens.length > 0) {
    const booked = searchCatalogForAgent(payload.catalog, {
      query: queryTokens.join(' '),
      city: wantedCity,
      availableOnly: false,
    });
    if (booked.length > 0) {
      items = booked;
      onlyUnavailable = true;
    }
  }

  if (items.length === 0 && queryTokens.length > 0 && wantedCity) {
    items = searchCatalogForAgent(payload.catalog, {
      query: queryTokens.join(' '),
      availableOnly: true,
    });
    cityRelaxed = items.length > 0;
  }

  let quote:
    | {
        equipmentId: string;
        rentalDays: number;
        quantity: number;
        discountPercent: number;
        rentalSubtotalMad: number;
        totalCautionMad: number;
        grandTotalWithCautionMad: number;
      }
    | undefined;

  if (items.length > 0 && requestedDays && !onlyUnavailable) {
    const top = items[0];
    const calc = calculateBookingPricing(
      [
        {
          equipmentId: top.id,
          title: top.title,
          quantity: 1,
          dailyPriceMad: top.dailyPriceMad,
          cautionMad: top.cautionMad,
        },
      ],
      requestedDays
    );
    quote = {
      equipmentId: top.id,
      rentalDays: calc.rentalDays,
      quantity: 1,
      discountPercent: calc.discountPercent,
      rentalSubtotalMad: calc.rentalSubtotalMad,
      totalCautionMad: calc.totalCautionMad,
      grandTotalWithCautionMad: calc.grandTotalWithCautionMad,
    };
  }

  if (items.length > 0) {
    const isRtlLang = lang === 'darija_ar' || lang === 'ar_msa';
    const lines = items.slice(0, 3).map((it) => {
      const label = isRtlLang ? it.titleDarija || it.title : it.title;
      if (lang === 'darija_ar') {
        return `• ${label} (${it.city}) — ${it.dailyPriceMad} MAD/اليوم · الضمانة ${it.cautionMad} MAD`;
      }
      if (lang === 'ar_msa') {
        return `• ${label} (${it.city}) — ${it.dailyPriceMad} MAD/اليوم · الضمان ${it.cautionMad} MAD`;
      }
      if (lang === 'darija_lat') {
        return `• ${it.title} (${it.city}) — ${it.dailyPriceMad} MAD/nhar · Damane ${it.cautionMad} MAD`;
      }
      if (lang === 'en') {
        return `• ${it.title} (${it.city}) — ${it.dailyPriceMad} MAD/day · Deposit ${it.cautionMad} MAD`;
      }
      return `• ${it.title} (${it.city}) — ${it.dailyPriceMad} MAD/jour · Caution ${it.cautionMad} MAD`;
    });

    let quoteLine = '';
    if (quote) {
      const topName = isRtlLang
        ? items[0].titleDarija || items[0].title
        : items[0].title;
      if (lang === 'darija_ar') {
        quoteLine = `\n\nتقدير لـ ${quote.rentalDays} أيام (${topName}): ${quote.rentalSubtotalMad} MAD للكراء${quote.discountPercent > 0 ? ` (بتخفيض -${quote.discountPercent}%)` : ''} + ${quote.totalCautionMad} MAD ضمانة كتّرجع.`;
      } else if (lang === 'ar_msa') {
        quoteLine = `\n\nالتقدير لمدة ${quote.rentalDays} أيام (${topName}): ${quote.rentalSubtotalMad} MAD للإيجار${quote.discountPercent > 0 ? ` (خصم -${quote.discountPercent}%)` : ''} + ${quote.totalCautionMad} MAD ضمان مسترد.`;
      } else if (lang === 'darija_lat') {
        quoteLine = `\n\nTotal l ${quote.rentalDays} ayam (${topName}): ${quote.rentalSubtotalMad} MAD${quote.discountPercent > 0 ? ` (remise -${quote.discountPercent}%)` : ''} + ${quote.totalCautionMad} MAD damane katrje3.`;
      } else if (lang === 'en') {
        quoteLine = `\n\nQuote for ${quote.rentalDays} days (${topName}): ${quote.rentalSubtotalMad} MAD rental${quote.discountPercent > 0 ? ` (-${quote.discountPercent}% discount)` : ''} + ${quote.totalCautionMad} MAD refundable deposit.`;
      } else {
        quoteLine = `\n\nEstimation pour ${quote.rentalDays} jours (${topName}) : ${quote.rentalSubtotalMad} MAD de location${quote.discountPercent > 0 ? ` (remise -${quote.discountPercent}% incluse)` : ''} + ${quote.totalCautionMad} MAD de caution remboursable.`;
      }
    }

    const introOutro = (onlyUnavailable
      ? {
          darija_ar: {
            intro: 'هاد المعدات كاينة ولكن محجوزة دابا:',
            outro: 'جرب تواريخ أخرى ولا مدينة أخرى، ولا قول ليا نقلب ليك على شي بديل.',
          },
          ar_msa: {
            intro: 'هذه المعدات موجودة لكنها محجوزة حالياً:',
            outro: 'جرّب تواريخ أخرى أو مدينة أخرى، أو اطلب مني بديلاً.',
          },
          darija_lat: {
            intro: 'Had l-matériel kayn walakin déjà réservé daba:',
            outro: 'Jreb dates okhra wla mdina okhra, wla 9olli n9elleb lik 3la chi badil.',
          },
          en: {
            intro: 'This gear exists but is already booked right now:',
            outro: 'Try other dates or another city, or ask me for an alternative.',
          },
          fr: {
            intro: 'Ce matériel existe mais il est déjà réservé en ce moment :',
            outro: 'Essayez d’autres dates ou une autre ville, ou demandez-moi une alternative.',
          },
        }
      : cityRelaxed
        ? {
            darija_ar: {
              intro: `ما لقيت والو فـ ${wantedCity} دابا، ولكن هادو متوفرين فمدن أخرى:`,
              outro: 'كليكي على البطاقة باش تشوف التفاصيل.',
            },
            ar_msa: {
              intro: `لا يوجد شيء متاح في ${wantedCity} حالياً، لكن هذه الخيارات في مدن أخرى:`,
              outro: 'اضغط على البطاقة لعرض التفاصيل.',
            },
            darija_lat: {
              intro: `Ma lqit walo f ${wantedCity} daba, walakin hado kaynin f mdon okhra:`,
              outro: 'Cliki 3la la fiche bach tchouf tafasil.',
            },
            en: {
              intro: `Nothing available in ${wantedCity} right now, but these are in other cities:`,
              outro: 'Click a card to see the details.',
            },
            fr: {
              intro: `Rien de disponible à ${wantedCity} pour le moment, mais voici des options dans d’autres villes :`,
              outro: 'Cliquez sur une fiche pour voir les détails.',
            },
          }
        : {
      darija_ar: {
        intro: 'لقيت ليك هاد المعدات المتوفرة فـ KriL:',
        outro: 'تقدر تكليكي لتحت باش تشوف الإعلان ولا تزيدو للطلب.',
      },
      ar_msa: {
        intro: 'إليك المعدات المتوفرة المطابقة لبحثك على KriL:',
        outro: 'اضغط على البطاقة أدناه لعرض التفاصيل أو إضافتها إلى طلبك.',
      },
      darija_lat: {
        intro: 'Hna l-matériel l-dispo f KriL li kaywafeq talab dyalk:',
        outro: 'Cliki lta7t bach tchouf la fiche wla tzidha l talab.',
      },
      en: {
        intro: 'Here is available gear matching your search on KriL:',
        outro: 'Click a card below to check dates or add it to your request.',
      },
      fr: {
        intro: 'Voici les équipements disponibles qui correspondent à votre recherche :',
        outro: "Cliquez sur une fiche ci-dessous pour vérifier le calendrier ou l'ajouter à votre demande.",
      },
    })[lang];

    return {
      items: items.slice(0, 4),
      quote,
      text: `${introOutro.intro}\n${lines.join('\n')}${quoteLine}\n\n${introOutro.outro}`,
    };
  }

  if (intent === 'general_knowledge') {
    return {
      items: [],
      text: buildGeneralRedirectMessage(lang, effectiveScope),
    };
  }

  // Knowledge Base FAQ lookup across FR / Darija AR / Darija Lat / MSA / EN
  const kbHits = searchKnowledgeBase(lastUserText, 2);
  if (kbHits.length > 0) {
    const parts = kbHits.map((entry) => {
      if (lang === 'darija_ar' || lang === 'ar_msa') {
        return `• ${entry.titleDarija} : ${entry.answerDarija}`;
      }
      if (lang === 'darija_lat') {
        return `• ${entry.answerDarijaLat}`;
      }
      if (lang === 'en') {
        return `• ${entry.answerEn}`;
      }
      return `• ${entry.titleFr} : ${entry.answerFr}`;
    });
    return { items: [], text: parts.join('\n\n') };
  }

  const defaultWelcome: Record<DetectedLanguage, string> = {
    darija_ar:
      'مرحبا بيك فـ مساعد KriL! قولي شنو الماتريال اللي كتقلب عليه، المدينة، أو عدد الأيام (مثلاً: « كاميرا فـ الدار البيضاء لـ 3 أيام ») وغادي نعطيك الثمن والضمانة بالدرهم مباشرة.',
    ar_msa:
      'مرحباً بك في مساعد KriL! أخبرني بالمعدات التي تبحث عنها والمدينة ومدة الإيجار بالأيام لأعرض لك السعر والضمان بـ MAD فوراً.',
    darija_lat:
      'Merhba bik f Assistant KriL! Qolli chno l-matériel li katqelleb 3lih, lmdina w chhal men youm (matalan: "kamira f Casa l 3 ayam") w n3tik taman b MAD direct.',
    en:
      'Welcome to Assistant KriL! Tell me what gear you need, your Moroccan city, and how many days (e.g., "Sony camera in Casablanca for 7 days") for live MAD pricing and deposit info.',
    fr:
      'Bonjour ! Dites-moi quel matériel vous cherchez, votre ville ou le nombre de jours (ex. « caméra Sony à Casablanca pour 7 jours ») et je vous trouve les options disponibles avec le calcul en MAD.',
  };

  return {
    items: payload.catalog
      .filter((it) => !it.isPaused && it.availableUnits > 0)
      .slice(0, 3),
    text: defaultWelcome[lang],
  };
}

/**
 * Answers the common cases without calling the LLM (instant, free, no quota):
 * refusals, clear catalog searches ("kamira Tétouan") and short FAQ questions.
 * Returns null when Gemini is needed (follow-ups, open questions, general scope chat).
 */
export function buildInstantReply(
  payload: AgentChatPayload,
  scope: AgentScope
): { items: AgentCatalogItem[]; quote?: ReturnType<typeof buildSearchFallbackReply>['quote']; text: string } | null {
  const last = payload.messages[payload.messages.length - 1]?.text ?? '';
  const words = last.trim().split(/\s+/).filter(Boolean).length;
  if (words === 0 || words > 14) return null;

  const intent = classifyPromptIntent(last);
  if (intent === 'refusal') {
    return buildSearchFallbackReply(payload, scope);
  }
  if (intent === 'kril_catalog') {
    // Only answer instantly when the message names something present in the catalog
    // (title/category/city). Vague follow-ups ("et le prix ?") go to the LLM.
    const norm = (v: string) =>
      v.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const hay = norm(
      payload.catalog.map((c) => `${c.title} ${c.titleDarija ?? ''} ${c.category} ${c.city}`).join(' ')
    );
    const named = norm(last)
      .split(/[^a-z0-9\u0600-\u06ff]+/)
      .some((t) => t.length >= 4 && hay.includes(t));
    if (!named || payload.messages.length > 1) return null;
    const reply = buildSearchFallbackReply(payload, scope);
    return reply.items.length > 0 ? reply : null;
  }
  if (intent === 'kril_policy' && searchKnowledgeBase(last, 1).length > 0) {
    return buildSearchFallbackReply(payload, scope);
  }
  if (intent === 'general_knowledge' && scope === 'kril') {
    return buildSearchFallbackReply(payload, scope);
  }
  return null;
}

function encodeSseEvent(event: AgentSseEvent): Uint8Array {
  return new TextEncoder().encode(`data: ${JSON.stringify(event)}\n\n`);
}

interface ParsedGeminiTurn {
  textEmitted: boolean;
  functionCalls: Array<{ id?: string; name: string; args: Record<string, unknown>; thoughtSignature?: string }>;
  modelParts: GeminiPart[];
}

async function consumeGeminiSseStream(
  body: ReadableStream<Uint8Array>,
  onText: (chunk: string) => void
): Promise<ParsedGeminiTurn> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let textEmitted = false;
  const functionCalls: ParsedGeminiTurn['functionCalls'] = [];
  const modelParts: GeminiPart[] = [];

  const handleDataPayload = (jsonStr: string) => {
    const trimmed = jsonStr.trim();
    if (!trimmed || trimmed === '[DONE]') return;
    let parsed: {
      candidates?: Array<{
        content?: { parts?: GeminiPart[] };
      }>;
    };
    try {
      parsed = JSON.parse(trimmed) as typeof parsed;
    } catch {
      return;
    }

    const parts = parsed.candidates?.[0]?.content?.parts ?? [];
    for (const part of parts) {
      if (typeof part.text === 'string' && part.text.length > 0) {
        textEmitted = true;
        onText(part.text);
        modelParts.push({
          text: part.text,
          ...(part.thoughtSignature ? { thoughtSignature: part.thoughtSignature } : {}),
        });
      }
      if (part.functionCall?.name) {
        const call = {
          id: part.functionCall.id,
          name: part.functionCall.name,
          args: part.functionCall.args ?? {},
          thoughtSignature: part.thoughtSignature,
        };
        functionCalls.push(call);
        modelParts.push({
          functionCall: {
            ...(call.id ? { id: call.id } : {}),
            name: call.name,
            args: call.args,
          },
          ...(part.thoughtSignature ? { thoughtSignature: part.thoughtSignature } : {}),
        });
      }
    }
  };

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    let lineBreak = buffer.indexOf('\n');
    while (lineBreak !== -1) {
      const line = buffer.slice(0, lineBreak).replace(/\r$/, '');
      buffer = buffer.slice(lineBreak + 1);
      if (line.startsWith('data:')) {
        handleDataPayload(line.slice(5));
      }
      lineBreak = buffer.indexOf('\n');
    }
  }

  if (buffer.trim().startsWith('data:')) {
    handleDataPayload(buffer.trim().slice(5));
  }

  return { textEmitted, functionCalls, modelParts };
}

/** Minimal "thinking" for speed; unknown models fall back to the plain request (see 400 retry). */
function thinkingConfigFor(model: string): Record<string, unknown> {
  if (/gemini-2\.5/.test(model)) return { thinkingConfig: { thinkingBudget: 0 } };
  if (/gemini-3/.test(model)) return { thinkingConfig: { thinkingLevel: 'minimal' } };
  return {};
}

export function createAgentChatSseStream(
  payload: AgentChatPayload,
  env: ResolvedApiEnv
): ReadableStream<Uint8Array> {
  return new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: AgentSseEvent) => {
        controller.enqueue(encodeSseEvent(event));
      };

      const effectiveScope: AgentScope = env.hasExplicitAgentScope
        ? env.agentScope
        : payload.agentScope ?? env.agentScope;

      const streamFallback = (reason: 'offline' | 'quota' = 'offline') => {
        const fallback = buildSearchFallbackReply(payload, effectiveScope);
        send({
          type: 'meta',
          mode: 'search_fallback',
          model: 'catalog-search',
          fallbackReason: reason,
        });
        if (fallback.items.length > 0 || fallback.quote) {
          send({
            type: 'tool',
            tool: 'search_catalog',
            items: fallback.items,
            ...(fallback.quote ? { quote: fallback.quote } : {}),
          });
        }
        // Stream in natural chunks so the UI renders incremental progress smoothly
        const chunkSize = 48;
        for (let i = 0; i < fallback.text.length; i += chunkSize) {
          send({ type: 'delta', text: fallback.text.slice(i, i + chunkSize) });
        }
        send({ type: 'done' });
      };

      try {
        const instant = buildInstantReply(payload, effectiveScope);
        if (instant) {
          send({ type: 'meta', mode: 'gemini', model: 'instant' });
          if (instant.items.length > 0 || instant.quote) {
            send({
              type: 'tool',
              tool: 'search_catalog',
              items: instant.items,
              ...(instant.quote ? { quote: instant.quote } : {}),
            });
          }
          for (let i = 0; i < instant.text.length; i += 48) {
            send({ type: 'delta', text: instant.text.slice(i, i + 48) });
          }
          send({ type: 'done' });
          controller.close();
          return;
        }

        if (!env.geminiApiKey) {
          streamFallback('offline');
          controller.close();
          return;
        }

        const modelsToTry = Array.from(
          new Set([env.geminiModel, env.geminiFallbackModel].filter(Boolean))
        );

        // Keep the context window small: last 8 turns, long assistant answers trimmed.
        const contents: GeminiContent[] = payload.messages.slice(-8).map((m) => ({
          role: m.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: m.role === 'assistant' ? m.text.slice(0, 600) : m.text }],
        }));
        const recentUserText = payload.messages
          .filter((m) => m.role === 'user')
          .slice(-3, -1)
          .map((m) => m.text)
          .join(' ');

        const lastUserMessage =
          payload.messages[payload.messages.length - 1]?.text ?? '';
        const systemInstruction = {
          parts: [
            {
              text: buildSystemInstruction({
                uiLanguage: payload.language,
                selectedCity: payload.selectedCity,
                lastUserMessage,
                scope: effectiveScope,
                recentUserText,
                pageContext: payload.pageContext,
              }),
            },
          ],
        };

        let activeModel = modelsToTry[0];
        let metaSent = false;
        let anyTextEmitted = false;
        let sawQuotaLimit = false;

        for (let round = 0; round < 3; round++) {
          let roundTurn: ParsedGeminiTurn | null = null;
          let fallbackUsed = false;

          for (let mIdx = 0; mIdx < modelsToTry.length; mIdx++) {
            const candidateModel = modelsToTry[mIdx];
            const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
              candidateModel
            )}:streamGenerateContent?alt=sse`;

            const callGemini = (withThinking: boolean) => {
              // Never wait more than 8 s for the model to start answering: try the next model / fallback.
              const abort = new AbortController();
              const timer = setTimeout(() => abort.abort(), 8000);
              return fetch(endpoint, {
                signal: abort.signal,
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  'x-goog-api-key': env.geminiApiKey,
                },
                body: JSON.stringify({
                  systemInstruction,
                  contents,
                  tools: GEMINI_TOOL_DECLARATIONS,
                  generationConfig: {
                    temperature: 0.3,
                    maxOutputTokens: 500,
                    ...(withThinking ? thinkingConfigFor(candidateModel) : {}),
                  },
                }),
              }).finally(() => clearTimeout(timer));
            };

            let upstream: Response;
            try {
              upstream = await callGemini(true);
              // Some models reject the thinking options: retry once without them.
              if (upstream.status === 400) {
                upstream = await callGemini(false);
              }
            } catch {
              continue;
            }

            if (upstream.status === 429) {
              sawQuotaLimit = true;
              fallbackUsed = mIdx > 0 || modelsToTry.length > 1;
              continue;
            }

            if (upstream.status === 404) {
              fallbackUsed = mIdx > 0 || modelsToTry.length > 1;
              continue;
            }

            if (!upstream.ok || !upstream.body) {
              continue;
            }

            activeModel = candidateModel;
            if (!metaSent) {
              send({
                type: 'meta',
                mode: 'gemini',
                model: activeModel,
                ...(fallbackUsed || mIdx > 0 ? { fallbackUsed: true } : {}),
              });
              metaSent = true;
            }

            roundTurn = await consumeGeminiSseStream(upstream.body, (chunk) => {
              anyTextEmitted = true;
              send({ type: 'delta', text: chunk });
            });
            break;
          }

          if (!roundTurn) {
            if (!anyTextEmitted) {
              streamFallback(sawQuotaLimit ? 'quota' : 'offline');
            } else {
              send({ type: 'done' });
            }
            controller.close();
            return;
          }

          if (roundTurn.functionCalls.length === 0) {
            break;
          }

          // Append model turn + local tool results for the next Gemini turn
          contents.push({ role: 'model', parts: roundTurn.modelParts });
          const responseParts: GeminiPart[] = [];
          for (const call of roundTurn.functionCalls) {
            const executed = executeAgentTool(call.name, call.args, payload);
            if (executed.sseEvent) {
              send(executed.sseEvent);
            }
            responseParts.push({
              functionResponse: {
                ...(call.id ? { id: call.id } : {}),
                name: call.name,
                response: executed.response,
              },
            });
          }
          contents.push({ role: 'user', parts: responseParts });
        }

        if (!anyTextEmitted) {
          streamFallback(sawQuotaLimit ? 'quota' : 'offline');
        } else {
          send({ type: 'done' });
        }
        controller.close();
      } catch {
        send({
          type: 'error',
          message:
            payload.language === 'darija'
              ? 'وقع مشكل تقني فالمساعد. عاود جرب من بعد.'
              : "Une erreur s'est produite avec Assistant KriL. Veuillez réessayer.",
        });
        controller.close();
      }
    },
  });
}
