import { fireEvent, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { expect, it, vi } from "vitest";

import Button from "@/components/actions/Button";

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

it("passes rowProps to the link and keeps other props on the item", () => {
	const link = createRef<HTMLAnchorElement>();
	render(
		<ul>
			<ListItem
				href="/report.pdf"
				id="report"
				rowProps={{
					"aria-current": "true",
					className: "file",
					download: "report",
					ref: link,
					target: "_blank",
				}}
				title="Report"
				selected
			/>
		</ul>,
	);
	expect(screen.getByRole("link", { name: "Report" })).toBe(link.current);
	expect(link.current).toHaveClass("baui-list-row", "file");
	expect(link.current).toHaveAttribute("download", "report");
	expect(link.current).toHaveAttribute("target", "_blank");
	expect(link.current).toHaveAttribute("aria-current", "true");
	expect(link.current).not.toHaveAttribute("type");
	expect(screen.getByRole("listitem")).toHaveAttribute("id", "report");
});

it.each([true, false, undefined])("marks a row that keeps its trailing part beside the text: %s", (keepTrailing) => {
	render(
		<ul>
			<ListItem {...(keepTrailing !== undefined && { keepTrailing })} title="Face ID" trailing="On" />
		</ul>,
	);
	expect(screen.getByRole("listitem").hasAttribute("data-keep-trailing")).toBe(keepTrailing === true);
});

it("becomes a button for rowProps alone", () => {
	render(
		<ul>
			<ListItem rowProps={{ command: "show-modal", commandfor: "rename" }} title="Rename" selected />
		</ul>,
	);
	const button = screen.getByRole("button", { name: "Rename" });
	expect(button).toHaveAttribute("type", "button");
	expect(button).toHaveAttribute("command", "show-modal");
	expect(button).toHaveAttribute("commandfor", "rename");
	expect(screen.getByRole("listitem")).not.toHaveAttribute("aria-current");
});

it("keeps actions beside the link, out of its name and its press", () => {
	const [open, archive] = [vi.fn(), vi.fn()];
	const { rerender } = render(
		<ul>
			<ListItem
				actions={<Button onClick={archive}>Archive</Button>}
				href="#digest"
				title="Weekly digest"
				trailing="Mon"
				onClick={open}
			/>
		</ul>,
	);
	const link = screen.getByRole("link", { name: "Weekly digest Mon" });
	const action = screen.getByRole("button", { name: "Archive" });
	expect(link).not.toContainElement(action);
	expect(link.nextElementSibling).toHaveClass("baui-list-actions");
	fireEvent.click(action);
	expect(archive).toHaveBeenCalledOnce();
	expect(open).not.toHaveBeenCalled();
	rerender(
		<ul>
			<ListItem actions={false} title="Weekly digest" />
		</ul>,
	);
	expect(screen.getByRole("listitem").childElementCount).toBe(1);
});
