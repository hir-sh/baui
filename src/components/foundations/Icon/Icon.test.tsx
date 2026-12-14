import { render } from "@testing-library/react";
import { createRef } from "react";
import { expect, it } from "vitest";

import Icon from "./Icon";

it("hides decorative artwork by default and accepts native SVG overrides", () => {
	const ref = createRef<SVGSVGElement>();
	const { rerender } = render(
		<Icon ref={ref} className="close">
			<path d="M4 4L20 20" />
		</Icon>,
	);
	expect(ref.current).toHaveClass("baui-icon", "close");
	expect(ref.current).toHaveAttribute("viewBox", "0 0 24 24");
	expect(ref.current).toHaveAttribute("aria-hidden", "true");
	expect(ref.current?.firstElementChild).toHaveAttribute("d", "M4 4L20 20");
	rerender(<Icon ref={ref} aria-hidden={false} aria-label="Route" viewBox="0 0 16 16" />);
	expect(ref.current).toHaveAccessibleName("Route");
	expect(ref.current).toHaveAttribute("viewBox", "0 0 16 16");
});
