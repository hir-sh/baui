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
	expect(control).not.toHaveAttribute("aria-describedby");
	expect(control).not.toHaveAttribute("aria-invalid");
	expect(ref.current?.parentElement).toHaveClass("baui-choice-field");
	expect(ref.current?.parentElement?.children).toHaveLength(1);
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

it("describes the control with its note and error after any caller description", () => {
	render(
		<>
			<p id="policy">Applies to all stores</p>
			<Choice
				aria-describedby="policy"
				description="Sent every Monday"
				dir="rtl"
				error="Choose at least one report"
				label="Weekly summary"
				lang="en"
				type="radio"
			/>
		</>,
	);
	const control = screen.getByRole("radio", { name: "Weekly summary" });
	expect(control).toHaveAccessibleDescription("Applies to all stores Sent every Monday Choose at least one report");
	expect(control).toBeInvalid();
	expect(screen.getByRole("alert")).toHaveTextContent("Choose at least one report");
	expect(screen.getByText("Sent every Monday")).not.toHaveAttribute("role");
	const field = control.closest(".baui-choice-field");
	expect(field).toHaveAttribute("dir", "rtl");
	expect(field).toHaveAttribute("lang", "en");
	expect(field?.children).toHaveLength(3);
});

it("adds only the messages that have content and lets the caller decide validity", () => {
	const { container, rerender } = render(<Choice description="" error={null} label="Archive" type="checkbox" />);
	const control = screen.getByRole("checkbox", { name: "Archive" });
	expect(container.querySelector("small")).toBeNull();
	expect(control).not.toHaveAttribute("aria-describedby");
	rerender(<Choice aria-invalid={false} error="Archive is full" label="Archive" type="checkbox" />);
	expect(control).toHaveAccessibleDescription("Archive is full");
	expect(control).toBeValid();
	rerender(<Choice description="Keeps orders for a year" label="Archive" type="checkbox" />);
	expect(control).toHaveAttribute("aria-describedby", screen.getByText("Keeps orders for a year").id);
	expect(control).not.toHaveAttribute("aria-invalid");
	expect(screen.queryByRole("alert")).toBeNull();
	expect(screen.getByRole("checkbox")).toBe(control);
});

it("gives repeated controls their own message ids", () => {
	render(
		<>
			<Choice error="Required" label="First" type="checkbox" />
			<Choice error="Required" label="Second" type="checkbox" />
		</>,
	);
	const [first, second] = screen.getAllByRole("checkbox");
	expect(first?.getAttribute("aria-describedby")).not.toBe(second?.getAttribute("aria-describedby"));
	expect(second).toHaveAccessibleDescription("Required");
});

it("shows a picture before its label, which stays the name", () => {
	const { rerender } = render(<Choice label="Bill" media={<img alt="Paper" src="bill.webp" />} type="radio" />);
	expect(screen.getByRole("radio", { name: "Bill" })).toBeInTheDocument();
	const media = screen.getByAltText("Paper").parentElement;
	expect(media).toHaveClass("baui-choice-media");
	expect(media?.nextElementSibling).toHaveTextContent("Bill");
	rerender(<Choice label="Bill" type="radio" />);
	expect(document.querySelector(".baui-choice-media")).toBeNull();
});
