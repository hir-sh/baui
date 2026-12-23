import * as ar from "@stories/arabic";
import { example, translated } from "@stories/example";
import { OrderSearch } from "@stories/OrderSearch";
import { records } from "@stories/samples";

import IconButton from "@/components/actions/IconButton";
import Menu from "@/components/actions/Menu";
import MenuItem from "@/components/actions/MenuItem";
import SortHeader from "@/components/data/SortHeader";
import Checkbox from "@/components/forms/Checkbox";
import Icon from "@/components/foundations/Icon";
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

const deliveries = [
	{ id: "#1048", name: "Avery Lee", item: "City tote", date: "Dec 14", amount: "$120" },
	{ id: "#1047", name: "Sam Rivera", item: "Travel bag", date: "Dec 13", amount: "$160" },
	{ id: "#1046", name: "Kai Reed", item: "Mini tote", date: "Dec 12", amount: "$200" },
];

/** On a phone the header keeps its checkbox and sort buttons above the records. */
export const RecordControls = {
	...example("DataTable", { "aria-label": "Deliveries", compact: "controls" }, (props) => (
		<Panel>
			<DataTable {...props}>
				<thead>
					<tr>
						<th data-cell="select">
							<Checkbox label={<VisuallyHidden>Select all</VisuallyHidden>} />
						</th>
						<th>Order</th>
						<th>Customer</th>
						<th>Product</th>
						<SortHeader data-cell="date" direction="descending">
							Date
						</SortHeader>
						<SortHeader data-cell="amount">Amount</SortHeader>
						<th data-cell="actions">
							<VisuallyHidden>Actions</VisuallyHidden>
						</th>
					</tr>
				</thead>
				<tbody>
					{deliveries.map(({ amount, date, id, item, name }, index) => (
						<tr key={id}>
							<td data-cell="select">
								<Checkbox
									defaultChecked={index === 1}
									label={<VisuallyHidden>Select {id}</VisuallyHidden>}
								/>
							</td>
							<th data-cell="id">{id}</th>
							<td data-cell="primary">{name}</td>
							<td data-cell="secondary">{item}</td>
							<td data-cell="date">{date}</td>
							<td data-cell="amount">{amount}</td>
							<td data-cell="actions">
								<IconButton
									aria-haspopup="menu"
									aria-label={`Actions for ${id}`}
									popoverTarget={`delivery-${String(index)}`}
									variant="quiet"
								>
									<Icon>
										<path d="M5 12h.01M12 12h.01M19 12h.01" strokeWidth={3} />
									</Icon>
								</IconButton>
								<Menu aria-label={`Actions for ${id}`} id={`delivery-${String(index)}`} popover="auto">
									<MenuItem>Print label</MenuItem>
									<MenuItem variant="danger">Cancel delivery</MenuItem>
								</Menu>
							</td>
						</tr>
					))}
				</tbody>
			</DataTable>
		</Panel>
	)),
	name: "Record controls",
};
