import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { expect, it } from "vitest";

import Prose from "./Prose";

it("wraps plain HTML and keeps native props", () => {
	const ref = createRef<HTMLDivElement>();
	render(
		<Prose ref={ref} className="help" lang="de">
			<h2>Rückgabe</h2>
		</Prose>,
	);
	expect(ref.current).toHaveClass("baui-prose", "help");
	expect(ref.current).toHaveAttribute("lang", "de");
	expect(ref.current).toContainElement(screen.getByRole("heading", { level: 2, name: "Rückgabe" }));
});
