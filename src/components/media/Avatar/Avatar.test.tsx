import { fireEvent, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { expect, it, vi } from "vitest";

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

it("shows initials on a tint when the portrait is missing or fails to load", () => {
	const onError = vi.fn();
	const { rerender } = render(<Avatar alt="Sam Rivera" id="sam" size="lg" src="/missing.webp" onError={onError} />);
	fireEvent.error(screen.getByRole("img", { name: "Sam Rivera" }));
	expect(onError).toHaveBeenCalledOnce();
	const initials = screen.getByRole("img", { name: "Sam Rivera" });
	expect(initials.tagName).toBe("SPAN");
	expect(initials).toHaveTextContent("SR");
	expect(initials).toHaveAttribute("id", "sam");
	expect(initials).toHaveAttribute("data-size", "lg");
	expect(initials.firstElementChild).toHaveAttribute("aria-hidden", "true");
	rerender(<Avatar alt="Sam Rivera" src="/sam.webp" />);
	expect(screen.getByRole("img", { name: "Sam Rivera" }).tagName).toBe("IMG");
	rerender(<Avatar alt="Sam Rivera" src="" />);
	expect(screen.getByRole("img", { name: "Sam Rivera" }).tagName).toBe("SPAN");
	rerender(<Avatar alt="" lang="tr" name="  ilkay  " />);
	expect(screen.queryByRole("img")).not.toBeInTheDocument();
	expect(screen.getByText("İ").parentElement).toHaveAttribute("aria-hidden", "true");
	rerender(<Avatar alt="Team" name="" tone="pink" />);
	expect(screen.getByRole("img", { name: "Team" })).toHaveAttribute("data-tone", "pink");
	expect(screen.getByRole("img", { name: "Team" })).toHaveTextContent("");
});

it("uses a source set alone and keeps descriptions but not image attributes on the initials", () => {
	const { rerender } = render(<Avatar alt="Noor Haddad" src="" srcSet="/noor.webp 1x" />);
	const portrait = screen.getByRole("img", { name: "Noor Haddad" });
	expect(portrait.tagName).toBe("IMG");
	expect(portrait).not.toHaveAttribute("src");
	expect(portrait).toHaveAttribute("srcset", "/noor.webp 1x");
	fireEvent.error(portrait);
	const initials = screen.getByRole("img", { name: "Noor Haddad" });
	expect(initials.tagName).toBe("SPAN");
	rerender(
		<Avatar
			alt="Noor Haddad"
			aria-describedby="presence"
			data-testid="noor"
			dir="rtl"
			hidden={false}
			lang="ar"
			loading="lazy"
			style={{ order: 1 }}
			title="Noor"
			title-note="Away"
			x-data-note="Busy"
			x-id="noor"
		/>,
	);
	const fallback = screen.getByTestId("noor");
	expect(fallback).toHaveAttribute("aria-describedby", "presence");
	expect(fallback).toHaveAttribute("dir", "rtl");
	expect(fallback).toHaveAttribute("lang", "ar");
	expect(fallback).toHaveAttribute("title", "Noor");
	expect(fallback).toHaveStyle({ order: "1" });
	expect(fallback).not.toHaveAttribute("loading");
	expect(fallback).not.toHaveAttribute("hidden");
	for (const custom of ["title-note", "x-data-note", "x-id"]) {
		expect(fallback).not.toHaveAttribute(custom);
	}
});

it("keeps one tone for one name in any case and spreads names over category tones", () => {
	const tone = (name: string) => {
		const { unmount } = render(<Avatar alt={name} />);
		const value = screen.getByRole("img", { name: name.trim() }).getAttribute("data-tone");
		unmount();
		return value;
	};
	expect(tone("Noor Haddad")).toBe(tone("  noor HADDAD "));
	const names = [
		"Sam Rivera",
		"Noor Haddad",
		"Lena Park",
		"Tomás Ortega",
		"Ivy Chen",
		"Ben Okafor",
		"Mia Novak",
		"Kofi Mensah",
	];
	expect(names.map(tone)).toStrictEqual(["lime", "yellow", "mint", "yellow", "yellow", "pink", "blue", "pink"]);
});

it("keeps a data-size of the caller's own when size is unset", () => {
	const { rerender } = render(<Avatar alt="Sam Rivera" data-size="hero" src="/sam.webp" />);
	expect(screen.getByRole("img", { name: "Sam Rivera" })).toHaveAttribute("data-size", "hero");
	rerender(<Avatar alt="Sam Rivera" data-size="hero" />);
	expect(screen.getByRole("img", { name: "Sam Rivera" })).toHaveAttribute("data-size", "hero");
});

it("grows for the head of a profile", () => {
	render(<Avatar alt="Sam Rivera" size="2xl" />);
	expect(screen.getByRole("img", { name: "Sam Rivera" })).toHaveAttribute("data-size", "2xl");
});
