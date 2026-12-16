import type { ReactNode } from "react";

import Button from "@/components/actions/Button";
import IconButton from "@/components/actions/IconButton";
import Heading from "@/components/foundations/Heading";
import Icon from "@/components/foundations/Icon";
import type { EventCalendarLabels } from "@/types/calendar";

interface CalendarToolbarProps {
	title: string;
	titleId: string;
	level: 1 | 2 | 3;
	labels: Pick<EventCalendarLabels, "next" | "previous" | "today">;
	onMove: (step: -1 | 0 | 1) => void;
	children?: ReactNode;
}

/** Period title with previous, today and next buttons, followed by caller actions. */
const CalendarToolbar = ({ children, labels, level, onMove, title, titleId }: CalendarToolbarProps) => (
	<header className="baui-calendar-toolbar">
		<Heading aria-live="polite" id={titleId} level={level}>
			{title}
		</Heading>
		<div className="baui-calendar-nav">
			<Button
				variant="secondary"
				onClick={() => {
					onMove(0);
				}}
			>
				{labels.today}
			</Button>
			<IconButton
				aria-label={labels.previous}
				variant="quiet"
				onClick={() => {
					onMove(-1);
				}}
			>
				<Icon>
					<path d="m15 18-6-6 6-6" />
				</Icon>
			</IconButton>
			<IconButton
				aria-label={labels.next}
				variant="quiet"
				onClick={() => {
					onMove(1);
				}}
			>
				<Icon>
					<path d="m9 18 6-6-6-6" />
				</Icon>
			</IconButton>
		</div>
		{children}
	</header>
);

export default CalendarToolbar;
