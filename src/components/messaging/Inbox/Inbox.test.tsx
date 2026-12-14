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
	expect(items[0]).toHaveTextContent("Noor Pickup");
	expect(items[1]).toHaveTextContent("End of history");
});
