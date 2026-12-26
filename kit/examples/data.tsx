// Short examples that `baui-catalog show <Name>` prints. Things, numbers and rows.
import {
	Avatar,
	AvatarGroup,
	Badge,
	Cluster,
	DataTable,
	FieldGroup,
	List,
	ListItem,
	Meter,
	Metric,
	MetricGrid,
	Product,
	ProductList,
	SortHeader,
	Tag,
} from "baui";
import { useRef, useState } from "react";

export const AvatarGroupExample = () => (
	<AvatarGroup aria-label="Ines, Sam and 3 others" count={3} countLabel="3 more people">
		<Avatar alt="" name="Ines Moreau" />
		<Avatar alt="" name="Sam Ortiz" />
	</AvatarGroup>
);

const open = { label: "Open", tone: "warning" } as const;
const late = { label: "Late", tone: "danger" } as const;
const paid = { label: "Paid", tone: "success" } as const;
const invoices = [
	{ id: "R-118", customer: "Aylin Kaya", due: "December 28", state: open, amount: 189 },
	{ id: "R-117", customer: "Jonas Weber", due: "December 20", state: late, amount: 64 },
	{ id: "R-116", customer: "Lena Brandt", due: "December 12", state: paid, amount: 240 },
];
const money = new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });

export const DataTableExample = () => (
	// With `compact` and `data-cell`, each row turns into a short record on phones.
	<DataTable aria-label="Latest invoices" compact>
		<thead>
			<tr>
				<th scope="col">Customer</th>
				<th scope="col">Invoice</th>
				<th data-cell="date" scope="col">
					Due
				</th>
				<th scope="col">State</th>
				<th data-align="end" scope="col">
					Amount
				</th>
			</tr>
		</thead>
		<tbody>
			{invoices.map((invoice) => (
				<tr key={invoice.id}>
					<th data-cell="primary" scope="row">
						{invoice.customer}
					</th>
					<td data-cell="secondary">{invoice.id}</td>
					<td data-cell="date">{invoice.due}</td>
					<td data-cell="status">
						<Badge tone={invoice.state.tone}>{invoice.state.label}</Badge>
					</td>
					<td data-align="end" data-cell="amount">
						{money.format(invoice.amount)}
					</td>
				</tr>
			))}
		</tbody>
	</DataTable>
);

export const SortHeaderExample = () => {
	const [direction, setDirection] = useState<"ascending" | "descending">("descending");
	const rows = invoices.toSorted((a, b) => (direction === "ascending" ? a.amount - b.amount : b.amount - a.amount));
	return (
		<DataTable aria-label="Invoices by amount">
			<thead>
				<tr>
					<th scope="col">Customer</th>
					<SortHeader direction={direction} onSort={setDirection}>
						Amount
					</SortHeader>
				</tr>
			</thead>
			<tbody>
				{rows.map((invoice) => (
					<tr key={invoice.id}>
						<th scope="row">{invoice.customer}</th>
						<td data-align="end">{money.format(invoice.amount)}</td>
					</tr>
				))}
			</tbody>
		</DataTable>
	);
};

export const MeterExample = () => <Meter label="Photos and files" max={10} value={7} valueLabel="7 of 10 GB" />;

export const MetricGridExample = () => (
	<MetricGrid aria-label="December" compareLabel="Compared with November">
		<Metric
			label="Sales"
			tone="neutral"
			trend={{ direction: "up", label: "Up 12%", value: "12%" }}
			value="€11,615"
		/>
		<Metric label="Orders" tone="neutral" trend={{ direction: "up", label: "Up 8%", value: "8%" }} value="169" />
		<Metric
			label="Returns"
			tone="neutral"
			trend={{ direction: "down", label: "Down 2 points", value: "2 points" }}
			value="3.5%"
		/>
	</MetricGrid>
);

export const ProductListExample = () => (
	<ProductList>
		<Product detail="262 sold" image="/photos/floor-lamp.webp" name="Halm floor lamp" price="€189" tone="peach" />
		<Product detail="178 sold" image="/photos/oak-stool.webp" name="Falun oak stool" price="€96" tone="mint" />
	</ProductList>
);

export const TagExample = () => {
	const [people, setPeople] = useState(["Ines Moreau", "Sam Ortiz"]);
	const groupRef = useRef<HTMLFieldSetElement>(null);
	return (
		<FieldGroup ref={groupRef} label="Recipients" tabIndex={-1}>
			<Cluster gap="sm">
				{people.map((name) => (
					<Tag
						key={name}
						removeLabel={`Remove ${name}`}
						onRemove={({ currentTarget }) => {
							// The button goes away with its tag, so the focus moves to the next one, or to the group.
							const buttons = [...(groupRef.current?.querySelectorAll("button") ?? [])];
							const place = buttons.findIndex((button) => button === currentTarget);
							(buttons[place + 1] ?? buttons[place - 1] ?? groupRef.current)?.focus();
							setPeople(people.filter((other) => other !== name));
						}}
					>
						{name}
					</Tag>
				))}
			</Cluster>
		</FieldGroup>
	);
};

export const ListItemExample = () => (
	<List aria-label="Waiting for an answer">
		<ListItem
			description="Can the lamp be dimmed?"
			href="#inbox/aylin"
			media={<Avatar alt="" name="Aylin Kaya" />}
			meta="9:12"
			title="Aylin Kaya"
		/>
	</List>
);
