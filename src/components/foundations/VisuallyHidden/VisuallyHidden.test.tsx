import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";

import Link from "@/components/actions/Link";

import VisuallyHidden from "./VisuallyHidden";

it("adds translated context to the accessible link name", () => {
	render(
		<Link dir="rtl" href="#details" lang="ar">
			عرض <VisuallyHidden className="context">التفاصيل</VisuallyHidden>
		</Link>,
	);
	expect(screen.getByText("التفاصيل")).toHaveClass("baui-sr", "context");
	expect(screen.getByRole("link")).toHaveAccessibleName("عرض التفاصيل");
});
