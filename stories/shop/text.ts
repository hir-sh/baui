import { createContext, use } from "react";

/** The same words in English and Arabic. They stand side by side, so no translation gets lost. */
export type Pair = readonly [en: string, ar: string];

// Days count from today, Monday, December 14, 2026: -1 is yesterday. A fixed day keeps the pictures equal.
export const dateOf = (day: number, minutes = 0) => new Date(Date.UTC(2026, 11, 14 + day, 0, minutes));
export const iso = (day: number) => dateOf(day).toISOString().slice(0, 10);
export const isoTime = (day: number, minutes: number) => dateOf(day, minutes).toISOString().slice(0, 16);
export const dayOf = (date: string) => Math.round((Date.parse(date.slice(0, 10)) - dateOf(0).getTime()) / 86_400_000);
export const now = 9 * 60 + 40;

type Forms = Partial<Record<Intl.LDMLPluralRule, string>> & { other: string };

/** Amounts in pounds. */
const amounts = (locale: string) => {
	// Arabic writes "UK£" beside other currencies. This shop has only one.
	const symbol = (amount: string) => amount.replace("UK£", "£");
	const pounds = { style: "currency", currency: "GBP", currencyDisplay: "narrowSymbol" } as const;
	const whole = new Intl.NumberFormat(locale, { ...pounds, maximumFractionDigits: 0 });
	const pence = new Intl.NumberFormat(locale, pounds);
	const short = new Intl.NumberFormat(locale, { ...pounds, notation: "compact", maximumFractionDigits: 1 });
	return {
		money: (value: number) => symbol(whole.format(value)),
		price: (value: number) => symbol(pence.format(value)),
		/** What a product costs: £449, but £19.50. */
		tag: (value: number) => symbol((Number.isInteger(value) ? whole : pence).format(value)),
		thousands: (value: number) => symbol(short.format(value)),
	};
};

/** Days, months and times. A day is counted from today. */
const calendar = (locale: string) => {
	const dates = (options: Intl.DateTimeFormatOptions) =>
		new Intl.DateTimeFormat(locale, { timeZone: "UTC", ...options });
	const relative = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
	const day = dates({ day: "numeric", month: "short" });
	const past = dates({ day: "numeric", month: "short", year: "numeric" });
	const date = dates({ day: "numeric", month: "long", year: "numeric" });
	const weekday = dates({ weekday: "long" });
	const month = dates({ month: "short" });
	const clock = dates({ hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
	/** Today and yesterday by name, the last days by weekday, everything before by date, with the year once it is over. */
	const near = (value: number) => {
		if (value > -2 && value < 2) {
			return relative.format(value, "day");
		}
		const at = dateOf(value);
		if (value > -7 && value < 7) {
			return weekday.format(at);
		}
		return (at.getUTCFullYear() === dateOf(0).getUTCFullYear() ? day : past).format(at);
	};
	return {
		day: (value: number) => day.format(dateOf(value)),
		date: (value: number) => date.format(dateOf(value)),
		days: (from: number, to: number) => day.formatRange(dateOf(from), dateOf(to)),
		weekday: (value: number) => weekday.format(dateOf(value)),
		month: (value: number) => month.format(dateOf(value)),
		time: (minutes: number) => clock.format(dateOf(0, minutes)),
		near,
		/** The same with a capital letter, for a line of its own. */
		when: (value: number) => {
			const name = near(value);
			return name.charAt(0).toLocaleUpperCase(locale) + name.slice(1);
		},
	};
};

const texts = (arabic: boolean) => {
	const locale = arabic ? "ar-EG" : "en-GB";
	const plain = new Intl.NumberFormat(locale);
	const code = new Intl.NumberFormat(locale, { useGrouping: false });
	const percent = new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 1 });
	const signed = new Intl.NumberFormat(locale, {
		style: "percent",
		maximumFractionDigits: 1,
		signDisplay: "exceptZero",
	});
	const rules = new Intl.PluralRules(locale);
	const lists = new Intl.ListFormat(locale);
	return {
		arabic,
		locale,
		say: (en: string, ar: string) => (arabic ? ar : en),
		of: ([en, ar]: Pair) => (arabic ? ar : en),
		...amounts(locale),
		...calendar(locale),
		count: (value: number) => plain.format(value),
		code: (value: number) => code.format(value),
		percent: (share: number) => percent.format(share),
		change: (share: number) => signed.format(share),
		/** Puts a comma of the language between short facts, such as a day and a time. */
		join: (...facts: readonly string[]) => facts.join(arabic ? "، " : ", "),
		list: (items: readonly string[]) => lists.format(items),
		/** Picks the plural form of the locale, such as Arabic's two, few and many. A # stands for the number. */
		plural: (value: number, en: Forms, ar: Forms) => {
			const forms = arabic ? ar : en;
			return (forms[rules.select(value)] ?? forms.other).replace("#", plain.format(value));
		},
	};
};

export const english = texts(false);
export const arabic = texts(true);

export type Texts = typeof english;
export const TextContext = createContext<Texts>(english);
export const useText = () => use(TextContext);
