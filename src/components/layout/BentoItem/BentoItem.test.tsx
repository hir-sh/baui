import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { expect, it } from "vitest";

import BentoItem from "./BentoItem";

const sizes = (text: string) => {
	const { columns, medium, mediumRows, narrow, rows } = screen.getByText(text).dataset;
	return { columns, medium, mediumRows, narrow, rows };
};

it("takes half of a wide and a medium Bento and a full row of a narrow one by default", () => {
	const item = createRef<HTMLDivElement>();
	render(
		<BentoItem ref={item} className="sales">
			Sales
		</BentoItem>,
	);
	expect(item.current).toHaveClass("baui-bento-item", "sales");
	expect(sizes("Sales")).toEqual({ columns: "6", medium: "half", mediumRows: "1", narrow: "full", rows: "1" });
});

it("derives the medium size from the wide one until it is set", () => {
	render(
		<>
			<BentoItem columns={7} rows={2}>
				Wide
			</BentoItem>
			<BentoItem columns={3} medium="full" mediumRows={1} narrow="half" rows={2}>
				Small
			</BentoItem>
		</>,
	);
	expect(sizes("Wide")).toEqual({ columns: "7", medium: "full", mediumRows: "2", narrow: "full", rows: "2" });
	expect(sizes("Small")).toEqual({ columns: "3", medium: "full", mediumRows: "1", narrow: "half", rows: "2" });
});
