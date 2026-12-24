import { type ReactNode, useState } from "react";

import * as Ui from "../../../src";
import { Card } from "../parts";
import { tell, useShop } from "../shop";
import { useText } from "../text";
import { valuesOf } from "./kept";

const wait = async (milliseconds: number) =>
	new Promise((resolve) => {
		setTimeout(resolve, milliseconds);
	});

/** A form that says when something is not saved yet, while it saves and when it is done. It keeps what people wrote. */
export const Form = ({
	children,
	id,
	title,
	validate,
}: {
	children: ReactNode;
	id: string;
	title: string;
	validate?: (data: FormData) => boolean;
}) => {
	const { say } = useText();
	const { forms, keep } = useShop();
	const [saving, setSaving] = useState(false);
	const changed = forms[id]?.changed === true;
	return (
		<Card
			action={changed && !saving && <Ui.Badge tone="warning">{say("Not saved yet", "لم يُحفظ بعد")}</Ui.Badge>}
			id={id}
			title={title}
		>
			<form
				noValidate
				onChange={({ currentTarget }) => {
					keep(id, { changed: true, values: valuesOf(currentTarget) });
				}}
				onSubmit={(event) => {
					event.preventDefault();
					if (validate && !validate(new FormData(event.currentTarget))) {
						return;
					}
					const form = event.currentTarget;
					const saved = JSON.stringify(valuesOf(form));
					setSaving(true);
					void wait(700).then(() => {
						// People may have typed on in the meantime.
						const values = valuesOf(form);
						setSaving(false);
						keep(id, { changed: JSON.stringify(values) !== saved, values });
						tell(say("Settings saved", "حُفظت الإعدادات"), { tone: "success" });
					});
				}}
			>
				<Ui.Stack>
					{children}
					<div>
						<Ui.Button
							loading={saving}
							loadingLabel={say("Saving", "جارٍ الحفظ")}
							type="submit"
							variant={changed ? "primary" : "secondary"}
						>
							{say("Save", "حفظ")}
						</Ui.Button>
					</div>
				</Ui.Stack>
			</form>
		</Card>
	);
};
