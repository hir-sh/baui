import { type ReactNode, type RefObject, useEffect, useRef } from "react";

import * as Ui from "../../src";
import { useText } from "./text";

/** What stands in a text field, without spaces around it. */
export const textOf = (data: FormData, name: string) => {
	const value = data.get(name);
	return typeof value === "string" ? value.trim() : "";
};

interface FormProps {
	action: (data: FormData) => void;
	children: ReactNode;
	heading: string;
	id: string;
	onClose: () => void;
	open: boolean;
	submit: string;
	/** A dialog for a quick entry, or a drawer that leaves the page in view. */
	as?: "dialog" | "drawer";
	description?: string;
	/** What has the focus afterwards, where the button that opened the form can be gone. */
	returnFocus?: RefObject<HTMLElement | null>;
}

/** A form that opens over the page. Its button stays in view while the fields scroll. */
export const PanelForm = ({
	action,
	as = "dialog",
	children,
	description,
	heading,
	id,
	onClose,
	open,
	returnFocus,
	submit,
}: FormProps) => {
	const { say } = useText();
	const formRef = useRef<HTMLFormElement>(null);
	useEffect(() => {
		if (!open) {
			formRef.current?.reset();
		}
	}, [open]);
	const Frame = as === "dialog" ? Ui.Dialog : Ui.Drawer;
	return (
		<Frame
			closeLabel={say("Close", "إغلاق")}
			description={description}
			footer={
				<Ui.Button form={id} type="submit">
					{submit}
				</Ui.Button>
			}
			heading={heading}
			open={open}
			returnFocus={returnFocus}
			modal
			onOpenChange={(next) => {
				if (!next) {
					onClose();
				}
			}}
		>
			<form
				ref={formRef}
				id={id}
				noValidate
				onSubmit={(event) => {
					// Without this the fields would lose their text when something is missing.
					event.preventDefault();
					action(new FormData(event.currentTarget));
				}}
			>
				<Ui.Stack>{children}</Ui.Stack>
			</form>
		</Frame>
	);
};
