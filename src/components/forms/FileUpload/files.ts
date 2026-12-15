export interface Limits {
	accept: string | undefined;
	countError: string | undefined;
	maxFiles: number | undefined;
	maxSize: number | undefined;
	sizeError: ((file: File) => string) | undefined;
	typeError: ((file: File) => string) | undefined;
}

const units = ["byte", "kilobyte", "megabyte", "gigabyte"] as const;

/** Format a size with the largest unit below 1000, in the caller's locale. */
export const formatSize = (bytes: number, locale: string | undefined) => {
	// Pick the unit after rounding, so 999,999 bytes read as 1 MB rather than 1,000 kB.
	const rounded = Number(bytes.toPrecision(3));
	const step = Math.min(units.length - 1, Math.floor(Math.log10(Math.max(rounded, 1)) / 3));
	return new Intl.NumberFormat(locale, {
		style: "unit",
		unit: units[step],
		unitDisplay: "short",
		maximumFractionDigits: step < 2 ? 0 : 1,
	}).format(bytes / 1000 ** step);
};

const matches = (pattern: string, file: File) => {
	if (pattern.startsWith(".")) {
		return file.name.toLowerCase().endsWith(pattern);
	}
	if (pattern.endsWith("/*")) {
		return file.type.toLowerCase().startsWith(pattern.slice(0, -1));
	}
	return file.type.toLowerCase() === pattern;
};

// Follow the browser's accept rules: extensions, exact types and type/* groups. An empty list takes anything.
const accepts = (accept: string, file: File) => {
	const rules = accept
		.split(",")
		.map((rule) => rule.trim().toLowerCase())
		.filter((rule) => rule !== "");
	return rules.length === 0 || rules.some((pattern) => matches(pattern, file));
};

const problem = (file: File, { accept, maxSize, sizeError, typeError }: Limits) => {
	if (typeError !== undefined && accept !== undefined && !accepts(accept, file)) {
		return typeError(file);
	}
	if (sizeError !== undefined && maxSize !== undefined && file.size > maxSize) {
		return sizeError(file);
	}
	return undefined;
};

/** Check each file and the count. The first message blocks submission. */
export const review = (files: File[], limits: Limits) => {
	const problems = files.map((file) => problem(file, limits));
	const count = limits.maxFiles !== undefined && files.length > limits.maxFiles ? limits.countError : undefined;
	const message = count ?? problems.find((entry) => entry !== undefined) ?? "";
	return { count, invalid: message === "" ? undefined : true, message, problems };
};
