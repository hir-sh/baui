import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import BoardLane from "./BoardLane";

it("shows no text and no field for cards unless it has them", () => {
	render(
		<BoardLane
			addLabels={undefined}
			column={{ id: "todo", items: [], title: "To do" }}
			columns={[]}
			drag={undefined}
			headingLevel={2}
			labels={{ move: String, moveDown: "", moved: String, moveTo: String, moveUp: "" }}
			onAdd={undefined}
			onDrag={vi.fn()}
			onMove={undefined}
			onSelect={undefined}
		/>,
	);
	expect(screen.getByRole("region", { name: "To do 0" }).querySelector("p, button, form, li")).toBeNull();
});
