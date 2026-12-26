import { describe, expect, it } from 'vitest';
import { buildSystemInstruction } from '../api/agent/prompt';
import { validateAgentChatPayload } from '../api/agent';

const base = { uiLanguage: 'fr' as const, selectedCity: 'ALL', scope: 'general' as const };

describe('agent prompt', () => {
  it('stays compact (the full prompt used to be ~20k characters)', () => {
    const p = buildSystemInstruction({ ...base, lastUserMessage: 'Bonjour, quelle est la caution ?' });
    expect(p.length).toBeLessThan(11000);
  });

  it('adds the page context so "this item" can be resolved', () => {
    const p = buildSystemInstruction({
      ...base,
      lastUserMessage: 'et le prix pour 3 jours ?',
      pageContext: { openItemTitle: 'DJI Ronin RS3', openItemId: 'eq1', cartTitles: ['Trépied'] },
    });
    expect(p).toContain('DJI Ronin RS3');
    expect(p).toContain('Trépied');
  });

  it('only includes the glossary for Darija messages', () => {
    const fr = buildSystemInstruction({ ...base, lastUserMessage: 'Je cherche une caméra' });
    const dj = buildSystemInstruction({ ...base, lastUserMessage: 'bghit nkri kamira' });
    expect(fr).not.toContain('DARIJA GLOSSARY');
    expect(dj).toContain('DARIJA GLOSSARY');
  });

  it('validates and sanitizes pageContext', () => {
    const res = validateAgentChatPayload({
      messages: [{ role: 'user', text: 'salut' }],
      language: 'fr',
      catalog: [],
      bookings: [],
      pageContext: { view: 'marketplace', openItemTitle: 'X'.repeat(500), cartTitles: ['a', 3, 'b'] },
    });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.value.pageContext?.openItemTitle?.length).toBe(160);
      expect(res.value.pageContext?.cartTitles).toEqual(['a', 'b']);
    }
  });
});
