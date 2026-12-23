import { type CSSProperties, Fragment } from "react";

import Swatch from "@/components/charts/Swatch";
import { classes } from "@/shared/classes";
import { percent, within } from "@/shared/plot";
import type { Sample } from "@/shared/sample";
import { known } from "@/shared/scale";
import { comparisonClass, type FormatAmount } from "@/shared/series";
import type { Plot } from "@/types/chart";

const alignment = (share: number) => {
	if (share < 0.2) {
		return "start";
	}
	return share > 0.8 ? "end" : undefined;
};

// The label of a single series sits above its point, or below a high one that leaves no room above.
const pointLabel = ({ label, share, values: [main] }: Sample, { baseline, height }: Plot, format: FormatAmount) => {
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

// Several values are listed beside the guide, on the side with more room.
const listing = ({ label, share, values }: Sample, format: FormatAmount) => {
	const flipped = share > 0.5;
	const lead: CSSProperties & Record<"--baui-chart-lead", number> = {
		"--baui-chart-lead": flipped ? 1 - share : share,
	};
	return (
		<div className="baui-chart-list" data-flipped={flipped} style={lead}>
			<span className="baui-tooltip">
				<span className="baui-chart-rows">
					<span>{label}</span>
					{values.map(({ value, ...entry }) => (
						<Fragment key={entry.key}>
							<span className={comparisonClass(entry)}>
								<Swatch bars={false} entry={entry} />
								{entry.name}
							</span>
							<span className={comparisonClass(entry)}>{format(value)}</span>
						</Fragment>
					))}
				</span>
			</span>
		</div>
	);
};

interface CalloutProps {
	format: FormatAmount;
	plot: Plot;
	sample: Sample;
}

/** Marks a sample in the plot with a guide and dots, and shows its values. */
const Callout = ({ format, plot, sample }: CalloutProps) => {
	const single = sample.values.length === 1;
	const guide = { insetInlineStart: percent(100 * sample.share), insetBlockStart: 0 };
	return (
		<div aria-hidden="true" className="baui-chart-readout">
			{single ? pointLabel(sample, plot, format) : <div className="baui-chart-guide" style={guide} />}
			{dots(sample, plot)}
			{!single && listing(sample, format)}
		</div>
	);
};

export default Callout;
