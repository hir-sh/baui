import * as Ui from "../../../src";
import { image, type Moment, type Order, products, shippingPrice, states, total } from "../data";
import { isoTime } from "../format";
import { icon } from "../icons";
import { useCopy, useNotify } from "../locale";
import { Person } from "../Portrait";
import { useShop } from "../shop";
import { type OrderProps, Refund } from "./Refund";

// Paid, packed, shipped and delivered, as far as the parcel has come. Every order is paid when it is placed.
const reached = { pending: 1, shipped: 3, delivered: 4 } as const;

const Summary = ({ order }: { order: Order }) => {
	const t = useCopy();
	return (
		<Ui.Stack gap="xs">
			<Ui.Cluster justify="between">
				<Ui.Text weight="strong">
					<Person customer={order.customer} />
				</Ui.Text>
				<Ui.Badge tone={states[order.state]}>{t.orders.states[order.state]}</Ui.Badge>
			</Ui.Cluster>
			<Ui.Text tone="muted">{t.order.placed(t.f.date(order.day))}</Ui.Text>
		</Ui.Stack>
	);
};

const Progress = ({ order }: { order: Order }) => {
	const t = useCopy();
	const done = reached[order.progress];
	return (
		<Ui.Stepper aria-label={t.order.progress} orientation="vertical">
			{t.order.steps.map((step, index) => (
				<Ui.Step
					key={step}
					active={index === done && order.state !== "refunded"}
					{...(index < done && { status: "complete", statusLabel: t.order.done })}
				>
					{step}
				</Ui.Step>
			))}
		</Ui.Stepper>
	);
};

const Items = ({ order }: { order: Order }) => {
	const t = useCopy();
	const product = products[order.product] ?? products[0];
	return (
		<Ui.List aria-label={t.order.items}>
			<Ui.ListItem
				description={t.order.quantity(order.quantity, t.f.price(product.price))}
				media={<img alt="" className="store-thumb" src={image(product.id)} />}
				title={t.products.names[product.id]}
				trailing={<Ui.Text tabular>{t.f.price(total(order))}</Ui.Text>}
			/>
		</Ui.List>
	);
};

const Shipping = ({ order }: { order: Order }) => {
	const t = useCopy();
	const tracking = `1Z 999 AA1 01 2345 ${String(order.id)}`;
	const [street, city] = t.order.street;
	const { customer } = order;
	const place = typeof customer === "string" ? t.customer.people[customer].location : city;
	return (
		<Ui.DescriptionList layout="rows">
			<div>
				<dt>{t.order.address}</dt>
				<dd>{street}</dd>
				<dd>{place}</dd>
			</div>
			<div>
				<dt>{t.order.method}</dt>
				<dd>{t.order.express(t.f.price(shippingPrice))}</dd>
			</div>
			{order.progress !== "pending" && (
				<div>
					<dt>{t.order.tracking}</dt>
					<dd className="store-tracking">
						<bdi>{tracking}</bdi>
						<Ui.CopyButton
							copiedLabel={t.order.copied}
							failedLabel={t.order.failed}
							value={tracking}
							variant="quiet"
						>
							{t.order.copy}
						</Ui.CopyButton>
					</dd>
				</div>
			)}
		</Ui.DescriptionList>
	);
};

// Days after the order and the usual hour of each step. Packed and shipped are the third and fourth.
const times = [
	[0, 7],
	[0, 7],
	[0, 9],
	[0, 10],
	[1, 10],
] as const;

const History = ({ order }: { order: Order }) => {
	const t = useCopy();
	const steps = times.slice(0, reached[order.progress] + 1).map(([later, hour], index) => {
		const usual: Moment = [order.day + later, hour, 0];
		return { moment: index >= 2 && order.shipped ? order.shipped : usual, ...t.order.history[index] };
	});
	const events = [
		...steps,
		...(order.shippingRefunded ? [{ moment: order.shippingRefunded, ...t.order.shippingRefunded }] : []),
		...(order.refunded ? [{ moment: order.refunded, ...t.order.refunded }] : []),
	];
	return (
		<Ui.Timeline aria-label={t.order.historyLabel}>
			{events.toReversed().map(({ detail, moment, title }, index) => (
				<Ui.TimelineItem
					key={title}
					dateTime={isoTime(...moment)}
					time={t.f.stamp(...moment)}
					{...(index === 0 && { tone: states[order.state] })}
				>
					<strong>{title}</strong>
					<Ui.Text tone="muted">{detail}</Ui.Text>
				</Ui.TimelineItem>
			))}
		</Ui.Timeline>
	);
};

interface StepProps {
	children: string;
	id: number | undefined;
	rel: "next" | "prev";
}

const chevron = (path: string) => (
	<Ui.Icon>
		<path d={path} />
	</Ui.Icon>
);

// The drawer stays open and shows the other order. Without scripts the link leads to the list.
const Neighbor = ({ children, id, rel }: StepProps) => {
	const { open } = useShop();
	return (
		<Ui.PaginationLink
			aria-disabled={id === undefined}
			href="#orders"
			rel={rel}
			onClick={(event) => {
				if (event.ctrlKey || event.metaKey || event.shiftKey) {
					return;
				}
				event.preventDefault();
				if (id !== undefined) {
					open(id);
				}
			}}
		>
			{rel === "prev" && chevron("m15 18-6-6 6-6")}
			{children}
			{rel === "next" && chevron("m9 18 6-6-6-6")}
		</Ui.PaginationLink>
	);
};

const Neighbors = ({ order }: { order: Order }) => {
	const t = useCopy();
	const ids = useShop()
		.orders.map(({ id }) => id)
		.toSorted((a, b) => b - a);
	const at = ids.indexOf(order.id);
	return (
		<Ui.Pagination aria-label={t.order.others}>
			<Neighbor id={ids[at - 1]} rel="prev">
				{t.order.newer}
			</Neighbor>
			<Neighbor id={ids[at + 1]} rel="next">
				{t.order.older}
			</Neighbor>
			{/* The focus stays on the link, so say which order the drawer shows now. */}
			<Ui.VisuallyHidden>
				<output>{t.orders.order(order.id)}</output>
			</Ui.VisuallyHidden>
		</Ui.Pagination>
	);
};

/** One order with its progress, items, delivery and history. It can be shipped or refunded here. */
export const OrderDrawer = ({ change, order }: OrderProps) => {
	const t = useCopy();
	const notify = useNotify();
	return (
		<>
			<Ui.Drawer
				closedby="any"
				closeLabel={t.close}
				footer={
					<>
						<Ui.Button
							command="show-modal"
							commandfor="refund"
							disabled={order.state === "refunded"}
							variant="secondary"
						>
							{t.order.refund}
						</Ui.Button>
						{/* Hidden, not removed: the press changes the order before the browser closes the drawer. */}
						<Ui.Button
							command="close"
							commandfor="order"
							hidden={order.state !== "pending"}
							startIcon={icon("truck")}
							onClick={() => {
								change([order.id], "shipped");
								notify(t.order.shipped(order.id));
							}}
						>
							{t.orders.ship}
						</Ui.Button>
					</>
				}
				heading={t.orders.order(order.id)}
				id="order"
			>
				<Ui.Stack gap="lg">
					<Summary order={order} />
					<Progress order={order} />
					<Ui.Tabs
						aria-label={t.orders.order(order.id)}
						items={[
							{ id: "items", label: t.order.items, panel: <Items order={order} /> },
							{ id: "shipping", label: t.order.shipping, panel: <Shipping order={order} /> },
							{ id: "history", label: t.order.historyLabel, panel: <History order={order} /> },
						]}
					/>
					<Neighbors order={order} />
				</Ui.Stack>
			</Ui.Drawer>
			<Refund key={order.id} change={change} order={order} />
		</>
	);
};
