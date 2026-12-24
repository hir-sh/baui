import { createContext, type ReactNode, use, useMemo, useState } from "react";

import { createToasts } from "../../src";
import type { Plan } from "./data/events";
import type { Order, State as OrderState } from "./data/order";
import { orders } from "./data/orders";
import { type Product, products } from "./data/products";
import { type Conversation, conversations, type Message } from "./data/story";
import { now, type Pair } from "./text";

/** The messages of the toast at the end of the page. */
export const toasts = createToasts<ReactNode>();
let close: () => void = () => undefined;

/** Reports what an action did. The report takes the place of the one before, so its Undo is there at once. */
export const tell: typeof toasts.show = (message, options) => {
	close();
	close = toasts.show(message, options);
	return close;
};

interface Note {
	id: number;
	text: string;
}

/** What a form holds by the name of each field, also while nobody has saved it yet. */
interface Kept {
	changed: boolean;
	values: Readonly<Record<string, string>>;
}

interface Shop {
	/** Orders that changed today, by number. */
	states: Readonly<Record<number, OrderState>>;
	/** Items that lie in the box, as order and product. */
	boxed: readonly string[];
	/** What went back to the card so far. */
	refunds: Readonly<Record<number, number>>;
	replies: Readonly<Record<string, readonly Message[]>>;
	drafts: Readonly<Record<string, string>>;
	read: readonly string[];
	archived: readonly string[];
	/** Products that are new or changed. */
	edited: Readonly<Record<string, Product>>;
	/** Products with a delivery on the way. */
	ordered: readonly string[];
	notes: Readonly<Record<number, readonly Note[]>>;
	plans: readonly Plan[];
	forms: Readonly<Record<string, Kept>>;
}

const start: Shop = {
	states: {},
	boxed: ["2048/lounge-chair", "2048/cushion"],
	refunds: {},
	replies: {},
	drafts: {},
	read: [],
	archived: [],
	edited: {},
	ordered: [],
	notes: {},
	plans: [],
	forms: {},
};

const without = <T>(items: readonly T[], item: T) => items.filter((other) => other !== item);
const toggle = <T>(items: readonly T[], item: T) => (items.includes(item) ? without(items, item) : [...items, item]);

type Update = (change: (shop: Shop) => Partial<Shop>) => void;

const chatActions = (update: Update) => ({
	draft: (conversation: string, text: string) => {
		update(({ drafts }) => ({ drafts: { ...drafts, [conversation]: text } }));
	},
	reply: (conversation: string, text: Pair) => {
		update(({ drafts, replies }) => {
			const said = replies[conversation] ?? [];
			const message = {
				id: `${conversation}-r${String(said.length)}`,
				from: "shop",
				day: 0,
				minutes: now,
				text,
			} as const;
			return {
				drafts: { ...drafts, [conversation]: "" },
				replies: { ...replies, [conversation]: [...said, message] },
			};
		});
	},
	unsend: (conversation: string) => {
		update(({ replies }) => ({
			replies: { ...replies, [conversation]: (replies[conversation] ?? []).slice(0, -1) },
		}));
	},
	markRead: (conversation: string) => {
		update(({ read }) => (read.includes(conversation) ? {} : { read: [...read, conversation] }));
	},
	archive: (conversation: string) => {
		update(({ archived }) => ({ archived: toggle(archived, conversation) }));
	},
});

const shopActions = (update: Update) => ({
	box: (order: number, product: string) => {
		update(({ boxed }) => ({ boxed: toggle(boxed, `${String(order)}/${product}`) }));
	},
	setState: (order: number, state: OrderState) => {
		update(({ states }) => ({ states: { ...states, [order]: state } }));
	},
	refund: (order: number, amount: number) => {
		update(({ refunds }) => ({ refunds: { ...refunds, [order]: (refunds[order] ?? 0) + amount } }));
	},
	save: (product: Product) => {
		update(({ edited }) => ({ edited: { ...edited, [product.id]: product } }));
	},
	keep: (form: string, kept: Kept) => {
		update(({ forms }) => ({ forms: { ...forms, [form]: kept } }));
	},
	restock: (product: string) => {
		update(({ ordered }) => ({ ordered: toggle(ordered, product) }));
	},
	note: (customer: number, text: string) => {
		update(({ notes }) => {
			const own = notes[customer] ?? [];
			return { notes: { ...notes, [customer]: [{ id: own.length, text }, ...own] } };
		});
	},
	plan: (plan: Plan) => {
		update(({ plans }) => ({ plans: [...plans.filter(({ id }) => id !== plan.id), plan] }));
	},
	cancel: (id: string) => {
		update(({ plans }) => ({ plans: plans.filter((plan) => plan.id !== id) }));
	},
});

export const useShopState = () => {
	const [shop, setShop] = useState(start);
	const [actions] = useState(() => {
		const update: Update = (change) => {
			setShop((current) => ({ ...current, ...change(current) }));
		};
		return { ...chatActions(update), ...shopActions(update) };
	});
	return useMemo(() => {
		const stateOf = (order: Order) => shop.states[order.id] ?? order.state;
		const messages = (conversation: Conversation) => [
			...conversation.messages,
			...(shop.replies[conversation.id] ?? []),
		];
		const last = (conversation: Conversation) => messages(conversation).at(-1);
		const latest = (conversation: Conversation) => {
			const { day = 0, minutes = 0 } = last(conversation) ?? {};
			return day * 1440 + minutes;
		};
		// An answer counts as reading, and taking it back brings the question back.
		const unread = (conversation: Conversation) =>
			shop.read.includes(conversation.id) || last(conversation)?.from === "shop" ? 0 : conversation.unread;
		return {
			...shop,
			...actions,
			stateOf,
			messages,
			isBoxed: (order: Order, product: Product) => shop.boxed.includes(`${String(order.id)}/${product.id}`),
			/** Everything the shop sells, with today's changes. */
			catalog: [
				...products.map((product) => shop.edited[product.id] ?? product),
				...Object.values(shop.edited).filter(({ id }) => products.every((product) => product.id !== id)),
			],
			priceOf: (product: Product) => (shop.edited[product.id] ?? product).price,
			/** What can still go back to the card. */
			paidOf: ({ id, total }: Order) => Math.round((total - (shop.refunds[id] ?? 0)) * 100) / 100,
			unread,
			/** Orders that wait to be packed, the oldest last. */
			toPack: orders.slice(0, 20).filter((order) => stateOf(order) === "new"),
			waiting: conversations.filter(
				(conversation) => unread(conversation) > 0 && !shop.archived.includes(conversation.id),
			).length,
			/** The newest conversation first, as in any messenger. */
			talks: conversations.toSorted((a, b) => latest(b) - latest(a)),
		};
	}, [shop, actions]);
};

export type ShopState = ReturnType<typeof useShopState>;
export const ShopContext = createContext<ShopState | undefined>(undefined);

export const useShop = () => {
	const shop = use(ShopContext);
	if (!shop) {
		throw new Error("The page needs a ShopContext");
	}
	return shop;
};
