import * as Ui from "../../../src";
import type { Order } from "../data/order";
import { average, between, change, returned, revenue, series } from "../data/stats";
import { useTrend } from "../parts";
import { useText } from "../text";
import { type Range, ranges } from "./ranges";

export const Figures = ({ range }: { range: Range }) => {
	const { count, money, percent, say } = useText();
	const trend = useTrend();
	const days = ranges[range];
	const [now, before] = [between(1 - days, 0), between(1 - 2 * days, -days)];
	const line = (measure: (list: readonly Order[]) => number) =>
		series(1 - days, 0, Math.ceil(days / 12), measure).map(({ value }) => value);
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
