import { useMemo, useState } from "react";

import * as Ui from "../../../src";
import { kindIcons, kinds, kindTones, type Plan } from "../data/events";
import { icon, PageHead } from "../parts";
import { go, useRoute } from "../route";
import { iso, isoTime, now, useText } from "../text";
import { About } from "./About";
import { labelsOf, toEvent } from "./labels";
import { names, NewEvent } from "./NewEvent";
import { usePlans } from "./plans";

const Month = ({ onOpen, onSlot }: { onOpen: (plan: Plan | undefined) => void; onSlot: (start: string) => void }) => {
	const text = useText();
	const { locale, of } = text;
	const plans = usePlans();
	const labels = useMemo(() => labelsOf(text), [text]);
	return (
		<Ui.EventCalendar
			categories={names.map((name) => ({
				id: name,
				label: of(kinds[name]),
				tone: kindTones[name],
				icon: icon(kindIcons[name]),
			}))}
			defaultDate={iso(0)}
			events={plans.map((plan) => toEvent(plan, of(plan.title)))}
			labels={labels}
			lang={locale}
			now={isoTime(0, now)}
			weekStartsOn={1}
			onEventSelect={(event) => {
				onOpen(plans.find((plan) => plan.id === event.id));
			}}
			onSlotSelect={({ start }) => {
				onSlot(start);
			}}
		/>
	);
};

export const Calendar = () => {
	const { say } = useText();
	const { id } = useRoute();
	const [about, setAbout] = useState<Plan>();
	const [slot, setSlot] = useState<string>();
	return (
		<Ui.Stack>
			<PageHead
				actions={
					<Ui.Button
						startIcon={icon("plus")}
						onClick={() => {
							setSlot(iso(0));
						}}
					>
						{say("New event", "حدث جديد")}
					</Ui.Button>
				}
			>
				{say("Calendar", "التقويم")}
			</PageHead>
			<Month onOpen={setAbout} onSlot={setSlot} />
			<About
				plan={about}
				onClose={() => {
					setAbout(undefined);
				}}
			/>
			<NewEvent
				open={slot !== undefined || id === "new"}
				start={slot ?? iso(0)}
				onClose={() => {
					setSlot(undefined);
					if (id === "new") {
						go("calendar");
					}
				}}
			/>
		</Ui.Stack>
	);
};
