import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createRef } from "react";
import { expect, it, vi } from "vitest";

import Tile from "./Tile";

it("shows a title, a value, a line, a decorative picture and its own button", () => {
	const tile = createRef<HTMLElement>();
	render(
		<Tile
			ref={tile}
			className="pack"
			description="Courier comes at 4 PM"
			image="./gift.webp"
			title="Orders to pack"
			tone="mint"
			value="4"
		>
			<button type="button">Start packing</button>
		</Tile>,
	);
	expect(tile.current?.tagName).toBe("SECTION");
	expect(tile.current).toHaveClass("baui-panel", "baui-tile", "pack");
	expect(tile.current).toHaveAttribute("data-tone", "mint");
	expect(tile.current).toHaveAttribute("data-image", "beside");
	expect(tile.current).toHaveTextContent("Orders to pack 4 Courier comes at 4 PM Start packing");
	expect(screen.getByRole("heading", { level: 2, name: "Orders to pack" })).toHaveAttribute("data-size", "2");
	expect(screen.getByRole("presentation")).toHaveAttribute("src", "./gift.webp");
	expect(screen.getByRole("button")).toHaveAccessibleName("Start packing");
});

it("leaves out empty parts", () => {
	const { container } = render(
		<Tile description="" headingLevel={3} image="" title="Paid by card">
			{false}
		</Tile>,
	);
	expect(screen.getByRole("heading", { level: 3 })).toHaveTextContent("Paid by card");
	expect(container.querySelector(".baui-tile")?.children).toHaveLength(1);
	expect(container.querySelector(".baui-tile")).not.toHaveAttribute("data-image");
});

it("is a link as a whole, named by all its text", async () => {
	const follow = vi.fn((event: { preventDefault: () => void }) => {
		event.preventDefault();
	});
	render(
		<Tile
			description="Retro sneakers"
			href="/products"
			image="./sneakers.webp"
			imageFit="cover"
			imagePosition="below"
			title="Selling best"
			onClick={follow}
		>
			76 sold
		</Tile>,
	);
	const link = screen.getByRole("link", { name: "Selling best Retro sneakers 76 sold" });
	expect(link).toHaveAttribute("href", "/products");
	expect(link).toHaveAttribute("data-image", "below");
	expect(link.querySelector(".baui-tile-image")).toHaveAttribute("data-fit", "cover");
	expect(link).not.toHaveAttribute("type");
	expect(screen.getByRole("heading", { name: "Selling best" })).toBeInTheDocument();
	await userEvent.click(link);
	expect(follow).toHaveBeenCalledOnce();
});

it("is a toggle button with a tick while pressed is set", async () => {
	const toggle = vi.fn();
	const { container, rerender } = render(
		<Tile description="Shelf D7" pressed={false} title="Pulse watch" onClick={toggle} />,
	);
	const button = screen.getByRole("button", { name: "Pulse watch Shelf D7", pressed: false });
	expect(button).toHaveAttribute("type", "button");
	expect(screen.queryByRole("heading")).toBeNull();
	expect(container.querySelector(".baui-tile-tick")).toHaveAttribute("aria-hidden", "true");
	await userEvent.click(button);
	expect(toggle).toHaveBeenCalledOnce();
	rerender(<Tile description="Shelf D7" title="Pulse watch" pressed onClick={toggle} />);
	expect(screen.getByRole("button", { pressed: true })).toBe(button);
});

it("is a plain button with only onClick, and a link shows no tick", () => {
	const { container } = render(
		<>
			<Tile title="Add a product" onClick={vi.fn()} />
			<Tile href="/orders" title="Orders" pressed />
		</>,
	);
	expect(screen.getByRole("button", { name: "Add a product" })).not.toHaveAttribute("aria-pressed");
	expect(screen.getByRole("link", { name: "Orders" })).not.toHaveAttribute("aria-pressed");
	expect(container.querySelector(".baui-tile-tick")).toBeNull();
});
