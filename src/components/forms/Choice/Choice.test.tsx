import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { expect, it } from "vitest";

import Choice from "./Choice";

it("keeps label overrides separate from the input and its form name", () => {
	const ref = createRef<HTMLLabelElement>();
	render(<Choice label="Alerts" labelProps={{ ref, className: "row", lang: "en" }} name="alerts" type="switch" />);
	const control = screen.getByRole("switch", { name: "Alerts" });
	expect(ref.current?.control).toBe(control);
	expect(ref.current).toHaveClass("baui-choice", "row");
	expect(ref.current).toHaveAttribute("lang", "en");
	expect(control).toHaveAttribute("name", "alerts");
	expect(control).not.toHaveClass("row");
});

it("applies direction and language to the whole label and keeps the ref on its input", () => {
	const ref = createRef<HTMLInputElement>();
	render(<Choice ref={ref} className="setting" dir="rtl" label="تنبيهات" lang="ar" type="checkbox" />);
	const alerts = screen.getByRole("checkbox", { name: "تنبيهات" });
	expect(alerts).toBe(ref.current);
	expect(alerts).toHaveClass("setting");
	const label = ref.current?.labels?.[0];
	expect(label).toHaveClass("baui-choice");
	expect(label).toHaveAttribute("dir", "rtl");
	expect(label).toHaveAttribute("lang", "ar");
	expect(screen.getByText("تنبيهات")).toBeInstanceOf(HTMLSpanElement);
});
