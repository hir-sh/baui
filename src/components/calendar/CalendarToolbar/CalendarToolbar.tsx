import { type ReactNode, useId } from "react";

import Button from "@/components/actions/Button";
import IconButton from "@/components/actions/IconButton";
import Radio from "@/components/forms/Radio";
import Segmented from "@/components/forms/Segmented";
import Heading from "@/components/foundations/Heading";
import Icon from "@/components/foundations/Icon";
import type { CalendarView, EventCalendarLabels } from "@/types/calendar";

interface CalendarToolbarProps {
	title: string;
	titleId: string;
	level: 1 | 2 | 3;
	labels: Pick<EventCalendarLabels, "next" | "previous" | "today" | "views">;
	onMove: (step: -1 | 0 | 1) => void;
	view: CalendarView;
	onViewChange: (view: CalendarView) => void;
	children?: ReactNode;
}

type SwitchProps = Pick<CalendarToolbarProps, "labels" | "onViewChange" | "view"> & { name: string };

const viewSwitch = ({ labels: { views }, name, onViewChange, view }: SwitchProps) => {
	if (views === undefined) {
		return undefined;
	}
	return (
		<Segmented aria-label={views.name}>
			{(["day", "month"] as const).map((option) => (
				<Radio
					key={option}
					checked={view === option}
					label={views[option]}
					name={name}
					value={option}
					onChange={() => {
						onViewChange(option);
					}}
				/>
			))}
		</Segmented>
	);
};

/** Period title with previous, today and next buttons, a view switch and caller actions. */
const CalendarToolbar = ({
	children,
	labels,
	level,
	onMove,
	onViewChange,
	title,
	titleId,
	view,
}: CalendarToolbarProps) => {
	const switchId = useId();
	const day = view === "day" ? labels.views : undefined;
	return (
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
					aria-label={day?.previousDay ?? labels.previous}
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
					aria-label={day?.nextDay ?? labels.next}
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
			{viewSwitch({ labels, name: switchId, onViewChange, view })}
			{children}
		</header>
	);
};

export default CalendarToolbar;
