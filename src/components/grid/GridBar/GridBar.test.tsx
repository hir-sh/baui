import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import type { ComponentProps } from "react";
import { expect, it, vi } from "vitest";

import GridBar from "./GridBar";

const setup = (props: Partial<ComponentProps<typeof GridBar>> = {}) => {
	const lostRef = { current: false };
	const onClear = vi.fn();
	const page = (shown: boolean) => (
		<>
			<button type="button">Elsewhere</button>
			{shown && (
				<GridBar
					labels={{
						all: (total) => `Pick all ${String(total)}`,
						clear: "Clear",
						count: () => "",
						page: "",
						row: () => "",
					}}
					lostRef={lostRef}
					text="5 picked"
					total={25}
					onClear={onClear}
					onPickAll={undefined}
					{...props}
				>
					<button type="button">Pack</button>
				</GridBar>
			)}
		</>
	);
	const { rerender } = render(page(true));
	return {
		button: (name: string) => screen.getByRole("button", { name }),
		leave: () => {
			rerender(page(false));
		},
		lostRef,
		onClear,
		user: userEvent.setup(),
	};
};

it("names the group by the number of picked rows and holds the actions", async () => {
	const { button, onClear, user } = setup();
	expect(screen.getByRole("group", { name: "5 picked" })).toContainElement(button("Pack"));
	expect(screen.getByRole("group")).toHaveClass("baui-grid-bar");
	expect(screen.getByText("5 picked"), "The group says it already").toHaveAttribute("aria-hidden", "true");
	expect(screen.queryByRole("button", { name: "Pick all 25" })).not.toBeInTheDocument();
	await user.click(button("Clear"));
	expect(onClear).toHaveBeenCalledOnce();
});

it("hands the focus on before the button for all rows leaves", async () => {
	const onPickAll = vi.fn();
	const { button, user } = setup({ onPickAll });
	await user.click(button("Pick all 25"));
	expect(onPickAll).toHaveBeenCalledOnce();
	expect(button("Clear")).toHaveFocus();
});

it("says whether it left with the focus", async () => {
	const { button, leave, lostRef, user } = setup();
	await user.click(button("Pack"));
	expect(lostRef.current).toBe(false);
	leave();
	expect(lostRef.current).toBe(true);
	const other = setup();
	screen.getAllByRole("button", { name: "Elsewhere" }).at(-1)?.focus();
	other.leave();
	expect(other.lostRef.current).toBe(false);
});
