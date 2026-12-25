import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { expect, it } from "vitest";

import Avatar from "@/components/media/Avatar";

import AvatarGroup from "./AvatarGroup";

const faces = ["Ines Moreau", "Sam Okafor"].map((name) => <Avatar key={name} alt={name} />);

it("reads each face by its own name and then how many more there are", () => {
	const ref = createRef<HTMLSpanElement>();
	const { container } = render(
		<AvatarGroup ref={ref} className="team" count={3} countLabel="3 more people" id="team" size="lg">
			{faces}
		</AvatarGroup>,
	);
	const group = ref.current;
	expect(group).toBe(container.firstElementChild);
	expect(group).toHaveClass("baui-avatar-group", "team");
	expect(group).toHaveAttribute("id", "team");
	expect(group).toHaveAttribute("data-size", "lg");
	expect(group).not.toHaveAttribute("role");
	expect(screen.getAllByRole("img").map((face) => face.getAttribute("aria-label"))).toEqual([
		"Ines Moreau",
		"Sam Okafor",
	]);
	expect(screen.getByText("+3")).toHaveAttribute("aria-hidden", "true");
	expect(screen.getByText("+3")).toHaveAttribute("dir", "auto");
	expect(screen.getByText("3 more people")).toHaveClass("baui-sr");
});

it("is one picture with one name when the group has a name", () => {
	render(<AvatarGroup aria-label="Ines, Sam and 3 others">{faces}</AvatarGroup>);
	expect(screen.getByLabelText("Ines, Sam and 3 others")).toHaveAttribute("role", "img");
});

it("reads the number itself when it has no words of its own", () => {
	const { container } = render(<AvatarGroup count="٣">{faces}</AvatarGroup>);
	expect(screen.getByText("+٣")).not.toHaveAttribute("aria-hidden");
	expect(screen.getByText("+٣")).not.toHaveAttribute("dir");
	expect(container.querySelector(".baui-sr")).toBeNull();
});

it("shows no number for a zero, false, empty or absent count", () => {
	for (const count of [0, false, "", undefined]) {
		const { container, unmount } = render(
			<AvatarGroup count={count} countLabel="Nobody else">
				{faces}
			</AvatarGroup>,
		);
		expect(container.firstElementChild?.children).toHaveLength(2);
		unmount();
	}
});
