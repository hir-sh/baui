import * as Ui from "../../../src";
import type { Order } from "../data/order";
import { Card } from "../parts";
import { useShop } from "../shop";
import { useText } from "../text";

export const Payment = ({ onRefund, order }: { onRefund: () => void; order: Order }) => {
	const { count, of, price, say } = useText();
	const { paidOf, refunds } = useShop();
	const refund = refunds[order.id];
	const paid = paidOf(order);
	const rows = [
		...order.lines.map((line) => ({
			id: line.product.id,
			term: `${count(line.pieces)} × ${of(line.product.name)}`,
			amount: price(line.pieces * line.product.price),
		})),
		{
			id: "shipping",
			term: say("Shipping", "الشحن"),
			amount: order.shipping ? price(order.shipping) : say("Free", "مجاني"),
		},
		...(order.discount ? [{ id: "discount", term: say("Discount", "الخصم"), amount: price(-order.discount) }] : []),
		...(refund === undefined
			? []
			: [{ id: "refund", term: say("Refunded", "المبلغ المُعاد"), amount: price(-refund) }]),
	];
	return (
		<Card
			action={
				paid > 0 && (
					<Ui.Button variant="quiet" onClick={onRefund}>
						{say("Refund", "إعادة المبلغ")}
					</Ui.Button>
				)
			}
			id="payment"
			title={say("Paid by card", "مدفوع بالبطاقة")}
		>
			<Ui.DescriptionList align="end">
				{rows.map(({ amount, id, term }) => (
					<div key={id}>
						<dt>{term}</dt>
						<dd>{amount}</dd>
					</div>
				))}
				<div>
					<dt>{say("Total", "الإجمالي")}</dt>
					<dd>
						<Ui.Text size="lg" weight="strong">
							{price(paid)}
						</Ui.Text>
					</dd>
				</div>
			</Ui.DescriptionList>
		</Card>
	);
};
