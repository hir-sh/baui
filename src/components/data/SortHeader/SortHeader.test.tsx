import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { expect, it, vi } from "vitest";

import SortHeader from "./SortHeader";

it("keeps sort state on the column and focus on the action while results change", async () => {
	const header = createRef<HTMLTableCellElement>();
	const button = createRef<HTMLButtonElement>();
	const onClick = vi.fn();
	const table = (sorted: boolean) => (
		<table>
			<thead>
				<tr>
					<SortHeader
						ref={header}
						buttonProps={{ onClick, ref: button }}
						className="customer"
						{...(sorted ? { direction: "descending" as const } : {})}
					>
						Kunde
					</SortHeader>
				</tr>
			</thead>
		</table>
	);
	const { rerender } = render(table(false));
	const column = screen.getByRole("columnheader");
	expect(column).toBe(header.current);
	expect(column).toHaveClass("baui-sort-header", "customer");
	expect(column).toHaveAttribute("scope", "col");
	expect(column).not.toHaveAttribute("aria-sort");
	expect(screen.getByRole("button", { name: "Kunde" })).toBe(button.current);
	await userEvent.tab();
	await userEvent.keyboard("{Enter}");
	expect(onClick).toHaveBeenCalledOnce();
	rerender(table(true));
	expect(column).toHaveAttribute("aria-sort", "descending");
	expect(button.current).toHaveFocus();
});
