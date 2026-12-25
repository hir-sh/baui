import { example, translated } from "@stories/example";

import Link from "@/components/actions/Link";
import Heading from "@/components/foundations/Heading";
import Text from "@/components/foundations/Text";
import Cluster from "@/components/layout/Cluster";

import Stack from "./Stack";

export default { title: "Layout/Stack", component: Stack };

export const Playground = example("Stack", { gap: "sm" }, (props) => (
	<Stack {...props}>
		<Heading>{props.lang === "ar" ? "موعد تسليم الطلب" : "Delivery"}</Heading>
		<Text>{props.lang === "ar" ? "يصل الطلب يوم الجمعة" : "Arrives on Friday"}</Text>
		<Text tone="muted">{props.lang === "ar" ? "رقم التتبع ١٢٣٤٥٦" : "Tracking number 123456"}</Text>
	</Stack>
));

export const Translated = translated(Playground);

/** The opening of a landing page. */
export const Centered = example("Stack", { align: "center", gap: "lg" }, (props) => (
	<Stack {...props}>
		<Heading level={1} size="display">
			Get paid without asking twice
		</Heading>
		<Text size="lg" tone="muted">
			Paperlane writes your invoices and reminds your clients.
		</Text>
		<Cluster>
			<Link href="#start" variant="primary">
				Start free
			</Link>
			<Link href="#how" variant="quiet">
				See how it works
			</Link>
		</Cluster>
	</Stack>
));

export const SideBySide = example("Stack", { gap: "lg", rowAt: "sm" }, (props) => (
	<Stack {...props}>
		<Stack gap="xs">
			<Text weight="medium">Delivery address</Text>
			<Text tone="muted">12 Harbour Street, Leeds</Text>
		</Stack>
		<Stack gap="xs">
			<Text weight="medium">Billing address</Text>
			<Text tone="muted">Same as delivery</Text>
		</Stack>
	</Stack>
));
