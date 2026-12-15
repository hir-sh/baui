import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { expect, it } from "vitest";

import Spinner from "./Spinner";

it("is a named indeterminate progress bar", () => {
	const ref = createRef<HTMLProgressElement>();
	const { rerender } = render(<Spinner ref={ref} aria-label="Loading orders" className="wait" size="large" />);
	const spinner = screen.getByRole("progressbar", { name: "Loading orders" });
	expect(spinner).toBe(ref.current);
	expect(spinner).toHaveClass("baui-spinner", "wait");
	expect(spinner).toHaveAttribute("data-size", "large");
	expect(spinner).not.toHaveAttribute("value");
	rerender(<Spinner aria-label="Saving" />);
	expect(spinner).not.toHaveAttribute("data-size");
});
