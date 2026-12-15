import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";

import Badge from "./Badge";

it("keeps a written status when the tone is cleared", () => {
	const { rerender } = render(
		<Badge className="order" lang="ar" tone="success">
			تم
		</Badge>,
	);
	const status = screen.getByText("تم");
	expect(status).toHaveAttribute("lang", "ar");
	expect(status).toHaveClass("baui-badge", "order");
	expect(status).toHaveAttribute("data-tone", "success");
	rerender(<Badge>Archived</Badge>);
	expect(screen.getByText("Archived")).not.toHaveAttribute("data-tone");
});

it("leads a category with a hidden icon and shows counts compactly", () => {
	const { rerender } = render(
		<Badge icon={<svg data-testid="clock" />} tone="amber">
			Waiting for approval
		</Badge>,
	);
	const waiting = screen.getByText("Waiting for approval");
	expect(waiting).toHaveAttribute("data-tone", "amber");
	expect(waiting.firstElementChild).toHaveAttribute("aria-hidden", "true");
	expect(waiting.firstElementChild).toContainElement(screen.getByTestId("clock"));
	expect(waiting).toHaveAccessibleName("");
	rerender(<Badge variant="count">4</Badge>);
	const count = screen.getByText("4");
	expect(count).toHaveAttribute("data-variant", "count");
	expect(count.children).toHaveLength(0);
});
