import { act, fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import type { ComponentProps, MouseEvent, ReactNode } from "react";
import { createPortal } from "react-dom";
import { expect, it, vi } from "vitest";

import DataTable from "@/components/data/DataTable";

const log = vi.fn();
const press = (event: MouseEvent) => {
	event.preventDefault();
	const held = (["altKey", "ctrlKey", "metaKey", "shiftKey"] as const).filter((key) => event[key]);
	// A press that the app stops must not follow the link after all.
	if (event.nativeEvent.defaultPrevented) {
		log(event.currentTarget.textContent, held.join());
	}
};

const table = (props: Partial<ComponentProps<typeof DataTable>> = {}) => (
	<DataTable aria-label="Orders" pressableRows {...props}>
		<thead>
			<tr>
				<th>
					Name <button type="button">Sort</button>
				</th>
			</tr>
		</thead>
		<tbody>
			<tr>
				<td data-cell="select">Box</td>
				<th scope="row">
					<a href="/lamp" onClick={press}>
						Lamp
					</a>
				</th>
				<td>
					Ships <b>tomorrow</b> <button type="button">Copy</button>
				</td>
			</tr>
			<tr>
				<th scope="row">
					<button type="button" onClick={press}>
						Mug
					</button>
				</th>
				<td>Ships today</td>
			</tr>
			<tr>
				<td>
					No name
					<table>
						<tbody>
							<tr>
								<th>
									<a href="/inner" onClick={press}>
										Inner
									</a>
								</th>
							</tr>
						</tbody>
					</table>
				</td>
			</tr>
			<tr>
				<td data-cell="detail">More about Mug</td>
			</tr>
		</tbody>
	</DataTable>
);

const line = (cell: ReactNode, scope = "row") => (
	<tbody>
		<tr>
			<th scope={scope}>
				<a href="/lamp" onClick={press}>
					Lamp
				</a>
			</th>
			<td>{cell}</td>
		</tr>
	</tbody>
);

const setup = (props?: Partial<ComponentProps<typeof DataTable>>) => {
	log.mockClear();
	const { container } = render(table(props));
	return { container, user: userEvent.setup() };
};

it("passes a press in a row on to the link or button that names it", async () => {
	const { user } = setup();
	expect(screen.getByRole("table", { name: "Orders" })).toHaveAttribute("data-pressable", "true");
	await user.click(screen.getByText("tomorrow"));
	expect(log).toHaveBeenCalledExactlyOnceWith("Lamp", "");
	await user.click(screen.getByRole("link", { name: "Lamp" }));
	expect(log, "The link takes its own press once").toHaveBeenCalledTimes(2);
	for (const key of ["altKey", "ctrlKey", "metaKey", "shiftKey"]) {
		fireEvent.click(screen.getByText("Ships today"), { [key]: true });
		expect(log, "A button gets the held keys").toHaveBeenLastCalledWith("Mug", key);
	}
});

it("leaves presses on controls, their cells, details and nameless rows alone", async () => {
	const { user } = setup();
	render(<DataTable pressableRows>{line("Two kinds", "rowgroup")}</DataTable>);
	for (const text of ["Box", "Copy", "No name", "More about Mug", "Two kinds", "Sort"]) {
		await user.click(screen.getByText(text));
	}
	expect(log).not.toHaveBeenCalled();
});

it("reaches the rows of a table that takes focus itself, but not its header", async () => {
	const { user } = setup({ tabIndex: 0 });
	const sort = vi.fn();
	screen.getByRole("button", { name: "Sort" }).addEventListener("click", sort);
	await user.click(screen.getByText("Name"));
	expect(sort).not.toHaveBeenCalled();
	await user.click(screen.getByText("tomorrow"));
	expect(log).toHaveBeenCalledOnce();
});

it("does nothing until it is asked to, or once the app took the press", async () => {
	const onClick = vi.fn((event: MouseEvent) => {
		event.preventDefault();
	});
	const { user } = setup({ onClick });
	await user.click(screen.getByText("tomorrow"));
	expect(onClick).toHaveBeenCalledOnce();
	expect(log).not.toHaveBeenCalled();
	render(<DataTable aria-label="Plain">{line("Ships soon")}</DataTable>);
	expect(screen.getByRole("table", { name: "Plain" })).not.toHaveAttribute("data-pressable");
	await user.click(screen.getByText("Ships soon"));
	expect(log).not.toHaveBeenCalled();
});

it("ignores a press in something that a row shows elsewhere on the page", async () => {
	log.mockClear();
	// React also reports a press in a portal to the table around it.
	const elsewhere = createPortal(<table>{line("Elsewhere")}</table>, document.body);
	render(<DataTable pressableRows>{line(elsewhere)}</DataTable>);
	await userEvent.click(screen.getByText("Elsewhere"));
	expect(log).not.toHaveBeenCalled();
});

it("opens the link in a new tab with a held key, and drops the mark of the pressed cell", () => {
	const open = vi.spyOn(globalThis, "open").mockReturnValue(null);
	setup();
	const text = screen.getByText("tomorrow");
	for (const key of ["ctrlKey", "metaKey", "shiftKey"]) {
		open.mockClear();
		getSelection()?.selectAllChildren(text);
		fireEvent.click(text, { [key]: true });
		expect(open, `With ${key}`).toHaveBeenCalledExactlyOnceWith("http://localhost:3000/lamp", "_blank", "noopener");
		expect(getSelection()?.isCollapsed ?? true, `With ${key}`).toBe(true);
	}
	expect(log).not.toHaveBeenCalled();
});

it("lets people mark the text of a row", () => {
	setup();
	const text = screen.getByText("tomorrow");
	getSelection()?.selectAllChildren(text);
	fireEvent.click(text);
	expect(log).not.toHaveBeenCalled();
	getSelection()?.selectAllChildren(screen.getByText("Ships today"));
	fireEvent.click(text);
	expect(log, "Marked text in another row is no reason").toHaveBeenCalledOnce();
	getSelection()?.collapse(text);
	fireEvent.click(text);
	expect(log, "A caret marks nothing").toHaveBeenCalledTimes(2);
	getSelection()?.removeAllRanges();
});

it("does nothing more with a press that closes a popover", () => {
	const onPointerDownCapture = vi.fn();
	setup({ onPointerDownCapture });
	const panel = document.body.appendChild(document.createElement("div"));
	panel.setAttribute("popover", "auto");
	let open = true;
	const matches = panel.matches.bind(panel);
	Object.assign(panel, {
		hidePopover: vi.fn(),
		matches: (selector: string) => (selector === ":popover-open" ? open : matches(selector)),
	});
	const text = screen.getByText("tomorrow");
	const pressText = ({ closes }: { closes: boolean }) => {
		open = true;
		fireEvent.pointerDown(text);
		open = !closes;
		fireEvent.click(text);
	};
	pressText({ closes: true });
	expect(onPointerDownCapture).toHaveBeenCalledOnce();
	expect(log).not.toHaveBeenCalled();
	fireEvent.click(text);
	expect(log, "A click without a pointer, as from a screen reader, is a press of its own").toHaveBeenCalledOnce();
	pressText({ closes: false });
	expect(log, "A popover around the table stays open").toHaveBeenCalledTimes(2);
	panel.setAttribute("popover", "manual");
	pressText({ closes: true });
	expect(log, "A message that leaves by itself is no reason").toHaveBeenCalledTimes(3);
	panel.remove();
});

it("passes a press on in a browser without popovers", async () => {
	const { user } = setup();
	const onError = vi.fn();
	addEventListener("error", onError);
	const panel = document.body.appendChild(document.createElement("div"));
	panel.setAttribute("popover", "");
	const matches = panel.matches.bind(panel);
	Object.assign(panel, {
		matches: (selector: string) => {
			if (selector === ":popover-open") {
				throw new SyntaxError("Unknown selector");
			}
			return matches(selector);
		},
	});
	await user.click(screen.getByText("tomorrow"));
	expect(log).toHaveBeenCalledOnce();
	expect(onError).not.toHaveBeenCalled();
	removeEventListener("error", onError);
	panel.remove();
});

it("scrolls a control of the header into view when the keyboard reaches it", async () => {
	const onFocus = vi.fn();
	const { user } = setup({ onFocus });
	const sort = screen.getByRole("button", { name: "Sort" });
	// The area around the table takes focus first.
	await user.tab();
	await user.tab();
	expect(sort, "A page that cannot scroll is fine too").toHaveFocus();
	act(() => {
		sort.blur();
	});
	const scrollIntoView = vi.fn();
	Object.assign(sort, { scrollIntoView });
	await user.tab();
	await user.tab();
	expect(scrollIntoView).toHaveBeenCalledExactlyOnceWith({ block: "nearest", inline: "nearest" });
	expect(onFocus).toHaveBeenCalledTimes(2);
	const link = Object.assign(screen.getByRole("link", { name: "Lamp" }), { scrollIntoView });
	act(() => {
		link.focus();
	});
	expect(scrollIntoView, "Rows scroll as usual").toHaveBeenCalledOnce();
});
