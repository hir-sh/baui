import type { ComponentProps } from "react";

import * as Ui from "../../src";
import { type Range, salesOver, type Span } from "./data/stats";
import { useText } from "./text";
import { allNumbers } from "./words";

type SalesChartProps = Pick<ComponentProps<typeof Ui.Chart>, "legend" | "overview" | "summary" | "valueLabel"> & {
	range: Range | Span;
};

/** The sales of a range beside those of the time before, on Home and in Analytics. */
export const SalesChart = ({ range, ...props }: SalesChartProps) => {
	const { day, days, money, of, say, thousands } = useText();
	return (
		<Ui.Chart
			{...props}
			caption={say("Sales in pounds", "المبيعات بالجنيه")}
			columnLabel={say("Days", "الأيام")}
			comparisonLabel={say("Before", "قبل ذلك")}
			data={salesOver(range).map(({ comparison, from, to, value }) => ({
				label: from === to ? day(from) : days(from, to),
				tickLabel: day(from),
				value,
				comparison,
			}))}
			detailsLabel={of(allNumbers)}
			formatTick={thousands}
			formatValue={money}
			variant="line"
		/>
	);
};
