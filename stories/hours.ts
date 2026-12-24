// Orders peak before noon and in the evening, and weekends are busier.
const orders = (day: number, hour: number) => {
	const peak = (at: number, width: number, height: number) => height * Math.exp(-(((hour - at) / width) ** 2));
	const usual = peak(11, 3.2, 20) + peak(19.5, 2.4, 27) + ((hour * 3 + day * 2) % 5) - 2;
	return Math.max(0, Math.round((day > 4 ? 1.5 : 1) * usual));
};

const utc = (day: number, hour = 0) => Date.UTC(2026, 11, 7 + day, hour);

/** Orders by weekday and hour, named in one language. Arabic has no short weekdays, only single letters. */
export const orderHours = (lang: string, weekday: "narrow" | "short" = "short") => {
	const names = new Intl.DateTimeFormat(lang, { weekday: "long", timeZone: "UTC" });
	const ticks = new Intl.DateTimeFormat(lang, { weekday, timeZone: "UTC" });
	const clock = new Intl.DateTimeFormat(lang, { hour: "numeric", timeZone: "UTC" });
	const hours = Array.from({ length: 24 }, (_, hour) => hour);
	return {
		columns: hours.map((hour) => clock.format(utc(0, hour))),
		data: Array.from({ length: 7 }, (_, day) => ({
			label: names.format(utc(day)),
			tickLabel: ticks.format(utc(day)),
			values: hours.map((hour) => orders(day, hour)),
		})),
	};
};
