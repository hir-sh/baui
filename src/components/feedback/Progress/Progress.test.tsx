import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";

import Progress from "./Progress";

it("distinguishes unknown progress from zero and reports a native fraction", () => {
	const { rerender } = render(<Progress aria-label="Export" className="downloads" />);
	const meter = screen.getByRole<HTMLProgressElement>("progressbar", { name: "Export" });
	expect(meter).toHaveClass("baui-progress", "downloads");
	expect(meter.parentElement).not.toHaveClass("baui-gauge");
	expect(meter.position).toBe(-1);
	rerender(<Progress aria-label="Export" max={4} value={0} />);
	expect(meter.position).toBe(0);
	rerender(<Progress aria-label="Export" max={4} value={3} />);
	expect(meter.position).toBe(0.75);
});

it("names the bar with a visible label and shows a formatted reading", () => {
	const { rerender } = render(<Progress label="Packing orders" lang="en" max={30} value={18} />);
	const bar = screen.getByRole("progressbar", { name: "Packing orders" });
	expect(bar).toHaveAttribute("aria-valuetext", "60%");
	expect(screen.getByText("60%")).toBeVisible();
	rerender(<Progress label="Packing orders" lang="ar-EG" max={30} value={18} />);
	expect(bar).toHaveAttribute("aria-valuetext", "\u0666\u0660\u066A\u061C");
	rerender(<Progress dir="rtl" label="Upload" lang="en" value={0.4} />);
	expect(bar).toHaveAttribute("aria-valuetext", "40%");
	expect(bar.parentElement).toHaveAttribute("dir", "rtl");
	rerender(
		<Progress
			formatOptions={{ style: "unit", unit: "megabyte" }}
			id="upload"
			label="Upload"
			lang="en"
			max={80}
			value={12}
		/>,
	);
	expect(screen.getByRole("progressbar", { name: "Upload" })).toHaveAttribute("id", "upload");
	expect(bar).toHaveAttribute("aria-valuetext", "12 MB");
	expect(bar.parentElement).toHaveAttribute("lang", "en");
});

it("reads values the way the native bar draws them", () => {
	const { rerender } = render(<Progress label="Sync" lang="en" max={10} value={12} />);
	const bar = screen.getByRole("progressbar", { name: "Sync" });
	expect(bar).toHaveAttribute("aria-valuetext", "100%");
	rerender(<Progress label="Sync" lang="en" max={10} value={-2} />);
	expect(bar).toHaveAttribute("aria-valuetext", "0%");
	rerender(<Progress label="Sync" lang="en" max={0} value={0.5} />);
	expect(bar).toHaveAttribute("aria-valuetext", "50%");
	rerender(<Progress label="Sync" max={8} value={3} valueLabel={3} />);
	expect(bar).toHaveAttribute("aria-valuetext", "3");
});

it("lets the reading be replaced or hidden and leaves unknown progress unread", () => {
	const { rerender } = render(<Progress label="Files" max={8} value={3} valueLabel="3 of 8 files" />);
	const bar = screen.getByRole("progressbar", { name: "Files" });
	expect(bar).toHaveAttribute("aria-valuetext", "3 of 8 files");
	rerender(<Progress label="Files" max={8} value={3} valueLabel={<b>3 of 8</b>} />);
	expect(bar).not.toHaveAttribute("aria-valuetext");
	expect(screen.getByText("3 of 8")).toBeVisible();
	rerender(<Progress label="Files" max={8} value={3} valueLabel={null} />);
	expect(bar).not.toHaveAttribute("aria-valuetext");
	expect(bar.previousElementSibling).toBeEmptyDOMElement();
	rerender(<Progress label="Files" max={8} />);
	expect(bar).not.toHaveAttribute("aria-valuetext");
	expect(bar.previousElementSibling).toBeEmptyDOMElement();
});

it("passes a tone to the bar only when the caller sets one", () => {
	const { rerender } = render(<Progress label="Files" value={0.4} />);
	const bar = screen.getByRole("progressbar", { name: "Files" });
	expect(bar).not.toHaveAttribute("data-tone");
	rerender(<Progress label="Files" tone="mint" value={0.4} />);
	expect(bar).toHaveAttribute("data-tone", "mint");
});
