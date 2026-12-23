import { useState } from "react";

import * as Ui from "../../../src";
import { icon } from "../icons";
import { useCopy, useNotify } from "../locale";
import type { Orders } from "./useOrders";

/** Acts on the checked orders. Only the ones still pending can ship. */
export const Bulk = ({ change, orders, select, selected }: Orders) => {
	const t = useCopy();
	const notify = useNotify();
	const none = selected.size === 0;
	const ready = orders.filter(({ id, state }) => state === "pending" && selected.has(id)).map(({ id }) => id);
	const finish = (message: string) => {
		notify(message);
		select([]);
	};
	return (
		<Ui.Cluster justify="between">
			<Ui.Text tone="muted">{none ? t.orders.selectHint : t.orders.selected(selected.size)}</Ui.Text>
			<Ui.Toolbar aria-label={t.orders.bulk}>
				<Ui.Button
					disabled={ready.length === 0}
					startIcon={icon("truck")}
					variant="secondary"
					onClick={() => {
						change(ready, "shipped");
						finish(t.orders.shipped(ready.length));
					}}
				>
					{t.orders.ship}
				</Ui.Button>
				<Ui.IconButton
					aria-label={t.orders.print}
					disabled={none}
					variant="secondary"
					onClick={() => {
						finish(t.orders.printed(selected.size));
					}}
				>
					{icon("print")}
				</Ui.IconButton>
				<Ui.IconButton
					aria-label={t.orders.archive}
					disabled={none}
					variant="secondary"
					onClick={() => {
						change(selected, "archived");
						finish(t.orders.archived(selected.size));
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
	const notify = useNotify();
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
						notify(t.orders.slipsPrinted);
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
						change(delivered, "archived");
						notify(t.orders.archived(delivered.length));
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
