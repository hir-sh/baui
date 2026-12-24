import * as Ui from "../../../src";
import { busyHours, type Range, spans } from "../data/stats";
import { Card } from "../parts";
import { dateOf, useText } from "../text";
import { allNumbers, orderForms } from "../words";

export const Hours = ({ range }: { range: Range }) => {
	const { arabic, locale, of, plural, say, time, weekday } = useText();
	const grid = busyHours(spans(range).now);
	const starts = Array.from({ length: 9 }, (_, index) => (index + 3) * 120);
	const totals = starts.map((_, slot) => grid.reduce((total, row) => total + (row[slot] ?? 0), 0));
	const busiest = starts[totals.indexOf(Math.max(...totals))] ?? 0;
	const span = [time(busiest), time(busiest + 120)] as const;
	// The short names of Arabic are the full ones, which do not fit beside each other on a phone.
	const short = new Intl.DateTimeFormat(locale, { weekday: arabic ? "narrow" : "short", timeZone: "UTC" });
	return (
		<Card id="hours" title={say("When people order", "متى يطلب الناس")}>
			<Ui.Heatmap
				caption={say("Orders by weekday and hour", "الطلبات حسب اليوم والساعة")}
				columnLabel={say("From", "من الساعة")}
				columns={starts.map((start) => time(start))}
				data={grid.map((values, day) => ({
					label: weekday(day),
					tickLabel: short.format(dateOf(day)),
					values,
				}))}
				detailsLabel={of(allNumbers)}
				formatValue={(value) => plural(value, ...orderForms)}
				summary={say(
					`Most orders come between ${span[0]} and ${span[1]}.`,
					`تأتي معظم الطلبات بين ${span[0]} و${span[1]}.`,
				)}
				valueLabel={say("Orders", "الطلبات")}
			/>
		</Card>
	);
};
