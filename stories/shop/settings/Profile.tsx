import { useState } from "react";

import * as Ui from "../../../src";
import { textOf } from "../PanelForm";
import { useText } from "../text";
import { Form } from "./Form";
import { useKept } from "./kept";

const Address = ({ kept }: { kept: ReturnType<typeof useKept> }) => {
	const { say } = useText();
	const lines = [
		{ id: "street-address", label: say("Street", "الشارع"), text: say("3 Harbour Street", "٣ شارع الميناء") },
		{ id: "postal-code", label: say("Postcode", "الرمز البريدي"), text: "BS1 4RB" },
		{ id: "address-level2", label: say("City", "المدينة"), text: say("Bristol", "بريستول") },
	];
	return (
		<Ui.FieldGroup
			help={say("Customers see it on the website and on invoices.", "يراه العملاء في الموقع وعلى الفواتير.")}
			label={say("Address", "العنوان")}
			layout="row"
		>
			{lines.map(({ id, label, text }) => (
				<Ui.Field key={id} label={label}>
					{(control) => (
						<Ui.Input {...control} autoComplete={id} defaultValue={kept?.[id] ?? text} name={id} />
					)}
				</Ui.Field>
			))}
		</Ui.FieldGroup>
	);
};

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
			<Address kept={kept} />
		</Form>
	);
};
