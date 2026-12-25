import * as Ui from "../../../src";
import { Card } from "../parts";
import { useShop } from "../shop";
import { type Pair, useText } from "../text";
import { useKept, valuesOf } from "./kept";

interface Notice {
	id: string;
	label: Pair;
	text: Pair;
	on: boolean;
}

const ways: readonly { label: Pair; notices: readonly Notice[] }[] = [
	{
		label: ["On your phone", "على هاتفك"],
		notices: [
			{ id: "order", label: ["New order", "طلب جديد"], text: ["At once", "فورًا"], on: true },
			{ id: "message", label: ["New message", "رسالة جديدة"], text: ["From 9 to 6", "من ٩ إلى ٦"], on: true },
		],
	},
	{
		label: ["By email", "بالبريد الإلكتروني"],
		notices: [
			{
				id: "stock",
				label: ["Stock is running low", "المخزون ينفد"],
				text: ["When fewer than 10 are left", "عندما يبقى أقل من ١٠"],
				on: true,
			},
			{ id: "report", label: ["Weekly report", "التقرير الأسبوعي"], text: ["On Monday", "كل اثنين"], on: false },
		],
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
					{ways.map(({ label: way, notices }) => (
						<Ui.FieldGroup key={of(way)} label={of(way)}>
							{notices.map(({ id, label, on, text }) => (
								<Ui.Switch
									key={id}
									defaultChecked={kept ? id in kept : on}
									description={of(text)}
									label={of(label)}
									name={id}
								/>
							))}
						</Ui.FieldGroup>
					))}
				</Ui.Stack>
			</form>
		</Card>
	);
};
