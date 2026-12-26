import { fireEvent, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { expect, it, vi } from "vitest";

import Picture from "./Picture";

const image = () => screen.getByRole<HTMLImageElement>("img", { name: "Oak chair" });

it("hands native props and the ref to the image and the look to the frame around it", () => {
	const ref = createRef<HTMLImageElement>();
	const { container } = render(
		<Picture
			ref={ref}
			alt="Oak chair"
			className="hero"
			fit="contain"
			ratio="wide"
			sizes="50vw"
			src="/chair.webp"
			style={{ width: 90 }}
			tone="mint"
		/>,
	);
	expect(ref.current).toBe(image());
	expect(image()).toHaveAttribute("sizes", "50vw");
	expect(image()).toHaveAttribute("loading", "lazy");
	expect(image()).toHaveAttribute("decoding", "async");
	const root = container.firstElementChild;
	expect(root?.tagName).toBe("SPAN");
	expect(root).toHaveClass("baui-picture", "hero");
	expect(root).toHaveStyle({ width: "90px" });
	expect(root?.firstElementChild).toHaveAttribute("data-fit", "contain");
	expect(root?.firstElementChild).toHaveAttribute("data-ratio", "wide");
	expect(root?.firstElementChild).toHaveAttribute("data-tone", "mint");
});

it("is a figure with a caption, and loads at once when told to", () => {
	render(<Picture alt="Oak chair" caption="Made in Ulm" loading="eager" src="/chair.webp" />);
	expect(screen.getByRole("figure")).toContainElement(image());
	expect(screen.getByText("Made in Ulm").tagName).toBe("FIGCAPTION");
	expect(image()).toHaveAttribute("loading", "eager");
});

it("shows its words in place of a picture that does not load, until another one does", () => {
	const onError = vi.fn();
	const { rerender } = render(<Picture alt="Oak chair" src="/gone.webp" onError={onError} />);
	fireEvent.error(image());
	expect(onError).toHaveBeenCalledOnce();
	expect(screen.queryByRole("img")).not.toBeInTheDocument();
	expect(screen.getByText("Oak chair")).not.toHaveAttribute("aria-hidden");
	rerender(<Picture alt="Oak chair" src="/chair.webp" />);
	expect(image()).toHaveAttribute("src", "/chair.webp");
	fireEvent.error(image());
	expect(screen.getByText("Oak chair")).toBeInTheDocument();
	for (const src of ["", undefined]) {
		rerender(<Picture alt="Oak chair" src={src} />);
		expect(screen.getByText("Oak chair")).toBeInTheDocument();
	}
	rerender(<Picture alt="" />);
	expect(document.querySelector(".baui-picture-missing")).toHaveAttribute("aria-hidden", "true");
});

it("takes a picture that only has a list of sizes, until it fails", () => {
	const { rerender } = render(<Picture alt="Oak chair" src="" srcSet="/chair.webp 2x" />);
	expect(image()).toHaveAttribute("srcset", "/chair.webp 2x");
	expect(image()).not.toHaveAttribute("src");
	fireEvent.error(image());
	expect(screen.queryByRole("img")).not.toBeInTheDocument();
	expect(screen.getByText("Oak chair")).toBeInTheDocument();
	rerender(<Picture alt="Oak chair" srcSet="/table.webp 2x" />);
	expect(image()).toHaveAttribute("srcset", "/table.webp 2x");
});
