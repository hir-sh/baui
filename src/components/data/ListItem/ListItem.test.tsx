import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import ListItem from "./ListItem";

it("names a link row by all its text, title first", () => {
	render(
		<ul>
			<ListItem
				attention="red"
				className="post"
				description="Spring opening hours"
				href="/posts/12"
				media={<span data-testid="media" />}
				meta="Tue · 09:00"
				title="Opening post"
				trailing="Stopped"
				chevron
				selected
			>
				<em>Reel</em>
			</ListItem>
		</ul>,
	);
	const link = screen.getByRole("link", { name: "Opening post Reel Spring opening hours Tue · 09:00 Stopped" });
	expect(link).not.toHaveAttribute("aria-labelledby");
	expect(link).toHaveAttribute("href", "/posts/12");
	expect(link).toHaveAttribute("aria-current", "page");
	expect(link).toHaveClass("baui-list-row");
	expect(link.querySelector(".baui-list-chevron")).toHaveAttribute("aria-hidden", "true");
	expect(screen.getByTestId("media").parentElement).toHaveClass("baui-list-media");
	expect(screen.getByText("Opening post")).toHaveClass("baui-list-title");
	expect(screen.getByText("Spring opening hours")).toHaveClass("baui-list-description");
	expect(screen.getByText("Tue · 09:00")).toHaveClass("baui-list-meta");
	expect(screen.getByText("Stopped")).toHaveClass("baui-list-trailing");
	const item = screen.getByRole("listitem");
	expect(item).toHaveClass("baui-list-item", "post");
	expect(item).toHaveAttribute("data-tone", "red");
	expect(item).toHaveAttribute("data-selected", "");
	expect(item).not.toHaveAttribute("aria-current");
});

it("turns a disabled link into plain text", () => {
	render(
		<ul>
			<ListItem href="/posts/12" title="Archived post" disabled />
		</ul>,
	);
	expect(screen.queryByRole("link")).toBeNull();
	expect(screen.getByText("Archived post").closest(".baui-list-row")?.tagName).toBe("DIV");
	expect(screen.getByRole("listitem")).toHaveAttribute("data-disabled", "");
});

it("runs a button row and stops when disabled", () => {
	const open = vi.fn();
	const { rerender } = render(
		<ul>
			<ListItem description="2 replies" title="Weekly digest" selected onClick={open} />
		</ul>,
	);
	const button = screen.getByRole("button", { name: "Weekly digest 2 replies" });
	expect(button).toHaveAttribute("aria-current", "true");
	expect(screen.getByRole("listitem")).not.toHaveAttribute("aria-current");
	expect(button).toHaveAttribute("type", "button");
	fireEvent.click(button);
	expect(open).toHaveBeenCalledOnce();
	rerender(
		<ul>
			<ListItem title="Weekly digest" disabled onClick={open} />
		</ul>,
	);
	expect(screen.getByRole("button", { name: "Weekly digest" })).toBeDisabled();
	expect(screen.getByRole("button")).not.toHaveAttribute("aria-current");
});

it("keeps a static row free of roles and marks it current on the item", () => {
	const { container } = render(
		<ul>
			<ListItem selected>
				<label>
					Morning summary <input type="checkbox" />
				</label>
			</ListItem>
		</ul>,
	);
	expect(screen.getByRole("listitem")).toHaveAttribute("aria-current", "true");
	expect(screen.getByRole("checkbox", { name: "Morning summary" })).toBeVisible();
	expect(container.querySelector(".baui-list-row")?.tagName).toBe("DIV");
	expect(container.querySelector(".baui-list-title, .baui-list-trailing, .baui-list-media")).toBeNull();
	expect(screen.getByRole("listitem")).not.toHaveAttribute("data-tone");
	expect(screen.getByRole("listitem")).not.toHaveAttribute("data-disabled");
});

it("leaves an unselected link without a current state and passes its clicks on", () => {
	const open = vi.fn();
	render(
		<ul>
			<ListItem href="/posts/3" title="Lunch story" onClick={open} />
		</ul>,
	);
	const link = screen.getByRole("link", { name: "Lunch story" });
	expect(link).not.toHaveAttribute("aria-current");
	expect(link.querySelector(".baui-list-chevron")).toBeNull();
	fireEvent.click(link);
	expect(open).toHaveBeenCalledOnce();
});
