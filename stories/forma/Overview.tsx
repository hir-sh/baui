import * as Ui from "../../src";
import { image, metrics, money, periods, products } from "./data";
import { icon } from "./Header";

export const Term = ({ long, short }: { long: string; short: string }) => (
	<>
		<span className="fortnight">{long}</span>
		<span className="week">{short}</span>
	</>
);

export const Performance = () => (
	<Ui.MetricGrid aria-label="Performance compared to the previous period" compareLabel="Compare all">
		{metrics.flatMap(([label, asset, tone, long, short, change, week]) =>
			(
				[
					["fortnight", long, change],
					["week", short, week],
				] as const
			).map(([period, value, delta]) => (
				<Ui.Metric
					key={`${asset}-${period}`}
					className={period}
					image={image(asset)}
					label={label}
					tone={tone}
					trend={{
						direction: tone === "blue" ? "down" : "up",
						value: delta,
						label: `${tone === "blue" ? "Down" : "Up"} ${delta} from the previous period`,
					}}
					value={value}
				/>
			)),
		)}
	</Ui.MetricGrid>
);

export const back = (
	<Ui.Link className="store-back" href="#overview" variant="quiet">
		{icon("arrow")}Back to overview
	</Ui.Link>
);

export const Revenue = ({ detail = false }: { detail?: boolean }) => (
	<Ui.Panel
		aria-label="Revenue"
		className="store-sales"
		id={detail ? "analytics" : "revenue"}
		tabIndex={detail ? -1 : undefined}
	>
		<Ui.PanelHeader>
			<Ui.Heading>Revenue</Ui.Heading>
			{detail ? (
				back
			) : (
				<Ui.Link aria-label="Revenue details" className="phone" href="#analytics" variant="quiet">
					Details {icon("arrow")}
				</Ui.Link>
			)}
			<div className="baui-chart-key">
				<span>Current period</span>
				<span>Previous period</span>
			</div>
			<Ui.Segmented aria-label="Revenue chart type">
				<Ui.Radio
					aria-label="Line chart"
					label={icon("trend")}
					name={detail ? "detail" : "overview"}
					value="line"
					defaultChecked
				/>
				<Ui.Radio
					aria-label="Bar chart"
					label={icon("stats")}
					name={detail ? "detail" : "overview"}
					value="bar"
				/>
			</Ui.Segmented>
		</Ui.PanelHeader>
		{Object.entries(periods).flatMap(([key, { chart }]) =>
			(["line", "bar"] as const).map((variant) => (
				<Ui.Chart
					key={`${key}-${variant}`}
					{...chart}
					className={key}
					detailsHref={detail ? "" : "#analytics"}
					overview={!detail}
					variant={variant}
				/>
			)),
		)}
	</Ui.Panel>
);

export const Inventory = ({ detail = false }: { detail?: boolean }) => (
	<Ui.Panel aria-label="Top products" id={detail ? "products" : "bestsellers"} tabIndex={detail ? -1 : undefined}>
		<Ui.PanelHeader>
			<Ui.Heading>Top products</Ui.Heading>
			{detail ? (
				back
			) : (
				<Ui.Link aria-label="View all products" href="#products" variant="quiet">
					View all {icon("arrow")}
				</Ui.Link>
			)}
		</Ui.PanelHeader>
		<Ui.ProductList aria-label="Products by revenue" bleed={!detail} expanded={detail}>
			{products.slice(0, detail ? products.length : 4).map(([name, asset, price, long, short]) => (
				<Ui.Product
					key={name}
					detail={
						<>
							<Term long={String(long)} short={String(short)} /> units sold
						</>
					}
					image={image(asset)}
					name={name}
					price={<Term long={money(price * long)} short={money(price * short)} />}
				/>
			))}
		</Ui.ProductList>
	</Ui.Panel>
);
