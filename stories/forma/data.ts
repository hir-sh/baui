// Product photos (DummyJSON), portraits (Unsplash) and illustrations come from the supplied Forma wireframe.
export const image = (name: string) => `./forma/${name}.webp`;

export const metrics = [
	["Total revenue", "revenue", "lavender", "$51,196", "$29,886", "26.9%", "40.2%"],
	["Total orders", "orders", "mint", "345", "204", "12.4%", "44.7%"],
	["Customers", "customers", "peach", "286", "167", "8.7%", "28.5%"],
	["Conversion rate", "conversion", "blue", "3.64%", "3.52%", "2.1%", "7.4%"],
] as const;

export const products = [
	["AirPods Max", "headphones", 449, 32, 18],
	["Court Sneakers", "sneakers", 119, 76, 44],
	["Apple Watch", "watch", 279, 28, 16],
	["Studio Backpack", "backpack", 79, 84, 46],
	["AirPods Pro", "earbuds", 199, 24, 15],
	["HomePod mini", "speaker", 99, 43, 21],
	["Round Sunglasses", "sunglasses", 65, 38, 29],
	["Silicone Case", "case", 39, 47, 39],
] as const;

export const tones = { Delivered: "success", Pending: "warning", Shipped: "info" } as const;

export const orders = [
	[1048, "Sophia Ellis", 0, 14, "Delivered"],
	[1047, "James Wilson", 1, 14, "Pending"],
	[1046, "Maya Bennett", 3, 13, "Shipped"],
	[1045, "Noah Taylor", 2, 13, "Delivered"],
	[1044, "Amelia Scott", 4, 12, "Shipped"],
	[1043, "Lucas Chen", 5, 12, "Pending"],
	[1042, "Maya Bennett", 7, 11, "Delivered"],
	[1041, "James Wilson", 6, 11, "Shipped"],
] as const;

const currency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
export const money = (value: number) => currency.format(value);
const daily = [2050, 2840, 2430, 3740, 3200, 4120, 2930, 3100, 4230, 3680, 5240, 4150, 4550, 4936];
const prior = [1510, 1870, 1940, 2620, 2540, 2900, 3650, 2450, 3280, 3960, 2940, 3510, 3370, 3800];
const period = (start: number, comparison: number[]) => {
	const rows = daily.slice(start).map((value, index) => {
		const day = index + start + 1;
		return { label: `Dec ${String(day)}`, value, comparison: Number(comparison[index]), day };
	});
	const csv = [
		"Date,Revenue (USD),Previous period (USD)",
		...rows.map((row) => [`2026-12-${String(row.day).padStart(2, "0")}`, row.value, row.comparison].join(",")),
	].join("\r\n");
	const total = money(rows.reduce((sum, row) => sum + row.value, 0));
	const previous = money(rows.reduce((sum, row) => sum + row.comparison, 0));
	const range = `Dec ${String(start + 1)} - 14, 2026`;
	return {
		range,
		href: `data:text/csv;charset=utf-8,${encodeURIComponent(csv)}`,
		chart: {
			data: rows.map(({ day, ...row }) => {
				if (start > 0) {
					return day % 2 === 0 ? { ...row, tick: "major" as const } : row;
				}
				if ([1, 5, 9, 14].includes(day)) {
					return { ...row, tick: "major" as const };
				}
				return [3, 7, 11].includes(day) ? { ...row, tick: "minor" as const } : row;
			}),
			max: 6000,
			yTicks: ["$0", "$1.5k", "$3k", "$4.5k", "$6k"],
			peakIndex: 10 - start,
			summary: `Revenue for ${range} was ${total}, up from ${previous}. The peak was $5,240 on Dec 11.`,
			caption: `Daily revenue in USD, ${range}`,
			columnLabel: "Date",
			valueLabel: "Current period",
			comparisonLabel: "Previous period",
			detailsLabel: "Daily amounts",
			formatValue: money,
		},
	};
};

export const periods = { fortnight: period(0, prior), week: period(7, daily) };
