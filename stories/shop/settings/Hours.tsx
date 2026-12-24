import { useState } from "react";

import * as Ui from "../../../src";
import { dateOf, useText } from "../text";
import { Form } from "./Form";
import { useKept } from "./kept";

export const Hours = () => {
	const { locale, say } = useText();
	const kept = useKept("hours");
	const [open, setOpen] = useState(() =>
		Array.from({ length: 7 }, (_, day) => (kept ? `open-${String(day)}` in kept : day < 6)),
	);
	const names = new Intl.DateTimeFormat(locale, { weekday: "long", timeZone: "UTC" });
	return (
		<Form id="hours" title={say("Opening hours", "ساعات العمل")}>
			<Ui.Stack gap="md">
				{open.map((isOpen, day) => {
					const name = names.format(dateOf(day));
					return (
						<div key={name} className="shop-hours">
							<Ui.Switch
								checked={isOpen}
								label={name}
								name={`open-${String(day)}`}
								onChange={() => {
									setOpen(open.map((value, index) => (index === day ? !value : value)));
								}}
							/>
							{!isOpen && <Ui.Text tone="muted">{say("Closed", "مغلق")}</Ui.Text>}
							{/* The times stay in the form while a day is closed, so they are back when it opens again. */}
							<div className="shop-times" hidden={!isOpen}>
								<Ui.Input
									aria-label={say(`${name}, opens at`, `${name}، يفتح`)}
									defaultValue={kept?.[`from-${String(day)}`] ?? "10:00"}
									name={`from-${String(day)}`}
									type="time"
								/>
								<Ui.Input
									aria-label={say(`${name}, closes at`, `${name}، يغلق`)}
									defaultValue={kept?.[`to-${String(day)}`] ?? (day === 5 ? "16:00" : "18:00")}
									name={`to-${String(day)}`}
									type="time"
								/>
							</div>
						</div>
					);
				})}
			</Ui.Stack>
		</Form>
	);
};
