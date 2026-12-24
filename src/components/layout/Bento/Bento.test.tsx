import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { expect, it } from "vitest";

import Bento from "./Bento";

it("keeps its tiles in order and passes native props and its ref on", () => {
	const bento = createRef<HTMLDivElement>();
	render(
		<Bento ref={bento} className="home" id="today">
			<p>Orders</p>
			<p>Sales</p>
		</Bento>,
	);
	expect(screen.getByText("Orders").parentElement).toBe(bento.current);
	expect(bento.current).toHaveAttribute("id", "today");
	expect(bento.current).toHaveClass("baui-bento", "home");
	expect(bento.current).toHaveTextContent("OrdersSales");
});
