// Product photos (DummyJSON), portraits (Unsplash) and illustrations come from the supplied Forma wireframe.
// Numbers and keys live here. Every word people read comes from en.ts or ar.ts.
export const image = (name: string) => `./forma/${name}.webp`;

export type Page =
	"overview" | "orders" | "products" | "stock" | "inbox" | "calendar" | "storefront" | "analytics" | "settings";
type Section =
	{ page: Page; symbol: string } | { group: "catalog" | "marketing"; symbol: string; pages: readonly Page[] };

// The sidebar, the search palette and the page titles all read this list. A page is a fragment target.
// Its symbol names an icon in stories/assets/forma-icons.svg.
export const navigation: readonly Section[] = [
	{ page: "overview", symbol: "grid" },
	{ page: "orders", symbol: "bag" },
	{ group: "catalog", symbol: "package", pages: ["products", "stock"] },
	{ page: "inbox", symbol: "mail" },
	{ group: "marketing", symbol: "tag", pages: ["calendar", "storefront"] },
	{ page: "analytics", symbol: "stats" },
	{ page: "settings", symbol: "gear" },
];
export const pages = navigation.flatMap((section) =>
	"page" in section
		? [{ page: section.page, symbol: section.symbol }]
		: section.pages.map((page) => ({ page, symbol: section.symbol })),
);

export const metrics = [
	{ key: "revenue", tone: "lavender", values: [51196, 29886], changes: [26.9, 40.2] },
	{ key: "orders", tone: "mint", values: [345, 204], changes: [12.4, 44.7] },
	{ key: "customers", tone: "peach", values: [286, 167], changes: [8.7, 28.5] },
	{ key: "conversion", tone: "blue", values: [3.64, 3.52], changes: [2.1, 7.4] },
] as const;

// Units sold in the fortnight and in the last week, units in stock and the reorder level.
export const products = [
	{ id: "headphones", price: 449, sold: [32, 18], stock: 4, category: "headphones" },
	{ id: "sneakers", price: 119, sold: [76, 44], stock: 38, category: "shoes" },
	{ id: "watch", price: 279, sold: [28, 16], stock: 9, category: "watches" },
	{ id: "backpack", price: 79, sold: [84, 46], stock: 52, category: "bags" },
	{ id: "earbuds", price: 199, sold: [24, 15], stock: 3, category: "earbuds" },
	{ id: "speaker", price: 99, sold: [43, 21], stock: 27, category: "speakers" },
	{ id: "sunglasses", price: 65, sold: [38, 29], stock: 41, category: "eyewear" },
	{ id: "case", price: 39, sold: [47, 39], stock: 12, category: "cases" },
] as const;
export const reorderLevel = 15;
export const stockCapacity = 60;

export const states = { delivered: "success", pending: "warning", shipped: "info", refunded: "danger" } as const;
export type OrderState = keyof typeof states;
const customers = ["sophia", "james", "maya", "noah", "amelia", "lucas"] as const;
export type Customer = (typeof customers)[number];
/** A customer with a portrait, or the number of one without. */
export type Buyer = Customer | number;

/** Day in December, hour and minute. */
export type Moment = readonly [day: number, hour: number, minute: number];
/** The time in the store. */
export const now: Moment = [14, 10, 15];
export const [today] = now;

export interface Order {
	id: number;
	customer: Buyer;
	product: number;
	day: number;
	state: OrderState;
	/** How far the parcel came. A refund changes the state, not the progress. */
	progress: Exclude<OrderState, "refunded">;
	/** When the merchant did this in the current visit. Older orders follow the usual times. */
	shipped?: Moment;
	refunded?: Moment;
	shippingRefunded?: Moment;
	/** Out of the lists, but still in the customer's history. */
	archived?: boolean;
	quantity: number;
}

// Order number, customer, product index, day in December, state and quantity.
const rows: readonly (readonly [number, Customer, number, number, Order["progress"], number?])[] = [
	[1048, "sophia", 0, 14, "pending"],
	[1047, "james", 1, 14, "pending", 2],
	[1046, "maya", 3, 13, "shipped"],
	[1045, "noah", 2, 13, "delivered"],
	[1044, "amelia", 4, 12, "shipped"],
	[1043, "lucas", 5, 12, "shipped"],
	[1042, "maya", 7, 11, "delivered", 3],
	[1041, "james", 6, 11, "shipped"],
];

export const orders: (Order & { customer: Customer })[] = rows.map(
	([id, customer, product, day, state, quantity = 1]) => ({
		id,
		customer,
		product,
		day,
		state,
		progress: state,
		quantity,
	}),
);

// The rest of the fortnight's 345 orders from 286 customers, oldest last. Only the two pending orders above wait
// to be shipped. Every eleventh order comes from a customer with a portrait.
const older = 337;
const parcel = (index: number) => (index < 40 && index % 5 !== 3 ? "shipped" : "delivered");
const strangers = 280;
const buyer = (index: number): Buyer =>
	index % 11 === 3
		? (customers[((index - 3) / 11) % customers.length] ?? "sophia")
		: (index - Math.floor((index + 8) / 11)) % strangers;
export const allOrders: Order[] = [
	...orders,
	...Array.from({ length: older }, (_, index): Order => ({
		id: 1040 - index,
		customer: buyer(index),
		product: (index * 3 + 1) % products.length,
		day: 11 - Math.floor((index * 11) / older),
		state: index % 67 === 50 ? "refunded" : parcel(index),
		progress: parcel(index),
		quantity: index % 7 === 3 ? 2 : 1,
		...(index % 67 === 50 && { refunded: [12, 15, 30] }),
	})),
];
/** Every order ships by express. Order amounts leave this out. */
export const shippingPrice = 9;
export const total = (entry: Order) => (products[entry.product]?.price ?? 0) * entry.quantity;

export const daily = [2050, 2840, 2430, 3740, 3200, 4120, 2930, 3100, 4230, 3680, 5240, 4150, 4550, 4936];
export const prior = [1510, 1870, 1940, 2620, 2540, 2900, 3650, 2450, 3280, 3960, 2940, 3510, 3370, 3800];

// The headphones in the calendar, which had just sold out.
const received = { id: "headphones", units: 20, day: 9 };

/** Units in stock at the end of each day of the fortnight. Sales in each week follow its daily revenue. */
export const stockHistory = ({ id, sold: [units, latest], stock }: (typeof products)[number]) => {
	const add = (amounts: readonly number[]) => amounts.reduce((sum, amount) => sum + amount, 0);
	const sales = [
		{ days: daily.slice(0, 7), sold: units - latest },
		{ days: daily.slice(7), sold: latest },
	].flatMap(({ days, sold }) => days.map((amount) => (amount * sold) / add(days)));
	return daily.map((_, index) => {
		const arrives = id === received.id && received.day > index + 1;
		return stock + Math.round(add(sales.slice(index + 1))) - (arrives ? received.units : 0);
	});
};

// Sales channels. The amounts of the two smaller ones follow.
export const channels = [
	{ key: "store", tone: "lavender" },
	{ key: "marketplace", tone: "peach" },
	{ key: "retail", tone: "mint" },
] as const;
// Daily revenue through the two smaller channels. The online store makes the rest. The pop-up shop closes on Sundays.
export const marketplace = [440, 750, 600, 770, 750, 1130, 660, 810, 940, 930, 1110, 1090, 1240, 1050];
export const retail = [250, 410, 380, 770, 740, null, 430, 410, 640, 590, 1010, 840, null, 700];
// December so far, with the days passed and left.
export const goal = { value: 51196, target: 110000, passed: 14, left: 17 };
export const dailyGoal = goal.target / (goal.passed + goal.left);

// Orders placed with suppliers: product, units, arrival day in December and state.
export interface Delivery {
	id: (typeof products)[number]["id"];
	units: number;
	day: number;
	state: "shipped" | "pending";
}
export const deliveries: readonly Delivery[] = [
	{ id: "earbuds", units: 40, day: 17, state: "shipped" },
	{ id: "backpack", units: 30, day: 18, state: "shipped" },
	{ id: "case", units: 60, day: 22, state: "pending" },
];
