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
