import type { ReactElement } from "react";

import * as Ui from "../src";
import * as ar from "./arabic";
import { records } from "./samples";

// Open line icons on a 24-unit grid, drawn for this example.
const paths = {
	home: "M4 11 12 4l8 7v9h-5v-6H9v6H4Z",
	inbox: "M4 13h4l1 3h6l1-3h4M6 5h12l2 8v6H4v-6Z",
	orders: "M6 8h12l-1 12H7ZM9 8V6a3 3 0 0 1 6 0v2",
	products: "M12 3 4 7.5v9L12 21l8-4.5v-9ZM4 7.5 12 12l8-4.5M12 12v9",
	customers: "M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM3 20a6 6 0 0 1 12 0M16 5a3 3 0 0 1 0 6M18 14a5 5 0 0 1 3 6",
	analytics: "M5 20V10M12 20V4M19 20v-7",
	marketing: "M4 10v4h3l6 4V6L7 10ZM17 9a3 3 0 0 1 0 6",
	content: "M7 3h7l4 4v14H7ZM14 3v4h4M10 12h5M10 16h5",
	finance: "M3 6h18v12H3ZM3 10h18M7 15h3",
	apps: "M4 4h6v6H4ZM14 4h6v6h-6ZM4 14h6v6H4ZM14 14h6v6h-6Z",
	settings: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2",
	search: "M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13ZM15.5 15.5 20 20",
	bell: "M6 16V11a6 6 0 0 1 12 0v5l2 2H4ZM10 20h4",
} as const;

const icon = (name: keyof typeof paths) => (
	<Ui.Icon>
		<path d={paths[name]} />
	</Ui.Icon>
);

type Section = readonly [
	id: keyof typeof paths,
	en: string,
	ar: string,
	pages?: readonly (readonly [string, string])[],
];

const sections: readonly Section[] = [
	["home", "Home", "الرئيسية"],
	["inbox", "Inbox", "البريد الوارد"],
	[
		"orders",
		"Orders",
		"الطلبات",
		[
			["All orders", "كل الطلبات"],
			["Drafts", "المسودات"],
			["Returns", "المرتجعات"],
			["Abandoned checkouts", "عمليات الدفع المتروكة"],
		],
	],
	[
		"products",
		"Products",
		"المنتجات",
		[
			["Catalog", "الكتالوج"],
			["Inventory", "المخزون"],
			["Collections", "المجموعات"],
			["Gift cards", "بطاقات الهدايا"],
		],
	],
	[
		"customers",
		"Customers",
		"العملاء",
		[
			["All customers", "كل العملاء"],
			["Segments", "الشرائح"],
			["Reviews", "المراجعات"],
		],
	],
	[
		"analytics",
		"Analytics",
		"التحليلات",
		[
			["Reports", "التقارير"],
			["Live view", "العرض المباشر"],
		],
	],
	[
		"marketing",
		"Marketing",
		"التسويق",
		[
			["Campaigns", "الحملات"],
			["Discounts", "الخصومات"],
			["Automations", "الأتمتة"],
		],
	],
	[
		"content",
		"Content",
		"المحتوى",
		[
			["Pages", "الصفحات"],
			["Blog posts", "المقالات"],
			["Files", "الملفات"],
		],
	],
	[
		"finance",
		"Finance",
		"المالية",
		[
			["Payouts", "الدفعات"],
			["Invoices", "الفواتير"],
			["Taxes and duties", "الضرائب والرسوم"],
		],
	],
	["apps", "Apps", "التطبيقات"],
];

const slug = (label: string) => `#${label.toLowerCase().replaceAll(" ", "-")}`;

/** The links of a store admin with ten sections. The current page sits in an open group. */
export const links = (lang?: string, current = "All orders") => {
	const pick = (pair: readonly [string, string]) => (lang === "ar" ? pair[1] : pair[0]);
	return sections.map(([id, en, arabic, pages]) =>
		pages === undefined ? (
			<Ui.SidebarLink
				key={id}
				active={en === current}
				count={id === "inbox" && pick(["3", "٣"])}
				countLabel={pick(["3 unread", "٣ غير مقروءة"])}
				href={`#${id}`}
				icon={icon(id)}
			>
				{pick([en, arabic])}
			</Ui.SidebarLink>
		) : (
			<Ui.SidebarGroup
				key={id}
				icon={icon(id)}
				label={pick([en, arabic])}
				open={pages.some(([page]) => page === current)}
			>
				{pages.map((page) => (
					<Ui.SidebarLink key={page[0]} active={page[0] === current} href={slug(page[0])}>
						{pick(page)}
					</Ui.SidebarLink>
				))}
			</Ui.SidebarGroup>
		),
	);
};

export const brand = (lang?: string) => (
	<>
		<Ui.IconTile size="sm" tone="lavender">
			{icon("orders")}
		</Ui.IconTile>
		<span>{lang === "ar" ? "المتجر" : "Store"}</span>
	</>
);

export const names = (lang?: string) =>
	lang === "ar"
		? { "aria-label": "المتجر", menuLabel: "القائمة", closeLabel: "إغلاق القائمة" }
		: { "aria-label": "Store", menuLabel: "Menu", closeLabel: "Close menu" };

/** What stays in view on every page: notifications beside the brand, the search, and the settings and profile at the end. */
export const fixed = (lang?: string) => ({
	actions: (
		<Ui.IconButton aria-label={lang === "ar" ? "الإشعارات" : "Notifications"} variant="quiet">
			{icon("bell")}
		</Ui.IconButton>
	),
	search: (
		<Ui.Button endIcon={<Ui.Kbd>/</Ui.Kbd>} startIcon={icon("search")} variant="secondary">
			{lang === "ar" ? "بحث" : "Search"}
		</Ui.Button>
	),
	pinned: (
		<>
			<Ui.SidebarLink href="#settings" icon={icon("settings")}>
				{lang === "ar" ? "الإعدادات" : "Settings"}
			</Ui.SidebarLink>
			<Ui.SidebarLink href="#profile" icon={<Ui.Avatar alt="" name="Sam Lee" tone="mint" />}>
				{lang === "ar" ? "سام لي" : "Sam Lee"}
			</Ui.SidebarLink>
		</>
	),
});

/** A page beside the sidebar: its title and main action, then the orders. */
export const page = (sidebar: ReactElement, lang?: string) => (
	<Ui.Shell dir={lang === "ar" ? "rtl" : undefined} lang={lang}>
		{sidebar}
		<main>
			<Ui.Stack>
				<Ui.Cluster justify="between">
					<Ui.Heading level={1}>{lang === "ar" ? "الطلبات" : "Orders"}</Ui.Heading>
					<Ui.Button>{lang === "ar" ? "طلب جديد" : "New order"}</Ui.Button>
				</Ui.Cluster>
				<Ui.Panel fullWidth>
					<Ui.DataTable compact>{lang === "ar" ? ar.records : records}</Ui.DataTable>
				</Ui.Panel>
			</Ui.Stack>
		</main>
	</Ui.Shell>
);
