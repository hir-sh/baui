// Every number and date goes through Intl, so the Arabic store reads in Arabic digits.
const utc = (day: number, hour = 0, minute = 0) => new Date(Date.UTC(2026, 11, day, hour, minute));

// Some locales write US$. The store only sells in dollars, so every locale shows the plain sign.
const dollars = (format: Intl.NumberFormat) => (value: number) =>
	format
		.formatToParts(value)
		.map((part) => (part.type === "currency" ? "$" : part.value))
		.join("");

export const formats = (locale: string) => {
	const currency = { style: "currency", currency: "USD", currencyDisplay: "narrowSymbol" } as const;
	const whole = new Intl.NumberFormat(locale, { ...currency, maximumFractionDigits: 0 });
	const cents = new Intl.NumberFormat(locale, currency);
	const plain = new Intl.NumberFormat(locale);
	const code = new Intl.NumberFormat(locale, { useGrouping: false });
	const rules = new Intl.PluralRules(locale);
	const short = new Intl.DateTimeFormat(locale, { month: "short", day: "numeric", timeZone: "UTC" });
	const medium = new Intl.DateTimeFormat(locale, {
		day: "numeric",
		month: "short",
		year: "numeric",
		timeZone: "UTC",
	});
	const clock = new Intl.DateTimeFormat(locale, { hour: "numeric", minute: "2-digit", timeZone: "UTC" });
	const stamp = new Intl.DateTimeFormat(locale, {
		month: "short",
		day: "numeric",
		hour: "numeric",
		minute: "2-digit",
		timeZone: "UTC",
	});
	return {
		locale,
		money: dollars(whole),
		price: dollars(cents),
		count: (value: number) => plain.format(value),
		code: (value: number) => code.format(value),
		rule: (value: number) => rules.select(value),
		percent: (value: number, digits = 1) =>
			new Intl.NumberFormat(locale, {
				style: "percent",
				minimumFractionDigits: digits,
				maximumFractionDigits: digits,
			}).format(value / 100),
		day: (day: number) => short.format(utc(day)),
		date: (day: number) => medium.format(utc(day)),
		days: (from: number, to: number) => short.formatRange(utc(from), utc(to)),
		range: (from: number, to: number) => medium.formatRange(utc(from), utc(to)),
		time: (day: number, hour: number, minute = 0) => clock.format(utc(day, hour, minute)),
		stamp: (day: number, hour: number, minute = 0) => stamp.format(utc(day, hour, minute)),
	};
};

export type Formats = ReturnType<typeof formats>;

/** Formatted figures for the chart's text summary. */
export interface ChartSummary {
	range: string;
	total: string;
	previous: string;
	peak: string;
	day: string;
}

/** Picks the locale's plural form, such as Arabic's two, few and many. A # stands for the number. */
export const plural = (
	f: Formats,
	count: number,
	forms: Partial<Record<Intl.LDMLPluralRule, string>> & { other: string },
) => (forms[f.rule(count)] ?? forms.other).replace("#", f.count(count));

// Days count through December 2026: 14 is December 14, and 32 is January 1.
export const iso = (day: number) => utc(day).toISOString().slice(0, 10);
export const isoTime = (day: number, hour: number, minute = 0) => utc(day, hour, minute).toISOString().slice(0, 16);
export const dayNumber = (date: string) => Math.round((Date.parse(date.slice(0, 10)) - utc(0).getTime()) / 86_400_000);
