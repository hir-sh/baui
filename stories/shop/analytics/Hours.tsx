import * as Ui from "../../../src";
import { between, busyHours } from "../data/stats";
import { Card } from "../parts";
import { dateOf, useText } from "../text";
import { type Range, ranges, useWords } from "./ranges";

export const Hours = ({ range }: { range: Range }) => {
	const { plural, say, time, weekday } = useText();
	const words = useWords();
	const grid = busyHours(between(1 - ranges[range], 0));
	const starts = Array.from({ length: 9 }, (_, index) => (index + 3) * 120);
	const short = new Intl.DateTimeFormat(useText().locale, { weekday: "short", timeZone: "UTC" });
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
				detailsLabel={words.details}
				formatValue={(value) =>
					plural(
						value,
						{ one: "# order", other: "# orders" },
						{ zero: "لا طلبات", one: "طلب واحد", two: "طلبان", few: "# طلبات", other: "# طلبًا" },
					)
				}
				summary={say(
					`Most orders come between ${time(20 * 60)} and ${time(22 * 60)}.`,
					`تأتي معظم الطلبات بين ${time(20 * 60)} و${time(22 * 60)}.`,
				)}
				valueLabel={say("Orders", "الطلبات")}
			/>
		</Card>
	);
};
