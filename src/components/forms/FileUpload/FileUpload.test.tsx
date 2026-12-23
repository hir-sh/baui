import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { expect, it, vi } from "vitest";

import FileUpload from "./FileUpload";

// jsdom has no DataTransfer and no writable FileList. Browsers build both from DataTransfer.
class Transfer {
	readonly files: File[] = [];
	readonly items = { add: (file: File) => this.files.push(file) };
}
vi.stubGlobal("DataTransfer", Transfer);

// Pick files the way a browser would. File inputs accept only an empty value, which clears them.
const pick = (input: HTMLElement, files: File[]) => {
	let current = files;
	const replace = (next: File[]) => {
		current = next;
	};
	Object.defineProperties(input, {
		files: { configurable: true, get: () => current, set: replace },
		value: { configurable: true, set: replace.bind(undefined, []) },
	});
	fireEvent.change(input);
};

const sized = (name: string, size: number, type = "application/pdf") => {
	const file = new File([], name, { type, lastModified: 1 });
	Object.defineProperty(file, "size", { value: size });
	return file;
};
const names = (role: string) => screen.getAllByRole(role).map((element) => element.textContent);
const settle = () => act(() => new Promise((resolve) => setTimeout(resolve)));

it("keeps the native file target and hands the input to the current ref", async () => {
	const user = userEvent.setup();
	const ref = createRef<HTMLInputElement>();
	const other = createRef<HTMLInputElement>();
	const handleChange = vi.fn();
	const view = (target: typeof ref) => (
		<FileUpload ref={target} accept=".csv" aria-label="Orders" name="orders" multiple onChange={handleChange} />
	);
	const { rerender, unmount } = render(view(ref));
	const files = [new File(["A"], "a.csv"), new File(["B"], "b.csv")];
	const target = screen.getByLabelText("Orders");
	expect([target.getAttribute("type"), target.getAttribute("accept")]).toEqual(["file", ".csv"]);
	expect(target).toHaveClass("baui-input");
	expect(target).not.toHaveAttribute("aria-describedby");
	expect(document.querySelector(".baui-upload-hint")).toBeNull();
	await user.upload(target, files);
	expect(handleChange).toHaveBeenCalledTimes(1);
	expect(Array.from(ref.current?.files ?? [])).toEqual(files);
	expect(screen.getByRole("list")).not.toHaveAccessibleName();
	expect(screen.queryByRole("button")).toBeNull();
	rerender(view(other));
	expect([ref.current, other.current]).toEqual([null, target]);
	unmount();
	expect(other.current).toBeNull();
});

it("describes the drop zone and writes sizes in the inherited language, rounded into the next unit", () => {
	render(
		<div lang="de">
			<FileUpload aria-describedby="rules" aria-label="Receipts" listLabel="Ausgewählte Belege" multiple>
				Belege hier ablegen
			</FileUpload>
		</div>,
	);
	const zone = screen.getByLabelText("Receipts");
	expect(zone.getAttribute("aria-describedby")).toMatch(/^rules \S+-hint$/u);
	expect(screen.getByText("Belege hier ablegen")).toHaveClass("baui-upload-hint");
	const sizes = [0, 999, 1500, 999_499, 999_999, 2_500_000, 3e12];
	const picked = sizes.map((size, index) => sized(`${String(index)}.pdf`, size));
	pick(zone, picked);
	expect(screen.getByRole("list")).toHaveAccessibleName("Ausgewählte Belege");
	expect(names("listitem").join(" | ")).toBe(
		"0.pdf0 Byte | 1.pdf999 Byte | 2.pdf2 kB | 3.pdf999 kB | 4.pdf1 MB | 5.pdf2,5 MB | 6.pdf3.000\u00a0GB",
	);
	expect(screen.queryByRole("progressbar")).toBeNull();
	expect(zone).toBeValid();
});

it("removes a file and moves focus to the next remove button, the previous one, then the zone", async () => {
	const user = userEvent.setup();
	const handleChange = vi.fn();
	render(
		<FileUpload aria-label="Photos" removeLabel={(file) => `Remove ${file.name}`} multiple onChange={handleChange}>
			Drop photos
		</FileUpload>,
	);
	const zone = screen.getByLabelText<HTMLInputElement>("Photos");
	pick(zone, [sized("a.png", 1), sized("b.png", 2), sized("c.png", 3)]);
	await user.click(screen.getByRole("button", { name: "Remove a.png" }));
	expect(screen.getByRole("button", { name: "Remove b.png" })).toHaveFocus();
	expect(Array.from(zone.files ?? []).map((file) => file.name)).toEqual(["b.png", "c.png"]);
	expect(handleChange).toHaveBeenCalledTimes(2);
	await user.click(screen.getByRole("button", { name: "Remove c.png" }));
	expect(screen.getByRole("button", { name: "Remove b.png" })).toHaveFocus();
	await user.click(screen.getByRole("button", { name: "Remove b.png" }));
	expect(zone).toHaveFocus();
	expect(screen.queryByRole("list")).toBeNull();
	expect(handleChange).toHaveBeenCalledTimes(4);
	pick(zone, [sized("copy.pdf", 1), sized("copy.pdf", 1)]);
	await user.click(screen.getAllByRole("button", { name: "Remove copy.pdf" })[0] ?? zone);
	expect(screen.getAllByRole("listitem")).toHaveLength(1);
});

it("checks type, size and count, announces the first problem and blocks submission", () => {
	render(
		<FileUpload
			accept=".pdf, image/*,text/csv,"
			aria-label="Evidence"
			countError="Choose up to 3 files."
			maxFiles={3}
			maxSize={100}
			sizeError={(file) => `${file.name} is over 100 bytes.`}
			typeError={(file) => `${file.name} is not a PDF, image or CSV.`}
			multiple
		/>,
	);
	const zone = screen.getByLabelText<HTMLInputElement>("Evidence");
	pick(zone, [sized("NOTE.PDF", 10, ""), sized("photo", 10, "Image/PNG"), sized("list", 10, "text/csv")]);
	expect(zone).toBeValid();
	expect(screen.queryByRole("alert")).toBeNull();
	pick(zone, [
		sized("ok.pdf", 100),
		sized("big.pdf", 101),
		sized("style", 1, "text/css"),
		sized("disk", 1, "inode/x"),
	]);
	expect(names("alert")).toEqual(["Choose up to 3 files.", "big.pdf is over 100 bytes."]);
	expect(zone).toHaveAccessibleDescription(
		"Choose up to 3 files. big.pdf is over 100 bytes. style is not a PDF, image or CSV. disk is not a PDF, image or CSV.",
	);
	expect(zone).toHaveAttribute("aria-invalid", "true");
	expect(zone.validationMessage).toBe("Choose up to 3 files.");
	const flags = screen.getAllByRole("listitem").map((row) => row.getAttribute("data-invalid"));
	expect(flags).toEqual([null, "true", "true", "true"]);
	pick(zone, [sized("ok.pdf", 1), sized("data.zip", 10, "application/zip")]);
	expect(zone.validationMessage).toBe("data.zip is not a PDF, image or CSV.");
	expect(names("alert")).toEqual(["data.zip is not a PDF, image or CSV."]);
});

it("ignores limits without a message, takes any type for an empty accept and lets callers set validity", () => {
	render(
		<>
			<FileUpload accept=".pdf" aria-invalid="false" aria-label="Files" maxFiles={1} maxSize={1} multiple />
			<FileUpload
				accept=" , "
				aria-label="Any"
				typeError={() => "Wrong type."}
				{...{ "aria-invalid": undefined }}
			/>
		</>,
	);
	const files = screen.getByLabelText<HTMLInputElement>("Files");
	const any = screen.getByLabelText<HTMLInputElement>("Any");
	pick(files, [sized("a.txt", 5, "text/plain"), sized("b.txt", 5, "text/plain")]);
	pick(any, [sized("song.mp3", 1, "audio/mpeg")]);
	expect(screen.queryByRole("alert")).toBeNull();
	expect([files.validationMessage, any.validationMessage]).toEqual(["", ""]);
	expect(files).not.toHaveAttribute("aria-describedby");
	expect(files).toHaveAttribute("aria-invalid", "false");
	expect(any).not.toHaveAttribute("aria-invalid");
});

it("shows upload progress and server errors from the caller", () => {
	const uploads = new Map([
		["late.pdf", { progress: 0.4 }],
		["sent.pdf", { progress: 1 }],
		["lost.pdf", { error: "Server rejected it.", progress: 1 }],
		["big.pdf", { error: "Never sent." }],
	]);
	const files = [...uploads.keys()].map((name) => sized(name, name === "big.pdf" ? 50 : 5));
	const limit = { formatSize: (bytes: number) => `${String(bytes)} B`, maxSize: 10, sizeError: () => "Too big." };
	render(<FileUpload aria-label="Invoices" {...limit} status={(file) => uploads.get(file.name)} multiple />);
	pick(screen.getByLabelText("Invoices"), files);
	const bars = screen.getAllByRole("progressbar");
	expect(bars.map((bar) => bar.getAttribute("value"))).toEqual(["0.4", "1", "1"]);
	// A check replaces the bar of a finished upload. Screen readers still find it.
	expect(bars.map((bar) => bar.closest(".baui-sr") !== null)).toEqual([false, true, false]);
	expect(screen.getAllByRole("listitem")[0]).toHaveTextContent("late.pdf5 B");
	expect(names("alert")).toEqual(["Server rejected it.", "Too big."]);
});

it("marks the zone only while files are dragged over it and still calls the caller's handlers", () => {
	const handle = vi.fn<(event: { type: string }) => void>();
	const on = { onDragEnter: handle, onDragLeave: handle, onDrop: handle };
	const { container } = render(<FileUpload aria-label="Drop" {...on} />);
	const zone = screen.getByLabelText("Drop");
	const upload = container.firstElementChild;
	const files = { dataTransfer: { types: ["Files"] } };
	fireEvent.dragEnter(zone, { dataTransfer: { types: ["text/plain"] } });
	expect(upload).not.toHaveAttribute("data-dragging");
	fireEvent.dragEnter(zone, files);
	expect(upload).toHaveAttribute("data-dragging", "true");
	fireEvent.dragLeave(zone, files);
	expect(upload).not.toHaveAttribute("data-dragging");
	fireEvent.dragEnter(zone, files);
	fireEvent.drop(zone, files);
	expect(upload).not.toHaveAttribute("data-dragging");
	const types = handle.mock.calls.map(([event]) => event.type);
	expect(types).toEqual(["dragenter", "dragenter", "dragleave", "dragenter", "drop"]);
});

it("empties the list after a reset or a caller's clear, keeps it for a cancelled reset and stops listening", async () => {
	const uploaded = vi.fn(() => "");
	const clear = ({ currentTarget }: { currentTarget: HTMLInputElement }) => void (currentTarget.value = uploaded());
	const stop = (event: { preventDefault: () => void }) => {
		event.preventDefault();
	};
	const view = (cancel = false) => (
		<form aria-label="Claim" onReset={cancel ? stop : undefined}>
			<FileUpload aria-label="Proof" />
			<FileUpload aria-label="Instant" onChange={clear} />
		</form>
	);
	const { rerender, unmount } = render(view());
	const form = screen.getByRole<HTMLFormElement>("form");
	pick(screen.getByLabelText("Instant"), [sized("now.pdf", 1)]);
	expect(uploaded).toHaveBeenCalledOnce();
	expect(screen.queryByRole("list")).toBeNull();
	pick(screen.getByLabelText("Proof"), [sized("proof.pdf", 1)]);
	form.reset();
	await settle();
	expect(screen.queryByRole("list")).toBeNull();
	rerender(view(true));
	pick(screen.getByLabelText("Proof"), [sized("proof.pdf", 1)]);
	form.reset();
	await settle();
	expect(screen.getByRole("listitem")).toHaveTextContent("proof.pdf");
	const removed = vi.spyOn(form, "removeEventListener");
	unmount();
	expect(removed).toHaveBeenCalledWith("reset", expect.any(Function));
});

it("lists files picked before scripts loaded", () => {
	const tree = <FileUpload aria-label="Early" />;
	const container = document.body.appendChild(document.createElement("div"));
	container.innerHTML = renderToString(tree);
	const early = [sized("early.pdf", 1)];
	Object.defineProperty(within(container).getByLabelText("Early"), "files", { configurable: true, value: early });
	render(tree, { container, hydrate: true });
	expect(screen.getByRole("listitem")).toHaveTextContent("early.pdf");
});
