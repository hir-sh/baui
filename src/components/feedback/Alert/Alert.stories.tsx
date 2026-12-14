import "@stories/forma/layout.css";

import { example } from "@stories/example";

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
