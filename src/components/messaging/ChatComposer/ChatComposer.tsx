import { type ComponentPropsWithRef, type ReactNode } from "react";

import Textarea from "@/components/forms/Textarea";
import { classes } from "@/shared/classes";

type ComposerProps = ComponentPropsWithRef<"form"> & {
	label: ReactNode;
	field: ComponentPropsWithRef<"textarea"> & { name: string };
};

/** Pass a form action, a named textarea field and submit or attachment buttons as children. */
const ChatComposer = ({ children, className, field, label, ...props }: ComposerProps) => (
	<form className={classes("baui-chat-composer", className)} {...props}>
		<label>
			{label}
			<Textarea rows={2} {...field} />
		</label>
		{children}
	</form>
);

export default ChatComposer;
