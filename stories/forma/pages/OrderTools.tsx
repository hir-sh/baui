import { useRef, useState } from "react";

import * as Ui from "../../../src";
import type { Order } from "../data";
import { icon } from "../icons";
import { useCopy } from "../locale";
import { toasts, useShop } from "../shop";
import type { Orders } from "./useOrders";

// Archiving hides an order from the list, so the message offers the way back.
const useArchive = (change: Orders["change"]) => {
	const t = useCopy();
	return (ids: readonly number[]) => {
		const undo = () => {
			change(ids, "restored");
		};
		change(ids, "archived");
		toasts.show(t.orders.archived(ids.length), { action: { label: t.undo, onAction: undo } });
	};
};

/** Acts on the checked orders. Only the ones still pending can ship. */
export const Bulk = ({ change, orders, select, selected }: Orders) => {
	const t = useCopy();
	const none = selected.size === 0;
	const ready = orders.filter(({ id, state }) => state === "pending" && selected.has(id)).map(({ id }) => id);
	const archive = useArchive(change);
	const toolbarRef = useRef<HTMLDivElement>(null);
	// Clearing the selection turns off the button just pressed. The toolbar takes the focus, and Undo in the
	// message returns there.
	const finish = () => {
		toolbarRef.current?.focus();
		select([]);
	};
	return (
		<Ui.Cluster justify="between">
			<Ui.Text tone="muted">{none ? t.orders.selectHint : t.orders.selected(selected.size)}</Ui.Text>
			<Ui.Toolbar ref={toolbarRef} aria-label={t.orders.bulk}>
				<Ui.Button
					disabled={ready.length === 0}
					startIcon={icon("truck")}
					variant="secondary"
					onClick={() => {
						change(ready, "shipped");
						toasts.show(t.orders.shipped(ready.length), { tone: "success" });
						finish();
					}}
				>
					{t.orders.ship}
				</Ui.Button>
				<Ui.IconButton
					aria-label={t.orders.print}
					disabled={none}
					variant="secondary"
					onClick={() => {
						toasts.show(t.orders.printed(selected.size));
						finish();
					}}
				>
					{icon("print")}
				</Ui.IconButton>
				<Ui.IconButton
					aria-label={t.orders.archive}
					disabled={none}
					variant="secondary"
					onClick={() => {
						archive([...selected]);
						finish();
					}}
				>
					{icon("archive")}
				</Ui.IconButton>
			</Ui.Toolbar>
		</Ui.Cluster>
	);
};

export const Actions = ({ change, orders }: Orders) => {
	const t = useCopy();
	const archive = useArchive(change);
	const [follow, setFollow] = useState(true);
	const delivered = orders.filter(({ state }) => state === "delivered").map(({ id }) => id);
	return (
		<Ui.Cluster>
			<Ui.Button command="show-modal" commandfor="new-order" startIcon={icon("plus")}>
				{t.newOrder.title}
			</Ui.Button>
			<Ui.IconButton
				aria-haspopup="menu"
				aria-label={t.orders.more}
				popoverTarget="order-actions"
				variant="quiet"
			>
				{icon("more")}
			</Ui.IconButton>
			<Ui.Menu aria-label={t.orders.more} id="order-actions" popover="auto">
				<Ui.MenuItem
					onClick={() => {
						toasts.show(t.orders.slipsPrinted);
					}}
				>
					{t.orders.slips}
				</Ui.MenuItem>
				<Ui.MenuItem
					checked={follow}
					onClick={() => {
						setFollow(!follow);
					}}
				>
					{t.orders.follow}
				</Ui.MenuItem>
				<hr />
				<Ui.MenuItem
					disabled={delivered.length === 0}
					variant="danger"
					onClick={() => {
						archive(delivered);
					}}
				>
					{t.orders.archiveDelivered}
				</Ui.MenuItem>
			</Ui.Menu>
		</Ui.Cluster>
	);
};

export const Pages = ({ count, page, range, show }: Orders) => {
	const t = useCopy();
	return (
		<Ui.Pagination
			aria-label={t.orders.pages}
			count={count}
			formatNumber={t.f.count}
			href={() => "#orders"}
			nextLabel={t.orders.next}
			page={page}
			pageLabel={t.orders.page}
			previousLabel={t.orders.previous}
			range={range}
			onPageChange={(next) => {
				show({ page: next });
				// The new orders start above, so go back up and read from there.
				const list = document.querySelector<HTMLElement>("#orders");
				list?.scrollIntoView();
				list?.focus({ preventScroll: true });
			}}
		/>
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

/** Steps through the orders inside the open drawer. */
export const Neighbors = ({ order }: { order: Order }) => {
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

/** No order matches the filter or the search. */
export const NoMatch = ({ onClear }: { onClear: () => void }) => {
	const t = useCopy();
	return (
		<Ui.EmptyState>
			<Ui.Heading level={3}>{t.orders.none}</Ui.Heading>
			<p>{t.orders.noneDetail}</p>
			<Ui.Button variant="secondary" onClick={onClear}>
				{t.orders.clear}
			</Ui.Button>
		</Ui.EmptyState>
	);
};
