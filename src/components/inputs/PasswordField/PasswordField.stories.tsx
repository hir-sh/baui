import { example, translated } from "@stories/example";

import Field from "@/components/forms/Field";
import Panel from "@/components/layout/Panel";

import PasswordField from "./PasswordField";

export default { title: "Inputs/PasswordField", component: PasswordField };

const long = (text: string) => text.length >= 12;
const mixed = (text: string) => /\d/u.test(text);

export const Playground = example(
	"PasswordField",
	{
		showLabel: "Show password",
		metLabel: "done",
		autoComplete: "new-password",
		defaultValue: "green window",
		rules: [
			{ label: "At least 12 characters", test: long },
			{ label: "A number", test: mixed },
		],
		disabled: false,
	},
	(props) => (
		<Panel dir={props.dir} lang={props.lang} style={{ maxInlineSize: "26rem" }}>
			<Field label={props.lang === "ar" ? "كلمة المرور" : "New password"}>
				{(control) => <PasswordField {...props} {...control} />}
			</Field>
		</Panel>
	),
);

export const Translated = translated(Playground, {
	showLabel: "إظهار كلمة المرور",
	metLabel: "تم",
	rules: [
		{ label: "١٢ حرفًا على الأقل", test: long },
		{ label: "رقم واحد", test: mixed },
	],
});
