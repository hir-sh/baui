import { render, screen, within } from "@testing-library/react";
import { createRef } from "react";
import { expect, it } from "vitest";

import InboxThread from "@/components/messaging/InboxThread";

import Inbox from "./Inbox";

it("preserves the list name, ref and reading order across different kinds of entries", () => {
	const ref = createRef<HTMLUListElement>();
	render(
		<Inbox ref={ref} aria-label="Support" className="priority" dir="rtl">
			<InboxThread href="#first" sender="Noor">
				Pickup
			</InboxThread>
			<li>End of history</li>
		</Inbox>,
	);
	const list = screen.getByRole("list", { name: "Support" });
	expect(list).toBe(ref.current);
	expect(list).toHaveClass("baui-inbox", "priority");
	expect(list).toHaveAttribute("dir", "rtl");
	const items = within(list).getAllByRole("listitem");
	expect(items).toHaveLength(2);
	expect(items[0]).toHaveTextContent("Noor Pickup");
	expect(items[1]).toHaveTextContent("End of history");
});

it("adds the empty message after any threads, so styles can show it only when nothing matches", () => {
	const { rerender } = render(<Inbox aria-label="Support" empty="No conversations match" />);
	const empty = screen.getByRole("listitem");
	expect(empty).toHaveClass("baui-inbox-empty");
	expect(empty).toHaveTextContent("No conversations match");
	rerender(
		<Inbox aria-label="Support" empty="No conversations match">
			<InboxThread href="#first" sender="Noor">
				Pickup
			</InboxThread>
		</Inbox>,
	);
	expect(screen.getAllByRole("listitem")[1]).toBe(empty);
	rerender(<Inbox aria-label="Support" empty={false} />);
	expect(screen.queryByRole("listitem")).toBeNull();
});
