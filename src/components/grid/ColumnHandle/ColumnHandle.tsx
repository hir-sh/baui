import { type ComponentProps, type KeyboardEvent, type PointerEvent, useLayoutEffect, useRef, useState } from "react";

import { rowSteps, shortcut } from "@/shared/rove";

import { textScale, widthOf, widthsBeside } from "./measure";

interface ColumnHandleProps {
	/** Name of the handle, such as "Width of Price". */
	label: string;
	/** Runs with each width while people drag, in pixels at a text size of 100%, and with those of all cells in the row. Undefined puts back the width from before. */
	onDrag: (width: number | undefined, cells: readonly number[]) => void;
	/** Runs with the width people choose. Undefined asks for the first width. */
	onResize: (width: number | undefined, cells: readonly number[]) => void;
}

const [narrowest, widest] = [48, 960];
const step = 16;

const fit = (width: number) => Math.round(Math.min(Math.max(width, narrowest), widest));

// The width that a drag has reached, and where the pointer was at its start.
interface Drag {
	at: number;
	width: number;
}

const reached = ({ at, width }: Drag, { clientX, currentTarget }: PointerEvent) =>
	fit(width + ((clientX - at) * rowSteps(currentTarget).ArrowRight) / textScale());

// Arrow keys move the line, and Enter asks for the first width. Other keys are not ours.
const typed = (event: KeyboardEvent) => {
	const steps: Partial<Record<string, number>> = { ...rowSteps(event.currentTarget), Enter: Number.NaN };
	const move = shortcut(event) ? undefined : steps[event.key];
	return move === undefined
		? undefined
		: { width: Number.isNaN(move) ? undefined : fit(widthOf(event.currentTarget) + move * step) };
};

// Every change of a width renders the header again. Focus covers the rest, such as a new window size.
const useWidth = () => {
	const [width, setWidth] = useState(0);
	const lineRef = useRef<HTMLHRElement>(null);
	const measure = () => {
		setWidth(widthOf(lineRef.current));
	};
	useLayoutEffect(measure);
	return { lineRef, measure, width };
};

const useDrag = (onDrag: ColumnHandleProps["onDrag"]) => {
	const dragRef = useRef<Drag>(undefined);
	const stop = () => {
		const drag = dragRef.current;
		dragRef.current = undefined;
		if (drag) {
			onDrag(undefined, []);
		}
		return drag;
	};
	return { dragRef, stop };
};

/** The line at the end of a column's header, which sets how wide the column is. */
const ColumnHandle = ({ label, onDrag, onResize }: ColumnHandleProps) => {
	const { lineRef, measure, width } = useWidth();
	const { dragRef, stop } = useDrag(onDrag);
	// With focus and a value, a separator is a control.
	const control: ComponentProps<"hr"> = {
		tabIndex: 0,
		onDoubleClick: () => {
			onResize(undefined, []);
		},
		onFocus: measure,
		onKeyDown: (event) => {
			// During a drag it ends only that, not the dialog around the table.
			if (event.key === "Escape" && stop()) {
				event.preventDefault();
			}
			const next = typed(event);
			if (next) {
				event.preventDefault();
				onResize(next.width, widthsBeside(event.currentTarget));
			}
		},
		onPointerCancel: stop,
		onPointerDown: (event) => {
			if (event.button === 0) {
				event.currentTarget.setPointerCapture(event.pointerId);
				dragRef.current = { at: event.clientX, width: widthOf(event.currentTarget) };
			}
		},
		onPointerMove: (event) => {
			if (dragRef.current) {
				onDrag(reached(dragRef.current, event), widthsBeside(event.currentTarget));
			}
		},
		onPointerUp: (event) => {
			const drag = stop();
			// A press that ends where it began, such as the first of two, leaves the width alone.
			if (drag && drag.at !== event.clientX) {
				onResize(reached(drag, event), widthsBeside(event.currentTarget));
			}
		},
	};
	return (
		<hr
			{...control}
			ref={lineRef}
			aria-label={label}
			aria-orientation="vertical"
			aria-valuemax={widest}
			aria-valuemin={narrowest}
			aria-valuenow={fit(width)}
			className="baui-column-handle"
		/>
	);
};

export default ColumnHandle;
