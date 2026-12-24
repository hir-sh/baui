import type { Page } from "../route";
import type { Pair } from "../text";

export const places: readonly (readonly [page: Page, name: Pair, symbol: string])[] = [
	["home", ["Home", "الرئيسية"], "grid"],
	["orders", ["Orders", "الطلبات"], "bag"],
	["products", ["Products", "المنتجات"], "package"],
	["inbox", ["Inbox", "الرسائل"], "mail"],
	["customers", ["Customers", "العملاء"], "users"],
	["calendar", ["Calendar", "التقويم"], "cal"],
	["analytics", ["Analytics", "التحليلات"], "stats"],
	["settings", ["Settings", "الإعدادات"], "gear"],
];

// These pages have a list of their own beside the sidebar, so the sidebar leaves them its room.
export const split: readonly Page[] = ["orders", "inbox", "customers"];

export const dock: readonly Page[] = ["home", "orders", "products", "inbox"];
