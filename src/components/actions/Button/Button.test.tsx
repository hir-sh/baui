import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { expect, it, vi } from "vitest";

import Button from "./Button";

it("only submits on request and exposes the real submitter", async () => {
	const user = userEvent.setup();
	const submit = vi.fn();
	const ref = createRef<HTMLButtonElement>();
	render(
		<form
			onSubmit={(event) => {
				event.preventDefault();
				submit(event.nativeEvent.submitter);
			}}
		>
			<Button className="custom">Inspect</Button>
			<Button ref={ref} type="submit" variant="primary">
				Save
			</Button>
		</form>,
	);
	const inspect = screen.getByRole("button", { name: "Inspect" });
	expect(inspect).toHaveAttribute("type", "button");
	expect(inspect.className).toBe("baui-action custom");
	await user.click(inspect);
	expect(submit).not.toHaveBeenCalled();
	const save = screen.getByRole("button", { name: "Save" });
	expect(save).toHaveAttribute("data-variant", "primary");
	await user.click(save);
	expect(submit).toHaveBeenCalledWith(ref.current);
});

it("keeps a busy submit focused and ignores clicks and implicit submission until it finishes", async () => {
	const user = userEvent.setup();
	const submit = vi.fn((event: SubmitEvent) => {
		event.preventDefault();
	});
	const click = vi.fn();
	// A delegated handler, as on a clickable row or card.
	const row = vi.fn();
	document.addEventListener("click", row);
	const form = (loading: boolean) => (
		<form
			onSubmit={(event) => {
				submit(event.nativeEvent);
			}}
		>
			<input aria-label="Name" />
			<Button loading={loading} type="submit" variant="primary" onClick={click}>
				Save
			</Button>
		</form>
	);
	const { rerender } = render(form(true));
	const save = screen.getByRole("button", { name: "Save" });
	expect(save).toHaveAttribute("aria-busy", "true");
	expect(save).toHaveAttribute("aria-disabled", "true");
	expect(save).toBeEnabled();
	await user.click(save);
	expect(row).not.toHaveBeenCalled();
	expect(save).toHaveFocus();
	await user.type(screen.getByRole("textbox"), "Ada{Enter}");
	expect(click).not.toHaveBeenCalled();
	expect(submit).not.toHaveBeenCalled();
	row.mockClear();
	rerender(form(false));
	expect(save).not.toHaveAttribute("aria-busy");
	expect(save).not.toHaveAttribute("aria-disabled");
	await user.click(save);
	expect(click).toHaveBeenCalledOnce();
	expect(row).toHaveBeenCalledOnce();
	expect(submit).toHaveBeenCalledOnce();
	document.removeEventListener("click", row);
});

it("announces the busy state through a status region that exists beforehand", () => {
	const save = (loading: boolean) => (
		<Button disabled={loading} loading={loading} loadingLabel="Saving">
			Save
		</Button>
	);
	const { rerender } = render(save(false));
	const status = screen.getByRole("status");
	expect(status).toBeEmptyDOMElement();
	expect(status.parentElement).toHaveClass("baui-sr");
	rerender(save(true));
	expect(status).toHaveTextContent("Saving");
	const button = screen.getByRole("button", { name: "Save" });
	expect(button).toBeDisabled();
	expect(button).toHaveAttribute("aria-busy", "true");
	rerender(<Button loading>Save</Button>);
	expect(screen.queryByRole("status")).not.toBeInTheDocument();
});

it("places icons around the text and stretches only on request", () => {
	render(
		<>
			<Button endIcon={<svg data-slot="end" />} startIcon={<svg data-slot="start" />} fullWidth>
				Export
			</Button>
			<Button aria-busy="false">Plain</Button>
		</>,
	);
	const exportButton = screen.getByRole("button", { name: "Export" });
	expect(exportButton).toHaveAttribute("data-full-width", "true");
	expect(exportButton.firstElementChild).toHaveAttribute("data-slot", "start");
	expect(exportButton.lastElementChild).toHaveAttribute("data-slot", "end");
	expect(exportButton.childNodes[1]).toHaveTextContent("Export");
	const plain = screen.getByRole("button", { name: "Plain" });
	expect(plain).not.toHaveAttribute("data-full-width");
	expect(plain).toHaveAttribute("aria-busy", "false");
});
