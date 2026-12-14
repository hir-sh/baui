import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { expect, it } from "vitest";

import InboxThread from "./InboxThread";

it("announces the unread status as part of the thread link, then clears it", async () => {
	const ref = createRef<HTMLAnchorElement>();
	const thread = (unreadLabel: string) => (
		<ul>
			<InboxThread
				ref={ref}
				avatar={<span aria-hidden>AS</span>}
				className="order"
				href="/orders/1"
				meta={<time>09:30</time>}
				sender="Anna"
				unreadLabel={unreadLabel}
			>
				Ready for pickup
			</InboxThread>
		</ul>
	);
	const { rerender } = render(thread("Unread"));
	const link = screen.getByRole("link", { name: "Anna 09:30 Ready for pickup Unread" });
	await userEvent.tab();
	expect(link).toHaveFocus();
	expect(link).toBe(ref.current);
	expect(link).toHaveAttribute("href", "/orders/1");
	expect(link).toHaveClass("baui-thread", "order");
	expect(screen.getByText("AS")).toBeVisible();
	const preview = screen.getByText("Ready for pickup");
	expect(preview).toHaveClass("baui-thread-preview");
	expect(preview).toHaveAttribute("dir", "auto");
	expect(preview.parentElement).toHaveClass("baui-thread-content");
	expect(screen.getByText("Anna").parentElement).toHaveClass("baui-thread-heading");
	const status = screen.getByText("Unread");
	expect(status).toHaveClass("baui-sr");
	expect(status.parentElement).toHaveClass("baui-thread-unread");
	rerender(thread(""));
	expect(status).not.toBeInTheDocument();
	expect(link).toHaveAccessibleName("Anna 09:30 Ready for pickup");
});
