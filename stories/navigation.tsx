import * as Ui from "../src";
export const trail = { "aria-label": "Breadcrumb" };
export const home = (
	<Ui.BreadcrumbItem>
		<Ui.Link href="#store">Store</Ui.Link>
	</Ui.BreadcrumbItem>
);
export const store = { "aria-label": "Store" };
export const orders = { href: "#orders", children: "Orders", active: true };
export const account = <Ui.NavbarLink href="#account">Account</Ui.NavbarLink>;
export const pages = { "aria-label": "Order pages" };
export const first = (
	<Ui.PaginationLink href="#page-1" rel="prev">
		1
	</Ui.PaginationLink>
);
export const last = (
	<Ui.PaginationLink href="#page-3" rel="next">
		3
	</Ui.PaginationLink>
);
export const flow = { "aria-label": "Checkout", start: 1 };
export const cart = <Ui.Step>Cart</Ui.Step>;
export const pay = <Ui.Step>Payment</Ui.Step>;
