import { type ComponentPropsWithRef, type ReactElement, useEffect, useId, useState } from "react";

import IconButton from "@/components/actions/IconButton";
import Input from "@/components/forms/Input";
import Icon from "@/components/foundations/Icon";
import VisuallyHidden from "@/components/foundations/VisuallyHidden";
import { useField } from "@/hooks/useField";
import { classes } from "@/shared/classes";
import { describedBy } from "@/shared/content";
import { chain } from "@/shared/events";
import { check } from "@/shared/glyphs";

/** One thing a new password needs. */
export interface PasswordRule {
	/** What it needs, such as "At least 12 characters". */
	label: string;
	/** Whether a password has it. */
	test: (password: string) => boolean;
}

type PasswordFieldProps = Omit<ComponentPropsWithRef<"input">, "children" | "type"> & {
	/** Accessible name of the button that shows what was typed, such as "Show password". It stays the same while pressed. */
	showLabel: string;
	/** What a new password needs. Each line gets a check as soon as the typed text has it. */
	rules?: readonly PasswordRule[];
	/** What screen readers hear after a rule that is met, such as "done". */
	metLabel?: string;
};

const eye = "M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z";

/** Browsers offer to save a password only if it is one again when the form goes off. */
const useHideOnSubmit = (input: HTMLInputElement | null, setShown: (shown: boolean) => void) => {
	useEffect(() => {
		const form = input?.form;
		const hide = () => {
			setShown(false);
		};
		form?.addEventListener("submit", hide);
		return () => {
			form?.removeEventListener("submit", hide);
		};
	}, [input, setShown]);
};

const noRules: readonly PasswordRule[] = [];

const ruleList = (id: string, password: string, rules: readonly PasswordRule[], metLabel: string | undefined) => (
	<ul className="baui-password-rules" id={id}>
		{rules.map(({ label, test }) => {
			const met = test(password);
			return (
				<li key={label} data-met={met || undefined}>
					<Icon>{met ? <path d={check} /> : <circle cx="12" cy="12" r="2.5" />}</Icon>
					<span>
						{label}
						{met && metLabel !== undefined && <VisuallyHidden>{` ${metLabel}`}</VisuallyHidden>}
					</span>
				</li>
			);
		})}
	</ul>
);

/**
 * A native password input with a button that shows the text. Props and ref reach the input.
 *
 * @use Signing in, and choosing a new password.
 * @instead CodeField for the code from a message or an app.
 * @tip `autoComplete="current-password"` to sign in and `"new-password"` to choose one, so password managers help.
 * @tip Give `rules` for a new password only. Ask for length rather than for special characters.
 * @avoid Asking for the password twice. People can check it with the button.
 */
const PasswordField = ({
	className,
	metLabel,
	onChange,
	ref,
	rules = noRules,
	showLabel,
	style,
	...props
}: PasswordFieldProps): ReactElement => {
	const id = useId();
	const [shown, setShown] = useState(false);
	const [typed, setTyped] = useState(String(props.defaultValue ?? ""));
	const [input, attach] = useField(ref, () => {
		setTyped(String(props.defaultValue ?? ""));
	});
	useHideOnSubmit(input, setShown);
	const password = String(props.value ?? typed);
	return (
		<div className={classes("baui-password-field", className)} style={style}>
			<Input
				autoCapitalize="none"
				spellCheck={false}
				{...props}
				ref={attach}
				aria-describedby={describedBy(props["aria-describedby"], rules.length > 0 ? [{ id }] : [])}
				end={
					<IconButton
						aria-label={showLabel}
						aria-pressed={shown}
						disabled={props.disabled}
						variant="quiet"
						onClick={() => {
							setShown(!shown);
						}}
					>
						<Icon>
							<path d={eye} />
							<circle cx="12" cy="12" r="2.75" />
							{!shown && <path d="m4 4 16 16" />}
						</Icon>
					</IconButton>
				}
				type={shown ? "text" : "password"}
				onChange={chain((event) => {
					setTyped(event.currentTarget.value);
				}, onChange)}
			/>
			{rules.length > 0 && ruleList(id, password, rules, metLabel)}
		</div>
	);
};

export default PasswordField;
