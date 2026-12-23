import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";

import Text from "./Text";

it("keeps styling attributes local to the styled count", () => {
	render(
		<p>
			<Text>Remaining</Text>{" "}
			<Text className="count" lines={1} size="md" tone="warning" weight="strong" tabular>
				15
			</Text>
		</p>,
	);
	const label = screen.getByText("Remaining");
	for (const name of ["data-tabular", "data-lines", "data-weight", "data-tone", "data-size"]) {
		expect(label).not.toHaveAttribute(name);
	}
	const count = screen.getByText("15");
	expect(count).toBeInstanceOf(HTMLSpanElement);
	expect(count).toHaveClass("baui-text", "count");
	expect(count).toHaveAttribute("data-size", "md");
	expect(count).toHaveAttribute("data-tabular", "true");
	expect(count).toHaveAttribute("data-tone", "warning");
	expect(count).toHaveAttribute("data-weight", "strong");
	expect(count).toHaveAttribute("data-lines", "1");
});
