import { describe, expect, it } from 'vitest';
import { toCsv } from '../csv';

describe('toCsv', () => {
  it('produces BOM + CRLF + ; separator', () => {
    expect(toCsv(['a', 'b'], [[1, 2], [3, 4]])).toBe('\ufeffa;b\r\n1;2\r\n3;4');
  });

  it('escapes semicolons, quotes and newlines; doubles embedded quotes', () => {
    expect(toCsv(['h'], [['x;y'], ['say "hi"'], ['line1\nline2']])).toBe(
      '\ufeffh\r\n"x;y"\r\n"say ""hi"""\r\n"line1\nline2"',
    );
  });

  it('formats numbers via String()', () => {
    expect(toCsv(['v'], [[1234.5], [-0.02]])).toBe('\ufeffv\r\n1234.5\r\n-0.02');
  });

  it('serializes the default-scenario amortization table identically to the pre-refactor shape', () => {
    // one row in the exact shape AmortizationSection exports (1 decimalless year,
    // 2-decimal money columns) — pins the format against accidental change
    const rows = [[1, '1011.54', '84.30', '1250.00', '688.24', '0.00', '498311.76']];
    const headers = ['Jahr', 'Zahlung/Jahr', 'Rate/Monat', 'Zins', 'Tilgung', 'Sondertilgung', 'Restschuld'];
    expect(toCsv(headers, rows as unknown as (string | number)[][])).toBe(
      '\ufeffJahr;Zahlung/Jahr;Rate/Monat;Zins;Tilgung;Sondertilgung;Restschuld\r\n' +
      '1;1011.54;84.30;1250.00;688.24;0.00;498311.76',
    );
  });
});
