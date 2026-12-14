import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { expect, it } from "vitest";

import Choice from "./Choice";

it("applies direction and language to the whole label and keeps the ref on its input", () => {
	const ref = createRef<HTMLInputElement>();
	render(<Choice ref={ref} className="setting" dir="rtl" label="تنبيهات" lang="ar" type="checkbox" />);
	const alerts = screen.getByRole("checkbox", { name: "تنبيهات" });
	expect(alerts).toBe(ref.current);
	expect(alerts).toHaveClass("setting");
	const label = ref.current?.labels?.[0];
	expect(label).toHaveClass("aui-choice");
	expect(label).toHaveAttribute("dir", "rtl");
	expect(label).toHaveAttribute("lang", "ar");
	expect(screen.getByText("تنبيهات")).toBeInstanceOf(HTMLSpanElement);
});
