import type { MouseEvent, ReactElement, ReactNode } from "react";

import IconButton from "@/components/actions/IconButton";
import Icon from "@/components/foundations/Icon";

interface EditorToolProps {
	disabled?: boolean | undefined;
	/** The lines of the symbol, or an Icon of the app. */
	icon: ReactNode;
	/** What does the same together with Control, or Command on a Mac. */
	keys?: string | undefined;
	label: string;
	/** Whether the caret stands in what the tool makes. Leave it out for a tool that only does something once. */
	pressed?: boolean | undefined;
	onPress: () => void;
}

// The text keeps the focus and its selection while a pointer presses a tool.
const stay = (event: MouseEvent) => {
	event.preventDefault();
};

/** One symbol in the toolbar of a RichText. */
const EditorTool = ({ disabled, icon, keys, label, onPress, pressed }: EditorToolProps): ReactElement => (
	<IconButton
		aria-keyshortcuts={keys === undefined ? undefined : `Control+${keys} Meta+${keys}`}
		aria-label={label}
		aria-pressed={pressed}
		className="baui-editor-tool"
		disabled={disabled}
		tip={label}
		variant="quiet"
		onClick={onPress}
		onMouseDown={stay}
	>
		{typeof icon === "string" ? (
			<Icon>
				<path d={icon} />
			</Icon>
		) : (
			icon
		)}
	</IconButton>
);

export default EditorTool;
