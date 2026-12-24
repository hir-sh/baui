import * as Ui from "../../../src";
import { between, revenue, series } from "../data/stats";
import { Card, icon } from "../parts";
import { tell } from "../shop";
import { useText } from "../text";
import { type Range, ranges, steps, useWords } from "./ranges";

export const Sales = ({ range }: { range: Range }) => {
	const { day, days: spanOf, money, say, thousands } = useText();
	const words = useWords();
	const days = ranges[range];
	const step = steps[range];
	const [now, before] = [series(1 - days, 0, step), series(1 - 2 * days, -days, step)];
	const total = revenue(between(1 - days, 0));
	return (
		<Card
			action={
				<Ui.IconButton
					aria-label={say("Send as a report", "إرسال كتقرير")}
					variant="quiet"
					onClick={() => {
						tell(say("The report is in your mailbox", "التقرير في بريدك"), {
							tone: "success",
						});
					}}
				>
					{icon("mail")}
				</Ui.IconButton>
			}
			id="sales"
			title={say("Sales over time", "المبيعات عبر الوقت")}
		>
			<Ui.Chart
				caption={say("Sales in pounds", "المبيعات بالجنيه")}
				columnLabel={say("Days", "الأيام")}
				comparisonLabel={say("Before", "قبل ذلك")}
				data={now.map(({ from, to, value }, index) => ({
					label: from === to ? day(from) : spanOf(from, to),
					tickLabel: day(from),
					value,
					comparison: before[index]?.value ?? null,
				}))}
				detailsLabel={words.details}
				formatTick={thousands}
				formatValue={money}
				summary={say(`${money(total)} in ${words[range]}.`, `${money(total)} خلال ${words[range]}.`)}
				valueLabel={say("Now", "الآن")}
				variant="line"
				legend
			/>
		</Card>
	);
};
