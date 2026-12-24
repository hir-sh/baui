import * as Ui from "../src";
export const trail = { "aria-label": "Breadcrumb" };
export const home = (lang?: string) => (
	<Ui.BreadcrumbItem>
		<Ui.Link href="#store">{lang === "ar" ? "المتجر" : "Store"}</Ui.Link>
	</Ui.BreadcrumbItem>
);
export const store = { "aria-label": "Store" };
export const orders = { href: "#orders", children: "Orders", active: true };
export const account = (lang?: string) => (
	<Ui.NavbarLink href="#account">{lang === "ar" ? "الحساب" : "Account"}</Ui.NavbarLink>
);
export const pages = { "aria-label": "Order pages" };
export const first = (lang?: string) => (
	<Ui.PaginationLink href="#page-1" rel="prev">
		{lang === "ar" ? "١" : "1"}
	</Ui.PaginationLink>
);
export const last = (lang?: string) => (
	<Ui.PaginationLink href="#page-3" rel="next">
		{lang === "ar" ? "٣" : "3"}
	</Ui.PaginationLink>
);
export const flow = { "aria-label": "Checkout", start: 1 };
export const cart = (lang?: string) => <Ui.Step>{lang?.startsWith("ar") === true ? "السلة" : "Cart"}</Ui.Step>;
export const pay = (lang?: string) => <Ui.Step>{lang?.startsWith("ar") === true ? "الدفع" : "Payment"}</Ui.Step>;
