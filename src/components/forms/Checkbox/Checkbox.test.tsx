import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { expect, it, vi } from "vitest";

import Checkbox from "./Checkbox";

it("submits independent checked values and skips disabled choices", async () => {
	const user = userEvent.setup();
	render(
		<form aria-label="Report">
			<Checkbox label="Revenue" name="include" value="revenue" />
			<Checkbox label="Cost" name="include" value="cost" defaultChecked disabled />
			<Checkbox label="Tax" name="include" value="tax" defaultChecked />
		</form>,
	);
	await user.click(screen.getByText("Revenue"));
	expect(screen.getByRole("checkbox", { name: "Revenue" })).toBeChecked();
	await user.tab();
	expect(screen.getByRole("checkbox", { name: "Tax" })).toHaveFocus();
	const form = screen.getByRole<HTMLFormElement>("form");
	expect(form).toHaveFormValues({ include: ["revenue", "cost", "tax"] });
	expect(new FormData(form).getAll("include")).toEqual(["revenue", "tax"]);
});

it("keeps the mixed state until the caller clears it", async () => {
	const user = userEvent.setup();
	const ref = createRef<HTMLInputElement>();
	const handleChange = vi.fn();
	const { rerender } = render(<Checkbox ref={ref} label="All columns" indeterminate onChange={handleChange} />);
	const all = screen.getByRole("checkbox", { name: "All columns" });
	expect(ref.current).toBe(all);
	expect(all).toBePartiallyChecked();
	await user.click(all);
	expect(handleChange).toHaveBeenCalledOnce();
	expect(all).toBeChecked();
	expect(all).toBePartiallyChecked();
	rerender(<Checkbox ref={ref} checked={false} label="All columns" onChange={handleChange} />);
	expect(all).not.toBePartiallyChecked();
	expect(all).not.toBeChecked();
	await user.click(all);
	expect(all).not.toBePartiallyChecked();
	expect(handleChange).toHaveBeenCalledTimes(2);
	expect(ref.current).toBe(all);
});

it("hands the input to callback refs once and runs their cleanup", () => {
	const plain = vi.fn<(node: HTMLInputElement | null) => void>();
	const cleanup = vi.fn<() => void>();
	const owned = vi.fn<(node: HTMLInputElement | null) => () => void>(() => cleanup);
	const { rerender, unmount } = render(
		<>
			<Checkbox ref={plain} label="Plain" />
			<Checkbox ref={owned} label="Owned" />
		</>,
	);
	rerender(
		<>
			<Checkbox ref={plain} label="Plain" indeterminate />
			<Checkbox ref={owned} label="Owned" />
		</>,
	);
	expect(screen.getByRole("checkbox", { name: "Plain" })).toBePartiallyChecked();
	expect(plain).toHaveBeenCalledExactlyOnceWith(screen.getByRole("checkbox", { name: "Plain" }));
	expect(owned).toHaveBeenCalledExactlyOnceWith(screen.getByRole("checkbox", { name: "Owned" }));
	unmount();
	expect(plain).toHaveBeenLastCalledWith(null);
	expect(plain).toHaveBeenCalledTimes(2);
	expect(owned).toHaveBeenCalledOnce();
	expect(cleanup).toHaveBeenCalledOnce();
});

it("clears an object ref when the checkbox unmounts", () => {
	const ref = createRef<HTMLInputElement>();
	const { unmount } = render(<Checkbox ref={ref} label="Archive" />);
	expect(ref.current).toBeInstanceOf(HTMLInputElement);
	expect(ref.current?.indeterminate).toBe(false);
	unmount();
	expect(ref.current).toBeNull();
});

it("hands the input to a new ref when the caller swaps it", () => {
	const first = createRef<HTMLInputElement>();
	const second = createRef<HTMLInputElement>();
	const { rerender } = render(<Checkbox ref={first} label="Archive" />);
	rerender(<Checkbox ref={second} label="Archive" />);
	expect(second.current).toBe(screen.getByRole("checkbox", { name: "Archive" }));
	expect(first.current).toBeNull();
});
