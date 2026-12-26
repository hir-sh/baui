import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { type ComponentProps, createRef } from "react";
import { expect, it, vi } from "vitest";

import PictureStage, { type Stage } from "./PictureStage";

const pictures = ["front", "side", "back"].map((name) => ({ alt: name, src: `/${name}.webp` }));
const labels = {
	previous: "Previous",
	next: "Next",
	position: (current: number, count: number) => `${String(current)} of ${String(count)}`,
};

// The row counts as still a moment after its last movement.
const quiet = (time = 230) =>
	act(
		() =>
			new Promise((resolve) => {
				setTimeout(resolve, time);
			}),
	);

const setup = (props: Partial<ComponentProps<typeof PictureStage>> = {}) => {
	const stage = createRef<Stage>();
	const onIndexChange = vi.fn();
	const view = (more = {}) => (
		<PictureStage
			{...{ index: 1, label: "Chair", labels, onIndexChange, pictures, stage }}
			{...{ ...props, ...more }}
		/>
	);
	const { rerender } = render(view());
	const row = screen.getByRole("list", { name: "Chair" });
	const scrollTo = vi.fn();
	Object.assign(row, { scrollTo });
	Array.from(row.children).forEach((slide, place) => {
		Object.defineProperty(slide, "offsetLeft", { configurable: true, value: place * 300 });
	});
	Object.defineProperty(row, "clientWidth", { configurable: true, value: 300 });
	return {
		onIndexChange,
		rerender: (more: object) => {
			rerender(view(more));
		},
		row,
		scrollTo,
		stage,
	};
};

it("scrolls to the picture before and after, and stays at both ends", async () => {
	const { rerender, row, scrollTo, stage } = setup();
	expect(row).toHaveAttribute("tabindex", "0");
	const [previous, next] = ["Previous", "Next"].map((name) => screen.getByRole("button", { name }));
	expect(previous).not.toHaveAttribute("aria-disabled");
	expect(previous?.firstElementChild).toHaveAttribute("data-toward", "start");
	expect(next?.firstElementChild).toHaveAttribute("data-toward", "end");
	await userEvent.click(screen.getByRole("button", { name: "Next" }));
	expect(scrollTo).toHaveBeenLastCalledWith({ left: 600 });
	rerender({ index: 2 });
	rerender({ index: 1 });
	await quiet();
	await userEvent.click(screen.getByRole("button", { name: "Previous" }));
	expect(scrollTo).toHaveBeenLastCalledWith({ left: 0 });
	stage.current?.show(1, "instant");
	expect(scrollTo).toHaveBeenLastCalledWith({ behavior: "instant", left: 300 });
	stage.current?.show(7);
	expect(scrollTo).toHaveBeenCalledTimes(3);
	for (const [index, name] of [
		[0, "Previous"],
		[2, "Next"],
	] as const) {
		rerender({ index });
		const button = screen.getByRole("button", { name });
		expect(button).toHaveAttribute("aria-disabled", "true");
		await userEvent.click(button);
	}
	expect(scrollTo).toHaveBeenCalledTimes(3);
});

it("counts a quick second press from where the first one leads", async () => {
	const { onIndexChange, rerender, row, scrollTo } = setup({ index: 0 });
	const next = screen.getByRole("button", { name: "Next" });
	await userEvent.click(next);
	await quiet(150);
	row.scrollLeft = 40;
	fireEvent.scroll(row);
	await quiet(150);
	expect(onIndexChange).not.toHaveBeenCalled();
	await userEvent.click(next);
	expect(scrollTo).toHaveBeenLastCalledWith({ left: 600 });
	await userEvent.click(next);
	expect(scrollTo, "There is no fourth picture").toHaveBeenCalledTimes(2);
	rerender({ index: 1 });
	await userEvent.click(screen.getByRole("button", { name: "Previous" }));
	expect(scrollTo, "Back from the third").toHaveBeenLastCalledWith({ left: 300 });
	rerender({ index: 0 });
	await quiet();
	await userEvent.click(next);
	expect(scrollTo).toHaveBeenLastCalledWith({ left: 300 });
});

it("tells which picture people see after a swipe, in both directions", () => {
	const { onIndexChange, row } = setup();
	expect(screen.getByText("2 of 3")).toHaveAttribute("aria-live", "polite");
	for (const [scrollLeft, place] of [
		[460, 2],
		[-600, 2],
		[100, 0],
	] as const) {
		row.scrollLeft = scrollLeft;
		fireEvent.scroll(row);
		expect(onIndexChange).toHaveBeenLastCalledWith(place);
	}
	row.scrollLeft = 310;
	fireEvent.scroll(row);
	expect(onIndexChange).toHaveBeenCalledTimes(3);
});

it("loads the first picture at once and passes the look on", () => {
	setup({ corner: <p>Corner</p>, fit: "contain", ratio: "wide", tone: "mint" });
	const images = screen.getAllByRole("img");
	expect(images.map((image) => image.getAttribute("loading"))).toEqual(["eager", "lazy", "lazy"]);
	expect(images[0]?.parentElement).toHaveAttribute("data-fit", "contain");
	expect(images[0]?.parentElement).toHaveAttribute("data-ratio", "wide");
	expect(images[0]?.parentElement).toHaveAttribute("data-tone", "mint");
	expect(screen.getByText("Corner")).toBeInTheDocument();
});

it("needs no arrows for one picture", () => {
	setup({ index: 0, pictures: pictures.slice(0, 1) });
	expect(screen.queryByRole("button")).not.toBeInTheDocument();
	expect(screen.queryByText("1 of 1")).not.toBeInTheDocument();
});
