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
