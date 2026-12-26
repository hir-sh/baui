import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";

import Shell from "./Shell";

it("sets the reading direction and language on the page wrapper", () => {
	render(
		<Shell className="store" dir="rtl" lang="ar">
			<h1>المتجر</h1>
		</Shell>,
	);
	const shell = screen.getByRole("heading", { name: "المتجر" }).parentElement;
	expect(shell).toHaveClass("baui-shell", "store");
	expect(shell).toHaveAttribute("dir", "rtl");
	expect(shell).toHaveAttribute("lang", "ar");
});

it("keeps a page to read or to fill in narrow", () => {
	const { rerender } = render(<Shell>Page</Shell>);
	expect(screen.getByText("Page")).not.toHaveAttribute("data-width", "narrow");
	rerender(<Shell width="narrow">Page</Shell>);
	expect(screen.getByText("Page")).toHaveAttribute("data-width", "narrow");
});
