import { describe, expect, it } from 'vitest';
import { formatUnits, groupDigits, parseUnits } from './units.js';

describe('parseUnits', () => {
	it('converts 1 to raw units for common decimals', () => {
		expect(parseUnits('1', 6)).toBe('1000000');
		expect(parseUnits('1', 8)).toBe('100000000');
		expect(parseUnits('1', 18)).toBe('1000000000000000000');
	});

	it('converts fractional values without precision loss', () => {
		expect(parseUnits('0.5', 18)).toBe('500000000000000000');
		expect(parseUnits('.5', 6)).toBe('500000');
		expect(parseUnits('1.000001', 6)).toBe('1000001');
		expect(parseUnits('12345.6789', 4)).toBe('123456789');
	});

	it('expands scientific notation exactly beyond Number.MAX_SAFE_INTEGER', () => {
		expect(parseUnits('1e18', 0)).toBe('1000000000000000000');
		expect(parseUnits('1e6', 0)).toBe('1000000');
		expect(parseUnits('1e-6', 6)).toBe('1');
		expect(parseUnits('1.5e3', 18)).toBe('1500000000000000000000');
		expect(parseUnits('123456789123456789123456789e10', 0)).toBe(
			'1234567891234567891234567890000000000'
		);
		expect(parseUnits('5e-3', 18)).toBe('5000000000000000');
	});

	it('keeps negative values and rejects negative zero', () => {
		expect(parseUnits('-1.5', 18)).toBe('-1500000000000000000');
		expect(parseUnits('-0.000001', 6)).toBe('-1');
		expect(parseUnits('-0', 6)).toBe('0');
	});

	it('trims surrounding whitespace', () => {
		expect(parseUnits(' 1 ', 6)).toBe('1000000');
	});

	it('rejects invalid input', () => {
		expect(() => parseUnits('', 18)).toThrow();
		expect(() => parseUnits('-', 18)).toThrow();
		expect(() => parseUnits('abc', 18)).toThrow();
		expect(() => parseUnits('1.2.3', 18)).toThrow();
		expect(() => parseUnits('--1', 18)).toThrow();
	});

	it('rejects fractions exceeding decimals instead of truncating', () => {
		expect(() => parseUnits('0.0000001', 6)).toThrow(/소수 자릿수/);
	});

	it('rejects invalid decimals', () => {
		expect(() => parseUnits('1', -1)).toThrow(/decimals/);
		expect(() => parseUnits('1', 1.5)).toThrow(/decimals/);
	});
});

describe('formatUnits', () => {
	it('converts raw units back to human readable values', () => {
		expect(formatUnits('1000000', 6)).toBe('1');
		expect(formatUnits('1000000000000000000', 18)).toBe('1');
		expect(formatUnits('500000000000000000', 18)).toBe('0.5');
	});

	it('strips trailing zeros in the fraction', () => {
		expect(formatUnits('1500000', 6)).toBe('1.5');
		expect(formatUnits('1000001', 6)).toBe('1.000001');
		expect(formatUnits('1000000000000000000', 18)).toBe('1');
	});

	it('accepts scientific notation on the raw side', () => {
		expect(formatUnits('1e18', 18)).toBe('1');
		expect(formatUnits('15e5', 6)).toBe('1.5');
	});

	it('handles zero and small raw amounts', () => {
		expect(formatUnits('0', 18)).toBe('0');
		expect(formatUnits('1', 18)).toBe('0.000000000000000001');
	});

	it('round-trips through parseUnits', () => {
		for (const value of ['1', '1.5', '0.000001', '123456.789']) {
			expect(formatUnits(parseUnits(value, 6), 6)).toBe(value.replace(/^(-?)0+(\d)/, '$1$2'));
		}
	});

	it('supports negative values', () => {
		expect(formatUnits('-1000000', 6)).toBe('-1');
		expect(formatUnits('-1', 6)).toBe('-0.000001');
	});

	it('rejects non-integer raw values', () => {
		expect(() => formatUnits('1.5', 18)).toThrow(/정수/);
	});
});

describe('groupDigits', () => {
	it('adds thousands separators', () => {
		expect(groupDigits('1000000000000000000')).toBe('1,000,000,000,000,000,000');
		expect(groupDigits('1000000')).toBe('1,000,000');
		expect(groupDigits('123')).toBe('123');
		expect(groupDigits('1.000001')).toBe('1.000001');
	});
});
