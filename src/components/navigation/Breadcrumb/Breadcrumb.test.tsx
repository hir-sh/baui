import { render, screen, within } from "@testing-library/react";
import { expect, test } from "vitest";

import BreadcrumbItem from "@/components/navigation/BreadcrumbItem";

import Breadcrumb from "./Breadcrumb";

test("a labeled trail groups ancestors in an ordered list", () => {
	render(
		<Breadcrumb aria-label="Path" className="trail">
			<BreadcrumbItem>Library</BreadcrumbItem>
			<BreadcrumbItem>Books</BreadcrumbItem>
		</Breadcrumb>,
	);
	const path = screen.getByRole("navigation", { name: "Path" });
	expect(path).toHaveClass("baui-breadcrumb", "trail");
	const list = within(path).getByRole("list");
	expect(list).toBeInstanceOf(HTMLOListElement);
	expect(
		within(list)
			.getAllByRole("listitem")
			.map((item) => item.textContent),
	).toEqual(["Library", "Books"]);
});
