import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { expect, it } from "vitest";

import Kbd from "./Kbd";

it("nests one native kbd per key of a combination", () => {
	const ref = createRef<HTMLElement>();
	render(
		<Kbd ref={ref} className="hint" title="Search">
			<Kbd>Ctrl</Kbd> + <Kbd>K</Kbd>
		</Kbd>,
	);
	expect(ref.current?.tagName).toBe("KBD");
	expect(ref.current).toHaveClass("baui-kbd", "hint");
	expect(ref.current).toHaveAttribute("title", "Search");
	expect(ref.current).toHaveTextContent("Ctrl + K");
	expect(screen.getByText("K")).toHaveClass("baui-kbd");
});
