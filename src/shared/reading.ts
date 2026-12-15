interface Reading {
	lang: string | undefined;
	max: number;
	min: number;
	options: Intl.NumberFormatOptions | undefined;
	value: number;
}

type Range = Pick<Reading, "max" | "min" | "value">;

// Like the native bar, keep the value inside the range.
const clamp = ({ max, min, value }: Range) => Math.min(Math.max(value, min), Math.max(max, min));

/** Where a value sits in its range, from 0 to 1. An empty range reads as full. */
export const shareOf = (range: Range) => {
	const top = Math.max(range.max, range.min);
	return top > range.min ? (clamp(range) - range.min) / (top - range.min) : 1;
};

/** Format a gauge value for its locale. The default percent style shows the share of the range. */
export const formatReading = ({ lang, options, ...range }: Reading) => {
	const format: Intl.NumberFormatOptions = { style: "percent", ...options };
	return new Intl.NumberFormat(lang, format).format(format.style === "percent" ? shareOf(range) : clamp(range));
};

/** The shown reading as aria-valuetext when it is plain text. */
export const readingText = (node: unknown) =>
	typeof node === "string" || typeof node === "number" ? String(node) : undefined;
