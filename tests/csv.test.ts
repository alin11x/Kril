import { describe, expect, it } from 'vitest';
import { escapeCsvCell, toCsv } from '../src/lib/csv';
import { computeKpis } from '../src/lib/kpi';

describe('csv', () => {
  it('quotes commas, quotes and newlines', () => {
    expect(escapeCsvCell('a,b')).toBe('"a,b"');
    expect(escapeCsvCell('say "hi"')).toBe('"say ""hi"""');
  });
  it('neutralises formula injection', () => {
    expect(escapeCsvCell('=SUM(A1)')).toBe("'=SUM(A1)");
    expect(escapeCsvCell('@cmd')).toBe("'@cmd");
    expect(escapeCsvCell(-5)).toBe('-5');
  });
  it('starts with a BOM and uses CRLF', () => {
    const out = toCsv(['a', 'b'], [[1, 'x']]);
    expect(out.startsWith('\uFEFF')).toBe(true);
    expect(out).toContain('a,b\r\n1,x');
  });
});

describe('kpi', () => {
  it('handles empty data', () => {
    const k = computeKpis([], []);
    expect(k.totalBookings).toBe(0);
    expect(k.gmvMad).toBe(0);
    expect(k.perDay).toHaveLength(14);
  });
});
