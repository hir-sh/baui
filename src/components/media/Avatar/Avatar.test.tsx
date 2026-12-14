import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { expect, it } from "vitest";

import Avatar from "./Avatar";

it("names the portrait unless the caller supplies an empty alternative", () => {
	const ref = createRef<HTMLImageElement>();
	const { rerender } = render(<Avatar ref={ref} alt="مريم" className="profile" src="/portrait.webp" />);
	const portrait = screen.getByRole("img", { name: "مريم" });
	expect(ref.current).toBe(portrait);
	expect(portrait).toHaveClass("baui-avatar", "profile");
	expect(portrait).toHaveAttribute("src", "/portrait.webp");
	rerender(<Avatar alt="" src="/portrait.webp" />);
	expect(screen.queryByRole("img")).not.toBeInTheDocument();
	expect(portrait).toHaveAttribute("alt", "");
});
