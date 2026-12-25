// Needs the frame recipe beside it. List and item: what is waiting on the left, the open one beside it. The address names the open item.
import {
	ActionBar,
	Avatar,
	Badge,
	Button,
	Cluster,
	createToasts,
	DescriptionList,
	Grid,
	Heading,
	IconTile,
	List,
	ListItem,
	Panel,
	PanelHeader,
	SplitLayout,
	Stack,
	Text,
	Timeline,
	TimelineItem,
	Toast,
} from "baui";
import { Check, Flower2, type LucideIcon, Printer, Sprout, TreeDeciduous, Undo2 } from "lucide-react";
import { useState, useSyncExternalStore } from "react";

import { Frame, icon } from "./frame";

const toasts = createToasts();
const money = new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR" });

interface Order {
	id: string;
	customer: string;
	town: string;
	placed: string;
	items: { name: string; note: string; price: number; drawing: LucideIcon }[];
}

const orders: Order[] = [
	{
		id: "2041",
		customer: "Jonas Weber",
		town: "Lindenallee 8, 04107 Leipzig",
		placed: "09:12",
		items: [
			{ name: "Olive tree", note: "120 cm", price: 64.5, drawing: TreeDeciduous },
			{ name: "Clay pot", note: "Terracotta, 30 cm", price: 20, drawing: Flower2 },
		],
	},
	{
		id: "2040",
		customer: "Aylin Kaya",
		town: "Venloer Straße 210, 50823 Köln",
		placed: "08:40",
		items: [{ name: "Three monsteras", note: "Small", price: 72, drawing: Sprout }],
	},
	{
		id: "2039",
		customer: "Clara Moreau",
		town: "Rue Mercière 14, 69002 Lyon",
		placed: "07:55",
		items: [{ name: "Dried flowers", note: "Bunch, 40 cm", price: 50, drawing: Flower2 }],
	},
];

// The address decides what is open, so links, bookmarks and the back button work. A router does the same.
const useOpenId = () =>
	useSyncExternalStore(
		(onChange) => {
			addEventListener("hashchange", onChange);
			return () => {
				removeEventListener("hashchange", onChange);
			};
		},
		() => /^#orders\/(\d+)$/u.exec(location.hash)?.[1],
		() => undefined,
	);

interface OrderListProps {
	current: string;
	level: 1 | 2;
	packed: readonly string[];
}

const OrderList = ({ current, level, packed }: OrderListProps) => (
	<Stack>
		<Heading level={level} size={1}>
			Orders
		</Heading>
		<List heading="Today" headingLevel={2}>
			{orders.map(({ customer, id, items }) => (
				<ListItem
					key={id}
					description={items.map(({ name }) => name).join(", ")}
					href={`#orders/${id}`}
					media={<Avatar alt="" name={customer} />}
					selected={id === current}
					title={customer}
					trailing={packed.includes(id) && <Badge tone="success">Packed</Badge>}
				/>
			))}
		</List>
	</Stack>
);

const Items = ({ items }: Pick<Order, "items">) => (
	<Panel aria-labelledby="items-title">
		<PanelHeader>
			<Heading id="items-title">What to pack</Heading>
		</PanelHeader>
		<Stack>
			<List variant="divided">
				{items.map(({ drawing, name, note, price }) => (
					<ListItem
						key={name}
						description={note}
						media={<IconTile tone="mint">{icon(drawing)}</IconTile>}
						title={name}
						trailing={money.format(price)}
					/>
				))}
			</List>
			<DescriptionList align="end">
				<div>
					<dt>Total, paid by card</dt>
					<dd>{money.format(items.reduce((sum, { price }) => sum + price, 0))}</dd>
				</div>
			</DescriptionList>
		</Stack>
	</Panel>
);

interface OpenOrderProps {
	level: 1 | 2;
	order: Order;
	packed: boolean;
	onChange: () => void;
}

const OpenOrder = ({ level, onChange, order, packed }: OpenOrderProps) => (
	<Stack>
		<Cluster justify="between">
			<Stack gap="xs">
				<Heading level={level} size={1}>
					{order.customer}
				</Heading>
				<Text tone="muted">
					Order {order.id}, today at {order.placed}
				</Text>
			</Stack>
			<ActionBar>
				<Button
					startIcon={icon(Printer)}
					variant="secondary"
					onClick={() => {
						print();
					}}
				>
					Print label
				</Button>
				<Button
					startIcon={icon(packed ? Undo2 : Check)}
					variant={packed ? "secondary" : "primary"}
					onClick={onChange}
				>
					{packed ? "Not packed yet" : "Mark as packed"}
				</Button>
			</ActionBar>
		</Cluster>
		<Items items={order.items} />
		<Grid minColumnWidth="md">
			<Panel aria-labelledby="address-title" tone="blue">
				<Stack gap="xs">
					<Heading id="address-title">Send to</Heading>
					<Text>{order.town}</Text>
				</Stack>
			</Panel>
			<Panel aria-labelledby="history-title">
				<PanelHeader>
					<Heading id="history-title">So far</Heading>
				</PanelHeader>
				<Timeline aria-labelledby="history-title">
					<TimelineItem dateTime={`2026-12-14T${order.placed}`} time={`Today, ${order.placed}`}>
						Ordered and paid
					</TimelineItem>
					{packed && (
						<TimelineItem dateTime="2026-12-14T10:30" time="Just now" tone="success">
							Packed by Maya
						</TimelineItem>
					)}
				</Timeline>
			</Panel>
		</Grid>
	</Stack>
);

export const Detail = () => {
	const openId = useOpenId();
	const [packed, setPacked] = useState<string[]>([]);
	const order = orders.find(({ id }) => id === openId) ?? orders[0];
	// A phone shows one of the two, so the title of the page is on the part that the address names.
	const open = openId !== undefined;
	const change = ({ customer, id }: Order) => {
		const done = packed.includes(id);
		// "Undo" can come after other changes, so it only touches this order.
		const mark = (on: boolean) => {
			setPacked((all) => [...all.filter((item) => item !== id), ...(on ? [id] : [])]);
		};
		mark(!done);
		toasts.show(`${customer}’s order is ${done ? "open again" : "packed"}.`, {
			action: {
				label: "Undo",
				onAction: () => {
					mark(done);
				},
			},
		});
	};
	return (
		<Frame page="orders" narrow>
			{order && (
				<SplitLayout
					back={{ children: "Orders", href: "#orders" }}
					list={<OrderList current={order.id} level={open ? 2 : 1} packed={packed} />}
					open={open}
				>
					<OpenOrder
						level={open ? 1 : 2}
						order={order}
						packed={packed.includes(order.id)}
						onChange={() => {
							change(order);
						}}
					/>
				</SplitLayout>
			)}
			<Toast dismissLabel="Dismiss" toasts={toasts} />
		</Frame>
	);
};
