import * as Ui from "../../../src";
import { customerOf } from "../data/customers";
import type { Order } from "../data/order";
import { orders } from "../data/orders";
import { Thumb } from "../parts";
import { useShop } from "../shop";
import { useText } from "../text";
import { pictureOf, useContents } from "./contents";

const Row = ({ note, order, selected }: { note?: string; order: Order; selected: boolean }) => {
	const { of } = useText();
	const contents = useContents();
	const [line] = order.lines;
	return (
		<Ui.ListItem
			description={note ?? contents(order)}
			href={`#orders/${String(order.id)}`}
			media={line && <Thumb name={pictureOf(line)} product={line.product} />}
			selected={selected}
			title={of(customerOf(order.customer).name)}
		/>
	);
};

export const OrderList = ({ current }: { current: number | undefined }) => {
	const { say, when } = useText();
	const { stateOf, toPack } = useShop();
	const recent = orders.slice(0, 14).filter((order) => stateOf(order) !== "new");
	const ready = recent.filter((order) => stateOf(order) === "packed");
	const sent = recent.filter((order) => stateOf(order) === "sent" || stateOf(order) === "delivered");
	return (
		<Ui.Stack>
			<Ui.Cluster className="shop-head" justify="between">
				<Ui.Heading id="orders-title" level={1} size={1}>
					{say("Orders", "الطلبات")}
				</Ui.Heading>
				<Ui.Link href="#orders/all" variant="secondary">
					{say("All orders", "كل الطلبات")}
				</Ui.Link>
			</Ui.Cluster>
			{toPack.length > 0 && (
				<Ui.List heading={say("To pack", "للتغليف")}>
					{toPack.map((order) => (
						<Row key={order.id} order={order} selected={order.id === current} />
					))}
				</Ui.List>
			)}
			{ready.length > 0 && (
				<Ui.List heading={say("Ready for the courier", "جاهزة للمندوب")}>
					{ready.map((order) => (
						<Row key={order.id} order={order} selected={order.id === current} />
					))}
				</Ui.List>
			)}
			<Ui.List heading={say("On their way", "في الطريق")}>
				{sent.slice(0, 8).map((order) => (
					<Row
						key={order.id}
						note={say(
							`Arrives ${when(order.day + 3)
								.replace("Tom", "tom")
								.replace("Tod", "tod")}`,
							`يصل ${when(order.day + 3)}`,
						)}
						order={order}
						selected={order.id === current}
					/>
				))}
			</Ui.List>
		</Ui.Stack>
	);
};
