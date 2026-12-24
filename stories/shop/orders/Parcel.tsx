import * as Ui from "../../../src";
import type { Order } from "../data/order";
import { Card } from "../parts";
import { useShop } from "../shop";
import { iso, isoTime, useText } from "../text";

export const Parcel = ({ order }: { order: Order }) => {
	const { join, say, time, when } = useText();
	const { stateOf } = useShop();
	const { arrives, day, leaves, minutes } = order;
	const done = { new: 1, packed: 2, sent: 3, delivered: 4, returned: 4 }[stateOf(order)];
	const steps = [
		{ name: say("Paid", "تم الدفع"), date: isoTime(day, minutes), at: join(when(day), time(minutes)) },
		{ name: say("Packed", "تم التغليف"), date: iso(leaves), at: when(leaves) },
		{ name: say("Handed to the courier", "سُلّم للمندوب"), date: iso(leaves), at: when(leaves) },
		{ name: say("Delivered", "تم التسليم"), date: iso(arrives), at: when(arrives) },
	];
	return (
		<Card id="parcel" title={say("Parcel", "الطرد")}>
			<Ui.Timeline>
				{steps.map(({ at, date, name }, index) => (
					<Ui.TimelineItem
						key={name}
						dateTime={date}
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
