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
});
