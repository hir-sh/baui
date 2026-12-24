import * as Ui from "../../../src";
import { useShop } from "../shop";
import { now, useText } from "../text";
import type { Person } from "./person";

export const Notes = ({ person }: { person: Person }) => {
	const { say, time } = useText();
	const { note, notes } = useShop();
	const own = notes[person.id] ?? [];
	return (
		<Ui.Panel aria-labelledby="notes-title" tone="sand">
			<Ui.Stack>
				<Ui.Heading id="notes-title">{say("Notes for the team", "ملاحظات للفريق")}</Ui.Heading>
				{own.map(({ id, text }) => (
					<Ui.Text key={id}>
						{text} <small>{time(now)}</small>
					</Ui.Text>
				))}
				{person.id === 0 && (
					<Ui.Text>
						{say("Likes violet. Always asks for gift paper.", "تحب البنفسجي وتطلب دائمًا ورق الهدايا.")}
					</Ui.Text>
				)}
				<form
					action={(data) => {
						const text = data.get("note");
						if (typeof text === "string" && text.trim()) {
							note(person.id, text.trim());
						}
					}}
				>
					<Ui.Stack gap="sm">
						<Ui.Textarea
							aria-label={say("New note", "ملاحظة جديدة")}
							name="note"
							placeholder={say("What should the others know?", "ماذا يجب أن يعرف الآخرون؟")}
							rows={2}
							required
						/>
						<Ui.Button type="submit" variant="secondary">
							{say("Add note", "إضافة ملاحظة")}
						</Ui.Button>
					</Ui.Stack>
				</form>
			</Ui.Stack>
		</Ui.Panel>
	);
};
