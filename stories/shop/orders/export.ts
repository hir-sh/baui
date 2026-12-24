import { customerOf } from "../data/customers";
import type { Order } from "../data/order";

/** Saves the orders as a file for a spreadsheet. */
export const exportOrders = (rows: readonly Order[]) => {
	const lines = rows.map(
		({ customer, id, total }) => `${String(id)},${customerOf(customer).name[0]},${String(total)}`,
	);
	const file = new Blob([`order,customer,total\n${lines.join("\n")}\n`], { type: "text/csv" });
	const link = document.createElement("a");
	link.href = URL.createObjectURL(file);
	link.download = "orders.csv";
	link.click();
	URL.revokeObjectURL(link.href);
};
