import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { expect, it } from "vitest";

import Heading from "@/components/foundations/Heading";

import Panel from "./Panel";

it("exposes the full-width section as a region named by its heading", () => {
	const panel = createRef<HTMLElement>();
	render(
		<Panel ref={panel} aria-labelledby="orders" className="orders" fullWidth>
			<Heading id="orders">Orders</Heading>
		</Panel>,
	);
	expect(panel.current).toBe(screen.getByRole("region", { name: "Orders" }));
	expect(panel.current).toHaveClass("baui-panel", "orders");
	expect(panel.current).toHaveAttribute("data-full-width", "true");
});
