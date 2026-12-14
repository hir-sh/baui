import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { expect, it } from "vitest";

import Disclosure from "./Disclosure";

it("only closes the open item in the same group", async () => {
	const user = userEvent.setup();
	const ref = createRef<HTMLDetailsElement>();
	render(
		<>
			<Disclosure ref={ref} className="current" name="period" summary="Today" open>
				No orders
			</Disclosure>
			<Disclosure name="period" summary="Yesterday" summaryProps={{ lang: "en" }}>
				Five orders
			</Disclosure>
			<Disclosure summary="Filters" open>
				Paid
			</Disclosure>
		</>,
	);
	expect(ref.current).toHaveClass("baui-disclosure", "current");
	const toggle = screen.getByText("Yesterday");
	expect(toggle).toHaveAttribute("lang", "en");
	expect(screen.getByText("Five orders")).not.toBeVisible();
	await user.click(toggle);
	expect(screen.getByText("Five orders")).toBeVisible();
	expect(screen.getByText("No orders")).not.toBeVisible();
	expect(screen.getByText("Paid")).toBeVisible();
});
