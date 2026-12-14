import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { expect, it } from "vitest";

import FilterBar from "./FilterBar";

it("keeps disabled filters out of submitted form data", () => {
	const filters = createRef<HTMLFieldSetElement>();
	render(
		<form aria-label="Search">
			<FilterBar ref={filters} className="recent" disabled>
				<legend>By status</legend>
				<label>
					Pending
					<input name="pending" type="checkbox" defaultChecked />
				</label>
			</FilterBar>
		</form>,
	);
	expect(screen.getByRole("group", { name: "By status" })).toBe(filters.current);
	expect(filters.current).toHaveClass("baui-filters", "recent");
	expect(screen.getByRole("checkbox")).toBeDisabled();
	expect(new FormData(screen.getByRole<HTMLFormElement>("form")).has("pending")).toBe(false);
});
