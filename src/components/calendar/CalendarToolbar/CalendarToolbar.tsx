import type { ReactNode } from "react";

import Button from "@/components/actions/Button";
import IconButton from "@/components/actions/IconButton";
import Segmented from "@/components/forms/Segmented";
import Heading from "@/components/foundations/Heading";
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

type SwitchProps = Pick<CalendarToolbarProps, "labels" | "onViewChange" | "view">;

const viewSwitch = ({ labels: { views }, onViewChange, view }: SwitchProps) =>
	views && (
		<Segmented
			aria-label={views.name}
			options={[
				{ value: "day", label: views.day },
				{ value: "month", label: views.month },
			]}
			value={view}
			onValueChange={(next) => {
				onViewChange(next === "day" ? "day" : "month");
			}}
		/>
	);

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
				<div>
					<IconButton
						aria-label={day?.previousDay ?? labels.previous}
						variant="quiet"
						onClick={() => {
							onMove(-1);
						}}
					>
						<span aria-hidden="true" className="baui-chevron" data-toward="start" />
					</IconButton>
					<IconButton
						aria-label={day?.nextDay ?? labels.next}
						variant="quiet"
						onClick={() => {
							onMove(1);
						}}
					>
						<span aria-hidden="true" className="baui-chevron" data-toward="end" />
					</IconButton>
				</div>
			</div>
			{viewSwitch({ labels, onViewChange, view })}
			{children}
		</header>
	);
};

export default CalendarToolbar;
