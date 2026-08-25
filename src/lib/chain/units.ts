const PLAIN_DECIMAL_RE = /^(?:\d+(?:\.\d*)?|\.\d+)$/;
const SCIENTIFIC_RE = /^(\d+(?:\.\d*)?|\.\d+)[eE]([+-]?\d+)$/;
const RAW_INTEGER_RE = /^\d+$/;
const ZERO_RE = /^0*$/;

function assertDecimals(decimals: number): void {
	if (!Number.isInteger(decimals) || decimals < 0) throw new Error('올바르지 않은 decimals입니다.');
}

// 1.5e3 -> 1500, 1e18 -> 1000000000000000000, 5e-3 -> 0.005 (BigInt 정밀도 유지)
function expandScientific(input: string): string {
	const match = SCIENTIFIC_RE.exec(input);
	if (!match) return input;

	const exponent = Number(match[2]);
	const mantissa = match[1];
	const dotIndex = mantissa.indexOf('.');
	const integerLength = dotIndex === -1 ? mantissa.length : dotIndex;
	const digits = mantissa.replace('.', '');
	const pointIndex = integerLength + exponent;

	if (pointIndex >= digits.length) {
		return `${digits}${'0'.repeat(pointIndex - digits.length)}`;
	}
	if (pointIndex <= 0) {
		return `0.${'0'.repeat(-pointIndex)}${digits}`;
	}
	return `${digits.slice(0, pointIndex)}.${digits.slice(pointIndex)}`;
}

export function parseUnits(value: string, decimals: number): string {
	assertDecimals(decimals);

	const trimmed = value.trim();
	if (!trimmed || trimmed === '-' || trimmed === '+') throw new Error('변환할 값을 입력하세요.');

	const negative = trimmed.startsWith('-');
	const unsigned = expandScientific(trimmed.replace(/^[+-]/, ''));

	if (!PLAIN_DECIMAL_RE.test(unsigned)) {
		throw new Error('숫자 형식이 올바르지 않습니다. 예: 1, 1.5, 1e18');
	}

	const [integerPart, fractionPart = ''] = unsigned.split('.');
	if (fractionPart.length > decimals) {
		throw new Error(`소수 자릿수는 최대 ${decimals}자리까지 지원합니다.`);
	}

	const raw = `${integerPart}${fractionPart.padEnd(decimals, '0')}`.replace(/^0+(?=\d)/, '');
	const signedZero = negative && !ZERO_RE.test(raw);
	return `${signedZero ? '-' : ''}${raw}`;
}

export function formatUnits(value: string, decimals: number): string {
	assertDecimals(decimals);

	const trimmed = value.trim();
	if (!trimmed || trimmed === '-') throw new Error('변환할 값을 입력하세요.');

	const negative = trimmed.startsWith('-');
	const unsigned = expandScientific(trimmed.replace(/^[+-]/, ''));

	if (!RAW_INTEGER_RE.test(unsigned)) {
		throw new Error('최소 단위 값은 정수여야 합니다. 예: 1000000 또는 1e6');
	}

	if (decimals === 0) {
		const normalized = unsigned.replace(/^0+(?=\d)/, '');
		return `${negative && !ZERO_RE.test(normalized) ? '-' : ''}${normalized}`;
	}

	const padded = unsigned.padStart(decimals + 1, '0');
	const integerPart = padded.slice(0, -decimals).replace(/^0+(?=\d)/, '');
	const fractionPart = padded.slice(-decimals).replace(/0+$/, '');
	const signedZero = negative && !ZERO_RE.test(padded);

	return `${signedZero ? '-' : ''}${integerPart}${fractionPart ? `.${fractionPart}` : ''}`;
}

export function groupDigits(value: string): string {
	const [integerPart, fractionPart] = value.split('.');
	const grouped = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
	return fractionPart ? `${grouped}.${fractionPart}` : grouped;
}
