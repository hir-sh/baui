import type { ReactNode } from "react";

import * as Ui from "../../src";
import { periods } from "./chart";
import { dailyGoal, image, metrics, products } from "./data";
import { icon } from "./icons";
import { type Copy, useCopy } from "./locale";

/** Text for both reporting periods. CSS shows the one picked in the period select. */
export const Term = ({ long, short }: { long: string; short: string }) => (
	<>
		<span className="fortnight">{long}</span>
		<span className="week">{short}</span>
	</>
);

const value = (t: Copy, key: (typeof metrics)[number]["key"], amount: number) => {
	if (key === "revenue") {
		return t.metrics.money(amount);
	}
	return key === "conversion" ? t.f.percent(amount, 2) : t.f.count(amount);
};

export const Performance = () => {
	const t = useCopy();
	return (
		<Ui.MetricGrid aria-label={t.metrics.label} compareLabel={t.metrics.compare}>
			{metrics.flatMap(({ changes, key, tone, values }) =>
				(["fortnight", "week"] as const).map((period, index) => {
					const change = t.f.percent(changes[index] ?? 0);
					const down = tone === "blue";
					return (
						<Ui.Metric
							key={`${key}-${period}`}
							className={period}
							image={image(key)}
							label={t.metrics[key]}
							tone={tone}
							trend={{
								direction: down ? "down" : "up",
								value: change,
								label: t.metrics.trend(down, change),
							}}
							value={value(t, key, values[index] ?? 0)}
						/>
					);
				}),
			)}
		</Ui.MetricGrid>
	);
};

const ChartKey = ({ detail }: { detail: boolean }) => {
	const t = useCopy();
	return (
		<>
			{(["line", "bar"] as const).map((variant) => (
				<Ui.ChartLegend
					key={variant}
					comparisonLabel={t.chart.previous}
					valueLabel={t.chart.current}
					variant={variant}
				/>
			))}
			<Ui.Segmented aria-label={t.chart.type}>
				{(
					[
						["line", "trend", t.chart.line],
						["bar", "stats", t.chart.bar],
					] as const
				).map(([variant, symbol, label]) => (
					<Ui.Radio
						key={variant}
						aria-label={label}
						defaultChecked={variant === "line"}
						label={icon(symbol)}
						name={detail ? "detail" : "overview"}
						value={variant}
					/>
				))}
			</Ui.Segmented>
		</>
	);
};

export const Revenue = ({ detail = false }: { detail?: boolean }) => {
	const t = useCopy();
	const target = detail && { limit: dailyGoal, limitLabel: t.chart.goal(t.f.money(dailyGoal)) };
	return (
		<Ui.Panel aria-label={t.chart.title} className="store-sales" id={detail ? "revenue-detail" : "revenue"}>
			<Ui.PanelHeader>
				<Ui.Heading>{t.chart.title}</Ui.Heading>
				{detail ? null : (
					<Ui.Link aria-label={t.chart.detailsLabel} className="phone" href="#analytics" variant="quiet">
						{t.chart.details} {icon("arrow")}
					</Ui.Link>
				)}
				<ChartKey detail={detail} />
			</Ui.PanelHeader>
			{Object.entries(periods(t)).flatMap(([key, { chart }]) =>
				(["line", "bar"] as const).map((variant) => (
					<Ui.Chart
						key={`${key}-${variant}`}
						{...chart}
						{...target}
						className={key}
						detailsHref={detail ? "" : "#analytics"}
						overview={!detail}
						variant={variant}
					/>
				)),
			)}
		</Ui.Panel>
	);
};

// A product with its units sold over the chosen period. The price differs between the overview and the catalog.
export const Bestseller = ({ item, price }: { item: (typeof products)[number]; price: ReactNode }) => {
	const t = useCopy();
	const [long, short] = item.sold;
	return (
		<Ui.Product
			detail={<Term long={t.products.sold(long)} short={t.products.sold(short)} />}
			image={image(item.id)}
			name={t.products.names[item.id]}
			price={price}
		/>
	);
};

export const Inventory = () => {
	const t = useCopy();
	return (
		<Ui.Panel aria-label={t.products.top} id="bestsellers">
			<Ui.PanelHeader>
				<Ui.Heading>{t.products.top}</Ui.Heading>
				<Ui.Link aria-label={t.products.viewAll} href="#products" variant="quiet">
					{t.viewAll} {icon("arrow")}
				</Ui.Link>
			</Ui.PanelHeader>
			<Ui.ProductList aria-label={t.products.byRevenue} bleed>
				{products.slice(0, 4).map((item) => (
					<Bestseller
						key={item.id}
						item={item}
						price={
							<Term
								long={t.f.money(item.price * item.sold[0])}
								short={t.f.money(item.price * item.sold[1])}
							/>
						}
					/>
				))}
			</Ui.ProductList>
		</Ui.Panel>
	);
};
