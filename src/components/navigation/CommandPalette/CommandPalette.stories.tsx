import { example, translated } from "@stories/example";
import { fn } from "storybook/test";

import Button from "@/components/actions/Button";
import Icon from "@/components/foundations/Icon";
import Kbd from "@/components/foundations/Kbd";

import CommandPalette from "./CommandPalette";

export default { title: "Navigation/CommandPalette", component: CommandPalette };

const icon = (path: string) => (
	<Icon>
		<path d={path} />
	</Icon>
);
const order = icon("M4 7.5 12 3l8 4.5v9L12 21l-8-4.5zm0 0 8 4.5 8-4.5M12 12v9");
const chat = icon("M5 5h14v10H10l-5 4z");
const page = icon("M7 3h7l4 4v14H7zm7 0v4h4");
const plus = icon("M12 5v14M5 12h14");

const english = {
	orders: "Orders",
	order1042: "Order #1042",
	shipped: "Shipped",
	order1041: "Order #1041",
	paid: "Paid",
	conversations: "Conversations",
	avery: "Avery Lee: Has my order shipped?",
	pages: "Pages",
	products: "Products",
	returns: "Returns and exchanges",
	actions: "Actions",
	create: "Create order",
};

const arabic: typeof english = {
	orders: "الطلبات",
	order1042: "الطلب رقم ١٠٤٢",
	shipped: "تم الشحن",
	order1041: "الطلب رقم ١٠٤١",
	paid: "مدفوع",
	conversations: "المحادثات",
	avery: "ليلى حسن: هل تم شحن طلبي؟",
	pages: "الصفحات",
	products: "المنتجات",
	returns: "المرتجعات والاستبدال",
	actions: "الإجراءات",
	create: "إنشاء طلب",
};

const groups = (copy: typeof english) => [
	{
		label: copy.orders,
		items: [
			{ id: "1042", label: copy.order1042, href: "#order-1042", icon: order, hint: copy.shipped },
			{ id: "1041", label: copy.order1041, href: "#order-1041", icon: order, hint: copy.paid },
		],
	},
	{ label: copy.conversations, items: [{ id: "avery", label: copy.avery, href: "#avery", icon: chat }] },
	{
		label: copy.pages,
		items: [
			{ id: "products", label: copy.products, href: "#products", icon: page, keywords: ["catalog", "stock"] },
			{ id: "returns", label: copy.returns, href: "#returns", icon: page },
		],
	},
	{ label: copy.actions, items: [{ id: "new-order", label: copy.create, icon: plus, hint: <Kbd>N</Kbd> }] },
];

export const Playground = example(
	"CommandPalette",
	{
		id: "store-search",
		"aria-label": "Search",
		closeLabel: "Close",
		placeholder: "Search orders, conversations and pages",
		empty: "No results",
		groups: groups(english),
		shortcut: "k",
	},
	(props) => (
		<div dir={props.dir} lang={props.lang}>
			<Button command="show-modal" commandfor={props.id} variant="secondary">
				{props["aria-label"]}{" "}
				<Kbd>
					<Kbd>Ctrl</Kbd> + <Kbd>K</Kbd>
				</Kbd>
			</Button>
			<CommandPalette {...props} />
		</div>
	),
	{
		// Report picks, searches and each opening in the Actions panel, or leave the palette without a listener.
		onSelect: { control: "select", options: ["Action", "None"], mapping: { Action: fn(), None: undefined } },
		onOpenChange: { control: "select", options: ["Action", "None"], mapping: { Action: fn(), None: undefined } },
		onQueryChange: { control: "select", options: ["Action", "None"], mapping: { Action: fn(), None: undefined } },
	},
);

export const Translated = translated(Playground, {
	"aria-label": "بحث",
	closeLabel: "إغلاق",
	placeholder: "ابحث في الطلبات والمحادثات والصفحات",
	empty: "لا توجد نتائج",
	groups: groups(arabic),
});
