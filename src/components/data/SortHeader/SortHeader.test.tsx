import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { type ComponentProps, createRef } from "react";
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

it("offers the next direction and starts where the column asks", async () => {
	const user = userEvent.setup();
	const onSort = vi.fn();
	const table = (props: Partial<ComponentProps<typeof SortHeader>>) => (
		<table>
			<thead>
				<tr>
					<SortHeader onSort={onSort} {...props}>
						Date
					</SortHeader>
				</tr>
			</thead>
		</table>
	);
	const { rerender } = render(table({}));
	const button = screen.getByRole("button", { name: "Date" });
	await user.click(button);
	expect(onSort).toHaveBeenLastCalledWith("ascending");
	rerender(table({ firstDirection: "descending" }));
	await user.click(button);
	expect(onSort).toHaveBeenLastCalledWith("descending");
	rerender(table({ direction: "descending", firstDirection: "descending" }));
	await user.click(button);
	expect(onSort).toHaveBeenLastCalledWith("ascending");
	rerender(table({ direction: "ascending" }));
	await user.click(button);
	expect(onSort).toHaveBeenLastCalledWith("descending");
	expect(onSort).toHaveBeenCalledTimes(4);
});

it("puts more content after the button, outside of its press area", () => {
	render(
		<table>
			<thead>
				<tr>
					<SortHeader end={<i>3 of 9</i>}>Date</SortHeader>
				</tr>
			</thead>
		</table>,
	);
	const button = screen.getByRole("button", { name: "Date" });
	expect(button.nextElementSibling).toHaveTextContent("3 of 9");
	expect(button).not.toHaveTextContent("3 of 9");
});
