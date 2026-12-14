import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { expect, it } from "vitest";

import Divider from "./Divider";

it("forwards the ref and accessible name to a native separator", () => {
	const line = createRef<HTMLHRElement>();
	render(<Divider ref={line} aria-label="Archived orders" className="line" />);
	expect(line.current).toBe(screen.getByRole("separator", { name: "Archived orders" }));
	expect(line.current).toBeInstanceOf(HTMLHRElement);
	expect(line.current).toHaveClass("baui-divider", "line");
});
