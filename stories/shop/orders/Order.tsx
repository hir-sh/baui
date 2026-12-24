import { useRef, useState } from "react";

import * as Ui from "../../../src";
import { type Customer, customerOf } from "../data/customers";
import type { Order } from "../data/order";
import { type Pair, useText } from "../text";
import { Actions, useProgress } from "./Actions";
import { Before } from "./Before";
import { Items } from "./Items";
import { Parcel } from "./Parcel";
import { Payment } from "./Payment";
import { Refund } from "./Refund";

const Wish = ({ customer, wish }: { customer: Customer; wish: Pair }) => {
	const { of, say } = useText();
	return (
		<Ui.Panel aria-labelledby="wish-title" tone="sand">
			<Ui.Stack gap="sm">
				<Ui.Heading id="wish-title">
					{say(`Note from ${of(customer.given)}`, `ملاحظة من ${of(customer.given)}`)}
				</Ui.Heading>
				<Ui.Text size="lg">{of(wish)}</Ui.Text>
			</Ui.Stack>
		</Ui.Panel>
	);
};

const Address = ({ customer }: { customer: Customer }) => {
	const { of, say } = useText();
	return (
		<Ui.Tile description={of(customer.city)} title={of(customer.street)} tone="blue">
			<Ui.CopyButton
				copiedLabel={say("Copied", "تم النسخ")}
				failedLabel={say("Not copied", "لم يُنسخ")}
				value={`${customer.name[0]}\n${customer.street[0]}\n${customer.city[0]}`}
			>
				{say("Copy address", "انسخ العنوان")}
			</Ui.CopyButton>
		</Ui.Tile>
	);
};

/** One order. Where it stands alone, its title is the title of the page. */
export const Detail = ({ level, order }: { level: 1 | 2; order: Order }) => {
	const { code, join, of, say } = useText();
	const customer = customerOf(order.customer);
	const { text } = useProgress(order);
	const [refunding, setRefunding] = useState(false);
	const moreRef = useRef<HTMLButtonElement>(null);
	const refund = () => {
		setRefunding(true);
	};
	return (
		<Ui.Stack>
			<Ui.Cluster className="shop-head" justify="between">
				<div>
					<Ui.Heading level={level} size={1}>
						{of(customer.name)}
					</Ui.Heading>
					<Ui.Text tone="muted">
						{join(say(`Order ${code(order.id)}`, `الطلب ${code(order.id)}`), text)}
					</Ui.Text>
				</div>
				<Actions moreRef={moreRef} order={order} onRefund={refund} />
			</Ui.Cluster>
			<Ui.Bento>
				<Items order={order} />
				{order.wish && (
					<Ui.BentoItem>
						<Wish customer={customer} wish={order.wish} />
					</Ui.BentoItem>
				)}
				<Ui.BentoItem columns={order.lines.length === 1 ? 5 : 6}>
					<Address customer={customer} />
				</Ui.BentoItem>
				<Ui.BentoItem>
					<Payment order={order} onRefund={refund} />
				</Ui.BentoItem>
				<Ui.BentoItem>
					<Parcel order={order} />
				</Ui.BentoItem>
				<Ui.BentoItem columns={12}>
					<Before customer={customer} order={order} />
				</Ui.BentoItem>
			</Ui.Bento>
			<Refund
				key={order.id}
				open={refunding}
				order={order}
				returnFocus={moreRef}
				onClose={() => {
					setRefunding(false);
				}}
			/>
		</Ui.Stack>
	);
};
