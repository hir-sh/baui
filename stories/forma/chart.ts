import { channels, daily, marketplace, prior, retail } from "./data";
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

const slot = (t: Copy, start: number, day: number) => {
	const mark = tick(start, day);
	return { label: t.f.day(day), ...(mark && { tick: mark }) };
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
			data: rows.map(({ comparison: before, day, value }) => ({
				...slot(t, start, day),
				value,
				comparison: before,
			})),
			peakIndex: 10 - start,
			summary: t.chart.summary({ range, total, previous, peak: f.money(5240), day: f.day(11) }),
			caption: t.chart.caption(range),
			columnLabel: t.chart.date,
			valueLabel: t.chart.current,
			comparisonLabel: t.chart.previous,
			detailsLabel: t.chart.amounts,
			formatTick: t.chart.tick,
			formatValue: f.money,
		},
	};
};

export const periods = (t: Copy) => ({ fortnight: period(t, 0, prior), week: period(t, 7, daily) });

/** Revenue by channel, in sum and by day. Each channel keeps its tone. */
const byChannel = (t: Copy, start: number) => {
	const range = t.chart.range(start + 1, 14);
	const rows = daily.slice(start).map((total, index) => {
		const day = index + start;
		const [market = 0, shop = null] = [marketplace[day], retail[day]];
		return { day: day + 1, values: { store: total - market - (shop ?? 0), marketplace: market, retail: shop } };
	});
	const series = channels.map(({ key, tone }) => ({ key, label: t.analytics.channel[key], tone }));
	const total = daily.slice(start).reduce((sum, amount) => sum + amount, 0);
	const items = series.map(({ key, label, tone }) => ({
		label,
		tone,
		value: rows.reduce((sum, { values }) => sum + (values[key] ?? 0), 0),
	}));
	return {
		items,
		total,
		chart: {
			data: rows.map(({ day, values }) => ({ ...slot(t, start, day), values })),
			series,
			summary: t.chart.channelSummary(range, t.f.percent((100 * (items[0]?.value ?? 0)) / total, 0)),
			caption: t.chart.channelCaption(range),
			columnLabel: t.chart.date,
			valueLabel: t.chart.title,
			detailsLabel: t.chart.amounts,
			missingLabel: t.chart.closed,
			formatTick: t.chart.tick,
			formatValue: t.f.money,
		},
	};
};

export const channelPeriods = (t: Copy) => ({ fortnight: byChannel(t, 0), week: byChannel(t, 7) });
