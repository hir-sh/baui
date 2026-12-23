import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { expect, it } from "vitest";

import ProgressCircle from "./ProgressCircle";

const done = (ring: HTMLElement) => ring.style.getPropertyValue("--baui-progress-done");

it("is a named progress bar that passes its share to the ring", () => {
	const ref = createRef<HTMLProgressElement>();
	render(
		<ProgressCircle
			ref={ref}
			aria-label="Profile complete"
			className="card"
			style={{ color: "red" }}
			value={0.72}
		/>,
	);
	const ring = screen.getByRole("progressbar", { name: "Profile complete" });
	expect(ring).toBe(ref.current);
	expect(ring).toHaveClass("baui-progress-circle", "card");
	expect(ring).toHaveAttribute("value", "0.72");
	expect(ring).toHaveAttribute("max", "1");
	expect(done(ring)).toBe("72%");
	expect(ring.style.color).toBe("red");
});

it("counts against max and keeps the ring between empty and full", () => {
	const { rerender } = render(<ProgressCircle aria-label="Tasks done" max={8} value={2} />);
	const ring = screen.getByRole("progressbar");
	expect(done(ring)).toBe("25%");
	rerender(<ProgressCircle aria-label="Tasks done" max={8} value={-1} />);
	expect(done(ring)).toBe("0%");
	rerender(<ProgressCircle aria-label="Tasks done" max={8} value={9} />);
	expect(done(ring)).toBe("100%");
	rerender(<ProgressCircle aria-label="Tasks done" max={8} value={0} />);
	expect(done(ring)).toBe("0%");
	// As in the native bar, a max of zero or less counts as 1.
	rerender(<ProgressCircle aria-label="Tasks done" max={0} value={0.5} />);
	expect(done(ring)).toBe("50%");
	rerender(<ProgressCircle aria-label="Tasks done" max={0} value={1} />);
	expect(done(ring)).toBe("100%");
	rerender(<ProgressCircle aria-label="Tasks done" max={-2} value={0.5} />);
	expect(done(ring)).toBe("50%");
	rerender(<ProgressCircle aria-label="Tasks done" max={8} value={Number.NaN} />);
	expect(done(ring)).toBe("0%");
});

it("passes a tone to the ring only when the caller sets one", () => {
	const { rerender } = render(<ProgressCircle aria-label="Profile" value={0.4} />);
	const ring = screen.getByRole("progressbar", { name: "Profile" });
	expect(ring).not.toHaveAttribute("data-tone");
	rerender(<ProgressCircle aria-label="Profile" tone="mint" value={0.4} />);
	expect(ring).toHaveAttribute("data-tone", "mint");
});
