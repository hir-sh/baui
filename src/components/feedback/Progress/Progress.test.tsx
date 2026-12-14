import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";

import Progress from "./Progress";

it("distinguishes unknown progress from zero and reports a native fraction", () => {
	const { rerender } = render(<Progress aria-label="Export" className="downloads" />);
	const meter = screen.getByRole<HTMLProgressElement>("progressbar", { name: "Export" });
	expect(meter).toHaveClass("baui-progress", "downloads");
	expect(meter.position).toBe(-1);
	rerender(<Progress aria-label="Export" max={4} value={0} />);
	expect(meter.position).toBe(0);
	rerender(<Progress aria-label="Export" max={4} value={3} />);
	expect(meter.position).toBe(0.75);
});
