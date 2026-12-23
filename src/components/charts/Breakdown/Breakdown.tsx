import type { ComponentPropsWithRef, CSSProperties, ReactNode } from "react";

import Swatch from "@/components/charts/Swatch";
import { classes } from "@/shared/classes";
import { percent } from "@/shared/plot";
import { known } from "@/shared/scale";
import { type PlotSeries, plotted, sum } from "@/shared/series";
import type { Tone } from "@/shared/tones";

interface BreakdownItem {
	/** Unique name of the part, e.g. "Online store". */
	label: string;
	/** Color and pattern. By default each part takes the next tone of a Chart with the same number of series. */
	tone?: Tone | undefined;
	/** Amount, zero or more. */
	value: number;
}

type BreakdownProps = Omit<ComponentPropsWithRef<"figure">, "children"> & {
	/** Name of the whole, e.g. "Revenue by channel". Or point aria-labelledby to a heading. */
	"aria-label"?: string;
	/** Parts in the order of the list. Past about six, group the rest as "Other", or rank them with one Meter each. */
	items: readonly BreakdownItem[];
	/** Format the amounts, e.g. new Intl.NumberFormat(lang, { style: "currency", currency }).format. */
	formatValue?: ((value: number) => string) | undefined;
	/** Format the shares, from 0 to 1. Defaults to whole percent in the lang locale. */
	formatShare?: ((share: number) => string) | undefined;
	/** Formatted total, shown above the bar or inside the ring. Keep it short in a ring, e.g. "$51.2K". */
	total?: ReactNode;
	/** One bar, or a ring beside the list. A ring prints as a bar. */
	variant?: "bar" | "ring";
};

type PartStyle = CSSProperties & Record<"--baui-part-from" | "--baui-part-share", string>;

// An amount below zero or without a value takes no part of the whole.
const amountOf = ({ amounts }: PlotSeries) => Math.max(0, sum(amounts.filter(known)));

const measured = (items: readonly BreakdownItem[]) => {
	const series = items.map(({ label, tone }) => ({ key: label, label, tone }));
	const entries = plotted([{ values: Object.fromEntries(items.map(({ label, value }) => [label, value])) }], {
		series,
	});
	const total = sum(entries.map(amountOf));
	const shareOf = (amount: number) => (total > 0 ? amount / total : 0);
	return entries.map((entry, index) => {
		const amount = amountOf(entry);
		const from = shareOf(sum(entries.slice(0, index).map(amountOf)));
		return { amount, entry, from, share: shareOf(amount) };
	});
};

/** Shows how a total splits up. The list names every part with its amount and share. */
const Breakdown = ({
	className,
	formatShare,
	formatValue = String,
	items,
	total,
	variant = "bar",
	...props
}: BreakdownProps) => {
	const parts = measured(items);
	const share = new Intl.NumberFormat(props.lang, { style: "percent" });
	const style = (part: (typeof parts)[number]): PartStyle => ({
		"--baui-part-from": percent(100 * part.from),
		"--baui-part-share": percent(100 * part.share),
	});
	return (
		<figure {...props} className={classes("baui-breakdown", className)} data-variant={variant}>
			<div className="baui-breakdown-whole">
				{total !== undefined && <div className="baui-breakdown-total">{total}</div>}
				<div aria-hidden="true" className="baui-breakdown-parts">
					{parts.map(
						(part) =>
							part.share > 0 && (
								<span
									key={part.entry.key}
									className="baui-chart-fill"
									data-tone={part.entry.tone}
									style={style(part)}
								/>
							),
					)}
				</div>
			</div>
			<ul>
				{parts.map(({ amount, entry, share: size }) => (
					<li key={entry.key}>
						<Swatch entry={entry} bars />
						<span>{entry.name}</span>
						<span>{formatValue(amount)}</span>
						<span>{(formatShare ?? share.format)(size)}</span>
					</li>
				))}
			</ul>
		</figure>
	);
};

export default Breakdown;
