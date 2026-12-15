import "@stories/forma/layout.css";

import { example } from "@stories/example";
import { fn } from "storybook/test";

import Button from "@/components/actions/Button";
import Field from "@/components/forms/Field";
import Input from "@/components/forms/Input";
import Heading from "@/components/foundations/Heading";
import Panel from "@/components/layout/Panel";
import Stack from "@/components/layout/Stack";

import Alert from "./Alert";

export default { title: "Feedback/Alert", component: Alert };

export const Playground = example(
	"Alert",
	{ tone: "error", children: "Enter an email address to send the report." },
	({ id = "recipient-notice", ...props }) => (
		<Panel
			aria-labelledby="report-title"
			className="store"
			dir={props.dir}
			lang={props.lang}
			style={{ maxInlineSize: "32rem" }}
		>
			<Stack gap="md">
				<Heading id="report-title">{props.lang === "ar" ? "إنشاء تقرير" : "Create a report"}</Heading>
				<Field label={props.lang === "ar" ? "بريد المستلم" : "Recipient email"}>
					{(control) => (
						<Input
							key={props.tone}
							{...control}
							aria-describedby={id}
							aria-invalid={props.tone === "error"}
							defaultValue={props.tone === "warning" ? "sales@forma.shop" : ""}
							type="email"
						/>
					)}
				</Field>
				<Alert {...props} id={id} />
			</Stack>
		</Panel>
	),
	{
		actions: {
			control: "select",
			options: ["None", "Retry"],
			mapping: { None: undefined, Retry: <Button>Retry</Button> },
		},
		onDismiss: { control: "select", options: ["Log", "None"], mapping: { Log: fn(), None: undefined } },
	},
);

export const Translated = {
	...Playground,
	name: "Translated warning",
	args: {
		dir: "rtl",
		lang: "ar",
		tone: "warning",
		children: "أُرسل هذا التقرير اليوم بالفعل. تحقّق من عنوان البريد الإلكتروني للمستلم قبل إرسال التقرير مرة أخرى.",
	},
};

/** A heading, a fix and a dismiss button for errors people can act on or set aside. */
export const Actions = {
	...Playground,
	args: {
		...Playground.args,
		actions: <Button variant="secondary">Retry sending</Button>,
		children: "The mail server did not answer. Your report is saved as a draft.",
		dismissLabel: "Dismiss",
		heading: "Report not sent",
		onDismiss: fn(),
	},
};
