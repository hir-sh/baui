import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { expect, it } from "vitest";

import Metric from "@/components/data/Metric";

import MetricGrid from "./MetricGrid";

const tiles = (
	<>
		<Metric label="Sessions" value="734" />
		<Metric label="Sales" value="40" />
	</>
);

it("lets the keyboard reach the metrics and toggle comparison without duplicating the data", async () => {
	const user = userEvent.setup();
	const list = createRef<HTMLElement>();
	render(
		<MetricGrid ref={list} aria-label="Today" className="overview" compareLabel="Compare all">
			{tiles}
		</MetricGrid>,
	);
	const compare = screen.getByRole("checkbox", { name: "Compare all" });
	expect(list.current).toBe(screen.getByRole("region", { name: "Today" }));
	expect(list.current).toHaveClass("baui-metrics", "overview");
	expect(list.current).toHaveAccessibleName("Today");
	expect(list.current).toHaveAttribute("tabindex", "0");
	expect(list.current?.parentElement).toHaveClass("baui-metric-grid");
	expect(list.current?.id).toBeTruthy();
	expect(compare).toHaveAttribute("aria-controls", list.current?.id);
	expect(compare).toHaveClass("baui-sr");
	expect(compare.closest("label")).toHaveClass("baui-compare");
	expect(compare.previousElementSibling).toHaveClass("baui-metric-track");
	expect(compare.previousElementSibling).toHaveAttribute("aria-hidden", "true");
	await user.tab();
	expect(list.current).toHaveFocus();
	await user.tab();
	expect(compare).toHaveFocus();
	await user.keyboard(" ");
	expect(compare).toBeChecked();
	expect(screen.getAllByRole("term").map((term) => term.textContent)).toEqual(["Sessions", "Sales"]);
	expect(screen.getAllByRole("definition").map((value) => value.textContent)).toEqual(["734", "40"]);
});

it("keeps comparison local to each list and respects explicit identifiers and tab order", async () => {
	const user = userEvent.setup();
	render(
		<>
			<MetricGrid aria-label="Today" compareLabel="Compare today">
				{tiles}
			</MetricGrid>
			<MetricGrid aria-label="Woche" compareLabel="Vergleichen" id="week" lang="de" tabIndex={-1}>
				{tiles}
			</MetricGrid>
		</>,
	);
	const weekly = screen.getByRole("checkbox", { name: "Vergleichen" });
	expect(weekly).toHaveAttribute("aria-controls", "week");
	expect(weekly.closest("[lang]")).toHaveAttribute("lang", "de");
	expect(document.getElementById("week")).toHaveAttribute("tabindex", "-1");
	await user.click(weekly);
	expect(weekly).toBeChecked();
	expect(screen.getByRole("checkbox", { name: "Compare today" })).not.toBeChecked();
});
