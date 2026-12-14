import { render, screen, within } from "@testing-library/react";
import { expect, test } from "vitest";

import Pagination from "./Pagination";

test("a result set can name the pager by its heading", () => {
	render(
		<>
			<h2 id="results">Invoices</h2>
			<Pagination aria-labelledby="results" className="pages" dir="rtl">
				<a href="?p=2">2</a>
			</Pagination>
		</>,
	);
	const pages = screen.getByRole("navigation", { name: "Invoices" });
	expect(pages).toHaveClass("baui-pagination", "pages");
	expect(pages).toHaveAttribute("dir", "rtl");
	expect(within(pages).getByRole("link")).toHaveAccessibleName("2");
});
