interface Reading {
	lang: string | undefined;
	max: number;
	min: number;
	options: Intl.NumberFormatOptions | undefined;
	value: number;
}

/** Format a gauge value for its locale. The default percent style shows the share of the range. */
export const formatReading = ({ lang, max, min, options, value }: Reading) => {
	const format: Intl.NumberFormatOptions = { style: "percent", ...options };
	// Like the native bar, keep the value inside the range. An empty range reads as full.
	const top = Math.max(max, min);
	const clamped = Math.min(Math.max(value, min), top);
	const share = top > min ? (clamped - min) / (top - min) : 1;
	return new Intl.NumberFormat(lang, format).format(format.style === "percent" ? share : clamped);
};

/** The shown reading as aria-valuetext when it is plain text. */
export const readingText = (node: unknown) =>
	typeof node === "string" || typeof node === "number" ? String(node) : undefined;
