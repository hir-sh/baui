import * as ar from "@stories/arabic";
import { example, translated } from "@stories/example";
import { OrderSearch } from "@stories/OrderSearch";
import { records } from "@stories/samples";

import IconButton from "@/components/actions/IconButton";
import Link from "@/components/actions/Link";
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

/** Closer rows for long tables. */
export const Dense = example("DataTable", { compact: true, dense: true }, Playground.render);

export const Busy = { ...example("DataTable", { "aria-busy": true, compact: true }, Playground.render), name: "Busy" };

const selectAll = (
	<th data-cell="select">
		<Checkbox label={<VisuallyHidden>Select all</VisuallyHidden>} />
	</th>
);

const selection = ["Avery Lee", "Sam Rivera", "Kai Reed"];

/** The first cell of a row holds its checkbox. A checked one fills the row, also without scripts. */
export const Selection = {
	...example("DataTable", { "aria-label": "Recent orders" }, (props) => (
		<Panel>
			<DataTable {...props}>
				<thead>
					<tr>
						{selectAll}
						<th>Customer</th>
						<th>Amount</th>
					</tr>
				</thead>
				<tbody>
					{selection.map((name, index) => (
						<tr key={name}>
							<td data-cell="select">
								<Checkbox
									defaultChecked={index === 1}
									label={<VisuallyHidden>Select {name}</VisuallyHidden>}
								/>
							</td>
							<th data-cell="primary" scope="row">
								<Link href="#order">{name}</Link>
							</th>
							<td data-cell="amount">${String(120 + index * 40)}</td>
						</tr>
					))}
				</tbody>
			</DataTable>
		</Panel>
	)),
	name: "Selection",
};

/** A press anywhere on a row follows its link. The checkbox keeps its own press. */
export const PressableRows = {
	...example("DataTable", { ...Selection.args, pressableRows: true }, Selection.render),
	name: "Pressable rows",
};

const stock = [
	{ item: "City tote", sku: "CT-1", counted: "Dec 14", shelf: 120, held: 14, due: 40, value: "$2,400" },
	{ item: "Travel bag", sku: "TB-2", counted: "Dec 13", shelf: 80, held: 6, due: 0, value: "$4,100" },
	{ item: "Mini tote", sku: "MT-3", counted: "Dec 12", shelf: 112, held: 20, due: 40, value: "$2,520" },
	{ item: "Weekender", sku: "WE-4", counted: "Dec 11", shelf: 36, held: 2, due: 24, value: "$3,960" },
	{ item: "Card holder", sku: "CH-5", counted: "Dec 10", shelf: 240, held: 31, due: 0, value: "$1,680" },
	{ item: "Belt bag", sku: "BB-6", counted: "Dec 9", shelf: 58, held: 9, due: 60, value: "$1,160" },
];

const stockHead = (
	<thead>
		<tr>
			<th>Item</th>
			<th>SKU</th>
			<th data-cell="date">Counted</th>
			<th data-align="end">On hand</th>
			<th data-align="end">Reserved</th>
			<th data-align="end">Incoming</th>
			<th>Value</th>
		</tr>
	</thead>
);

const stockRows = (
	<tbody>
		{stock.map(({ counted, due, held, item, shelf, sku, value }) => (
			<tr key={sku}>
				<th data-cell="primary">{item}</th>
				<td data-cell="id">{sku}</td>
				<td data-cell="date">{counted}</td>
				<td data-align="end" data-cell="field" data-label="On hand">
					{shelf}
				</td>
				<td data-align="end" data-cell="field" data-label="Reserved">
					{held}
				</td>
				<td data-align="end" data-cell="field" data-label="Incoming">
					{due}
				</td>
				<td data-cell="amount">{value}</td>
			</tr>
		))}
	</tbody>
);

/** Fields take lines of their own in a record. The totals keep the same places as the cells above. */
export const Totals = {
	...example("DataTable", { "aria-label": "Stock", compact: true }, (props) => (
		<Panel>
			<DataTable {...props}>
				{stockHead}
				{stockRows}
				<tfoot>
					<tr>
						<th data-cell="primary">Total</th>
						<td data-cell="id">6 items</td>
						<td data-cell="date">{null}</td>
						<td data-align="end" data-cell="field" data-label="On hand">
							646
						</td>
						<td data-align="end" data-cell="field" data-label="Reserved">
							82
						</td>
						<td data-align="end" data-cell="field" data-label="Incoming">
							164
						</td>
						<td data-cell="amount">$15,820</td>
					</tr>
				</tfoot>
			</DataTable>
		</Panel>
	)),
	name: "Totals and fields",
};

/** Scroll in both directions. The header and the item names stay. */
export const Sticky = {
	...example(
		"DataTable",
		{
			"aria-label": "Stock",
			scrollProps: { style: { maxBlockSize: "18rem" } },
			stickyColumn: "first",
			stickyHeader: true,
			style: { minInlineSize: "46rem" },
		},
		(props) => (
			<Panel>
				<DataTable {...props}>
					{stockHead}
					{stockRows}
				</DataTable>
			</Panel>
		),
	),
	name: "Sticky header and column",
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
						{selectAll}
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
