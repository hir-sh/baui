import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";

import Text from "./Text";

it("keeps numeric styling local to the inline count", () => {
	render(
		<p>
			<Text>Remaining</Text>{" "}
			<Text className="count" size="md" tone="muted" tabular>
				15
			</Text>
		</p>,
	);
	expect(screen.getByText("Remaining")).not.toHaveAttribute("data-tabular");
	const count = screen.getByText("15");
	expect(count).toBeInstanceOf(HTMLSpanElement);
	expect(count).toHaveClass("baui-text", "count");
	expect(count).toHaveAttribute("data-size", "md");
	expect(count).toHaveAttribute("data-tabular", "true");
	expect(count).toHaveAttribute("data-tone", "muted");
});
