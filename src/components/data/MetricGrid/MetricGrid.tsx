import { type ComponentPropsWithRef, useId } from "react";

import { classes } from "@/shared/classes";

type MetricGridProps = ComponentPropsWithRef<"section"> & { compareLabel: string; "aria-label": string };

/**
 * Pass Metric children and a localized comparison label. Label the scrollable group with aria-label.
 *
 * @use Two to four Metrics in one row.
 * @instead Bento to mix numbers with other tiles.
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
