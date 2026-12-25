import type { ComponentPropsWithRef } from "react";

import Swatch from "@/components/charts/Swatch";
import { named } from "@/shared/charts/series";
import { classes } from "@/shared/classes";
import type { ChartNames } from "@/types/chart";

type ChartLegendProps = Omit<ComponentPropsWithRef<"ul">, "children"> &
	ChartNames & {
		/** Variant of the Chart, so the samples match its lines or bars. */
		variant?: "line" | "bar" | undefined;
	};

/**
 * Names the series of a Chart in a panel header. Give it the names and tones the Chart gets.
 *
 * @use The names of the lines in a panel's header, where the chart has no room of its own for them.
 */
const ChartLegend = ({
	className,
	comparisonLabel,
	series,
	valueLabel,
	variant = "line",
	...props
}: ChartLegendProps) => (
	<ul {...props} className={classes("baui-chart-key", className)} data-variant={variant}>
		{named({ comparisonLabel, series, valueLabel }).map((entry) => (
			<li key={entry.key}>
				<Swatch bars={variant === "bar"} entry={entry} />
				{entry.name}
			</li>
		))}
	</ul>
);

export default ChartLegend;
