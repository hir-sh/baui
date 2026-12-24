import * as Ui from "../../../src";
import { groupNames, groups } from "../data/products";
import { byGroup, months, revenue } from "../data/stats";
import { Card } from "../parts";
import { useText } from "../text";
import { allNumbers } from "../words";

const goal = 18_000;

export const Goal = () => {
	const { count, money, month, of, say, thousands } = useText();
	const data = months(12).map(({ from, orders }) => ({ label: month(from), value: revenue(orders) }));
	const reached = data.filter(({ value }) => value >= goal).length;
	return (
		<Card id="goal" title={say("Sales by month", "المبيعات حسب الشهر")}>
			<Ui.Chart
				caption={say("Sales by month in pounds", "المبيعات الشهرية بالجنيه")}
				columnLabel={say("Month", "الشهر")}
				data={data}
				detailsLabel={of(allNumbers)}
				formatTick={thousands}
				formatValue={money}
				limit={goal}
				limitLabel={say("Goal", "الهدف")}
				summary={say(
					`${count(reached)} of 12 months reached the goal.`,
					`${count(reached)} من ١٢ شهرًا بلغت الهدف.`,
				)}
				valueLabel={say("Sales", "المبيعات")}
				variant="bar"
			/>
		</Card>
	);
};

export const GroupsOverTime = () => {
	const { list, money, month, of, say, thousands } = useText();
	const recent = months(6);
	const data = recent.map(({ from, orders }) => ({
		label: month(from),
		values: Object.fromEntries(byGroup(orders)),
	}));
	const best = byGroup(recent.flatMap(({ orders }) => orders)).slice(0, 2);
	const names = list(best.map(([name], index) => (index ? of(groups[name]).toLowerCase() : of(groups[name]))));
	return (
		<Card id="groups" title={say("What sells", "ما الذي يُباع")}>
			<Ui.Chart
				caption={say("Sales by group in pounds", "المبيعات حسب المجموعة بالجنيه")}
				columnLabel={say("Month", "الشهر")}
				data={data}
				detailsLabel={of(allNumbers)}
				formatTick={thousands}
				formatValue={money}
				series={groupNames.map((name) => ({ key: name, label: of(groups[name]) }))}
				summary={say(`${names} bring in the most.`, `${names} تحقق أعلى المبيعات.`)}
				valueLabel={say("Total", "المجموع")}
				variant="bar"
				legend
				stacked
			/>
		</Card>
	);
};
