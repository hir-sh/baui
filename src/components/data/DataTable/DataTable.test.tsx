import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { expect, it, vi } from "vitest";

import DataTable from "./DataTable";

it("keeps native row headers and puts the scroll area before the sort button in tab order", async () => {
	const user = userEvent.setup();
	const sort = vi.fn();
	const ref = createRef<HTMLTableElement>();
	render(
		<DataTable ref={ref} className="ledger" dir="rtl">
			<caption>Orders</caption>
			<thead>
				<tr>
					<th aria-sort="ascending" scope="col">
						<button type="button" onClick={sort}>
							ID
						</button>
					</th>
				</tr>
			</thead>
			<tbody>
				<tr>
					<th scope="row">#5</th>
				</tr>
			</tbody>
		</DataTable>,
	);
	const table = screen.getByRole("table", { name: "Orders" });
	expect(table).toBe(ref.current);
	expect(table).toHaveClass("baui-table", "ledger");
	expect(table).not.toHaveAttribute("data-compact");
	expect(screen.getByRole("columnheader")).toHaveAttribute("aria-sort", "ascending");
	expect(screen.getByRole("rowheader")).toHaveTextContent("#5");
	await user.tab();
	expect(document.activeElement).toHaveClass("baui-table-scroll");
	expect(document.activeElement).toHaveAttribute("dir", "rtl");
	await user.tab();
	await user.keyboard("{Enter}");
	expect(sort).toHaveBeenCalledOnce();
});

it("supports compact records and a separately named scroll area", () => {
	render(
		<DataTable
			aria-label="Sales"
			scrollProps={{ "aria-label": "Records", role: "region", className: "viewport", tabIndex: -1 }}
			compact
			hidden
		/>,
	);
	const region = screen.getByRole("region", { hidden: true });
	expect(region).toHaveClass("viewport", "baui-table-scroll");
	expect(region).toHaveAttribute("tabindex", "-1");
	expect(region).not.toBeVisible();
	expect(screen.getByRole("table", { hidden: true })).toHaveAttribute("data-compact", "true");
});
