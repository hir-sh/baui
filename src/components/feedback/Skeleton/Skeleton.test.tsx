import { render } from "@testing-library/react";
import { createRef } from "react";
import { expect, it } from "vitest";

import Skeleton from "./Skeleton";

it("reserves the requested space without announcing decorative content", () => {
	const ref = createRef<HTMLSpanElement>();
	render(<Skeleton ref={ref} className="thumbnail" shape="panel" style={{ blockSize: "5rem" }} />);
	expect(ref.current).toHaveAttribute("data-shape", "panel");
	expect(ref.current).toHaveClass("baui-skeleton", "thumbnail");
	expect(ref.current).toHaveAttribute("aria-hidden", "true");
	expect(ref.current?.style.blockSize).toBe("5rem");
});
