import type { ComponentPropsWithRef, CSSProperties, ReactNode } from "react";

import Link from "@/components/actions/Link";
import Swatch from "@/components/charts/Swatch";
import { percent } from "@/shared/charts/plot";
import { known } from "@/shared/charts/scale";
import { type PlotSeries, plotted, type SeriesTone, sum } from "@/shared/charts/series";
import { classes } from "@/shared/classes";
import { filled } from "@/shared/content";

/** One part of the whole in a Breakdown. */
export interface BreakdownItem {
	/** Unique name of the part, e.g. "Online store". */
	label: string;
	/** Decorative picture or icon beside a ranked part, e.g. <img alt="" src={photo} />. */
	media?: ReactNode;
	/** A few words after the name, such as "+12%" or "3 orders". */
	detail?: ReactNode;
	/** Page with what the part is made of. It makes the name a link. */
	href?: string;
	/** Color. By default each part takes the next tone of a Chart with the same number of series, and ranked parts share the primary color. */
	tone?: SeriesTone | undefined;
	/** Amount, zero or more. */
	value: number;
}

type BreakdownProps = Omit<ComponentPropsWithRef<"figure">, "children"> & {
	/** Name of the whole, e.g. "Revenue by channel". Or point aria-labelledby to a heading. */
	"aria-label"?: string;
	/** Parts in the order of the list. Past about six, group the rest as "Other", or rank them. Sort ranked parts from high to low. */
	items: readonly BreakdownItem[];
	/** Format the amounts, e.g. new Intl.NumberFormat(lang, { style: "currency", currency }).format. */
	formatValue?: ((value: number) => string) | undefined;
	/** Format the shares, from 0 to 1. Defaults to whole percent in the lang locale. */
	formatShare?: ((share: number) => string) | undefined;
	/** Formatted total, shown above the bar or inside the ring. Keep it short in a ring, e.g. "$51.2K". */
	total?: ReactNode;
	/** One bar, a ring beside the list, or a ranking with a bar for each part and no shares, for five to ten of them. A ring prints as a bar. */
	variant?: "bar" | "ranked" | "ring";
};

type RankStyle = CSSProperties & Record<"--baui-part-share", string>;
type PartStyle = RankStyle & Record<"--baui-part-from", string>;

// An amount below zero or without a value takes no part of the whole.
const positive = (value: number) => (known(value) ? Math.max(0, value) : 0);
const amountOf = ({ amounts }: PlotSeries) => positive(sum(amounts.filter(known)));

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

// The name of a part, which can lead to what it is made of.
const nameOf = (label: string, { detail, href }: Pick<BreakdownItem, "detail" | "href"> = {}) => (
	<span>
		{href === undefined ? label : <Link href={href}>{label}</Link>}
		{filled(detail) && <small> {detail}</small>}
	</span>
);

interface PartsProps extends Pick<BreakdownProps, "formatShare" | "items" | "lang"> {
	children: ReactNode;
	formatValue: (value: number) => string;
}

const split = ({ children, formatShare, formatValue, items, lang }: PartsProps) => {
	const parts = measured(items);
	const share = new Intl.NumberFormat(lang, { style: "percent" });
	const style = (part: (typeof parts)[number]): PartStyle => ({
		"--baui-part-from": percent(100 * part.from),
		"--baui-part-share": percent(100 * part.share),
	});
	return (
		<>
			<div className="baui-breakdown-whole">
				{children}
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
				{parts.map(({ amount, entry, share: size }, index) => (
					<li key={entry.key}>
						<Swatch entry={entry} bars />
						{nameOf(entry.name, items[index])}
						<span>{formatValue(amount)}</span>
						<span>{(formatShare ?? share.format)(size)}</span>
					</li>
				))}
			</ul>
		</>
	);
};

// Each bar is measured against the longest one.
const ranking = ({ children, formatValue, items }: PartsProps) => {
	const ranked = items.map((item) => ({ amount: positive(item.value), item }));
	const most = Math.max(0, ...ranked.map(({ amount }) => amount));
	const style = (amount: number): RankStyle => ({
		"--baui-part-share": percent(most > 0 ? (100 * amount) / most : 0),
	});
	return (
		<>
			{children}
			<ol>
				{ranked.map(({ amount, item, item: { label, media, tone } }) => (
					<li key={label}>
						{media !== undefined && (
							<span aria-hidden="true" className="baui-breakdown-media" data-tone={tone}>
								{media}
							</span>
						)}
						<div>
							<div className="baui-breakdown-line">
								{nameOf(label, item)}
								<span>{formatValue(amount)}</span>
							</div>
							<div
								aria-hidden="true"
								className="baui-chart-fill"
								data-tone={tone}
								style={style(amount)}
							/>
						</div>
					</li>
				))}
			</ol>
		</>
	);
};

/**
 * Shows how a total splits up, or ranks its parts. The list names every part with its amount, and its share of the
 * total.
 *
 * @use How a total splits up, such as sales by channel, or a ranking, such as the best products.
 * @instead Chart to see how something changes over time.
 * @instead Meter for one amount measured against a limit.
 * @instead ProductList for a ranking in which the pictures matter most.
 * @tip Use the ring for two to six parts, the bar where height is short, and `ranked` for five to ten things in order.
 * @avoid A ring with more than six parts. Put the small ones together as "Other".
 */
const Breakdown = ({
	className,
	formatShare,
	formatValue = String,
	items,
	total,
	variant = "bar",
	...props
}: BreakdownProps) => {
	const draw = variant === "ranked" ? ranking : split;
	return (
		<figure {...props} className={classes("baui-breakdown", className)} data-variant={variant}>
			{draw({
				children: filled(total) && <div className="baui-breakdown-total">{total}</div>,
				formatShare,
				formatValue,
				items,
				lang: props.lang,
			})}
		</figure>
	);
};

export default Breakdown;
