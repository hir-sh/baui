import type { Ref } from "react";

import * as Ui from "../../../src";
import type { Order } from "../data/order";
import { icon, useStateName } from "../parts";
import { go } from "../route";
import { tell, useShop } from "../shop";
import { useText } from "../text";

export const useProgress = (order: Order) => {
	const { count, say } = useText();
	const { isBoxed, stateOf } = useShop();
	const stateName = useStateName();
	const state = stateOf(order);
	const missing = order.lines.filter(({ product }) => !isBoxed(order, product));
	const boxed = order.lines.length - missing.length;
	return {
		state,
		missing: missing[0]?.product,
		text:
			state === "new"
				? say(
						`${count(boxed)} of ${count(order.lines.length)} in the box`,
						`${count(boxed)} من ${count(order.lines.length)} في الصندوق`,
					)
				: stateName(state),
	};
};

interface ActionsProps {
	moreRef: Ref<HTMLButtonElement>;
	onRefund: () => void;
	order: Order;
}

const More = ({ moreRef, onRefund, order }: ActionsProps) => {
	const { say } = useText();
	const { paidOf } = useShop();
	return (
		<>
			<Ui.IconButton
				ref={moreRef}
				aria-label={say("More for this order", "المزيد لهذا الطلب")}
				popoverTarget="order-menu"
			>
				{icon("more")}
			</Ui.IconButton>
			<Ui.Menu aria-label={say("More for this order", "المزيد لهذا الطلب")} id="order-menu">
				<Ui.MenuItem
					onClick={() => {
						print();
					}}
				>
					{icon("print")} {say("Print the slip", "اطبع القسيمة")}
				</Ui.MenuItem>
				{paidOf(order) > 0 && (
					<Ui.MenuItem onClick={onRefund}>
						{icon("reset")} {say("Refund", "إعادة المبلغ")}
					</Ui.MenuItem>
				)}
			</Ui.Menu>
		</>
	);
};

const usePack = (order: Order) => {
	const { code, of, say } = useText();
	const { setState, toPack } = useShop();
	const { missing } = useProgress(order);
	const next = toPack.find(({ id }) => id !== order.id);
	return () => {
		if (missing) {
			const name = of(missing.name);
			tell(say(`${name} is not in the box yet`, `${name} ليس في الصندوق بعد`));
			return;
		}
		setState(order.id, "packed");
		tell(say(`Order ${code(order.id)} packed`, `تم تغليف الطلب ${code(order.id)}`), {
			tone: "success",
			action: {
				label: say("Undo", "تراجع"),
				onAction: () => {
					setState(order.id, "new");
				},
			},
		});
		if (next) {
			go(`orders/${String(next.id)}`);
		}
	};
};

/** What people do with an order. The button that waits for something says what it is. */
export const Actions = (props: ActionsProps) => {
	const { order } = props;
	const { say } = useText();
	const { setState } = useShop();
	const { missing, state } = useProgress(order);
	const pack = usePack(order);
	return (
		<Ui.ActionBar>
			<More {...props} />
			{state === "new" && (
				<Ui.Button aria-disabled={missing !== undefined} onClick={pack}>
					{say("Mark as packed", "تحديد كمغلّف")}
				</Ui.Button>
			)}
			{state === "packed" && (
				<Ui.Button
					onClick={() => {
						setState(order.id, "sent");
						tell(say("Handed to the courier", "سُلّم للمندوب"), { tone: "success" });
					}}
				>
					{say("Hand to courier", "تسليم للمندوب")}
				</Ui.Button>
			)}
		</Ui.ActionBar>
	);
};
