import { example, translated } from "@stories/example";

import Button from "@/components/actions/Button";
import Heading from "@/components/foundations/Heading";
import Text from "@/components/foundations/Text";
import Panel from "@/components/layout/Panel";
import Stack from "@/components/layout/Stack";

import AsideLayout from "./AsideLayout";

export default { title: "Layout/AsideLayout", component: AsideLayout };

const order = (title: string, total: string, action: string) => (
	<Panel>
		<Stack>
			<Heading>{title}</Heading>
			<Text>{total}</Text>
			<Button variant="primary">{action}</Button>
		</Stack>
	</Panel>
);

const address = (title: string, lines: string) => (
	<Panel style={{ minBlockSize: "24rem" }}>
		<Heading>{title}</Heading>
		<Text>{lines}</Text>
	</Panel>
);

export const Playground = example(
	"AsideLayout",
	{
		aside: order("Your order", "2 lamps, €378", "Place order"),
		children: address("Where should it go?", "Ines Moreau, Hafenstraße 12, 89073 Ulm"),
		narrow: "after",
	},
	(props) => <AsideLayout {...props} />,
);

export const Translated = translated(Playground, {
	aside: order("طلبك", "مصباحان، ٣٧٨ €", "أرسل الطلب"),
	children: address("إلى أين نرسله؟", "إيناس مورو، ٨٩٠٧٣ أولم"),
});
