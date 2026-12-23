import { type CSSProperties, Fragment, type KeyboardEvent, type RefObject, useEffect, useRef, useState } from "react";

import { classes } from "@/shared/classes";
import { percent, position, within } from "@/shared/plot";
import { rowSteps, shortcut } from "@/shared/rove";
import { known } from "@/shared/scale";
import type { FormatAmount, Plot } from "@/types/chart";

interface ReadoutProps {
	plot: Plot;
	/** Writes the values in the readout and the slider's value text. */
	format: FormatAmount;
	/** Accessible name of the slider, e.g. the series name. */
	label: string;
	/** Point the slider stands on until the user picks one. */
	start: number;
}

const alignment = (share: number) => {
	if (share < 0.2) {
		return "start";
	}
	return share > 0.8 ? "end" : undefined;
};

/** What the readout says about a point: its values with their series names, the main one first. */
const reading = ({ comparisonLabel, data }: Plot, index: number, name: string) => {
	const point = data[index];
	return (
		point && {
			label: point.label,
			share: position(index, data.length),
			values: [
				{ name, value: point.value },
				...(comparisonLabel === undefined ? [] : [{ name: comparisonLabel, value: point.comparison }]),
			],
		}
	);
};

type Reading = NonNullable<ReturnType<typeof reading>>;

/** The point in one sentence for the slider, such as "Tue 100 W, Previous week 50 W". */
const spoken = ({ label, values: [main, ...others] }: Reading, format: FormatAmount) =>
	[`${label} ${format(main?.value)}`, ...others.map(({ name, value }) => `${name} ${format(value)}`)].join(", ");

// The label of a single series sits above its point, or below a high one that leaves no room above.
const callout = ({ label, share, values: [main] }: Reading, { baseline, height }: Plot, format: FormatAmount) => {
	const level = within(known(main?.value) ? height(main.value) : baseline);
	return (
		<div
			className="baui-chart-guide"
			data-below={level > 88}
			style={{ insetInlineStart: percent(100 * share), insetBlockStart: percent(100 - level) }}
		>
			<span className="baui-tooltip" data-align={alignment(share)}>
				<span>
					<span>{label}</span>
					<span>{format(main?.value)}</span>
				</span>
			</span>
		</div>
	);
};

// A phone overview hides the comparison, so its dot and its row go with the line.
const part = (index: number) => (index > 0 ? "baui-chart-comparison" : undefined);

const dots = ({ share, values }: Reading, { height }: Plot) =>
	values.map(
		({ name, value }, index) =>
			known(value) && (
				<span
					key={name}
					className={classes("baui-chart-dot", part(index))}
					style={{
						insetInlineStart: percent(100 * share),
						insetBlockStart: percent(100 - within(height(value))),
					}}
				/>
			),
	);

// Several values are listed beside the guide, on the side with more room.
const listing = ({ label, share, values }: Reading, format: FormatAmount) => {
	const flipped = share > 0.5;
	const lead: CSSProperties & Record<"--baui-chart-lead", number> = {
		"--baui-chart-lead": flipped ? 1 - share : share,
	};
	return (
		<div className="baui-chart-list" data-flipped={flipped} style={lead}>
			<span className="baui-tooltip">
				<span className="baui-chart-rows">
					<span>{label}</span>
					{values.map(({ name, value }, index) => (
						<Fragment key={name}>
							<span className={part(index)}>{name}</span>
							<span className={part(index)}>{format(value)}</span>
						</Fragment>
					))}
				</span>
			</span>
		</div>
	);
};

const overlay = (shown: Reading, plot: Plot, format: FormatAmount) => {
	const single = shown.values.length === 1;
	const guide = { insetInlineStart: percent(100 * shown.share), insetBlockStart: 0 };
	return (
		<div aria-hidden="true" className="baui-chart-readout">
			{single ? callout(shown, plot, format) : <div className="baui-chart-guide" style={guide} />}
			{dots(shown, plot)}
			{!single && listing(shown, format)}
		</div>
	);
};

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
	const { data } = plot;
	const [hover, setHover] = useState<number>();
	const [focused, setFocused] = useState(false);
	const [picked, setPicked] = useState<number>();
	const scrubRef = useRef<HTMLLabelElement>(null);
	useLeaveOnPressOutside(scrubRef, focused);
	const selected = Math.max(0, Math.min(picked ?? start, data.length - 1));
	const current = reading(plot, selected, label);
	const active = hover ?? (focused ? selected : undefined);
	const shown = active === undefined ? undefined : reading(plot, active, label);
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
			{shown && overlay(shown, plot, format)}
		</>
	);
};

export default Readout;
