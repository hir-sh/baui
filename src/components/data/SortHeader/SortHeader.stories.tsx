import { example, translated } from "@stories/example";
import { type ComponentProps, useState } from "react";
import { fn } from "storybook/test";

import DataTable from "@/components/data/DataTable";

import SortHeader from "./SortHeader";

export default { title: "Data/SortHeader", component: SortHeader };

const Prices = ({ direction, onSort, ...props }: ComponentProps<typeof SortHeader>) => {
	const [sort, setSort] = useState(direction);
	const descending = sort === "descending";
	const prices = [28, 12, 45];
	const rows = sort === undefined ? prices : prices.toSorted((a, b) => (descending ? b - a : a - b));
	return (
		<DataTable>
			<caption>{props.lang === "ar" ? "خطط الاشتراك" : "Subscription plans"}</caption>
			<thead>
				<tr>
					<SortHeader
						{...props}
						direction={sort}
						onSort={(next) => {
							setSort(next);
							onSort?.(next);
						}}
					/>
				</tr>
			</thead>
			<tbody>
				{rows.map((price) => (
					<tr key={price}>
						<td>${price}</td>
					</tr>
				))}
			</tbody>
		</DataTable>
	);
};

export const Playground = example(
	"SortHeader",
	{ children: "Monthly price", direction: "ascending", firstDirection: "ascending", onSort: fn() },
	(props) => <Prices key={props.direction} {...props} />,
	{ onSort: { control: "select", options: ["Log", "None"], mapping: { Log: fn(), None: undefined } } },
);

export const Translated = translated(Playground, { children: "رسوم الاشتراك الشهرية" });
