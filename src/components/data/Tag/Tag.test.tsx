import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, type MouseEvent } from "react";
import { expect, it, vi } from "vitest";

import Tag from "./Tag";

it("shows a remove button only when it is named", async () => {
	const user = userEvent.setup();
	const onRemove = vi.fn();
	const ref = createRef<HTMLSpanElement>();
	const { rerender } = render(
		<Tag ref={ref} className="filter" removeLabel="Remove Paid" tone="success" onRemove={onRemove}>
			Paid
		</Tag>,
	);
	expect(ref.current).toHaveClass("baui-badge", "baui-tag", "filter");
	expect(ref.current).toHaveAttribute("data-tone", "success");
	expect(ref.current).toHaveTextContent("Paid");
	const remove = screen.getByRole("button", { name: "Remove Paid" });
	expect(remove).toHaveAttribute("type", "button");
	expect(remove).toHaveClass("baui-tag-remove");
	expect(remove.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
	expect(remove.querySelector("path")).toHaveAttribute("d", "m6 6 12 12M18 6 6 18");
	await user.click(remove);
	expect(onRemove).toHaveBeenCalledOnce();
	remove.focus();
	await user.keyboard("{Enter}");
	expect(onRemove).toHaveBeenCalledTimes(2);
	rerender(<Tag onRemove={onRemove}>Paid</Tag>);
	expect(screen.queryByRole("button")).not.toBeInTheDocument();
});

it("removes through a link that a router can also handle", async () => {
	const user = userEvent.setup();
	const onRemove = vi.fn((event: MouseEvent) => {
		event.preventDefault();
	});
	render(
		<Tag id="paid" removeHref="/orders?status=all" removeLabel="Remove Paid" title="Status" onRemove={onRemove}>
			Paid
		</Tag>,
	);
	expect(screen.getByTitle("Status")).toHaveAttribute("id", "paid");
	const remove = screen.getByRole("link", { name: "Remove Paid" });
	expect(remove).toHaveAttribute("href", "/orders?status=all");
	expect(remove).toHaveClass("baui-tag-remove");
	expect(screen.queryByRole("button")).not.toBeInTheDocument();
	await user.click(remove);
	expect(onRemove).toHaveBeenCalledOnce();
});
