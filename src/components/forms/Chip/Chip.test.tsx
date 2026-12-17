import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { expect, it } from "vitest";

import ChipGroup from "@/components/forms/ChipGroup";

import Chip from "./Chip";

it("toggles several checkbox chips and reads the count after the text", async () => {
	const user = userEvent.setup();
	render(
		<form aria-label="Orders">
			<ChipGroup aria-label="Show">
				<Chip count={2} name="show" value="waiting" defaultChecked>
					Waiting
				</Chip>
				<Chip name="show" value="shipped">
					Shipped
				</Chip>
			</ChipGroup>
		</form>,
	);
	const waiting = screen.getByRole("checkbox", { name: "Waiting 2" });
	expect(waiting).toBeChecked();
	expect(waiting.parentElement).toHaveClass("baui-chip");
	expect(waiting.parentElement?.lastElementChild).toHaveClass("baui-chip-count");
	await user.click(screen.getByText("Shipped"));
	expect(screen.getByRole("form")).toHaveFormValues({ show: ["waiting", "shipped"] });
	await user.click(waiting);
	expect(screen.getByRole("form")).toHaveFormValues({ show: ["shipped"] });
	expect(screen.getByRole("checkbox", { name: "Shipped" }).parentElement?.children).toHaveLength(2);
});

it("picks one radio chip and keeps the ref, icon, language and label props", async () => {
	const user = userEvent.setup();
	const ref = createRef<HTMLInputElement>();
	render(
		<ChipGroup aria-label="Reason">
			<Chip
				ref={ref}
				dir="rtl"
				icon={<svg className="baui-icon" />}
				labelProps={{ className: "wide", title: "Price" }}
				lang="ar"
				name="reason"
				type="radio"
				value="price"
			>
				Price
			</Chip>
			<Chip name="reason" type="radio" value="late">
				Late
			</Chip>
		</ChipGroup>,
	);
	const price = screen.getByRole("radio", { name: "Price" });
	expect(ref.current).toBe(price);
	const chip = price.parentElement;
	expect(chip).toHaveClass("baui-chip", "wide");
	expect(chip).toHaveAttribute("title", "Price");
	expect(chip).toHaveAttribute("dir", "rtl");
	expect(chip).toHaveAttribute("lang", "ar");
	expect(chip?.querySelector(".baui-icon")).toBe(price.nextElementSibling);
	await user.click(price);
	await user.keyboard("{ArrowRight}");
	expect(screen.getByRole("radio", { name: "Late" })).toBeChecked();
	expect(price).not.toBeChecked();
});

it("marks a toned chip for its tone and leaves other chips plain", () => {
	render(
		<ChipGroup aria-label="Kind">
			<Chip labelProps={{ title: "Posts and threads" }} name="kind" tone="blue" value="posts">
				Posts
			</Chip>
			<Chip name="kind" value="pages">
				Pages
			</Chip>
		</ChipGroup>,
	);
	const posts = screen.getByRole("checkbox", { name: "Posts" }).parentElement;
	expect(posts).toHaveAttribute("data-tone", "blue");
	expect(posts).toHaveAttribute("title", "Posts and threads");
	expect(screen.getByRole("checkbox", { name: "Pages" }).parentElement).not.toHaveAttribute("data-tone");
});
