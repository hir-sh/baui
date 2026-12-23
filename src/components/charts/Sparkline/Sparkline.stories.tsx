import * as ar from "@stories/arabic";
import { example, translated } from "@stories/example";

import DataTable from "@/components/data/DataTable";
import Panel from "@/components/layout/Panel";

import Sparkline from "./Sparkline";

export default { title: "Charts/Sparkline", component: Sparkline };

const values = [2050, 2840, 2430, 3740, 3200, 4120, 2930, 3100, 4230, 3680, 5240, 4150, 4550, 4936];

export const Playground = example(
	"Sparkline",
	{ label: "Revenue rose from $2,050 to $4,936 in 14 days", values },
	(props) => <Sparkline {...props} />,
);

export const Translated = translated(Playground, { label: ar.sparkline });

const services = [
	{ name: "Checkout", time: "182 ms", label: "Down from 240 to 182 ms", values: [240, 236, 214, 219, 190, 182] },
	{
		name: "Search",
		time: "410 ms",
		label: "Up from 220 to 410 ms, with one hour missing",
		tone: "danger",
		values: [220, 235, null, 290, 360, 410],
	},
	{ name: "Images", time: "96 ms", label: "Unchanged at 96 ms", values: [96, 96, 96, 96, 96, 96] },
] as const;

/** Each line fills its own height, so compare shapes here and read the amounts beside them. */
export const InATable = {
	render: () => (
		<Panel>
			<DataTable>
				<caption>Response time in the last six hours</caption>
				<thead>
					<tr>
						<th scope="col">Service</th>
						<th scope="col">Now</th>
						<th scope="col">Trend</th>
					</tr>
				</thead>
				<tbody>
					{services.map(({ name, time, ...trend }) => (
						<tr key={name}>
							<th scope="row">{name}</th>
							<td>{time}</td>
							<td>
								<Sparkline {...trend} />
							</td>
						</tr>
					))}
				</tbody>
			</DataTable>
		</Panel>
	),
};
