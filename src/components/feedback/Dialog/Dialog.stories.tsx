import { example } from "@stories/example";
import { type ComponentProps, useId } from "react";

import Button from "@/components/actions/Button";
import Heading from "@/components/foundations/Heading";
import Cluster from "@/components/layout/Cluster";
import Panel from "@/components/layout/Panel";

import Dialog from "./Dialog";

export default { title: "Feedback/Dialog", component: Dialog };

const Modal = ({ id, ...props }: ComponentProps<typeof Dialog>) => {
	const generatedId = useId();
	const target = id ?? generatedId;
	const ar = props.lang === "ar";
	return (
		<Panel aria-labelledby="order" dir={props.dir} lang={props.lang} style={{ maxInlineSize: "32rem" }}>
			<Cluster justify="between">
				<Heading id="order">{ar ? "الطلب رقم ١٠٤٢" : "Order #1042"}</Heading>
				<Button command="show-modal" commandfor={target}>
					{ar ? "مراجعة الشحنة" : "Review shipment"}
				</Button>
			</Cluster>
			<Dialog id={target} {...props}>
				<Heading id="review">{ar ? "هل تريد تأكيد شحن الطلب رقم ١٠٤٢؟" : "Ship order #1042?"}</Heading>
				<p id="consequence">
					{ar
						? "سيتلقى العميل رسالة بالبريد الإلكتروني تتضمن رابط تتبّع الشحنة."
						: "We’ll email the customer a tracking link."}
				</p>
				<form method="dialog">
					<Cluster justify="end">
						<Button type="submit" value="cancel" variant="secondary">
							{ar ? "إلغاء" : "Cancel"}
						</Button>
						<Button type="submit" value="ship">
							{ar ? "تأكيد الشحن" : "Ship order"}
						</Button>
					</Cluster>
				</form>
			</Dialog>
		</Panel>
	);
};
export const Playground = example(
	"Dialog",
	{ "aria-labelledby": "review", "aria-describedby": "consequence", closedby: "closerequest" },
	(props) => <Modal {...props} />,
);

export const Translated = { ...Playground, args: { ...Playground.args, dir: "rtl", lang: "ar" } };
