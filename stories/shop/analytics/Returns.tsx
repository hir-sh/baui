import * as Ui from "../../../src";
import type { Order } from "../data/order";
import { byReason, pieces, returned, revenue } from "../data/stats";
import { Card } from "../parts";
import { useText } from "../text";
import { pieceForms } from "../words";

/** How many orders came back, and why. */
export const Returns = ({ list }: { list: readonly Order[] }) => {
	const { count, locale, money, of, plural, say } = useText();
	const back = returned(list);
	const goods = plural(pieces(back), ...pieceForms);
	return (
		<Card id="returns" title={say("Sent back", "المرتجعات")}>
			<Ui.Stack>
				<Ui.Stack gap="xs">
					<Ui.Metric label={say("Orders", "الطلبات")} tone="neutral" value={count(back.length)} />
					<Ui.Text tone="muted">
						{say(`${goods} worth ${money(revenue(back))}`, `${goods} بقيمة ${money(revenue(back))}`)}
					</Ui.Text>
				</Ui.Stack>
				<Ui.Breakdown
					aria-label={say("Why people send things back", "أسباب الإرجاع")}
					formatValue={count}
					items={byReason(back).map(([reason, value]) => ({ label: of(reason), value }))}
					lang={locale}
					variant="ranked"
				/>
			</Ui.Stack>
		</Card>
	);
};
