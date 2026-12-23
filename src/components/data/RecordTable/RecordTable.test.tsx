import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { expect, it } from "vitest";

import DataTable from "@/components/data/DataTable";

it("marks a table whose records keep the header's controls", () => {
	const ref = createRef<HTMLTableElement>();
	const { rerender } = render(<DataTable ref={ref} aria-label="Orders" className="ledger" compact="controls" />);
	const table = screen.getByRole("table", { name: "Orders" });
	expect(table).toBe(ref.current);
	expect(table).toHaveClass("baui-table", "ledger");
	expect(table).toHaveAttribute("data-compact", "controls");
	rerender(<DataTable aria-label="Orders" />);
	expect(table).not.toHaveAttribute("data-compact");
});
