import { describe, expect, it } from 'vitest';
import { INITIAL_EQUIPMENT } from '../src/data/mockData';
import {
  matchesEquipmentSearch,
  normalizeSearchText,
} from '../src/lib/search';

describe('search helpers', () => {
  it('normalizes French accents and Arabic letters consistently', () => {
    expect(normalizeSearchText('Caméra Vidéo — Fès')).toBe('camera video fes');
    expect(normalizeSearchText('أكادير وَ خَيْمَة')).toBe('اكادير و خيمه');
  });

  it('matches items ignoring French accents and case', () => {
    const bosch = INITIAL_EQUIPMENT.find((e) =>
      e.title.toLowerCase().includes('bosch')
    );
    expect(bosch).toBeDefined();
    expect(matchesEquipmentSearch(bosch!, 'perforateur bosch')).toBe(true);

    const tetouanItem = INITIAL_EQUIPMENT.find((e) =>
      e.city.toLowerCase().includes('tétouan')
    );
    expect(tetouanItem).toBeDefined();
    expect(matchesEquipmentSearch(tetouanItem!, 'tetouan')).toBe(true);
    expect(matchesEquipmentSearch(tetouanItem!, 'TÉTOUAN')).toBe(true);

    const lighting = INITIAL_EQUIPMENT.find((e) =>
      e.title.toLowerCase().includes('éclairage')
    );
    expect(lighting).toBeDefined();
    expect(matchesEquipmentSearch(lighting!, 'eclairage soiree')).toBe(true);

    expect(
      matchesEquipmentSearch(
        { ...bosch!, city: 'Fès' },
        'fes'
      )
    ).toBe(true);
  });

  it('matches Darija Latin and Arabic script aliases across equipment', () => {
    const camera = INITIAL_EQUIPMENT.find((e) =>
      e.title.toLowerCase().includes('sony')
    );
    const drill = INITIAL_EQUIPMENT.find((e) =>
      e.title.toLowerCase().includes('bosch')
    );
    const tent = INITIAL_EQUIPMENT.find((e) =>
      e.title.toLowerCase().includes('tente')
    );
    const speaker = INITIAL_EQUIPMENT.find((e) =>
      e.title.toLowerCase().includes('jbl')
    );

    expect(matchesEquipmentSearch(camera!, 'كاميرا')).toBe(true);
    expect(matchesEquipmentSearch(drill!, 'شنيور')).toBe(true);
    expect(matchesEquipmentSearch(drill!, 'chniyour')).toBe(true);
    expect(matchesEquipmentSearch(tent!, 'خيمة')).toBe(true);
    expect(matchesEquipmentSearch(tent!, 'khima')).toBe(true);
    expect(matchesEquipmentSearch(speaker!, 'مكبر صوت')).toBe(true);
  });

  it('returns true on blank queries and false on unrelated terms', () => {
    const sample = INITIAL_EQUIPMENT[0];
    expect(matchesEquipmentSearch(sample, '   ')).toBe(true);
    expect(matchesEquipmentSearch(sample, 'sous-marin nucleaire')).toBe(false);
  });
});
