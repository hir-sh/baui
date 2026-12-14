import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { expect, it } from "vitest";

import Cluster from "./Cluster";

it("applies spacing and alignment to the container around the actions", () => {
	const cluster = createRef<HTMLDivElement>();
	render(
		<Cluster ref={cluster} className="actions" gap="xs" justify="between">
			<button type="reset">Reset</button>
			<button type="submit">Save</button>
		</Cluster>,
	);
	expect(cluster.current).toContainElement(screen.getByRole("button", { name: "Save" }));
	expect(cluster.current).toHaveClass("baui-cluster", "actions");
	expect(cluster.current).toHaveAttribute("data-gap", "xs");
	expect(cluster.current).toHaveAttribute("data-justify", "between");
});
