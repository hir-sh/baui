import * as Ui from "../../../src";
import { Card } from "../parts";
import { useShop } from "../shop";
import { type Pair, useText } from "../text";
import { useKept, valuesOf } from "./kept";

const notices: readonly { id: string; label: Pair; text: Pair; on: boolean }[] = [
	{ id: "order", label: ["New order", "طلب جديد"], text: ["On your phone, at once", "على هاتفك فورًا"], on: true },
	{
		id: "stock",
		label: ["Stock is running low", "المخزون ينفد"],
		text: ["When fewer than 10 are left", "عندما يبقى أقل من ١٠"],
		on: true,
	},
	{
		id: "message",
		label: ["New message", "رسالة جديدة"],
		text: ["On your phone, from 9 to 6", "على هاتفك من ٩ إلى ٦"],
		on: true,
	},
	{
		id: "report",
		label: ["Weekly report", "التقرير الأسبوعي"],
		text: ["By email on Monday", "بالبريد كل اثنين"],
		on: false,
	},
];

/** These switches save at once, as switches do. */
export const Notices = () => {
	const { of, say } = useText();
	const { keep } = useShop();
	const kept = useKept("notices");
	return (
		<Card id="notices" title={say("Notifications", "الإشعارات")}>
			<form
				onChange={({ currentTarget }) => {
					keep("notices", { changed: false, values: valuesOf(currentTarget) });
				}}
			>
				<Ui.Stack>
					{notices.map(({ id, label, on, text }) => (
						<Ui.Switch
							key={id}
							defaultChecked={kept ? id in kept : on}
							description={of(text)}
							label={of(label)}
							name={id}
						/>
					))}
				</Ui.Stack>
			</form>
		</Card>
	);
};
