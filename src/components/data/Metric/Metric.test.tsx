import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { expect, it } from "vitest";

import Sparkline from "@/components/charts/Sparkline";

import Metric from "./Metric";

it("pairs a formatted value with its term and a single spoken comparison", () => {
	const ref = createRef<HTMLDListElement>();
	const label = "Down 2.1% from November";
	render(
		<Metric
			ref={ref}
			className="comparison"
			image="rate.webp"
			label="Conversion"
			tone="blue"
			trend={{ direction: "down", value: "2.1%", label }}
			value="3.64%"
		/>,
	);
	expect(ref.current).toHaveClass("baui-metric", "comparison");
	expect(ref.current).toHaveAttribute("data-tone", "blue");
	expect(screen.getByRole("term")).toHaveTextContent("Conversion");
	const [value, change] = screen.getAllByRole("definition");
	expect(value).toHaveTextContent("3.64%");
	expect(change).toHaveAttribute("data-trend", "down");
	expect(screen.getByText(label)).toHaveClass("baui-sr");
	expect(screen.getByText("2.1%")).toHaveAttribute("aria-hidden", "true");
	expect(screen.getByRole("presentation")).toHaveAttribute("src", "rate.webp");
});

const reactions = (detail: string | undefined) => {
	const trend = { detail, direction: "down", label: "Down 24%, was 328", value: "24%" } as const;
	return render(<Metric label="Reactions" trend={trend} value="248" />);
};

it("shows the number before beside the change and leaves it out of what is read aloud", () => {
	reactions("was 328");
	expect(screen.getByText("was 328")).toHaveAttribute("aria-hidden", "true");
	expect(screen.getByText("24%")).toHaveAttribute("aria-hidden", "true");
	expect(screen.getByText("Down 24%, was 328")).toHaveClass("baui-sr");
});

it.each([undefined, ""])("shows the change alone when the detail is %j", (detail) => {
	const { container } = reactions(detail);
	expect(screen.getByText("24%")).toBeVisible();
	expect(container.querySelector(".baui-metric-detail")).toBeNull();
});

it("displays a zero without inventing a trend or loading an illustration", () => {
	render(<Metric label="Returns" value={0} />);
	expect(screen.getByRole("definition")).toHaveTextContent("0");
	expect(screen.queryByRole("presentation")).toBeNull();
});

it("leads the label with a hidden icon and colors a change by its meaning, not its arrow", () => {
	const { rerender } = render(
		<Metric
			icon={<svg data-testid="search" />}
			label="Search visits"
			tone="neutral"
			trend={{ direction: "up", label: "Up 8% from the week before", value: "8%" }}
			value="417"
		/>,
	);
	expect(screen.getByRole("term")).toHaveTextContent("Search visits");
	expect(screen.getByRole("term").firstElementChild).toHaveAttribute("aria-hidden", "true");
	expect(screen.getByRole("term").firstElementChild).toContainElement(screen.getByTestId("search"));
	const change = () => screen.getAllByRole("definition")[1];
	expect(change()).toHaveAttribute("data-tone", "success");
	rerender(
		<Metric
			label="Cost"
			trend={{ direction: "up", label: "Up 12%", tone: "negative", value: "12%" }}
			value="$10"
		/>,
	);
	expect(change()).toHaveAttribute("data-tone", "danger");
	expect(change()).toHaveAttribute("data-trend", "up");
	rerender(
		<Metric
			label="Cost"
			trend={{ direction: "down", label: "Down 3%", tone: "positive", value: "3%" }}
			value="$9"
		/>,
	);
	expect(change()).toHaveAttribute("data-tone", "success");
	rerender(<Metric label="Reach" trend={{ direction: "flat", label: "Steady", value: "-1%" }} value="404" />);
	expect(change()).not.toHaveAttribute("data-tone");
	rerender(<Metric label="Reach" trend={{ direction: "down", label: "Down 1%", value: "1%" }} value="404" />);
	expect(change()).toHaveAttribute("data-tone", "danger");
	expect(screen.getByRole("term").children).toHaveLength(0);
});

it.each([
	{ length: "3", value: 417 },
	{ length: "6.5", value: "$24,860" },
	{ length: "8", value: "USD 1.248.600" },
	{ length: "11", value: "Outstanding\n2 orders" },
	{ length: "20", value: "Subscriptionsrenewed" },
	{ length: "1", value: "" },
])("sizes $value by its longest word, with half the room for separators", ({ length, value }) => {
	render(<Metric label="Revenue" value={value} />);
	const style = screen.getByRole("definition").style;
	expect(style.getPropertyValue("--baui-metric-length")).toBe(length);
	expect(style.overflowWrap).toBe("normal");
});

it.each([
	{ name: "with its own markup", value: <strong>$24,860</strong> },
	{ name: "with a word too long to shrink", value: "Subscriptions-renewed" },
])("leaves the size of a value $name to the styles", ({ value }) => {
	render(<Metric label="Revenue" value={value} />);
	expect(screen.getByRole("definition")).not.toHaveAttribute("style");
});

it("puts a chart under the value, with its own label", () => {
	const chart = <Sparkline label="Orders rose from 18 to 31" values={[18, 31]} />;
	const { container, rerender } = render(<Metric chart={chart} label="Orders" value="345" />);
	expect(screen.getByRole("img", { name: "Orders rose from 18 to 31" }).parentElement).toBe(
		screen.getAllByRole("definition").at(-1),
	);
	rerender(<Metric chart={null} label="Orders" value="345" />);
	expect(container.querySelector(".baui-metric-chart")).toBeNull();
});
