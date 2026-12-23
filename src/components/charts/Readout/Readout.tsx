import { type KeyboardEvent, type RefObject, useEffect, useRef, useState } from "react";

import Callout from "@/components/charts/Callout";
import { rowSteps, shortcut } from "@/shared/rove";
import { sampleAt, spoken } from "@/shared/sample";
import type { FormatAmount } from "@/shared/series";
import type { Plot } from "@/types/chart";

interface ReadoutProps {
	/** Bars sit in the middle of equal slots. A line runs from edge to edge. */
	bars: boolean;
	plot: Plot;
	/** Writes the values in the readout and the slider's value text. */
	format: FormatAmount;
	/** Accessible name of the slider: the main series, or what several series count. */
	label: string;
	/** Id of the note that describes the limit. */
	noteId: string | undefined;
	/** Point the slider stands on until the user picks one. */
	start: number | undefined;
	onPointSelect: ((index: number) => void) | undefined;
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

// Left and right follow the drawing. WebKit's own range input ignores the direction.
const arrowStep = (event: KeyboardEvent) => {
	const steps: Partial<Record<string, number>> = rowSteps(event.currentTarget);
	return shortcut(event) ? undefined : steps[event.key];
};

interface SliderOptions extends Pick<ReadoutProps, "label" | "noteId" | "onPointSelect"> {
	/** Index of the last point. */
	last: number;
	selected: number;
	/** The selected point and its value. */
	text: string | undefined;
	onFocusChange: (focused: boolean) => void;
	onMove: (index: number) => void;
}

const slider = ({ label, last, noteId, onFocusChange, onMove, onPointSelect, selected, text }: SliderOptions) => (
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
		onKeyDown={(event) => {
			const step = arrowStep(event);
			if (step !== undefined) {
				event.preventDefault();
				onMove(selected + step);
			}
			if (event.key === "Enter" && onPointSelect && !shortcut(event)) {
				// Enter on a slider would otherwise submit the form around the chart.
				event.preventDefault();
				onPointSelect(selected);
			}
		}}
	/>
);

// Each slot of a bar is as wide as the next. The outer points of a line sit on the edges, so they
// cover half a step, and each point owns the stretch closest to it.
const columns = (count: number, bars: boolean) =>
	Array.from({ length: count }, (_, index) => (bars || index === 0 || index === count - 1 ? "1fr" : "2fr")).join(" ");

interface ZoneOptions {
	labels: readonly string[];
	onHover: (index: number) => void;
	onPick: (index: number) => void;
}

const zones = ({ labels, onHover, onPick }: ZoneOptions) =>
	labels.map((point, index) => (
		<span
			key={point}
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
 * after a tap. Scripts pick the point, so the slider and its hover areas are hidden without them.
 */
const Readout = ({ bars, format, label, noteId, onPointSelect, plot, start = 0 }: ReadoutProps) => {
	const { labels } = plot;
	const [hover, setHover] = useState<number>();
	const [focused, setFocused] = useState(false);
	const [picked, setPicked] = useState<number>();
	const scrubRef = useRef<HTMLLabelElement>(null);
	useLeaveOnPressOutside(scrubRef, focused);
	const selected = Math.max(0, Math.min(picked ?? start, labels.length - 1));
	const current = sampleAt(plot, selected, bars);
	const active = hover ?? (focused ? selected : undefined);
	const shown = active === undefined ? undefined : sampleAt(plot, active, bars);
	return (
		<>
			<label
				ref={scrubRef}
				className="baui-chart-scrub"
				data-bars={bars}
				data-selectable={onPointSelect !== undefined}
				style={{ gridTemplateColumns: columns(labels.length, bars) }}
				onPointerLeave={() => {
					setHover(undefined);
				}}
			>
				{zones({ labels, onHover: setHover, onPick: setPicked })}
				{slider({
					label,
					last: labels.length - 1,
					noteId,
					selected,
					text: current && spoken(current, format),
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
			{shown && <Callout format={format} plot={plot} sample={shown} />}
		</>
	);
};

export default Readout;
