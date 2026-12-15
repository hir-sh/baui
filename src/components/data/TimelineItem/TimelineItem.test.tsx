import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { expect, it } from "vitest";

import TimelineItem from "./TimelineItem";

it("puts the event before a machine-readable time", () => {
	const ref = createRef<HTMLLIElement>();
	const { rerender } = render(
		<ul>
			<TimelineItem ref={ref} className="event" dateTime="2026-12-12T09:14" time="Dec 12, 09:14" tone="success">
				<strong>Paid</strong>
			</TimelineItem>
		</ul>,
	);
	const item = screen.getByRole("listitem");
	expect(item).toBe(ref.current);
	expect(item).toHaveClass("baui-timeline-item", "event");
	expect(item).toHaveAttribute("data-tone", "success");
	expect(item.firstElementChild).toHaveTextContent("Paid");
	const time = screen.getByText("Dec 12, 09:14");
	expect(time.tagName).toBe("TIME");
	expect(time).toHaveAttribute("datetime", "2026-12-12T09:14");
	expect(item.lastElementChild).toBe(time);
	rerender(
		<ul>
			<TimelineItem dateTime="2026-12-15" time="Today">
				Paid
			</TimelineItem>
		</ul>,
	);
	expect(item).not.toHaveAttribute("data-tone");
	expect(screen.getByText("Today")).toHaveAttribute("datetime", "2026-12-15");
});
