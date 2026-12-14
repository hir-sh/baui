import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";

import SkipLink from "./SkipLink";

test("the bypass link accepts a local name and a custom destination", () => {
	render(
		<SkipLink className="first" href="#inhalt" lang="de">
			Zum Inhalt
		</SkipLink>,
	);
	const link = screen.getByRole("link", { name: "Zum Inhalt" });
	expect(link).toHaveClass("baui-skip-link", "first");
	expect(link).toHaveAttribute("href", "#inhalt");
	expect(link).toHaveAttribute("lang", "de");
});
