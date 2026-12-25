import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { expect, test } from "vitest";

import Navbar from "./Navbar";

test("the named landmark defaults to automatic positioning and accepts a local theme", () => {
	const ref = createRef<HTMLElement>();
	const { rerender } = render(<Navbar ref={ref} aria-label="Store" className="header" data-theme="dark" />);
	const nav = screen.getByRole("navigation", { name: "Store" });
	expect(ref.current).toBe(nav);
	expect(nav).toHaveClass("baui-navbar", "header");
	expect(nav).toHaveAttribute("data-position", "auto");
	expect(nav).toHaveAttribute("data-theme", "dark");
	rerender(<Navbar aria-label="Store" position="bottom" />);
	expect(nav).toHaveAttribute("data-position", "bottom");
});

test("brand leads and the footer closes the landmark", () => {
	render(
		<Navbar
			aria-label="Agents"
			brand={<b>Studio</b>}
			footer={<p>Jobs ran</p>}
			position="auto-sidebar"
			variant="floating"
		>
			<a href="/">Home</a>
		</Navbar>,
	);
	const nav = screen.getByRole("navigation", { name: "Agents" });
	expect(nav).toHaveAttribute("data-position", "auto-sidebar");
	expect(nav).toHaveAttribute("data-variant", "floating");
	expect(nav.firstElementChild).toHaveClass("baui-navbar-brand");
	expect(nav.firstElementChild).toHaveTextContent("Studio");
	expect(nav.lastElementChild).toHaveClass("baui-navbar-footer");
	expect(nav.lastElementChild).toHaveTextContent("Jobs ran");
});

test("empty brand and footer slots add no wrappers", () => {
	render(
		<Navbar aria-label="Agents" brand="" footer={false}>
			<a href="/">Home</a>
		</Navbar>,
	);
	const nav = screen.getByRole("navigation", { name: "Agents" });
	expect(nav.children).toHaveLength(1);
	expect(nav.firstElementChild).toHaveClass("baui-navbar-links");
	expect(nav.firstElementChild).toContainElement(screen.getByRole("link", { name: "Home" }));
});

test("more ends the links with a button for a popover", () => {
	const { rerender } = render(
		<Navbar aria-label="Every day" more={{ label: "More", target: "pages-panel" }}>
			<a href="/">Home</a>
		</Navbar>,
	);
	const more = screen.getByRole("button", { name: "More" });
	expect(more).toHaveAttribute("popovertarget", "pages-panel");
	expect(more).toHaveAttribute("type", "button");
	expect(screen.getByRole("link", { name: "Home" }).nextElementSibling).toContainElement(more);
	rerender(<Navbar aria-label="Every day" />);
	expect(more).not.toBeInTheDocument();
});
