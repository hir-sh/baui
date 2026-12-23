import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";

import DataTable from "@/components/data/DataTable";

it("marks the parts that stay in view on the scroll area, not the table", () => {
	const area = { "aria-label": "Rows", role: "region", className: "short" };
	const { rerender } = render(<DataTable aria-label="Stock" scrollProps={area} stickyColumn="both" stickyHeader />);
	const region = screen.getByRole("region", { name: "Rows" });
	expect(region).toHaveAttribute("data-sticky-column", "both");
	expect(region).toHaveAttribute("data-sticky-header", "");
	expect(region).toHaveClass("baui-table-scroll", "short");
	expect(region).toHaveAttribute("tabindex", "0");
	expect(screen.getByRole("table")).not.toHaveAttribute("stickyheader");
	rerender(<DataTable aria-label="Stock" scrollProps={area} />);
	expect(region).not.toHaveAttribute("data-sticky-column");
	expect(region).not.toHaveAttribute("data-sticky-header");
});
