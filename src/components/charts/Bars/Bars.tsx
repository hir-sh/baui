import { type CSSProperties, Fragment } from "react";

import { beyond, percent } from "@/shared/charts/plot";
import { known } from "@/shared/charts/scale";
import { isComparison, type NamedSeries, parts, sum } from "@/shared/charts/series";
import type { Plot } from "@/types/chart";

const look = (entry: NamedSeries) => ({
	className: "baui-chart-fill",
	"data-comparison": isComparison(entry),
	"data-tone": entry.tone,
});

const columns = (count: number): CSSProperties & Record<"--baui-chart-columns", number> => ({
	"--baui-chart-columns": count,
});

const Bars = ({ baseline, height, labels, series, stacked }: Plot) => {
	// A bar reaches from the zero line to its amount, up or down.
	const span = (amount: number) => {
		const level = height(amount);
		return {
			insetBlockEnd: percent(Math.min(level, baseline)),
			blockSize: percent(Math.abs(level - baseline)),
		};
	};
	// A slanted gap near the edge of the plot shows that a bar goes on beyond the scale.
	const cut = (amount: number, column: number) => {
		const level = height(amount);
		return (
			beyond(level) && <span className="baui-chart-cut" data-down={level < 0} style={{ gridColumn: column }} />
		);
	};
	const group = (index: number) =>
		series.map((entry, column) => {
			const amount = entry.amounts[index];
			return (
				known(amount) && (
					<Fragment key={entry.key}>
						<span
							{...look(entry)}
							data-down={amount < 0}
							style={{ gridColumn: column + 1, ...span(amount) }}
						/>
						{cut(amount, column + 1)}
					</Fragment>
				)
			);
		});
	const stack = (index: number) =>
		([1, -1] as const).map((sign) => {
			const found = parts(series, index, sign);
			const total = sum(found.map(({ amount }) => amount));
			return (
				found.length > 0 && (
					<Fragment key={sign}>
						<span className="baui-chart-stack" data-down={sign < 0} style={span(total)}>
							{found.map(({ amount, ...entry }) => (
								<span key={entry.key} {...look(entry)} style={{ flexGrow: amount / total }} />
							))}
						</span>
						{cut(total, 1)}
					</Fragment>
				)
			);
		});
	const count = stacked ? 1 : series.length;
	return (
		<div className="baui-chart-bars" data-columns={count} style={columns(count)}>
			{labels.map((label, index) => (
				<div key={label}>{stacked ? stack(index) : group(index)}</div>
			))}
		</div>
	);
};

export default Bars;
