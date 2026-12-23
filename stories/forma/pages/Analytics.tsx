import * as Ui from "../../../src";
import { channelPeriods } from "../chart";
import { channels, goal, products } from "../data";
import { icon } from "../icons";
import { useCopy } from "../locale";
import { Revenue, Term } from "../Overview";

type Periods = readonly [fortnight: number, week: number];
const sum = (list: readonly Periods[]): Periods => [
	list.reduce((total, [long]) => total + long, 0),
	list.reduce((total, [, short]) => total + short, 0),
];
const sales = products.map(({ category, id, price, sold }) => ({
	category,
	id,
	revenue: [price * sold[0], price * sold[1]] as const,
	sold,
}));
const units = sum(sales.map(({ sold }) => sold));
const revenue = sum(sales.map((product) => product.revenue));

const Figures = ({ amount, count }: { amount: Periods; count: Periods }) => {
	const t = useCopy();
	const share = (period: 0 | 1) => t.f.percent((amount[period] / revenue[period]) * 100, 0);
	return (
		<>
			<td data-align="end" data-cell="field" data-label={t.analytics.units}>
				<Term long={t.f.count(count[0])} short={t.f.count(count[1])} />
			</td>
			<td data-align="end" data-cell="field" data-label={t.analytics.share}>
				<Term long={share(0)} short={share(1)} />
			</td>
			<td data-cell="amount">
				<Term long={t.f.money(amount[0])} short={t.f.money(amount[1])} />
			</td>
		</>
	);
};

/** Every product with its part of the revenue in the picked period. On a phone each one turns into a record. */
const Sales = () => {
	const t = useCopy();
	const columns = [t.orders.product, t.newProduct.category, t.analytics.units, t.analytics.share, t.chart.title];
	return (
		<Ui.Panel aria-labelledby="sales-title">
			<Ui.PanelHeader>
				<Ui.Heading id="sales-title">{t.analytics.byProduct}</Ui.Heading>
			</Ui.PanelHeader>
			<Ui.DataTable aria-labelledby="sales-title" compact>
				<thead>
					<tr>
						{columns.map((column, index) => (
							<th key={column} data-align={index > 1 ? "end" : undefined} scope="col">
								{column}
							</th>
						))}
					</tr>
				</thead>
				<tbody>
					{sales.map((product) => (
						<tr key={product.id}>
							<th data-cell="primary" scope="row">
								{t.products.names[product.id]}
							</th>
							<td data-cell="secondary">{t.products.category[product.category]}</td>
							<Figures amount={product.revenue} count={product.sold} />
						</tr>
					))}
				</tbody>
				<tfoot>
					<tr>
						<th colSpan={2} data-cell="primary" scope="row">
							{t.analytics.total}
						</th>
						<Figures amount={revenue} count={units} />
					</tr>
				</tfoot>
			</Ui.DataTable>
		</Ui.Panel>
	);
};

const Channels = () => {
	const t = useCopy();
	const symbols = { store: "store", marketplace: "bag", retail: "package" } as const;
	return (
		<Ui.Panel aria-labelledby="channels-title">
			<Ui.PanelHeader>
				<Ui.Heading id="channels-title">{t.analytics.channels}</Ui.Heading>
			</Ui.PanelHeader>
			<Ui.Stack gap="lg">
				{Object.entries(channelPeriods(t)).map(([period, chart]) => (
					<Ui.Chart key={period} {...chart} className={period} variant="bar" legend stacked />
				))}
				<Ui.Stack gap="md">
					{channels.map(({ key, share, tone }) => (
						<div key={key} className="store-channel" data-tone={tone}>
							<Ui.IconTile size="sm" tone={tone}>
								{icon(symbols[key])}
							</Ui.IconTile>
							<Ui.Progress
								label={t.analytics.channel[key]}
								max={100}
								value={share}
								valueLabel={t.f.percent(share, 0)}
							/>
						</div>
					))}
				</Ui.Stack>
			</Ui.Stack>
		</Ui.Panel>
	);
};

const Goal = () => {
	const t = useCopy();
	const share = goal.value / goal.target;
	return (
		<Ui.Panel aria-labelledby="goal-title">
			<Ui.PanelHeader>
				<Ui.Heading id="goal-title">{t.analytics.goal}</Ui.Heading>
				<Ui.Tooltip tip={t.analytics.goalTip}>{t.analytics.goalHow}</Ui.Tooltip>
			</Ui.PanelHeader>
			<Ui.Stack gap="md">
				<div className="store-goal">
					<Ui.ProgressCircle aria-label={t.analytics.goal} value={share} />
					<Ui.Stack gap="xs">
						<Ui.Text size="lg" weight="strong" tabular>
							{t.f.percent(share * 100, 0)}
						</Ui.Text>
						<Ui.Text tone="muted">
							{t.analytics.goalOf(t.f.money(goal.value), t.f.money(goal.target))}
						</Ui.Text>
						<Ui.Text tone="muted">
							{t.analytics.goalLeft(t.f.money(goal.target - goal.value), goal.left)}
						</Ui.Text>
					</Ui.Stack>
				</div>
				<Ui.DescriptionList layout="rows">
					{[goal.value / goal.passed, (goal.target - goal.value) / goal.left].map((amount, index) => (
						<div key={t.analytics.goalFacts[index]}>
							<dt>{t.analytics.goalFacts[index]}</dt>
							<dd>{t.f.money(amount)}</dd>
						</div>
					))}
				</Ui.DescriptionList>
			</Ui.Stack>
		</Ui.Panel>
	);
};

const views = [1284, 796, 214] as const;

const Film = () => {
	const t = useCopy();
	return (
		<Ui.Panel aria-labelledby="film-title">
			<Ui.PanelHeader>
				<Ui.Heading id="film-title">{t.analytics.film}</Ui.Heading>
			</Ui.PanelHeader>
			<Ui.Stack gap="md">
				<Ui.Video
					aria-label={t.analytics.filmLabel}
					captions={{ src: "./arrivals.vtt", srcLang: "en", label: t.analytics.captions }}
					labels={t.player.video}
					poster="./arrivals.webp"
					preload="metadata"
					src="./arrivals.webm"
				/>
				<Ui.DescriptionList layout="rows">
					{t.analytics.filmFacts.map((fact, index) => (
						<div key={fact}>
							<dt>{fact}</dt>
							<dd>{t.f.count(views[index] ?? 0)}</dd>
						</div>
					))}
				</Ui.DescriptionList>
			</Ui.Stack>
		</Ui.Panel>
	);
};

export const Analytics = () => (
	<section className="store-page" id="analytics" tabIndex={-1}>
		<Revenue detail />
		<Sales />
		<Ui.Grid className="store-analytics" columns={2} minColumnWidth="lg">
			<Channels />
			<div className="store-stack">
				<Goal />
				<Film />
			</div>
		</Ui.Grid>
	</section>
);
