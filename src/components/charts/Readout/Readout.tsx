import { type KeyboardEvent, type RefObject, useEffect, useRef, useState } from "react";

import Callout from "@/components/charts/Callout";
import { rowSteps, shortcut } from "@/shared/rove";
import { sampleAt, spoken } from "@/shared/sample";
import type { FormatAmount } from "@/shared/series";
import type { Plot } from "@/types/chart";

interface ReadoutProps {
	plot: Plot;
	/** Writes the values in the readout and the slider's value text. */
	format: FormatAmount;
	/** Accessible name of the slider: the main series, or what several series count. */
	label: string;
	/** Point the slider stands on until the user picks one. */
	start: number;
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

interface SliderOptions {
	label: string;
	/** Index of the last point. */
	last: number;
	selected: number;
	/** The selected point and its value. */
	text: string | undefined;
	onFocusChange: (focused: boolean) => void;
	onMove: (index: number) => void;
}

const slider = ({ label, last, onFocusChange, onMove, selected, text }: SliderOptions) => (
	<input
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
		onFocus={() => {
			onFocusChange(true);
		}}
		onKeyDown={(event) => {
			const step = arrowStep(event);
			if (step !== undefined) {
				event.preventDefault();
				onMove(selected + step);
			}
		}}
	/>
);

// The outer edges cover half a step, so each point owns the stretch closest to it.
const columns = (count: number) =>
	Array.from({ length: count }, (_, index) => (index === 0 || index === count - 1 ? "1fr" : "2fr")).join(" ");

/**
 * Shows the point under the pointer, or the one picked with the slider, and nothing at rest.
 * A press picks the point under it, and the label then focuses the slider, so the readout stays
 * after a tap. Scripts pick the point, so the slider and its hover areas are hidden without them.
 */
const Readout = ({ format, label, plot, start }: ReadoutProps) => {
	const { labels } = plot;
	const [hover, setHover] = useState<number>();
	const [focused, setFocused] = useState(false);
	const [picked, setPicked] = useState<number>();
	const scrubRef = useRef<HTMLLabelElement>(null);
	useLeaveOnPressOutside(scrubRef, focused);
	const selected = Math.max(0, Math.min(picked ?? start, labels.length - 1));
	const current = sampleAt(plot, selected);
	const active = hover ?? (focused ? selected : undefined);
	const shown = active === undefined ? undefined : sampleAt(plot, active);
	return (
		<>
			<label
				ref={scrubRef}
				className="baui-chart-scrub"
				style={{ gridTemplateColumns: columns(labels.length) }}
				onPointerLeave={() => {
					setHover(undefined);
				}}
			>
				{labels.map((point, index) => (
					<span
						key={point}
						onPointerDown={() => {
							setPicked(index);
						}}
						onPointerEnter={() => {
							setHover(index);
						}}
					/>
				))}
				{slider({
					label,
					last: labels.length - 1,
					selected,
					text: current && spoken(current, format),
					onFocusChange: setFocused,
					onMove: (index) => {
						// The keyboard takes over from a pointer that still rests on the plot.
						setHover(undefined);
						setPicked(index);
					},
				})}
			</label>
			{/* Comes last, so the slider's focus ring stays behind the label of an edge point. */}
			{shown && <Callout format={format} plot={plot} sample={shown} />}
		</>
	);
};

export default Readout;
