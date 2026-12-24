import { useState } from "react";

import * as Ui from "../../../src";
import { change, type Range, revenue, spans } from "../data/stats";
import { useTrend } from "../parts";
import { SalesChart } from "../SalesChart";
import { useText } from "../text";
import { rangeNames } from "../words";

export const Sales = () => {
	const { money, of, say } = useText();
	const trend = useTrend();
	const [range, setRange] = useState<Range>("fortnight");
	const { before, now } = spans(range);
	const [total, previous] = [revenue(now), revenue(before)];
	return (
		<Ui.Panel aria-labelledby="sales-title">
			<Ui.PanelHeader>
				<Ui.Heading id="sales-title">{say("Sales", "المبيعات")}</Ui.Heading>
				<Ui.Segmented
					aria-label={say("Time", "الفترة")}
					options={(["week", "fortnight", "year"] as const).map((id) => ({
						label: of(rangeNames[id]),
						value: id,
					}))}
					value={range}
					onValueChange={(next) => {
						setRange(next === "week" || next === "year" ? next : "fortnight");
					}}
				/>
			</Ui.PanelHeader>
			<Ui.Metric
				label={<Ui.VisuallyHidden>{of(rangeNames[range])}</Ui.VisuallyHidden>}
				tone="neutral"
				trend={trend(change(total, previous))}
				value={money(total)}
			/>
			<SalesChart
				range={range}
				summary={say(
					`${money(total)} now, ${money(previous)} in the period before.`,
					`${money(total)} الآن مقابل ${money(previous)} في الفترة السابقة.`,
				)}
				valueLabel={say("Sales", "المبيعات")}
				overview
			/>
		</Ui.Panel>
	);
};
