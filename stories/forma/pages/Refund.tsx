import { useState } from "react";

import * as Ui from "../../../src";
import { type Order, shippingPrice, total } from "../data";
import { customerName, useCopy } from "../locale";
import { closeDialog } from "../page";
import { toasts } from "../shop";
import type { Orders } from "./useOrders";

export interface OrderProps {
	order: Order;
	change: Orders["change"];
}

// The items and the shipping, unless that went back before.
const full = (order: Order) => total(order) + (order.shippingRefunded ? 0 : shippingPrice);

interface AmountProps {
	order: Order;
	all: boolean;
	onChange: (all: boolean) => void;
}

const Amount = ({ all, onChange, order }: AmountProps) => {
	const t = useCopy();
	return (
		<fieldset className="store-choice">
			<legend>{t.refund.kind}</legend>
			<Ui.Radio
				checked={all}
				description={t.f.price(full(order))}
				label={t.refund.full}
				name="refund"
				value="full"
				onChange={() => {
					onChange(true);
				}}
			/>
			<Ui.Radio
				checked={!all}
				description={t.f.price(shippingPrice)}
				disabled={order.shippingRefunded !== undefined}
				label={t.refund.shipping}
				name="refund"
				value="shipping"
				onChange={() => {
					onChange(false);
				}}
			/>
		</fieldset>
	);
};

/** Gives the money back, in full or only for shipping. The button always names the chosen amount. */
export const Refund = ({ change, order }: OrderProps) => {
	const t = useCopy();
	const [all, setAll] = useState(true);
	const amount = t.f.price(all ? full(order) : shippingPrice);
	// The toast stands on the page, so the drawer closes too. It closes last, which returns focus to the order.
	const finish = () => {
		change([order.id], all ? "refunded" : "shipping refunded");
		toasts.show(all ? t.refund.done(order.id) : t.refund.shippingDone(order.id), { tone: "success" });
		closeDialog("order");
	};
	return (
		<Ui.Dialog
			aria-describedby="refund-detail"
			aria-labelledby="refund-title"
			closedby="any"
			id="refund"
			onClose={({ currentTarget }) => {
				if (currentTarget.returnValue === "refund") {
					finish();
				}
				// Escape keeps the last value, which would refund again. The next refund starts with the full amount.
				currentTarget.returnValue = "";
				setAll(true);
			}}
		>
			<Ui.Heading id="refund-title">{t.refund.title(order.id)}</Ui.Heading>
			<p id="refund-detail">{t.refund.detail(customerName(t, order.customer))}</p>
			<form method="dialog">
				<Ui.Stack gap="md">
					<Amount all={all} order={order} onChange={setAll} />
					<Ui.Cluster justify="end">
						<Ui.Button type="submit" value="cancel" variant="secondary">
							{t.refund.cancel}
						</Ui.Button>
						<Ui.Button type="submit" value="refund" variant="danger">
							{t.refund.confirm(amount)}
						</Ui.Button>
					</Ui.Cluster>
				</Ui.Stack>
			</form>
		</Ui.Dialog>
	);
};
