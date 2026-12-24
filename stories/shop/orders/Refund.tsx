import { type RefObject, useState } from "react";

import * as Ui from "../../../src";
import type { Order } from "../data/order";
import { PanelForm, textOf } from "../PanelForm";
import { tell, useShop } from "../shop";
import { useText } from "../text";

interface RefundProps {
	onClose: () => void;
	open: boolean;
	order: Order;
	returnFocus: RefObject<HTMLElement | null>;
}

/** Gives money back, but never more than the customer paid. */
export const Refund = ({ onClose, open, order, returnFocus }: RefundProps) => {
	const { price, say } = useText();
	const { paidOf, refund } = useShop();
	const [error, setError] = useState<string>();
	const paid = paidOf(order);
	const close = () => {
		setError(undefined);
		onClose();
	};
	const save = (data: FormData) => {
		const amount = Math.round(Number(textOf(data, "amount")) * 100) / 100;
		if (!(amount > 0 && amount <= paid)) {
			const most = price(paid);
			setError(say(`Enter an amount up to ${most}.`, `أدخل مبلغًا لا يزيد على ${most}.`));
			return;
		}
		refund(order.id, amount);
		close();
		tell(say(`${price(amount)} goes back to the card`, `يُعاد ${price(amount)} إلى البطاقة`), {
			tone: "success",
		});
	};
	return (
		<PanelForm
			action={save}
			description={say(
				"The money is back on the card in two to five days.",
				"يصل المبلغ إلى البطاقة خلال يومين إلى خمسة أيام.",
			)}
			heading={say("Refund this order", "إعادة مبلغ الطلب")}
			id="refund-form"
			open={open}
			returnFocus={returnFocus}
			submit={say("Refund", "إعادة المبلغ")}
			onClose={close}
		>
			<Ui.Field error={error} label={say("Amount", "المبلغ")}>
				{(control) => <Ui.Input {...control} defaultValue={paid} inputMode="decimal" name="amount" start="£" />}
			</Ui.Field>
			<Ui.Field label={say("Reason", "السبب")}>
				{(control) => (
					<Ui.Select {...control} name="reason">
						<option>{say("Arrived damaged", "وصل تالفًا")}</option>
						<option>{say("Sent back", "أُعيد")}</option>
						<option>{say("Goodwill", "مجاملة")}</option>
					</Ui.Select>
				)}
			</Ui.Field>
		</PanelForm>
	);
};
