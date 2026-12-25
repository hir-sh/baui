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
	const label = say("More for this order", "المزيد لهذا الطلب");
	return (
		<>
			<Ui.IconButton ref={moreRef} aria-label={label} popoverTarget="order-menu" tip={label}>
				{icon("more")}
			</Ui.IconButton>
			<Ui.Menu aria-label={label} id="order-menu">
				<Ui.MenuItem
					aria-keyshortcuts="Control+P"
					shortcut="Ctrl P"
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

/** Why an order cannot leave yet. */
const useGap = (order: Order) => {
	const { of, say } = useText();
	const { missing } = useProgress(order);
	const name = missing && of(missing.name);
	return name === undefined ? undefined : say(`${name} is not in the box yet`, `${name} ليس في الصندوق بعد`);
};

const usePack = (order: Order) => {
	const { code, say } = useText();
	const { setState, toPack } = useShop();
	const gap = useGap(order);
	const next = toPack.find(({ id }) => id !== order.id);
	return () => {
		if (gap !== undefined) {
			tell(gap);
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
	const { state } = useProgress(order);
	const gap = useGap(order);
	const pack = usePack(order);
	return (
		<Ui.ActionBar>
			<More {...props} />
			{state === "new" && (
				<Ui.Button aria-disabled={gap !== undefined} tip={gap} onClick={pack}>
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
