import * as Ui from "../../../src";
import type { Order } from "../data/order";
import { average, change, type Range, ranges, returned, revenue, series, spans } from "../data/stats";
import { useTrend } from "../parts";
import { useText } from "../text";

export const Figures = ({ range }: { range: Range }) => {
	const { count, money, percent, say } = useText();
	const trend = useTrend();
	const { before, now } = spans(range);
	const { days, step } = ranges[range];
	// Single days jump too much for a line this small.
	const line = (measure: (list: readonly Order[]) => number) =>
		series(1 - days, 0, Math.max(step, 2), measure).map(({ value }) => value);
	const share = (list: readonly Order[]) => (list.length ? returned(list).length / list.length : 0);
	const figures = [
		{ id: "sales", label: say("Sales", "المبيعات"), measure: revenue, format: money, tone: "lavender" },
		{ id: "orders", label: say("Orders", "الطلبات"), measure: (list) => list.length, format: count, tone: "mint" },
		{ id: "average", label: say("Average order", "متوسط الطلب"), measure: average, format: money, tone: "blue" },
		{ id: "returns", label: say("Sent back", "المرتجعات"), measure: share, format: percent, tone: "peach" },
	] satisfies {
		id: string;
		label: string;
		measure: (list: readonly Order[]) => number;
		format: (value: number) => string;
		tone: "blue" | "lavender" | "mint" | "peach";
	}[];
	return figures.map(({ format, id, label, measure, tone }) => (
		<Ui.BentoItem key={id} columns={3} narrow="half">
			<Ui.Metric
				chart={<Ui.Sparkline label={say(`${label} over time`, `${label} عبر الوقت`)} values={line(measure)} />}
				label={label}
				tone={tone}
				trend={trend(change(measure(now), measure(before)), id !== "returns")}
				value={format(measure(now))}
			/>
		</Ui.BentoItem>
	));
};
