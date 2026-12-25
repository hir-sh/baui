type Notes = readonly [error: string, warning: string, info: string, gray: string];

const tones = ["error", "warning", "info", "gray"] as const;
// Days before the last one, from the error to the day without a check.
const days = [31, 12, 50, 77];

/** Ninety days of checks up to December 14, 2026, named in one language. Four of them have a note. */
export const uptime = (lang: string, notes: Notes) => {
	const name = new Intl.DateTimeFormat(lang, { day: "numeric", month: "long", timeZone: "UTC" });
	return Array.from({ length: 90 }, (_, index) => {
		const label = name.format(Date.UTC(2026, 11, 14 - 89 + index));
		const at = days.indexOf(89 - index);
		const [note, tone] = [notes[at], tones[at]];
		return note !== undefined && tone ? { label, note, tone } : { label };
	});
};
