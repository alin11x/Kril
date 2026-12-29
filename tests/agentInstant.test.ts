import { describe, expect, it } from 'vitest';
import { buildInstantReply, validateAgentChatPayload, type AgentChatPayload } from '../api/agent';

const item = (id: string, title: string, city: string, category: string, units: number) => ({
  id,
  title,
  titleDarija: title,
  city,
  category,
  dailyPriceMad: 200,
  cautionMad: 1000,
  availableUnits: units,
  description: '',
  specs: [],
});

function payload(text: string, catalog: ReturnType<typeof item>[]): AgentChatPayload {
  const res = validateAgentChatPayload({
    messages: [{ role: 'user', text }],
    language: 'fr',
    catalog,
    bookings: [],
  });
  if (!res.ok) throw new Error(res.error);
  return res.value;
}

describe('instant replies (no LLM)', () => {
  const catalog = [
    item('cam1', 'Canon EOS R6 caméra', 'Tétouan', 'Photography equipment', 0),
    item('cam2', 'Sony A7 caméra', 'Tanger', 'Photography equipment', 2),
    item('sco1', 'Trottinette électrique', 'Tétouan', 'Electronics', 3),
  ];

  it('answers a catalog search instantly and never shows unrelated gear', () => {
    const r = buildInstantReply(payload('caméra Tanger', catalog), 'kril');
    expect(r).not.toBeNull();
    expect(r!.items.map((i) => i.id)).toEqual(['cam2']);
  });

  it('says a matching item is already booked instead of showing scooters', () => {
    const r = buildInstantReply(payload('caméra Tétouan', catalog), 'kril');
    expect(r).not.toBeNull();
    const ids = r!.items.map((i) => i.id);
    expect(ids).toContain('cam1');
    expect(ids).not.toContain('sco1');
    expect(r!.text).toMatch(/déjà réservé/);
  });

  it('leaves follow-ups and long questions to the LLM', () => {
    expect(buildInstantReply(payload('et le prix pour 3 jours ?', catalog), 'kril')).toBeNull();
    const long = 'je voudrais savoir ' + 'beaucoup de choses '.repeat(8);
    expect(buildInstantReply(payload(long, catalog), 'general')).toBeNull();
  });
});
