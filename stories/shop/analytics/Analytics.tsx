import { useState } from "react";

import * as Ui from "../../../src";
import { countries } from "../data/customers";
import type { Order } from "../data/order";
import { byCountry, firstOrders, spans } from "../data/stats";
import { ChannelRing } from "../home/Sources";
import { Card } from "../parts";
import { dayOf, iso, useText } from "../text";
import { Best } from "./Best";
import { Figures } from "./Figures";
import { Head } from "./Head";
import { Hours } from "./Hours";
import { Goal, GroupsOverTime } from "./Months";
import { Pickups } from "./Pickups";
import { Returns } from "./Returns";
import { Sales } from "./Sales";

const Sources = ({ list }: { list: readonly Order[] }) => {
	const { count, say } = useText();
	const first = firstOrders(list);
	return (
		<Card id="sources" title={say("Where they come from", "من أين يأتون")}>
			<Ui.Stack>
				<ChannelRing list={list} title="sources-title" />
				<Ui.DescriptionList align="end">
					<div>
						<dt>{say("First orders", "طلبات أولى")}</dt>
						<dd>{count(first)}</dd>
					</div>
					<div>
						<dt>{say("Repeat orders", "طلبات متكررة")}</dt>
						<dd>{count(list.length - first)}</dd>
					</div>
				</Ui.DescriptionList>
			</Ui.Stack>
		</Card>
	);
};

const Countries = ({ list }: { list: readonly Order[] }) => {
	const { locale, money, of, say } = useText();
	return (
		<Card id="countries" title={say("Countries", "البلدان")}>
			<Ui.Breakdown
				aria-labelledby="countries-title"
				formatValue={money}
				items={byCountry(list).map(([country, value]) => ({
					label: of(countries[country]),
					value,
				}))}
				lang={locale}
				variant="ranked"
			/>
		</Card>
	);
};

export const Analytics = () => {
	const [period, setPeriod] = useState<Ui.Period>("last-90-days");
	const dates = Ui.periodDates(period, { now: iso(0) }) ?? { start: iso(-89), end: iso(0) };
	const span = { from: dayOf(dates.start), to: dayOf(dates.end) };
	const list = spans(span).now;
	return (
		<Ui.Stack>
			<Head period={period} onChange={setPeriod} />
			<Ui.Bento>
				<Figures span={span} />
				<Ui.BentoItem columns={8} rows={2}>
					<Sales span={span} />
				</Ui.BentoItem>
				<Ui.BentoItem columns={4} medium="full" mediumRows={1} rows={2}>
					<Sources list={list} />
				</Ui.BentoItem>
				<Ui.BentoItem>
					<Goal />
				</Ui.BentoItem>
				<Ui.BentoItem>
					<GroupsOverTime />
				</Ui.BentoItem>
				<Ui.BentoItem columns={8} rows={2}>
					<Best span={span} />
				</Ui.BentoItem>
				<Ui.BentoItem columns={4}>
					<Returns list={list} />
				</Ui.BentoItem>
				<Ui.BentoItem columns={4}>
					<Countries list={list} />
				</Ui.BentoItem>
				<Ui.BentoItem columns={12}>
					<Hours span={span} />
				</Ui.BentoItem>
				<Ui.BentoItem columns={12}>
					<Pickups />
				</Ui.BentoItem>
			</Ui.Bento>
		</Ui.Stack>
	);
};
