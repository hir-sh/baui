import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";

import EventItem from "./EventItem";

const event = { id: "a", title: "تعرّف على المزارعين", start: "2026-12-10", end: "2026-12-11", category: "post" };
const category = { id: "post", label: "Post", tone: "blue", icon: <svg data-testid="icon" /> } as const;

it("shows a chip with only the title and keeps the full name on the link", () => {
	render(
		<ul>
			<EventItem
				category={category}
				event={event}
				eventHref={() => "/a"}
				label="Meet the farmers, Post, All day"
				tabIndex={-1}
			/>
		</ul>,
	);
	const link = screen.getByRole("link", { name: "Meet the farmers, Post, All day" });
	expect(link).toHaveAttribute("href", "/a");
	expect(link).toHaveAttribute("tabindex", "-1");
	expect(link.querySelector("[aria-hidden]")).toHaveTextContent(/^تعرّف على المزارعين$/u);
	expect(link.querySelector("[aria-hidden] > span")).toHaveAttribute("dir", "auto");
	const item = screen.getByRole("listitem");
	expect(item).toHaveClass("baui-event");
	expect(item).toHaveAttribute("data-variant", "chip");
	expect(item).toHaveAttribute("data-tone", "blue");
	expect(screen.queryByTestId("icon")).not.toBeInTheDocument();
});

it("lists the time and category in a row and works without a known category", () => {
	const { rerender } = render(
		<ul>
			<EventItem category={category} event={event} label="Name" time="All day" />
		</ul>,
	);
	const item = screen.getByRole("listitem");
	expect(item).toHaveAttribute("data-variant", "row");
	expect(screen.getByTestId("icon").parentElement).toHaveClass("baui-event-mark");
	expect(item.querySelector(".baui-event-text")).toHaveTextContent("تعرّف على المزارعينAll dayPost");
	expect(screen.getByText("Name")).toHaveClass("baui-sr");
	rerender(
		<ul>
			<EventItem category={undefined} event={event} label="Name" time="All day" />
		</ul>,
	);
	expect(item).not.toHaveAttribute("data-tone");
	expect(item.querySelector(".baui-event-mark")).toBeEmptyDOMElement();
	expect(item.querySelector(".baui-event-text")).toHaveTextContent(/^تعرّف على المزارعينAll day$/u);
});

it("shows the category on a card and only the title when it is unknown", () => {
	const card = (known?: typeof category) => (
		<ul>
			<EventItem category={known} event={event} label="Name" card />
		</ul>
	);
	const { rerender } = render(card(category));
	const text = screen.getByRole("listitem").querySelector(".baui-event-text");
	expect(text).toHaveTextContent(/^تعرّف على المزارعينPost$/u);
	expect(text?.lastElementChild?.childElementCount).toBe(1);
	rerender(card());
	expect(text).toHaveTextContent(/^تعرّف على المزارعين$/u);
	expect(text?.childElementCount).toBe(1);
});

it("says what an event still waits for beside its time, and marks a chip that has no room for words", () => {
	const waiting = { ...event, waiting: "Needs your OK" };
	const item = (time?: string) => (
		<ul>
			<EventItem category={category} event={waiting} label="Name" time={time} />
		</ul>
	);
	const { rerender } = render(item("All day"));
	const row = screen.getByRole("listitem");
	expect(row).toHaveAttribute("data-waiting", "true");
	expect(screen.getByText("Needs your OK").parentElement).toHaveTextContent(/^All dayPostNeeds your OK$/u);
	rerender(item());
	expect(row).toHaveAttribute("data-waiting", "true");
	expect(screen.queryByText("Needs your OK")).not.toBeInTheDocument();
	rerender(
		<ul>
			<EventItem category={undefined} event={waiting} label="Name" card />
		</ul>,
	);
	expect(row.querySelector(".baui-event-text")).toHaveTextContent(/Needs your OK$/u);
	for (const nothing of [undefined, ""]) {
		rerender(
			<ul>
				<EventItem category={category} event={{ ...event, waiting: nothing }} label="Name" time="All day" />
			</ul>,
		);
		expect(row).not.toHaveAttribute("data-waiting");
		expect(row.querySelector("strong")).toBeNull();
	}
});

it("says that an event does not take place, whatever it waited for, and keeps a chip to its title", () => {
	const canceled = { ...event, canceled: "Skipped", waiting: "Needs your OK" };
	const item = (time?: string) => (
		<ul>
			<EventItem category={category} event={canceled} label="Name" time={time} />
		</ul>
	);
	const { rerender } = render(item("All day"));
	const row = screen.getByRole("listitem");
	expect(row).toHaveAttribute("data-canceled", "true");
	expect(row).not.toHaveAttribute("data-waiting");
	expect(screen.getByText("Skipped").parentElement).toHaveTextContent(/^All dayPostSkipped$/u);
	rerender(item());
	expect(row).toHaveAttribute("data-canceled", "true");
	expect(screen.queryByText("Skipped")).not.toBeInTheDocument();
	rerender(
		<ul>
			<EventItem category={category} event={{ ...event, canceled: "" }} label="Name" time="All day" />
		</ul>,
	);
	expect(row).not.toHaveAttribute("data-canceled");
	expect(row.querySelector("strong")).toBeNull();
});

it("hands a custom element the event, its name and its focus order", () => {
	render(
		<ul>
			<EventItem
				category={category}
				event={event}
				label="Meet the farmers, Post, All day"
				renderEvent={(item, { children, ...slot }) => (
					<a {...slot} data-id={item.id} href={`/custom/${item.id}`}>
						{children}
					</a>
				)}
				tabIndex={-1}
				onEventSelect={() => undefined}
			/>
		</ul>,
	);
	const link = screen.getByRole("link", { name: "Meet the farmers, Post, All day" });
	expect(link).toHaveAttribute("data-id", "a");
	expect(link).toHaveAttribute("href", "/custom/a");
	expect(link).toHaveAttribute("tabindex", "-1");
});
