import { useState } from "react";

import * as Ui from "../../../src";
import { type Kind, kinds } from "../data/events";
import { PanelForm, textOf } from "../PanelForm";
import { tell, useShop } from "../shop";
import { dayOf, iso, useText } from "../text";

export const names: readonly Kind[] = ["delivery", "meeting", "sale", "stock", "shop"];

interface Errors {
	title?: string;
	to?: string;
}

const minutesOf = (time: string) => {
	const [hours = 0, minutes = 0] = time.split(":").map(Number);
	return hours * 60 + minutes;
};

const Fields = ({ date, errors }: { date: string; errors: Errors }) => {
	const { of, say } = useText();
	return (
		<>
			<Ui.Field error={errors.title} label={say("Name", "الاسم")} required>
				{(control) => <Ui.Input {...control} name="title" />}
			</Ui.Field>
			<Ui.Field label={say("Kind", "النوع")}>
				{(control) => (
					<Ui.Select {...control} defaultValue="meeting" name="kind">
						{names.map((name) => (
							<option key={name} value={name}>
								{of(kinds[name])}
							</option>
						))}
					</Ui.Select>
				)}
			</Ui.Field>
			<Ui.Field label={say("Day", "اليوم")}>
				{(control) => <Ui.Input {...control} defaultValue={date.slice(0, 10)} name="date" type="date" />}
			</Ui.Field>
			<Ui.Grid columns={2}>
				<Ui.Field label={say("From", "من")}>
					{(control) => (
						<Ui.Input {...control} defaultValue={date.slice(11, 16) || "10:00"} name="from" type="time" />
					)}
				</Ui.Field>
				<Ui.Field error={errors.to} label={say("To", "إلى")}>
					{(control) => <Ui.Input {...control} defaultValue="11:00" name="to" type="time" />}
				</Ui.Field>
			</Ui.Grid>
		</>
	);
};

export const NewEvent = ({ date, onClose, open }: { date: string; onClose: () => void; open: boolean }) => {
	const { say } = useText();
	const { plan, plans } = useShop();
	const [errors, setErrors] = useState<Errors>({});
	const close = () => {
		setErrors({});
		onClose();
	};
	const save = (data: FormData) => {
		const title = textOf(data, "title");
		const [from, to] = [minutesOf(textOf(data, "from")), minutesOf(textOf(data, "to"))];
		const found: Errors = {
			...(title === "" && { title: say("Give the event a name.", "أدخل اسم الحدث.") }),
			...(to <= from && { to: say("The end comes after the start.", "النهاية بعد البداية.") }),
		};
		setErrors(found);
		if (Object.keys(found).length > 0) {
			return;
		}
		plan({
			id: `own-${String(plans.length)}`,
			kind: names.find((name) => name === data.get("kind")) ?? "meeting",
			title: [title, title],
			day: dayOf(textOf(data, "date") || iso(0)),
			from,
			to,
		});
		close();
		tell(say("Event added", "أُضيف الحدث"), { tone: "success" });
	};
	return (
		<PanelForm
			action={save}
			heading={say("New event", "حدث جديد")}
			id="event-form"
			open={open}
			submit={say("Add event", "إضافة الحدث")}
			onClose={close}
		>
			<Fields key={date} date={date} errors={errors} />
		</PanelForm>
	);
};
