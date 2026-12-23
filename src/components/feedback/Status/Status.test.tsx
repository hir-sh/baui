import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";

import Status from "./Status";

it("links a result to its input and updates it in place", () => {
	const { rerender } = render(<Status className="count" htmlFor="quantity" />);
	const result = screen.getByRole("status");
	expect(result).toHaveAttribute("for", "quantity");
	expect(result).toHaveClass("baui-notice", "count");
	expect(result).toHaveAttribute("data-tone", "info");
	rerender(<Status tone="success">3 orders shipped</Status>);
	expect(result).toHaveAttribute("data-tone", "success");
	expect(result).toHaveTextContent("3 orders shipped");
	// A problem next to its field can wait for a pause as well.
	rerender(<Status tone="error">Enter at least one piece</Status>);
	expect(screen.getByRole("status")).toHaveAttribute("data-tone", "error");
	expect(screen.queryByRole("alert")).not.toBeInTheDocument();
});
