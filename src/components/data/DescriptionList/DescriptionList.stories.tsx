import { example, translated } from "@stories/example";

import Link from "@/components/actions/Link";
import Badge from "@/components/data/Badge";
import Heading from "@/components/foundations/Heading";
import Panel from "@/components/layout/Panel";
import Stack from "@/components/layout/Stack";

import DescriptionList from "./DescriptionList";

export default { title: "Data/DescriptionList", component: DescriptionList };

const english = (
	<>
		<div>
			<dt>Status</dt>
			<dd>
				<Badge tone="success">Paid</Badge>
			</dd>
		</div>
		<div>
			<dt>Customer</dt>
			<dd>Leila Hassan</dd>
		</div>
		<div>
			<dt>Ship to</dt>
			<dd>12 Harbor Road</dd>
			<dd>Portland, OR 97209</dd>
		</div>
		<div>
			<dt>Total</dt>
			<dd>$187.00</dd>
		</div>
	</>
);

const arabic = (
	<>
		<div>
			<dt>الحالة</dt>
			<dd>
				<Badge tone="success">مدفوع</Badge>
			</dd>
		</div>
		<div>
			<dt>العميل</dt>
			<dd>ليلى حسن</dd>
		</div>
		<div>
			<dt>عنوان الشحن</dt>
			<dd>١٢ طريق الميناء</dd>
			<dd>بورتلاند، أوريغون ٩٧٢٠٩</dd>
		</div>
		<div>
			<dt>الإجمالي</dt>
			<dd>١٨٧٫٠٠ دولار</dd>
		</div>
	</>
);

export const Playground = example("DescriptionList", { layout: "rows" }, (props) => (
	<Panel aria-labelledby="details" dir={props.dir} lang={props.lang} style={{ maxInlineSize: "40rem" }}>
		<Stack gap="md">
			<Heading id="details">{props.lang === "ar" ? "تفاصيل الطلب" : "Order details"}</Heading>
			<DescriptionList {...props}>{props.lang === "ar" ? arabic : english}</DescriptionList>
		</Stack>
	</Panel>
));

/** The amounts of an order summary end in one line. */
export const Amounts = {
	render: () => (
		<Panel style={{ maxInlineSize: "24rem" }}>
			<DescriptionList align="end" aria-label="Order summary">
				<div>
					<dt>Subtotal</dt>
					<dd>$172.00</dd>
				</div>
				<div>
					<dt>Shipping</dt>
					<dd>$15.00</dd>
				</div>
				<div>
					<dt>Total</dt>
					<dd>$187.00</dd>
				</div>
			</DescriptionList>
		</Panel>
	),
};

/** Links to call and write to a customer. */
export const Contact = {
	render: () => (
		<Panel style={{ maxInlineSize: "20rem" }}>
			<DescriptionList aria-label="Contact">
				<div>
					<dt>Phone</dt>
					<dd>
						<Link href="tel:+15035550142">+1 503 555 0142</Link>
					</dd>
				</div>
				<div>
					<dt>Email</dt>
					<dd>
						<Link href="mailto:leila@example.com">leila@example.com</Link>
					</dd>
				</div>
				<div>
					<dt>Customer since</dt>
					<dd>June 2025</dd>
				</div>
			</DescriptionList>
		</Panel>
	),
};

export const Translated = translated(Playground);
