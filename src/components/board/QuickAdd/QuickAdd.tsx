import { type KeyboardEvent, type ReactElement, type Ref, useEffect, useRef, useState } from "react";

import Button from "@/components/actions/Button";
import Input from "@/components/forms/Input";
import Icon from "@/components/foundations/Icon";
import Cluster from "@/components/layout/Cluster";

/** Translated texts of the field that adds a card. */
export interface QuickAddLabels {
	/** The button below a column, such as "Add task". */
	open: string;
	/** Name of the field, such as "Title of the task". */
	field: string;
	/** Adds what people typed, such as "Add". */
	confirm: string;
	/** Closes the field, such as "Cancel". */
	cancel: string;
}

interface QuickAddProps {
	labels: QuickAddLabels;
	onAdd: (title: string) => void;
}

const plus = () => (
	<Icon>
		<path d="M12 6v12M6 12h12" />
	</Icon>
);

const opener = (ref: Ref<HTMLButtonElement>, label: string, onClick: () => void) => (
	<Button ref={ref} className="baui-quick-add" startIcon={plus()} variant="quiet" onClick={onClick}>
		{label}
	</Button>
);

// The button and the field take each other's place, so the focus moves along. It stays where it is on load.
const useFollowingFocus = (open: boolean | undefined) => {
	const openerRef = useRef<HTMLButtonElement>(null);
	const inputRef = useRef<HTMLInputElement>(null);
	useEffect(() => {
		if (open !== undefined) {
			(open ? inputRef : openerRef).current?.focus();
		}
	}, [open]);
	return { inputRef, openerRef };
};

/** Adds cards at the end of a column of a Board. The field stays open for the next one until people close it. */
const QuickAdd = ({ labels, onAdd }: QuickAddProps): ReactElement => {
	const [open, setOpen] = useState<boolean>();
	const [title, setTitle] = useState("");
	const { inputRef, openerRef } = useFollowingFocus(open);
	const close = () => {
		setOpen(false);
		setTitle("");
	};
	const add = () => {
		if (title.trim() !== "") {
			onAdd(title.trim());
			setTitle("");
		}
		inputRef.current?.focus();
	};
	const onKeyDown = (event: KeyboardEvent) => {
		if (event.key === "Escape") {
			// It closes the field, not the Drawer or Dialog around the board.
			event.preventDefault();
			close();
		}
	};
	if (open !== true) {
		return opener(openerRef, labels.open, () => {
			setOpen(true);
		});
	}
	return (
		<form
			className="baui-quick-add"
			onSubmit={(event) => {
				event.preventDefault();
				add();
			}}
		>
			<Input
				ref={inputRef}
				aria-label={labels.field}
				autoComplete="off"
				placeholder={labels.field}
				value={title}
				onChange={({ currentTarget }) => {
					setTitle(currentTarget.value);
				}}
				onKeyDown={onKeyDown}
			/>
			<Cluster gap="sm">
				<Button type="submit" variant="secondary" onKeyDown={onKeyDown}>
					{labels.confirm}
				</Button>
				<Button variant="quiet" onClick={close} onKeyDown={onKeyDown}>
					{labels.cancel}
				</Button>
			</Cluster>
		</form>
	);
};

export default QuickAdd;
