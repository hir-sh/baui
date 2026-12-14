import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";

import Calendar from "./Calendar";

it("places every date of a leap February under localized Monday-first headers", () => {
	const ref = createRef<HTMLTableElement>();
	render(<Calendar ref={ref} className="schedule" lang="de-DE" month="2024-02" />);
	const table = screen.getByRole("table", { name: "Februar 2024" });
	expect(table).toBe(ref.current);
	expect(table).toHaveClass("baui-calendar", "schedule");
	expect(table).toHaveAttribute("lang", "de-DE");
	const headers = screen.getAllByRole("columnheader");
	expect(headers).toHaveLength(7);
	expect(headers[0]).toHaveAccessibleName("Montag");
	expect(headers[0]).toHaveTextContent("Mo");
	expect(headers[6]).toHaveAccessibleName("Sonntag");
	expect(headers[3]).toHaveAttribute("scope", "col");
	const cells = screen.getAllByRole("cell");
	expect(cells).toHaveLength(35);
	expect(cells[2]).toBeEmptyDOMElement();
	expect(cells[3]).toHaveTextContent(/^1$/u);
	expect(cells[31]).toHaveTextContent("29");
	expect(cells[32]).toBeEmptyDOMElement();
	expect(screen.getAllByRole("time")).toHaveLength(29);
	expect(screen.getByText("29")).toHaveAttribute("datetime", "2024-02-29");
});

it("keeps French abbreviations available and shortens long Arabic words without losing the names", () => {
	const { unmount } = render(<Calendar lang="fr-FR" month="2026-12" />);
	expect(screen.getByRole("columnheader", { name: "lundi" })).toHaveTextContent("lun.");
	unmount();
	render(<Calendar dir="rtl" lang="ar-EG" month="2026-12" />);
	expect(screen.getByRole("columnheader", { name: "الاثنين" })).toHaveTextContent(/^ن$/u);
});

it("allows date links and a caption override in a six-week Sunday-first layout", () => {
	render(
		<Calendar
			caption="Appointments"
			lang="en-US"
			month="2026-08"
			renderDay={({ date, day, label }) => (
				<a aria-label={label} href={`/day/${date}`}>
					{day}
				</a>
			)}
			weekStartsOn={0}
		/>,
	);
	expect(screen.getByRole("table")).toHaveAccessibleName("Appointments");
	expect(screen.getAllByRole("columnheader")[0]).toHaveAccessibleName("Sunday");
	expect(screen.getAllByRole("row")).toHaveLength(7);
	expect(screen.getAllByRole("cell")[6]).toHaveTextContent(/^1$/u);
	expect(screen.getAllByRole("link")).toHaveLength(31);
	expect(screen.getByRole("link", { name: "Monday, August 31, 2026" })).toHaveAttribute("href", "/day/2026-08-31");
});

it("keeps native form behavior and honors Gregorian dates for other locale calendars", async () => {
	const user = userEvent.setup();
	render(
		<form aria-label="Book">
			<Calendar
				lang="en-US-u-ca-islamic"
				month="2026-02"
				renderDay={({ date, day, label }) => (
					<button aria-label={label} disabled={day === "1"} type="button" value={date}>
						{day}
					</button>
				)}
				weekStartsOn={6}
			/>
		</form>,
	);
	expect(screen.getByRole("table")).toHaveAccessibleName("February 2026");
	expect(screen.getAllByRole("cell")[1]).toHaveTextContent(/^1$/u);
	expect(screen.getAllByRole("button")).toHaveLength(28);
	await user.tab();
	const second = screen.getByRole("button", { name: "Monday, February 2, 2026" });
	expect(second).toHaveFocus();
	expect(second).toHaveAttribute("value", "2026-02-02");
});

it("omits padding weeks when the month fills four rows exactly", () => {
	render(<Calendar lang="en" month="2021-02" />);
	expect(screen.getAllByRole("cell")).toHaveLength(28);
	expect(screen.getAllByRole("row")).toHaveLength(5);
});

it.each(["2025-14", "2025-1", "2025-03-10"])("rejects invalid month %s", (month) => {
	expect(() => renderToStaticMarkup(<Calendar lang="en" month={month} />)).toThrow(
		"Calendar requires a valid YYYY-MM month",
	);
});
