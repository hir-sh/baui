import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";

import Panel from "@/components/layout/Panel";

import Dashboard from "./Dashboard";

it("keeps the primary and supporting regions in reading order", () => {
	render(
		<Dashboard className="today">
			<Panel aria-label="Revenue" />
			<Panel aria-label="Products" />
		</Dashboard>,
	);
	const revenue = screen.getByRole("region", { name: "Revenue" });
	expect(revenue.parentElement).toHaveClass("baui-dashboard", "today");
	expect(revenue.nextElementSibling).toBe(screen.getByRole("region", { name: "Products" }));
});
