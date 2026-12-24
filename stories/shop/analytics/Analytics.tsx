import { useState } from "react";

import * as Ui from "../../../src";
import { countries } from "../data/customers";
import type { Order } from "../data/order";
import { between, byCountry, firstOrders } from "../data/stats";
import { ChannelRing } from "../home/Sources";
import { Card, PageHead } from "../parts";
import { useText } from "../text";
import { Best } from "./Best";
import { Figures } from "./Figures";
import { Hours } from "./Hours";
import { Goal, GroupsOverTime } from "./Months";
import { type Range, ranges, useWords } from "./ranges";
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

const Head = ({ onChange, range }: { onChange: (range: Range) => void; range: Range }) => {
	const { say } = useText();
	const words = useWords();
	return (
		<PageHead
			actions={
				<Ui.Segmented
					aria-label={say("Time", "الفترة")}
					options={(["month", "quarter", "year"] as const).map((id) => ({
						label: words[id],
						value: id,
					}))}
					value={range}
					onValueChange={(next) => {
						onChange(next === "month" || next === "year" ? next : "quarter");
					}}
				/>
			}
		>
			{say("Analytics", "التحليلات")}
		</PageHead>
	);
};

export const Analytics = () => {
	const [range, setRange] = useState<Range>("quarter");
	const list = between(1 - ranges[range], 0);
	return (
		<Ui.Stack>
			<Head range={range} onChange={setRange} />
			<Ui.Bento>
				<Figures range={range} />
				<Ui.BentoItem columns={8} rows={2}>
					<Sales range={range} />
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
					<Best range={range} />
				</Ui.BentoItem>
				<Ui.BentoItem columns={4}>
					<Returns list={list} />
				</Ui.BentoItem>
				<Ui.BentoItem columns={4}>
					<Countries list={list} />
				</Ui.BentoItem>
				<Ui.BentoItem columns={12}>
					<Hours range={range} />
				</Ui.BentoItem>
			</Ui.Bento>
		</Ui.Stack>
	);
};
