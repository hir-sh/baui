import type { ReactNode } from "react";

import Button from "@/components/actions/Button";
import Popover from "@/components/feedback/Popover";
import Heading from "@/components/foundations/Heading";
import Text from "@/components/foundations/Text";

interface DayEventsProps {
	id: string;
	/** Full date shown as the list's heading. */
	title: string;
	/** EventItem rows for every event of the day. */
	children: ReactNode[];
	/** Text shown when the day has no events. */
	empty: string;
	/** Text of the button that calls onCreate. The button appears only with both. */
	createLabel?: string | undefined;
	onCreate?: (() => void) | undefined;
	/** Heading level, one below the calendar's period heading. */
	level?: 2 | 3 | 4 | undefined;
}

/** Popover with all events of one day, opened by its date or overflow control. */
const DayEvents = ({ children, createLabel, empty, id, level = 3, onCreate, title }: DayEventsProps) => (
	<Popover aria-labelledby={`${id}-title`} className="baui-day-events" id={id}>
		<Heading id={`${id}-title`} level={level}>
			{title}
		</Heading>
		{children.length > 0 ? <ul>{children}</ul> : <Text tone="muted">{empty}</Text>}
		{createLabel !== undefined && onCreate && (
			<Button popoverTarget={id} popoverTargetAction="hide" variant="secondary" onClick={onCreate}>
				{createLabel}
			</Button>
		)}
	</Popover>
);

export default DayEvents;
