import {
	type ComponentPropsWithRef,
	type KeyboardEvent,
	type ReactNode,
	type RefObject,
	useEffect,
	useRef,
	useState,
} from "react";

import { classes } from "@/shared/classes";
import { shortcut } from "@/shared/rove";

type Area = ComponentPropsWithRef<"span"> & {
	/** Unique name of the point. */
	key: string;
};

interface ReadoutProps extends Omit<ComponentPropsWithRef<"label">, "children"> {
	/** The area of each point, in order. */
	areas: readonly Area[];
	/** Draws the readout of the point under the pointer or on the slider. */
	children: (index: number) => ReactNode;
	/** Accessible name of the slider. */
	label: string;
	/** Id of a note that describes the plot. */
	noteId?: string | undefined;
	/** Point the slider stands on until the user picks one. */
	start: number | undefined;
	/** How many points each arrow key moves, as the slider is drawn. */
	stepsOf: (slider: HTMLInputElement) => Partial<Record<string, number>>;
	/** The point in words for the slider. */
	textOf: (index: number) => string | undefined;
	onPointSelect?: ((index: number) => void) | undefined;
}

// WebKit keeps focus on the slider when a tap lands on something that cannot take focus.
// A press outside the plot leaves the slider, as a click does in other engines.
const useLeaveOnPressOutside = (scrubRef: RefObject<HTMLLabelElement | null>, focused: boolean) => {
	useEffect(() => {
		const label = scrubRef.current;
		if (!focused || label === null) {
			return undefined;
		}
		const leave = (event: PointerEvent) => {
			if (!event.composedPath().includes(label)) {
				label.querySelector("input")?.blur();
			}
		};
		label.ownerDocument.addEventListener("pointerdown", leave);
		return () => {
			label.ownerDocument.removeEventListener("pointerdown", leave);
		};
	}, [scrubRef, focused]);
};

interface SliderOptions extends Pick<ReadoutProps, "label" | "noteId" | "onPointSelect" | "stepsOf"> {
	/** Index of the last point. */
	last: number;
	selected: number;
	/** The selected point and its value. */
	text: string | undefined;
	onFocusChange: (focused: boolean) => void;
	onMove: (index: number) => void;
}

const slider = ({
	label,
	last,
	noteId,
	onFocusChange,
	onMove,
	onPointSelect,
	selected,
	stepsOf,
	text,
}: SliderOptions) => {
	const press = (event: KeyboardEvent<HTMLInputElement>) => {
		if (shortcut(event)) {
			return;
		}
		const step = stepsOf(event.currentTarget)[event.key];
		if (step !== undefined) {
			event.preventDefault();
			const next = selected + step;
			onMove(next < 0 || next > last ? selected : next);
		}
		if (event.key === "Enter" && onPointSelect) {
			// Enter on a slider would otherwise submit the form around the chart.
			event.preventDefault();
			onPointSelect(selected);
		}
	};
	return (
		<input
			aria-describedby={noteId}
			aria-label={label}
			aria-valuetext={text}
			className="baui-sr"
			max={last}
			min={0}
			step={1}
			// Safari lets a press focus a slider only with an explicit tabindex.
			tabIndex={0}
			type="range"
			value={selected}
			onBlur={() => {
				onFocusChange(false);
			}}
			onChange={(event) => {
				onMove(event.target.valueAsNumber);
			}}
			// A click on the plot is passed on by the label, after the press has picked its point.
			onClick={() => {
				onPointSelect?.(selected);
			}}
			onFocus={() => {
				onFocusChange(true);
			}}
			onKeyDown={press}
		/>
	);
};

interface ZoneOptions extends Pick<ReadoutProps, "areas"> {
	onHover: (index: number) => void;
	onPick: (index: number) => void;
}

const zones = ({ areas, onHover, onPick }: ZoneOptions) =>
	areas.map(({ key, ...area }, index) => (
		<span
			key={key}
			{...area}
			onPointerDown={() => {
				onPick(index);
			}}
			onPointerEnter={() => {
				onHover(index);
			}}
		/>
	));

/**
 * Shows the point under the pointer, or the one picked with the slider, and nothing at rest.
 * A press picks the point under it, and the label then focuses the slider, so the readout stays
 * after a tap. Scripts pick the point, so the slider is hidden without them.
 */
const Readout = ({
	areas,
	children,
	className,
	label,
	noteId,
	onPointSelect,
	start = 0,
	stepsOf,
	textOf,
	...props
}: ReadoutProps) => {
	const [hover, setHover] = useState<number>();
	const [focused, setFocused] = useState(false);
	const [picked, setPicked] = useState<number>();
	const scrubRef = useRef<HTMLLabelElement>(null);
	useLeaveOnPressOutside(scrubRef, focused);
	const last = areas.length - 1;
	const selected = Math.max(0, Math.min(picked ?? start, last));
	const active = hover ?? (focused ? selected : undefined);
	return (
		<>
			<label
				{...props}
				ref={scrubRef}
				className={classes("baui-chart-scrub", className)}
				data-selectable={onPointSelect !== undefined}
				onPointerLeave={() => {
					setHover(undefined);
				}}
			>
				{zones({ areas, onHover: setHover, onPick: setPicked })}
				{slider({
					label,
					last,
					noteId,
					selected,
					stepsOf,
					text: textOf(selected),
					onFocusChange: setFocused,
					onMove: (index) => {
						// The keyboard takes over from a pointer that still rests on the plot.
						setHover(undefined);
						setPicked(index);
					},
					onPointSelect,
				})}
			</label>
			{/* Comes last, so the slider's focus ring stays behind the label of an edge point. */}
			{active !== undefined && children(active)}
		</>
	);
};

export default Readout;
