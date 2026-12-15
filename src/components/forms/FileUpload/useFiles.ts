import {
	type ChangeEvent,
	type DragEvent,
	type InputHTMLAttributes,
	type Ref,
	useCallback,
	useRef,
	useState,
} from "react";

import { chain } from "@/shared/events";
import { shareRef } from "@/shared/refs";

type Replace = (kept: File[], next: HTMLElement | null | undefined) => void;
type Handlers = Pick<InputHTMLAttributes<HTMLInputElement>, "onChange" | "onDragEnter" | "onDragLeave" | "onDrop">;

const removeButton = (row: Element | null | undefined) => row?.querySelector("button");

// Removing one file has no native control. Rebuild the list and report it as a change.
const replacer =
	(input: HTMLInputElement): Replace =>
	(kept, next) => {
		const transfer = new DataTransfer();
		for (const file of kept) {
			transfer.items.add(file);
		}
		(next ?? input).focus();
		input.files = transfer.files;
		input.dispatchEvent(new Event("change", { bubbles: true }));
	};

// The browser drops files on the input itself. Only show that files are dragged over it.
const dragHandlers = (setDragging: (dragging: true | undefined) => void, handlers: Handlers) => {
	const stop = () => {
		setDragging(undefined);
	};
	return {
		onDragEnter: chain((event: DragEvent<HTMLInputElement>) => {
			setDragging(event.dataTransfer.types.includes("Files") ? true : undefined);
		}, handlers.onDragEnter),
		onDragLeave: chain(stop, handlers.onDragLeave),
		onDrop: chain(stop, handlers.onDrop),
	};
};

/** Mirror the input's own file list. Picks, drops, removals and form resets all go through it. */
export const useFiles = (ref: Ref<HTMLInputElement> | undefined, handlers: Handlers) => {
	const inputRef = useRef<HTMLInputElement>(null);
	const replaceRef = useRef<Replace>(undefined);
	const [list, setList] = useState<FileList | null>(null);
	const [dragging, setDragging] = useState<true>();
	const [locale, setLocale] = useState<string>();
	const attach = useCallback(
		(node: HTMLInputElement) => {
			inputRef.current = node;
			replaceRef.current = replacer(node);
			// Keep files picked before scripts loaded, and write sizes in the page's language.
			setList(node.files);
			setLocale(node.closest("[lang]")?.getAttribute("lang") ?? undefined);
			const form = node.form;
			// A reset clears the input after its event, unless a listener cancels it.
			const clear = (event: Event) => {
				setTimeout(() => {
					setList((current) => (event.defaultPrevented ? current : null));
				});
			};
			form?.addEventListener("reset", clear);
			const release = shareRef(ref, node);
			return () => {
				form?.removeEventListener("reset", clear);
				release();
			};
		},
		[ref],
	);
	const files = Array.from(list ?? []);
	// Read the list after the caller's handler, which may clear the input once it has the files.
	const read = (event: ChangeEvent<HTMLInputElement>) => {
		handlers.onChange?.(event);
		setList(event.currentTarget.files);
	};
	const drag = dragHandlers(setDragging, handlers);
	// Focus the next remove button, the previous one or the drop zone.
	const remove = (index: number, pressed: Element) => {
		const row = pressed.closest("li");
		const next = removeButton(row?.nextElementSibling) ?? removeButton(row?.previousElementSibling);
		replaceRef.current?.(
			files.filter((_, position) => position !== index),
			next,
		);
	};
	return { attach, drag, dragging, files, inputRef, locale, read, remove };
};
