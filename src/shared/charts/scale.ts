/** Whether a sample has a reading. API data can hold null, nothing or NaN in place of one. */
export const known = (value: number | null | undefined): value is number => Number.isFinite(value);

// Up to four round steps leave enough room between the labels. Whole numbers, such as orders, never
// get a step of half an order.
const roundStep = (span: number, whole: boolean) => {
	const power = 10 ** Math.floor(Math.log10(span / 4));
	const factor = [1, 1.5, 2, 2.5, 5].find((n) => 4 * n * power >= span && (!whole || Number.isInteger(n * power)));
	return (factor ?? 10) * power;
};

/** Leaves out the noise of binary fractions, so 3 * 0.1 is 0.3 and there is no negative zero. */
export const tidy = (value: number) => Number(value.toPrecision(12));

interface Limits {
	max?: number | undefined;
	min?: number | undefined;
}

/**
 * Scale that holds every value, and the round values to label on it. A limit that is not given
 * includes zero and lands on a round value.
 */
export const roundScale = (values: readonly number[], { max, min }: Limits) => {
	const low = min ?? Math.min(0, ...values);
	const high = max ?? Math.max(0, ...values);
	// Nothing to show, or every value sits below a given minimum.
	const empty = max === undefined && high <= low;
	const span = empty ? 1 : tidy(high - low);
	const step = roundStep(span, [low, high, ...values].every(Number.isInteger));
	const bottom = min ?? tidy(Math.floor(tidy(low / step)) * step);
	const top = empty ? low + step : (max ?? tidy(Math.ceil(tidy(high / step)) * step));
	const first = Math.ceil(tidy(bottom / step));
	const count = Math.floor(tidy(top / step)) - first + 1;
	return {
		max: top,
		min: bottom,
		ticks: Array.from({ length: Math.max(0, count) }, (_, index) => tidy((first + index) * step)),
	};
};
