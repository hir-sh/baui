import { type KeyboardEvent, type RefObject, useEffect, useRef, useState } from "react";

import { rowSteps, shortcut } from "@/shared/rove";
import type { Plot } from "@/types/chart";

interface ReadoutProps {
	plot: Plot;
	/** Formats the value in the readout and the slider's value text. */
	formatValue: (value: number) => string;
	/** Accessible name of the slider, e.g. the series name. */
	label: string;
	/** Point the slider stands on until the user picks one. */
	start: number;
}

const percent = (n: number) => `${String(Number(n.toFixed(3)))}%`;

const alignment = (share: number) => {
	if (share < 0.2) {
		return "start";
	}
	return share > 0.8 ? "end" : undefined;
};

const marker = ({ data, height }: Plot, index: number | undefined) => {
	const point = index === undefined ? undefined : data[index];
	if (index === undefined || point === undefined) {
		return undefined;
	}
	const share = data.length === 1 ? 0.5 : index / (data.length - 1);
	const level = height(point.value);
	return {
		align: alignment(share),
		below: level > 88,
		label: point.label,
		style: { insetInlineStart: percent(100 * share), insetBlockStart: percent(100 - level), insetBlockEnd: 0 },
		value: point.value,
	};
};

type Marker = NonNullable<ReturnType<typeof marker>>;

const tip = ({ align, below, label, style }: Marker, value: string) => (
	<div aria-hidden="true" className="baui-chart-readout" data-below={below} style={style}>
		<span className="baui-tooltip" data-align={align}>
			<span>
				<span>{label}</span>
				<span>{value}</span>
			</span>
		</span>
	</div>
);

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
const Readout = ({ formatValue, label, plot, start }: ReadoutProps) => {
	const { data } = plot;
	const [hover, setHover] = useState<number>();
	const [focused, setFocused] = useState(false);
	const [picked, setPicked] = useState<number>();
	const scrubRef = useRef<HTMLLabelElement>(null);
	useLeaveOnPressOutside(scrubRef, focused);
	const selected = Math.max(0, Math.min(picked ?? start, data.length - 1));
	const shown = marker(plot, hover ?? (focused ? selected : undefined));
	const current = marker(plot, selected);
	return (
		<>
			<label
				ref={scrubRef}
				className="baui-chart-scrub"
				style={{ gridTemplateColumns: columns(data.length) }}
				onPointerLeave={() => {
					setHover(undefined);
				}}
			>
				{data.map((point, index) => (
					<span
						key={point.label}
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
					last: data.length - 1,
					selected,
					text: current && `${current.label} ${formatValue(current.value)}`,
					onFocusChange: setFocused,
					onMove: (index) => {
						// The keyboard takes over from a pointer that still rests on the plot.
						setHover(undefined);
						setPicked(index);
					},
				})}
			</label>
			{/* Comes last, so the slider's focus ring stays behind the label of an edge point. */}
			{shown !== undefined && tip(shown, formatValue(shown.value))}
		</>
	);
};

export default Readout;
