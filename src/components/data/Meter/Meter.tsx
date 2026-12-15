import { type ComponentPropsWithRef, type ReactNode, useId } from "react";

import { classes } from "@/shared/classes";
import { formatReading, readingText } from "@/shared/reading";

type MeterProps = ComponentPropsWithRef<"meter"> & {
	/** Current level between min and max. */
	value: number;
	/** Visible name above the bar. Without it, name the meter with a label element or aria-label. */
	label?: ReactNode;
	/** Text after the label in place of the formatted value, such as "82 of 100 GB". Pass null to hide it. */
	valueLabel?: ReactNode;
	/** Number format for the value shown with label, in the lang locale. Defaults to a percent of the range. */
	formatOptions?: Intl.NumberFormatOptions | undefined;
};

/** Show a level such as storage usage. Set low, high and optimum to color poor levels. Use Progress for ongoing work. */
const Meter = ({ className, formatOptions, id, label, valueLabel, ...props }: MeterProps) => {
	const generatedId = useId();
	const gauge = { ...props, className: classes("baui-meter", className), id: id ?? generatedId };
	if (label === undefined) {
		return <meter {...gauge} id={id} />;
	}
	const { dir, lang, max = 1, min = 0, value } = props;
	const text =
		valueLabel === undefined
			? formatReading({ lang, max: Number(max), min: Number(min), options: formatOptions, value })
			: valueLabel;
	return (
		<div className="baui-gauge" dir={dir} lang={lang}>
			<label htmlFor={gauge.id}>{label}</label>
			<span>{text}</span>
			<meter aria-valuetext={readingText(text)} {...gauge} />
		</div>
	);
};

export default Meter;
