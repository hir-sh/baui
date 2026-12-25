import * as Ui from "../../../src";
import { revenue, type Span, spans } from "../data/stats";
import { Card, icon } from "../parts";
import { SalesChart } from "../SalesChart";
import { tell } from "../shop";
import { useText } from "../text";

export const Sales = ({ span }: { span: Span }) => {
	const { days, money, say } = useText();
	const total = money(revenue(spans(span).now));
	const time = days(span.from, span.to);
	const send = say("Send as a report", "إرسال كتقرير");
	return (
		<Card
			action={
				<Ui.IconButton
					aria-label={send}
					tip={send}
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
			<SalesChart range={span} summary={`${time}: ${total}`} valueLabel={say("Now", "الآن")} legend />
		</Card>
	);
};
