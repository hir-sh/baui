import { daily, prior } from "./data";
import { iso } from "./format";
import type { Copy } from "./locale";

// The fortnight shows major ticks on four dates and minor ticks between. The week labels every other day.
const tick = (start: number, day: number): "major" | "minor" | undefined => {
	if (start > 0) {
		return day % 2 === 0 ? "major" : undefined;
	}
	if ([1, 5, 9, 14].includes(day)) {
		return "major";
	}
	return [3, 7, 11].includes(day) ? "minor" : undefined;
};

const period = (t: Copy, start: number, comparison: readonly number[]) => {
	const { f } = t;
	const rows = daily.slice(start).map((value, index) => ({
		day: index + start + 1,
		value,
		comparison: Number(comparison[index]),
	}));
	const csv = [t.chart.csvHeader, ...rows.map((row) => [iso(row.day), row.value, row.comparison].join(","))].join(
		"\r\n",
	);
	const total = f.money(rows.reduce((sum, row) => sum + row.value, 0));
	const previous = f.money(rows.reduce((sum, row) => sum + row.comparison, 0));
	const range = t.chart.range(start + 1, 14);
	return {
		range,
		href: `data:text/csv;charset=utf-8,${encodeURIComponent(csv)}`,
		chart: {
			data: rows.map(({ comparison: before, day, value }) => {
				const mark = tick(start, day);
				const point = { label: f.day(day), value, comparison: before };
				return mark ? { ...point, tick: mark } : point;
			}),
			max: 6000,
			yTicks: t.chart.ticks,
			peakIndex: 10 - start,
			summary: t.chart.summary({ range, total, previous, peak: f.money(5240), day: f.day(11) }),
			caption: t.chart.caption(range),
			columnLabel: t.chart.date,
			valueLabel: t.chart.current,
			comparisonLabel: t.chart.previous,
			detailsLabel: t.chart.amounts,
			formatValue: f.money,
		},
	};
};

export const periods = (t: Copy) => ({ fortnight: period(t, 0, prior), week: period(t, 7, daily) });
