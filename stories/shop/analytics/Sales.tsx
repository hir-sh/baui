import * as Ui from "../../../src";
import { type Range, revenue, spans } from "../data/stats";
import { Card, icon } from "../parts";
import { SalesChart } from "../SalesChart";
import { tell } from "../shop";
import { useText } from "../text";
import { rangeNames } from "../words";

export const Sales = ({ range }: { range: Range }) => {
	const { money, of, say } = useText();
	const total = money(revenue(spans(range).now));
	const time = of(rangeNames[range]);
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
			<SalesChart
				range={range}
				summary={say(`${total} in ${time}.`, `${total} خلال ${time}.`)}
				valueLabel={say("Now", "الآن")}
				legend
			/>
		</Card>
	);
};
