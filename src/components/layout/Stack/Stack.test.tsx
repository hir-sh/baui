import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { expect, it } from "vitest";

import Stack from "./Stack";

it("lets a nested group set a smaller gap than the surrounding stack", () => {
	const stack = createRef<HTMLDivElement>();
	render(
		<Stack ref={stack} className="stock" gap="sm">
			<h3>Stock</h3>
			<Stack gap="none">Remaining</Stack>
		</Stack>,
	);
	expect(stack.current).toHaveClass("baui-stack", "stock");
	expect(stack.current).toHaveAttribute("data-gap", "sm");
	expect(screen.getByText("Remaining")).toHaveAttribute("data-gap", "none");
});
