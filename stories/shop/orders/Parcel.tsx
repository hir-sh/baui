import * as Ui from "../../../src";
import type { Order } from "../data/order";
import { Card } from "../parts";
import { useShop } from "../shop";
import { useText } from "../text";

export const Parcel = ({ order }: { order: Order }) => {
	const { say, time, when } = useText();
	const { stateOf } = useShop();
	const state = stateOf(order);
	const done = { new: 1, packed: 2, sent: 3, delivered: 4, returned: 4 }[state];
	const steps = [
		{ name: say("Paid", "تم الدفع"), at: `${when(order.day)}, ${time(order.minutes)}` },
		{ name: say("Packed", "تم التغليف"), at: when(Math.min(order.day + 1, 0)) },
		{ name: say("Handed to the courier", "سُلّم للمندوب"), at: when(Math.min(order.day + 1, 0)) },
		{ name: say("Delivered", "تم التسليم"), at: when(order.day + 3) },
	];
	return (
		<Card id="parcel" title={say("Parcel", "الطرد")}>
			<Ui.Timeline>
				{steps.map(({ at, name }, index) => (
					<Ui.TimelineItem
						key={name}
						dateTime={at}
						time={index < done ? at : say("Still to come", "لم يحن بعد")}
						{...(index < done && { tone: "success" as const })}
					>
						{name}
					</Ui.TimelineItem>
				))}
			</Ui.Timeline>
		</Card>
	);
};
