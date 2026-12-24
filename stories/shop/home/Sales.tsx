import { useState } from "react";

import * as Ui from "../../../src";
import { between, change, months, revenue, series } from "../data/stats";
import { useTrend } from "../parts";
import { useText } from "../text";

type Range = "fortnight" | "week" | "year";

const useSales = (range: Range) => {
	const { day, month } = useText();
	if (range === "year") {
		const [current, before] = [months(12), months(12, 12)];
		return {
			data: current.map(({ from, orders: list }, index) => ({
				label: month(from),
				value: revenue(list),
				comparison: revenue(before[index]?.orders ?? []),
			})),
			total: revenue(between(-364, 0)),
			previous: revenue(between(-729, -365)),
		};
	}
	const days = range === "week" ? 7 : 14;
	const before = series(1 - 2 * days, -days);
	return {
		data: series(1 - days, 0).map(({ from, value }, index) => ({
			label: day(from),
			value,
			comparison: before[index]?.value ?? null,
		})),
		total: revenue(between(1 - days, 0)),
		previous: revenue(between(1 - 2 * days, -days)),
	};
};

export const Sales = () => {
	const { money, say, thousands } = useText();
	const trend = useTrend();
	const [range, setRange] = useState<Range>("fortnight");
	const { data, previous, total } = useSales(range);
	const names = { week: say("Week", "أسبوع"), fortnight: say("2 weeks", "أسبوعان"), year: say("Year", "سنة") };
	return (
		<Ui.Panel aria-labelledby="sales-title">
			<Ui.PanelHeader>
				<Ui.Heading id="sales-title">{say("Sales", "المبيعات")}</Ui.Heading>
				<Ui.Segmented
					aria-label={say("Time", "الفترة")}
					options={(["week", "fortnight", "year"] as const).map((id) => ({ label: names[id], value: id }))}
					value={range}
					onValueChange={(next) => {
						setRange(next === "week" || next === "year" ? next : "fortnight");
					}}
				/>
			</Ui.PanelHeader>
			<Ui.Metric
				label={<Ui.VisuallyHidden>{names[range]}</Ui.VisuallyHidden>}
				tone="neutral"
				trend={trend(change(total, previous))}
				value={money(total)}
			/>
			<Ui.Chart
				caption={say("Sales in pounds", "المبيعات بالجنيه")}
				columnLabel={range === "year" ? say("Month", "الشهر") : say("Day", "اليوم")}
				comparisonLabel={say("Before", "قبل ذلك")}
				data={data}
				detailsLabel={say("Show all numbers", "عرض كل الأرقام")}
				formatTick={thousands}
				formatValue={money}
				summary={say(
					`${money(total)} now, ${money(previous)} in the period before.`,
					`${money(total)} الآن مقابل ${money(previous)} في الفترة السابقة.`,
				)}
				valueLabel={say("Sales", "المبيعات")}
				variant="line"
				overview
			/>
		</Ui.Panel>
	);
};
