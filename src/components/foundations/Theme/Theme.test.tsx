import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { expect, it } from "vitest";

import Theme from "./Theme";

it("sets language, direction and mode on the region containing the translated text", () => {
	const ref = createRef<HTMLDivElement>();
	render(
		<Theme ref={ref} className="orders" dir="rtl" lang="ar" mode="dark">
			<p>قيد الشحن</p>
		</Theme>,
	);
	const theme = ref.current;
	expect(theme).toContainElement(screen.getByText("قيد الشحن"));
	expect(theme).toHaveClass("baui", "orders");
	expect(theme).toHaveAttribute("dir", "rtl");
	expect(theme).toHaveAttribute("lang", "ar");
	expect(theme).toHaveAttribute("data-theme", "dark");
});
