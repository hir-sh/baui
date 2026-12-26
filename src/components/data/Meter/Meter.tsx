import { type ComponentPropsWithRef, type ReactNode, useId } from "react";

import { classes } from "@/shared/classes";
import { formatReading, readingText, shareOf } from "@/shared/reading";
import type { ToneName } from "@/shared/tones";

type MeterProps = ComponentPropsWithRef<"meter"> & {
	/** Current level between min and max. */
	value: number;
	/** Visible name above the bar. Without it, name the meter with a label element or aria-label. */
	label?: ReactNode;
	/** Text after the label in place of the formatted value, such as "82 of 100 GB". Pass null to hide it. */
	valueLabel?: ReactNode;
	/** Number format for the value shown with label, in the lang locale. Defaults to a percent of the range. */
	formatOptions?: Intl.NumberFormatOptions | undefined;
	/** Level to stay under, marked across the bar. Above it the bar warns, unless high or optimum say otherwise. */
	limit?: number | undefined;
	/** Note under the bar's end that describes the limit, such as "Limit 80%". Defaults to the formatted limit. */
	limitLabel?: ReactNode;
	/** Colors a good level, such as to match a category. It is dark by default. Poor levels stay amber and red. */
	tone?: ToneName | undefined;
};

interface Range {
	lang: string | undefined;
	max: number;
	min: number;
	options: Intl.NumberFormatOptions | undefined;
}

// The limit becomes the top of the good region, which starts at low or min, so levels above it warn.
const thresholds = ({
	high,
	limit,
	low,
	min,
	optimum,
}: Pick<MeterProps, "high" | "limit" | "low" | "min" | "optimum">) =>
	limit === undefined ? {} : { high: high ?? limit, optimum: optimum ?? low ?? Number(min ?? 0) };

interface BarProps {
	gauge: ComponentPropsWithRef<"meter">;
	limit?: number | undefined;
	note: ReactNode;
	range: Range;
}

// Renders the bar, with a tick and a note when there is a limit.
const bar = ({ gauge, limit, note, range }: BarProps) => {
	if (limit === undefined) {
		return <meter {...gauge} />;
	}
	const noteId = `${String(gauge.id)}-limit`;
	const tick = { insetInlineStart: `calc(${String(shareOf({ ...range, value: limit }) * 100)}% - 1px)` };
	return (
		<>
			<span className="baui-gauge-track">
				<meter aria-describedby={noteId} {...gauge} />
				<span aria-hidden="true" className="baui-gauge-limit" style={tick} />
			</span>
			<span className="baui-gauge-note" id={noteId}>
				{note ?? formatReading({ ...range, value: limit })}
			</span>
		</>
	);
};

/**
 * Show a level such as storage usage. Set low, high and optimum, or a limit, to color poor levels. Use Progress for
 * ongoing work.
 *
 * @use How full something is or how close to a limit, such as storage or a budget.
 * @instead Progress for work that is going on.
 * @instead Breakdown for several parts of a total.
 * @avoid A bar without words. Say "7 of 10 GB" beside it.
 */
const Meter = ({ className, formatOptions, id, label, limit, limitLabel, tone, valueLabel, ...props }: MeterProps) => {
	const generatedId = useId();
	const gauge = {
		...props,
		...thresholds({ ...props, limit }),
		className: classes("baui-meter", className),
		"data-tone": tone,
		id,
	};
	if (label === undefined && limit === undefined) {
		return <meter {...gauge} />;
	}
	const { dir, lang, max = 1, min = 0, value } = props;
	const range: Range = { lang, max: Number(max), min: Number(min), options: formatOptions };
	const text = valueLabel === undefined ? formatReading({ ...range, value }) : valueLabel;
	const named = { "aria-valuetext": readingText(text), ...gauge, id: id ?? generatedId };
	return (
		<div className="baui-gauge" dir={dir} lang={lang}>
			{label !== undefined && (
				<>
					<label htmlFor={named.id}>{label}</label>
					<span>{text}</span>
				</>
			)}
			{bar({ gauge: named, limit, note: limitLabel, range })}
		</div>
	);
};

export default Meter;
