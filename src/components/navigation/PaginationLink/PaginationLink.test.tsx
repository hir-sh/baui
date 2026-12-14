import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";

import PaginationLink from "./PaginationLink";

test("page links expose current and next with real URLs", () => {
	render(
		<>
			<PaginationLink aria-label="Page 1" href="?page=1" active>
				1
			</PaginationLink>
			<PaginationLink href="?page=2" rel="next">
				Next
			</PaginationLink>
		</>,
	);
	expect(screen.getByRole("link", { current: "page" })).toHaveAccessibleName("Page 1");
	const next = screen.getByRole("link", { name: "Next" });
	expect(next).not.toHaveAttribute("aria-current");
	expect(next).toHaveAttribute("rel", "next");
	expect(next).toHaveAttribute("href", "?page=2");
});
