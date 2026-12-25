import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { expect, it } from "vitest";

import Code from "./Code";

it("is native code that reads from left to right and stays untranslated", () => {
	const ref = createRef<HTMLElement>();
	const { rerender } = render(
		<Code ref={ref} className="key" title="Discount">
			WINTER20
		</Code>,
	);
	expect(ref.current?.tagName).toBe("CODE");
	expect(ref.current).toHaveTextContent("WINTER20");
	expect(ref.current).toHaveClass("baui-code", "key");
	expect(ref.current).toHaveAttribute("title", "Discount");
	expect(ref.current).toHaveAttribute("dir", "ltr");
	expect(ref.current).toHaveAttribute("translate", "no");
	rerender(<Code dir="rtl">مرحبا</Code>);
	expect(screen.getByText("مرحبا")).toHaveAttribute("dir", "rtl");
});
