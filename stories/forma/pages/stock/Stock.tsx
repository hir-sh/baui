import { useState } from "react";

import * as Ui from "../../../../src";
import { type Delivery, image, products, reorderLevel, states, stockCapacity, stockHistory, today } from "../../data";
import { dayNumber, iso } from "../../format";
import { icon } from "../../icons";
import { useCopy } from "../../locale";
import { toasts, useShop } from "../../shop";
import { useRequest } from "../useRequest";
import { Levels } from "./Levels";

const Sync = () => {
	const t = useCopy();
	const { start, state } = useRequest();
	return (
		<Ui.Cluster gap="sm">
			<Ui.Text aria-live="polite" size="sm" tone="muted">
				{t.stock.sync[state]}
			</Ui.Text>
			{state === "busy" ? (
				<Ui.Spinner aria-label={t.stock.sync.busy} />
			) : (
				<Ui.IconButton aria-label={t.stock.sync.start} variant="quiet" onClick={start}>
					{icon("reset")}
				</Ui.IconButton>
			)}
		</Ui.Cluster>
	);
};

interface LowProps {
	ordered: ReadonlySet<string>;
	onReorder: (id: Delivery["id"]) => void;
}

const Low = ({ onReorder, ordered }: LowProps) => {
	const t = useCopy();
	return (
		<Ui.Panel aria-labelledby="stock-title">
			<Ui.PanelHeader>
				<Ui.Heading id="stock-title">{t.stock.low}</Ui.Heading>
				<Sync />
			</Ui.PanelHeader>
			<Ui.List aria-label={t.stock.low} variant="divided">
				{products
					.filter(({ stock }) => stock < reorderLevel)
					.map((item) => ({ ...item, history: stockHistory(item) }))
					.map(({ history, id, stock }) => (
						<Ui.ListItem
							key={id}
							actions={
								<Ui.Button
									disabled={ordered.has(id)}
									variant="secondary"
									onClick={() => {
										onReorder(id);
									}}
								>
									{ordered.has(id) ? t.stock.ordered : t.stock.reorder}
									<Ui.VisuallyHidden> {t.products.names[id]}</Ui.VisuallyHidden>
								</Ui.Button>
							}
							description={
								<Ui.Meter
									aria-label={t.stock.level(t.products.names[id])}
									high={stockCapacity / 2}
									low={reorderLevel}
									max={stockCapacity}
									optimum={stockCapacity}
									value={stock}
								/>
							}
							href="#products"
							media={<img alt="" className="store-thumb" src={image(id)} />}
							meta={
								<>
									{t.stock.left(stock)}{" "}
									<Ui.Sparkline label={t.chart.stockTrend(history[0] ?? 0, stock)} values={history} />
								</>
							}
							title={t.products.names[id]}
						/>
					))}
			</Ui.List>
		</Ui.Panel>
	);
};

const Incoming = ({ list }: { list: readonly Delivery[] }) => {
	const t = useCopy();
	const [from, setFrom] = useState(today);
	const next = list.filter(({ day }) => day >= from);
	return (
		<Ui.Panel aria-labelledby="incoming-title">
			<Ui.PanelHeader>
				<Ui.Heading id="incoming-title">{t.stock.incoming}</Ui.Heading>
				<Ui.Link href="#calendar" variant="quiet">
					{t.nav.calendar} {icon("arrow")}
				</Ui.Link>
			</Ui.PanelHeader>
			<Ui.Stack gap="md">
				<Ui.WeekStrip
					aria-labelledby="incoming-title"
					defaultDate={iso(today)}
					events={list.map(({ day, id }) => ({
						id,
						title: t.products.names[id],
						category: "restock",
						start: iso(day),
						end: iso(day + 1),
					}))}
					labels={{ events: t.stock.count }}
					lang={t.f.locale}
					now={iso(today)}
					weekStartsOn={t.plan.weekStart}
					onDateChange={(date) => {
						setFrom(dayNumber(date));
					}}
				/>
				<Ui.Text aria-live="polite" size="sm" tone="muted">
					{(next.length > 0 ? t.stock.from : t.stock.none)(t.f.day(from))}
				</Ui.Text>
			</Ui.Stack>
			<Ui.List aria-label={t.stock.incoming} variant="divided">
				{next.map(({ day, id, state, units }) => (
					<Ui.ListItem
						key={id}
						description={t.stock.due(t.f.day(day))}
						media={
							<Ui.IconTile size="sm" tone={state === "shipped" ? "blue" : "peach"}>
								{icon(state === "shipped" ? "truck" : "clock")}
							</Ui.IconTile>
						}
						title={t.order.quantity(units, t.products.names[id])}
						trailing={<Ui.Badge tone={states[state]}>{t.orders.states[state]}</Ui.Badge>}
					/>
				))}
			</Ui.List>
		</Ui.Panel>
	);
};

/** Products that run out soon, the deliveries that refill them and the stock of every product. Reordering adds a delivery. */
export const Stock = () => {
	const t = useCopy();
	const { incoming, reorder } = useShop();
	return (
		<section className="store-page" id="stock" tabIndex={-1}>
			<div className="store-columns">
				<Low
					ordered={new Set(incoming.map(({ id }) => id))}
					onReorder={(id) => {
						reorder(id);
						toasts.show(t.stock.reordered(t.products.names[id]), { tone: "success" });
					}}
				/>
				<Incoming list={incoming} />
			</div>
			<Levels />
		</section>
	);
};
