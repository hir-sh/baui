import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { expect, it } from "vitest";

import Link from "./Link";

it("keeps both text navigation and a prominent download as native links", () => {
	const ref = createRef<HTMLAnchorElement>();
	render(
		<nav dir="rtl" lang="ar">
			<Link className="details" href="#details">
				عرض
			</Link>
			<Link ref={ref} download="order.csv" href="/order.csv" variant="secondary">
				تنزيل
			</Link>
		</nav>,
	);
	const details = screen.getByRole("link", { name: "عرض" });
	expect(details).toHaveClass("baui-link", "details");
	expect(details).toHaveAttribute("href", "#details");
	expect(details).not.toHaveAttribute("data-variant");
	const download = screen.getByRole("link", { name: "تنزيل" });
	expect(ref.current).toBe(download);
	expect(download).toHaveClass("baui-action");
	expect(download).toHaveAttribute("data-variant", "secondary");
	expect(download).toHaveAttribute("href", "/order.csv");
	expect(download).toHaveAttribute("download", "order.csv");
	expect(screen.queryByRole("tooltip", { hidden: true })).toBeNull();
});

it("announces and marks a link that opens a new tab", () => {
	render(
		<Link href="https://example.org/help" newTabLabel="(opens in a new tab)" rel="noreferrer">
			Help center
		</Link>,
	);
	const help = screen.getByRole("link", { name: "Help center (opens in a new tab)" });
	expect(help).toHaveAttribute("target", "_blank");
	expect(help).toHaveAttribute("rel", "noreferrer");
	expect(help.querySelector("svg")).toHaveClass("baui-icon", "baui-new-tab");
	expect(screen.getByText("(opens in a new tab)")).toHaveClass("baui-sr");
});

it("keeps an explicit target and ignores an empty new-tab label", () => {
	const { rerender } = render(
		<Link href="/report" newTabLabel="(opens in a new tab)" target="report">
			Report
		</Link>,
	);
	const report = screen.getByRole("link", { name: "Report (opens in a new tab)" });
	expect(report).toHaveAttribute("target", "report");
	rerender(
		<Link href="/report" newTabLabel="">
			Report
		</Link>,
	);
	expect(report).toHaveAccessibleName("Report");
	expect(report).not.toHaveAttribute("target");
	expect(report.querySelector(".baui-new-tab")).toBeNull();
});

it("leaves the target to the caller without a new-tab label", () => {
	render(
		<Link href="/report" target="report">
			Report
		</Link>,
	);
	const report = screen.getByRole("link", { name: "Report" });
	expect(report).toHaveAttribute("target", "report");
	expect(report.childElementCount).toBe(0);
});
