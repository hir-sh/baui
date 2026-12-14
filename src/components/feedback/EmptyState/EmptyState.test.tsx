import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { expect, it, vi } from "vitest";

import EmptyState from "./EmptyState";

it("keeps the recovery action reachable by keyboard", async () => {
	const user = userEvent.setup();
	const handleReset = vi.fn();
	render(
		<EmptyState className="results">
			<h2 id="missing">No matches</h2>
			<button type="button" onClick={handleReset}>
				Clear filters
			</button>
		</EmptyState>,
	);
	expect(screen.getByRole("heading", { name: "No matches" }).parentElement).toHaveClass("baui-empty", "results");
	await user.tab();
	expect(screen.getByRole("button", { name: "Clear filters" })).toHaveFocus();
	await user.keyboard("{Enter}");
	expect(handleReset).toHaveBeenCalledOnce();
});
