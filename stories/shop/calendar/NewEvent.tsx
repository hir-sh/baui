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

const hourAfter = (time: string) => {
	const hour = Number(time.slice(0, 2)) + 1;
	return hour > 23 ? "23:59" : `${String(hour).padStart(2, "0")}${time.slice(2)}`;
};

const Fields = ({ errors, start }: { errors: Errors; start: string }) => {
	const { of, say } = useText();
	const [date, from = "10:00"] = start.split("T");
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
				{(control) => <Ui.Input {...control} defaultValue={date} name="date" type="date" />}
			</Ui.Field>
			<Ui.Grid columns={2}>
				<Ui.Field label={say("From", "من")}>
					{(control) => <Ui.Input {...control} defaultValue={from} name="from" type="time" />}
				</Ui.Field>
				<Ui.Field error={errors.to} label={say("To", "إلى")}>
					{(control) => <Ui.Input {...control} defaultValue={hourAfter(from)} name="to" type="time" />}
				</Ui.Field>
			</Ui.Grid>
		</>
	);
};

interface NewEventProps {
	onClose: () => void;
	open: boolean;
	/** The day, or the day and hour, that was pressed. */
	start: string;
}

export const NewEvent = ({ onClose, open, start }: NewEventProps) => {
	const { say } = useText();
	const { plan } = useShop();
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
			id: `own-${String(Date.now())}`,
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
			<Fields key={start} errors={errors} start={start} />
		</PanelForm>
	);
};
