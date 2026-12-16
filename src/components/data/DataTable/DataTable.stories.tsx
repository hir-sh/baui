import * as ar from "@stories/arabic";
import { example, translated } from "@stories/example";
import { OrderSearch } from "@stories/OrderSearch";
import { records } from "@stories/samples";

import VisuallyHidden from "@/components/foundations/VisuallyHidden";
import Panel from "@/components/layout/Panel";

import DataTable from "./DataTable";

export default { title: "Data/DataTable", component: DataTable };

export const SearchAndSort = { render: OrderSearch };

export const Playground = example("DataTable", { compact: true }, (props) => (
	<Panel>
		<DataTable {...props}>{props.lang === "ar" ? ar.records : records}</DataTable>
	</Panel>
));

export const Translated = translated(Playground);

export const Busy = { ...example("DataTable", { "aria-busy": true }, Playground.render), name: "Busy" };

const selection = ["Avery Lee", "Sam Rivera", "Kai Reed"];

export const Selection = {
	...example("DataTable", { "aria-label": "Recent orders" }, (props) => (
		<Panel>
			<DataTable {...props}>
				<thead>
					<tr>
						<th>
							<VisuallyHidden>Select</VisuallyHidden>
						</th>
						<th>Customer</th>
						<th>Amount</th>
					</tr>
				</thead>
				<tbody>
					{selection.map((name, index) => (
						<tr key={name}>
							<td>
								<input aria-label={`Select ${name}`} defaultChecked={index === 1} type="checkbox" />
							</td>
							<td data-cell="primary">{name}</td>
							<td data-cell="amount">${String(120 + index * 40)}</td>
						</tr>
					))}
				</tbody>
			</DataTable>
		</Panel>
	)),
	name: "Selection",
};
