import type { ComponentPropsWithRef, ReactElement, ReactNode } from "react";

import Icon from "@/components/foundations/Icon";
import { classes } from "@/shared/classes";

type SelectProps = ComponentPropsWithRef<"select"> &
	(
		| { variant?: never; icon?: never; indicator?: never }
		| { variant: "period" | "filter"; icon: ReactNode; indicator?: ReactElement; multiple?: false; size?: 1 }
	);

/** Pass native options. Period and filter triggers reserve room for an icon and a stable label width. */
const Select = ({ className, icon, indicator, variant, ...props }: SelectProps): ReactElement => {
	const select = <select {...props} className={classes("baui-select", className)} />;
	if (variant === undefined) {
		return select;
	}
	return (
		<span className="baui-picker" data-variant={variant} dir={props.dir}>
			<span aria-hidden="true">{icon}</span>
			{select}
			{indicator ?? (
				<Icon>
					<path d="m6 9 6 6 6-6" />
				</Icon>
			)}
		</span>
	);
};

export default Select;
