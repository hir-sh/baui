import { type CSSProperties, Fragment } from "react";

import Bars from "@/components/charts/Bars";
import Swatch from "@/components/charts/Swatch";
import { classes } from "@/shared/classes";
import { percent, within } from "@/shared/plot";
import type { Sample } from "@/shared/sample";
import { known, tidy } from "@/shared/scale";
import { comparisonClass, type FormatAmount, isTotal } from "@/shared/series";
import type { Plot } from "@/types/chart";

// The date and the value, then a comparison with a sample of its line or bar.
const pill = ({ label, slot, values: [main, before] }: Sample, format: FormatAmount) => (
	<span className="baui-chart-pair">
		<span>{label}</span>
		<span>{format(main?.value)}</span>
		{before && (
			<span className="baui-chart-comparison">
				<Swatch bars={slot > 0} entry={before} />
				{format(before.value)}
			</span>
		)}
	</span>
);

// How high the pill stands: over the highest point or bar, so it covers none of them. In a gap it stands on the line
// that bridges it.
const highest = ({ slot, values }: Sample, { baseline, height }: Plot) => {
	const levels = values.map(({ passes, value }) => (slot > 0 ? value : passes)).filter(known);
	return within(Math.max(...(levels.length > 0 ? levels.map(height) : [baseline]), slot > 0 ? baseline : 0));
};

const tip = (sample: Sample, plot: Plot, format: FormatAmount) => {
	const style: CSSProperties & Record<"--baui-chart-share", number> = {
		"--baui-chart-share": tidy(sample.share),
		insetBlockStart: percent(100 - highest(sample, plot)),
	};
	return (
		<div className="baui-chart-tip" style={style}>
			<span className="baui-tooltip">{pill(sample, format)}</span>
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

// Several series stand beside the guide or the slot, on the side with more room.
const beside = (sample: Sample, format: FormatAmount) => {
	const { share, slot } = sample;
	const flipped = share > 0.5;
	const lead: CSSProperties & Record<"--baui-chart-lead", number> = {
		"--baui-chart-lead": tidy((flipped ? 1 - share : share) + slot / 2),
	};
	return (
		<div className="baui-chart-list" data-flipped={flipped} style={lead}>
			<span className="baui-tooltip">{list(sample, format)}</span>
		</div>
	);
};

interface CalloutProps {
	format: FormatAmount;
	plot: Plot;
	sample: Sample;
}

// The bars of the sample once more, in a stronger color.
const strong = ({ index, label, share, slot }: Sample, plot: Plot) => {
	const series = plot.series.map(({ amounts, ...entry }) => ({ ...entry, amounts: amounts.slice(index, index + 1) }));
	return (
		<div
			className="baui-chart-band"
			style={{ insetInlineStart: percent(100 * (share - slot / 2)), inlineSize: percent(100 * slot) }}
		>
			<Bars {...plot} labels={[label]} series={series} />
		</div>
	);
};

/** Marks a sample in the plot, with a guide and dots on its lines or with stronger bars, and shows its values. */
const Callout = ({ format, plot, sample }: CalloutProps) => {
	const { share, slot, values } = sample;
	const several = values.some(({ tone }) => tone !== undefined);
	const guide = {
		insetInlineStart: percent(100 * share),
		insetBlockStart: several ? 0 : percent(100 - highest(sample, plot)),
	};
	return (
		<div aria-hidden="true" className="baui-chart-readout" data-bars={slot > 0}>
			{slot > 0 ? strong(sample, plot) : <div className="baui-chart-guide" style={guide} />}
			{slot === 0 && dots(sample, plot)}
			{several ? beside(sample, format) : tip(sample, plot, format)}
		</div>
	);
};

export default Callout;
