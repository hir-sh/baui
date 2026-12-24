import * as Ui from "../../../src";
import { kindIcons, kinds, kindTones, type Plan } from "../data/events";
import { icon } from "../parts";
import { tell, useShop } from "../shop";
import { useText } from "../text";

const Facts = ({ plan }: { plan: Plan }) => {
	const { date, days, join, of, say, time } = useText();
	const { day, from, kind, place, to, until } = plan;
	const start = until === undefined ? date(day) : days(day, until);
	const hours = from === undefined ? [] : [`${time(from)} ${say("to", "إلى")} ${time(to ?? from + 30)}`];
	return (
		<Ui.DescriptionList>
			<div>
				<dt>{say("When", "الموعد")}</dt>
				<dd>{join(start, ...hours)}</dd>
			</div>
			<div>
				<dt>{say("Kind", "النوع")}</dt>
				<dd>
					<Ui.Badge icon={icon(kindIcons[kind])} tone={kindTones[kind]}>
						{of(kinds[kind])}
					</Ui.Badge>
				</dd>
			</div>
			{place && (
				<div>
					<dt>{say("Details", "التفاصيل")}</dt>
					<dd>{of(place)}</dd>
				</div>
			)}
		</Ui.DescriptionList>
	);
};

/** What a calendar event is about. Own events can be taken off the calendar. */
export const About = ({ onClose, plan }: { onClose: () => void; plan: Plan | undefined }) => {
	const { of, say } = useText();
	const { cancel, plan: add, plans } = useShop();
	const own = plans.find(({ id }) => id === plan?.id);
	const remove = (event: Plan) => {
		cancel(event.id);
		onClose();
		tell(say("Event removed", "أُزيل الحدث"), {
			action: {
				label: say("Undo", "تراجع"),
				onAction: () => {
					add(event);
				},
			},
		});
	};
	return (
		<Ui.Drawer
			closeLabel={say("Close", "إغلاق")}
			footer={
				own && (
					<Ui.Button
						variant="danger"
						onClick={() => {
							remove(own);
						}}
					>
						{say("Remove event", "إزالة الحدث")}
					</Ui.Button>
				)
			}
			heading={plan && of(plan.title)}
			open={plan !== undefined}
			modal
			onOpenChange={(open) => {
				if (!open) {
					onClose();
				}
			}}
		>
			{plan && <Facts plan={plan} />}
		</Ui.Drawer>
	);
};
