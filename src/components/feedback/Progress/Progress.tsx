import { type ComponentPropsWithRef, type ReactNode, useId } from "react";

import { classes } from "@/shared/classes";
import { formatReading, readingText } from "@/shared/reading";
import type { ToneName } from "@/shared/tones";

type ProgressProps = ComponentPropsWithRef<"progress"> & {
	/** Visible name above the bar. Without it, name the bar with aria-label or aria-labelledby. */
	label?: ReactNode;
	/** Text after the label in place of the formatted value, such as "3 of 8 files". Pass null to hide it. */
	valueLabel?: ReactNode;
	/** Number format for the value shown with label, in the lang locale. Defaults to a percent of max. */
	formatOptions?: Intl.NumberFormatOptions | undefined;
	/** Colors the amount done, such as to match a category. It is dark by default. */
	tone?: ToneName | undefined;
};

// Like the native bar, a max of zero or less counts as 1.
const readingOf = (
	{ lang, max, value }: ComponentPropsWithRef<"progress">,
	options: ProgressProps["formatOptions"],
) => {
	const top = Number(max ?? 1);
	return typeof value === "number"
		? formatReading({ lang, max: top > 0 ? top : 1, min: 0, options, value })
		: undefined;
};

/**
 * Show the share of work done. Omit value while the amount is unknown to show an indeterminate bar.
 *
 * @use Work that goes on, such as an upload, with how much is done.
 * @instead Meter for a level that just is.
 * @instead Spinner when nobody knows how long it takes.
 * @instead Stepper for the steps of a form.
 * @avoid Guessing how far it is. A bar that waits at 99% is worse than a Spinner.
 */
const Progress = ({ className, formatOptions, id, label, tone, valueLabel, ...props }: ProgressProps) => {
	const generatedId = useId();
	const bar = { ...props, className: classes("baui-progress", className), "data-tone": tone, id };
	if (label === undefined) {
		return <progress {...bar} />;
	}
	const text = valueLabel === undefined ? readingOf(props, formatOptions) : valueLabel;
	return (
		<div className="baui-gauge" dir={props.dir} lang={props.lang}>
			<label htmlFor={id ?? generatedId}>{label}</label>
			<span>{text}</span>
			<progress aria-valuetext={readingText(text)} {...bar} id={id ?? generatedId} />
		</div>
	);
};

export default Progress;
