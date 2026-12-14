import { type ComponentPropsWithRef, useId } from "react";

import Input from "@/components/forms/Input";
import { classes } from "@/shared/classes";

type SuggestionsProps = Omit<ComponentPropsWithRef<"input">, "children" | "list" | "type"> & {
	type?: "text" | "search" | "email" | "tel" | "url" | "number";
	/** Localized suggestions. The submitted value is the text the user enters. */
	options: readonly { value: string; label?: string }[];
	listProps?: Omit<ComponentPropsWithRef<"datalist">, "children">;
};

/** Autocomplete with a native datalist and free text fallback. Use Select when only listed values are valid. */
const Suggestions = ({ className, listProps, options, type = "text", ...props }: SuggestionsProps) => {
	const generatedId = useId();
	const id = listProps?.id ?? generatedId;
	return (
		<>
			<Input {...props} className={classes("baui-suggestions", className)} list={id} type={type} />
			<datalist {...listProps} id={id}>
				{options.map(({ label, value }) => (
					<option key={value} value={value}>
						{label ?? value}
					</option>
				))}
			</datalist>
		</>
	);
};

export default Suggestions;
