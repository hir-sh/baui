import * as Ui from "../../../src";
import { months, revenue } from "../data/stats";
import { Card } from "../parts";
import { useText } from "../text";
import { allNumbers } from "../words";
import type { Person } from "./person";

export const Months = ({ person }: { person: Person }) => {
	const { count, money, month, of, say, thousands } = useText();
	const data = months(12).map(({ from, orders }) => ({
		label: month(from),
		value: revenue(orders.filter(({ customer }) => customer === person.id)),
	}));
	return (
		<Card id="spent" title={say("Spent each month", "الإنفاق كل شهر")}>
			<Ui.Chart
				caption={say("Spent each month in pounds", "الإنفاق الشهري بالجنيه")}
				columnLabel={say("Month", "الشهر")}
				data={data}
				detailsLabel={of(allNumbers)}
				formatTick={thousands}
				formatValue={money}
				summary={say(
					`Bought something in ${count(data.filter(({ value }) => value > 0).length)} of 12 months.`,
					`اشترى في ${count(data.filter(({ value }) => value > 0).length)} من ١٢ شهرًا.`,
				)}
				valueLabel={say("Spent", "الإنفاق")}
				variant="bar"
				overview
			/>
		</Card>
	);
};
