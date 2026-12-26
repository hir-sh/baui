import { type ComponentPropsWithRef, useId } from "react";

import { classes } from "@/shared/classes";

type MetricGridProps = ComponentPropsWithRef<"section"> & { compareLabel: string; "aria-label": string };

/**
 * Pass Metric children and a localized comparison label. Label the scrollable group with aria-label.
 *
 * @use Two to four numbers that matter equally, such as the key figures of a report.
 * @instead Bento for a start page, where one number leads and the tiles differ.
 * @tip Leave most of them white with `tone="neutral"`, because four tints in a row look like a template.
 * @avoid Opening a start page with it. Four equal boxes say that nothing matters more.
 */
const MetricGrid = ({ className, compareLabel, dir, hidden, id, lang, tabIndex = 0, ...props }: MetricGridProps) => {
	const generatedId = useId();
	const listId = id ?? generatedId;
	return (
		<div className="baui-metric-grid" dir={dir} hidden={hidden} lang={lang}>
			<section className={classes("baui-metrics", className)} id={listId} tabIndex={tabIndex} {...props} />
			<label className="baui-compare">
				<span aria-hidden="true" className="baui-metric-track" />
				<input aria-controls={listId} className="baui-sr" type="checkbox" />
				<span>{compareLabel}</span>
			</label>
		</div>
	);
};

export default MetricGrid;
