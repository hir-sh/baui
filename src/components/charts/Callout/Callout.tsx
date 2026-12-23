import { type CSSProperties, Fragment } from "react";

import Swatch from "@/components/charts/Swatch";
import { classes } from "@/shared/classes";
import { percent, within } from "@/shared/plot";
import type { Sample } from "@/shared/sample";
import { known, tidy } from "@/shared/scale";
import { comparisonClass, type FormatAmount, isTotal } from "@/shared/series";
import type { Plot } from "@/types/chart";

const alignment = (share: number) => {
	if (share < 0.2) {
		return "start";
	}
	return share > 0.8 ? "end" : undefined;
};

// A single series needs no name: the date and the value.
const pair = ({ label, values: [main] }: Sample, format: FormatAmount) => (
	<span className="baui-chart-pair">
		<span>{label}</span>
		<span>{format(main?.value)}</span>
	</span>
);

// The label of a single line sits above its point, or below a high one that leaves no room above. In a gap it sits on
// the line that bridges it.
const pointLabel = (sample: Sample, { baseline, height }: Plot, format: FormatAmount) => {
	const { share, values } = sample;
	const amount = values[0]?.passes;
	const level = within(known(amount) ? height(amount) : baseline);
	return (
		<div
			className="baui-chart-guide"
			data-below={level > 88}
			style={{ insetInlineStart: percent(100 * share), insetBlockStart: percent(100 - level) }}
		>
			<span className="baui-tooltip" data-align={alignment(share)}>
				{pair(sample, format)}
			</span>
		</div>
	);
};

// A phone overview hides the comparison, so its dot and its row go with the line.
const dots = ({ share, values }: Sample, { height }: Plot) =>
	values.map(
		({ value, ...entry }) =>
			known(value) && (
				<span
					key={entry.key}
					className={classes("baui-chart-dot", comparisonClass(entry))}
					data-tone={entry.tone}
					style={{
						insetInlineStart: percent(100 * share),
						insetBlockStart: percent(100 - within(height(value))),
					}}
				/>
			),
	);

const list = ({ label, slot, values }: Sample, format: FormatAmount) => (
	<span className="baui-chart-rows">
		<span>{label}</span>
		{values.map(({ value, ...entry }) => (
			<Fragment key={entry.key}>
				<span className={comparisonClass(entry)}>
					{!isTotal(entry) && <Swatch bars={slot > 0} entry={entry} />}
					{entry.name}
				</span>
				<span className={comparisonClass(entry)}>{format(value)}</span>
			</Fragment>
		))}
	</span>
);

// Several values, and those of a bar, stand beside the guide or the slot, on the side with more room.
const beside = (sample: Sample, format: FormatAmount) => {
	const { share, slot, values } = sample;
	const flipped = share > 0.5;
	const lead: CSSProperties & Record<"--baui-chart-lead", number> = {
		"--baui-chart-lead": tidy((flipped ? 1 - share : share) + slot / 2),
	};
	return (
		<div className="baui-chart-list" data-flipped={flipped} style={lead}>
			<span className="baui-tooltip">{values.length === 1 ? pair(sample, format) : list(sample, format)}</span>
		</div>
	);
};

interface CalloutProps {
	format: FormatAmount;
	plot: Plot;
	sample: Sample;
}

// A guide runs through the point of a line. A band covers the slot of a bar.
const marker = ({ share, slot }: Sample) =>
	slot > 0 ? (
		<div
			className="baui-chart-band"
			style={{ insetInlineStart: percent(100 * (share - slot / 2)), inlineSize: percent(100 * slot) }}
		/>
	) : (
		<div className="baui-chart-guide" style={{ insetInlineStart: percent(100 * share), insetBlockStart: 0 }} />
	);

/** Marks a sample in the plot with a guide and dots, or with a band over its bars, and shows its values. */
const Callout = ({ format, plot, sample }: CalloutProps) => {
	const bars = sample.slot > 0;
	const single = !bars && sample.values.length === 1;
	return (
		<div aria-hidden="true" className="baui-chart-readout" data-bars={bars}>
			{!single && marker(sample)}
			{!bars && dots(sample, plot)}
			{single ? pointLabel(sample, plot, format) : beside(sample, format)}
		</div>
	);
};

export default Callout;
