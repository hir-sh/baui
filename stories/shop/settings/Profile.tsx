import { useState } from "react";

import * as Ui from "../../../src";
import { textOf } from "../PanelForm";
import { useText } from "../text";
import { Form } from "./Form";
import { useKept } from "./kept";

export const Profile = () => {
	const { say } = useText();
	const kept = useKept("profile");
	const [error, setError] = useState<string>();
	const validate = (data: FormData) => {
		const fine = /^\S+@\S+\.\S+$/u.test(textOf(data, "email"));
		const hint = say("Enter an address like hello@forma.example.", "أدخل عنوانًا مثل hello@forma.example.");
		setError(fine ? undefined : hint);
		return fine;
	};
	return (
		<Form id="profile" title={say("Your shop", "متجرك")} validate={validate}>
			<Ui.Grid columns={2} minColumnWidth="sm">
				<Ui.Field label={say("Name", "الاسم")}>
					{(control) => (
						<Ui.Input
							{...control}
							autoComplete="organization"
							defaultValue={kept?.["name"] ?? "Forma"}
							name="name"
						/>
					)}
				</Ui.Field>
				<Ui.Field error={error} label={say("Email for customers", "بريد خدمة العملاء")}>
					{(control) => (
						<Ui.Input
							{...control}
							autoComplete="email"
							defaultValue={kept?.["email"] ?? "hello@forma.example"}
							name="email"
							type="email"
						/>
					)}
				</Ui.Field>
			</Ui.Grid>
			<Ui.Field
				help={say("Customers see it on the website and on invoices.", "يراه العملاء في الموقع وعلى الفواتير.")}
				label={say("Address", "العنوان")}
			>
				{(control) => (
					<Ui.Textarea
						{...control}
						defaultValue={
							kept?.["address"] ??
							say("3 Harbour Street\nBristol BS1 4RB", "٣ شارع الميناء\nبريستول BS1 4RB")
						}
						name="address"
						rows={2}
					/>
				)}
			</Ui.Field>
		</Form>
	);
};
