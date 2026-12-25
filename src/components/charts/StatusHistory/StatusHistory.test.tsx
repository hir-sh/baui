import { fireEvent, render, screen, within } from "@testing-library/react";
import { createRef } from "react";
import { expect, it } from "vitest";

import StatusHistory from "./StatusHistory";

const names = { fineLabel: "No problems", label: "Website", summary: "99.8% up" };
const days = (count: number) => Array.from({ length: count }, (_, index) => ({ label: `Day ${String(index + 1)}` }));
const down = { label: "Day 9", note: "Down for 12 minutes", tone: "error" } as const;
const slow = { label: "Day 10", note: "Slow", tone: "warning" } as const;
const tones = (plot: Element | null) =>
	Array.from(plot?.querySelectorAll(".baui-chart-scrub > span") ?? [], (mark) => mark.getAttribute("data-tone"));

it("shows a mark per day with a caption, and reads out the one on the slider", () => {
	const ref = createRef<HTMLElement>();
	const data = [...days(8), down, slow, { label: "Day 11", tone: "success", note: "Faster now" } as const];
	const { container } = render(<StatusHistory ref={ref} className="site" data={data} id="site" {...names} />);
	expect(ref.current).toBe(screen.getByRole("figure"));
	expect(ref.current).toHaveClass("baui-chart", "baui-history", "site");
	expect(ref.current).toHaveAttribute("id", "site");
	expect(container.querySelector("figcaption")).toHaveTextContent("Website 99.8% up");
	expect(container.querySelector(".baui-history-ends")).toHaveTextContent("Day 1Day 11");
	expect(tones(container)).toEqual([...Array.from({ length: 8 }, () => "mint"), "red", "amber", "mint"]);

	expect(container.querySelectorAll(".baui-chart-scrub > .baui-chart-fill")).toHaveLength(11);

	const slider = screen.getByRole("slider", { name: "Website" });
	expect(slider).toHaveAttribute("aria-valuetext", "Day 11: Faster now");
	fireEvent.focus(slider);
	expect(container.querySelector(".baui-tooltip")).toHaveTextContent("Day 11Faster now");
	fireEvent.keyDown(slider, { key: "ArrowLeft" });
	fireEvent.keyDown(slider, { key: "ArrowLeft" });
	expect(slider).toHaveAttribute("aria-valuetext", "Day 9: Down for 12 minutes");
	expect(container.querySelector<HTMLElement>(".baui-chart-readout")?.style.cssText).toBe(
		`--baui-history-count: 11; --baui-history-share: ${String(8.5 / 11)};`,
	);
	fireEvent.change(slider, { target: { value: "0" } });
	expect(slider).toHaveAttribute("aria-valuetext", "Day 1: No problems");
});

it("puts a few days into one mark on a phone, where the worst one counts", () => {
	const data = days(85).map((day) => [down, slow].find(({ label }) => label === day.label) ?? day);
	const { container } = render(<StatusHistory data={data} {...names} />);
	const [wide, narrow] = container.querySelectorAll<HTMLElement>(".baui-history-plot");
	expect(wide).toHaveAttribute("data-width", "wide");
	expect(tones(wide ?? null)).toHaveLength(85);
	expect(narrow).toHaveAttribute("data-width", "narrow");
	// One day is left over at the start, so the last mark holds the last three.
	const marks = tones(narrow ?? null);
	expect(marks).toHaveLength(29);
	expect(marks.indexOf("red")).toBe(3);
	expect(marks.filter((tone) => tone === "mint")).toHaveLength(28);

	const slider = within(narrow ?? container).getByRole("slider");
	expect(slider).toHaveAttribute("aria-valuetext", "Day 83 – Day 85: No problems");
	fireEvent.change(slider, { target: { value: "3" } });
	expect(slider).toHaveAttribute("aria-valuetext", "Day 9: Down for 12 minutes, Day 10: Slow");
	fireEvent.change(slider, { target: { value: "0" } });
	expect(slider).toHaveAttribute("aria-valuetext", "Day 1: No problems");
});

it.each([
	[30, 30, undefined],
	[31, 31, 16],
	[90, 90, 30],
	[91, 46, 23],
])("shows %i days as %i marks on a wide screen and %s on a phone", (count, wide, narrow) => {
	const { container } = render(<StatusHistory data={days(count)} {...names} />);
	const plots = Array.from(container.querySelectorAll(".baui-history-plot"), (plot) => tones(plot).length);
	expect(plots).toEqual(narrow === undefined ? [wide] : [wide, narrow]);
});

it("ranks a missing result below a good one and planned work between that and a small problem", () => {
	const gray = { label: "Day 1", note: "Not checked", tone: "gray" } as const;
	const info = { label: "Day 4", note: "Planned update", tone: "info" } as const;
	const data = [
		gray,
		...days(3).slice(1),
		info,
		{ ...info, label: "Day 5" },
		{ ...slow, label: "Day 6" },
		...days(60).slice(6),
	];
	const { container } = render(<StatusHistory data={data} {...names} />);
	const marks = tones(container.querySelector("[data-width='narrow']"));
	expect(marks).toHaveLength(30);
	expect(marks.slice(0, 4)).toEqual(["mint", "sky", "amber", "mint"]);
	expect(tones(container.querySelector("[data-width='wide']"))[0]).toBe("gray");
});

it("names every day with a note, in a list for screen readers or one that opens", () => {
	const data = [...days(8), down, slow];
	const { rerender } = render(<StatusHistory data={data} {...names} />);
	const list = screen.getByRole("list");
	expect(list).toHaveClass("baui-history-list", "baui-sr");
	expect(
		within(list)
			.getAllByRole("listitem")
			.map(({ textContent }) => textContent),
	).toEqual(["Day 9 Down for 12 minutes", "Day 10 Slow"]);
	rerender(<StatusHistory data={data} detailsLabel="2 problems" {...names} />);
	expect(screen.getByText("2 problems").closest("summary")?.parentElement).toContainElement(screen.getByRole("list"));
	expect(screen.getByRole("list").className).toBe("baui-history-list");
	rerender(<StatusHistory data={days(8)} detailsLabel="No problems" {...names} />);
	expect(screen.queryByRole("list")).toBeNull();
	expect(document.querySelector("details")).toBeNull();
});

it("shows one day without a second name, and no marks before the first check", () => {
	const { container, rerender } = render(<StatusHistory data={days(1)} {...names} />);
	expect(tones(container)).toEqual(["mint"]);
	expect(container.querySelector(".baui-history-ends")).toBeNull();
	rerender(<StatusHistory data={[]} {...names} />);
	expect(screen.queryByRole("slider")).toBeNull();
	expect(screen.getByRole("figure")).toHaveTextContent("Website 99.8% up");
});
