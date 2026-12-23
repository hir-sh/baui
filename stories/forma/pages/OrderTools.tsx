import { useRef, useState } from "react";

import * as Ui from "../../../src";
import { icon } from "../icons";
import { useCopy } from "../locale";
import { toasts } from "../shop";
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
		<>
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
		</>
	);
};

// The first and last page, the current one and its neighbors. A gap stands for the pages between.
const near = (page: number, count: number) =>
	[...new Set([1, page - 1, page, page + 1, count])].filter((item) => item >= 1 && item <= count);

const Step = ({ label, orders, step }: { orders: Orders; step: -1 | 1; label: string }) => {
	const target = orders.page + step;
	const end = target < 1 || target > orders.count;
	return (
		<Ui.PaginationLink
			aria-disabled={end}
			aria-label={label}
			href="#orders"
			rel={step === 1 ? "next" : "prev"}
			onClick={() => {
				if (!end) {
					orders.show({ page: target });
				}
			}}
		>
			<Ui.Icon>
				<path d={step === 1 ? "m9 18 6-6-6-6" : "m15 18-6-6 6-6"} />
			</Ui.Icon>
		</Ui.PaginationLink>
	);
};

export const Pages = (orders: Orders) => {
	const t = useCopy();
	const { count, page: current, range, show } = orders;
	return (
		<Ui.Pagination aria-label={t.orders.pages} range={range}>
			<Step label={t.orders.previous} orders={orders} step={-1} />
			{near(current, count).flatMap((page, index, shown) => [
				...(index > 0 && page - (shown[index - 1] ?? page) > 1
					? [
							<span key={`gap-${String(page)}`} aria-hidden="true" className="baui-pagination-gap">
								…
							</span>,
						]
					: []),
				<Ui.PaginationLink
					key={page}
					active={page === current}
					aria-label={t.orders.page(page)}
					href="#orders"
					onClick={() => {
						show({ page });
					}}
				>
					{t.f.count(page)}
				</Ui.PaginationLink>,
			])}
			<Step label={t.orders.next} orders={orders} step={1} />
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
