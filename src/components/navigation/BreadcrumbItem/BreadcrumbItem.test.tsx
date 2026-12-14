import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";

import Breadcrumb from "@/components/navigation/Breadcrumb";

import BreadcrumbItem from "./BreadcrumbItem";

test("the last page needs no self-link", () => {
	render(
		<Breadcrumb aria-label="Location">
			<BreadcrumbItem>
				<a href="/">Start</a>
			</BreadcrumbItem>
			<BreadcrumbItem active>Checkout</BreadcrumbItem>
		</Breadcrumb>,
	);
	expect(screen.getByRole("listitem", { current: "page" })).toHaveTextContent("Checkout");
	expect(screen.getByRole("listitem", { current: false })).not.toHaveAttribute("aria-current");
	expect(screen.getByRole("link")).toHaveAttribute("href", "/");
});
