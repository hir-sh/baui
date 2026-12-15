import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { expect, it } from "vitest";

import TimelineItem from "@/components/data/TimelineItem";

import Timeline from "./Timeline";

it("lists events in order and keeps native list props", () => {
	const ref = createRef<HTMLOListElement>();
	render(
		<Timeline ref={ref} aria-label="Order history" className="history" reversed>
			<TimelineItem dateTime="2026-12-13" time="Dec 13">
				Shipped
			</TimelineItem>
			<TimelineItem dateTime="2026-12-12" time="Dec 12">
				Paid
			</TimelineItem>
		</Timeline>,
	);
	const list = screen.getByRole("list", { name: "Order history" });
	expect(list).toBe(ref.current);
	expect(list).toHaveClass("baui-timeline", "history");
	expect(list).toHaveAttribute("reversed");
	expect(screen.getAllByRole("listitem").map((item) => item.textContent)).toEqual(["ShippedDec 13", "PaidDec 12"]);
});
