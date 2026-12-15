import { example, translated } from "@stories/example";

import Button from "@/components/actions/Button";
import Cluster from "@/components/layout/Cluster";
import Panel from "@/components/layout/Panel";
import Stack from "@/components/layout/Stack";

import Divider from "./Divider";

export default { title: "Layout/Divider", component: Divider };

export const Playground = example("Divider", {}, (props) => (
	<Panel>
		<Stack>
			{props.lang === "ar" ? "تفاصيل الطلب الأخير" : "Order details"}
			<Divider {...props} />
			{props.lang === "ar" ? "عنوان تسليم الطلب" : "Delivery address"}
		</Stack>
	</Panel>
));

export const Translated = translated(Playground);

export const Vertical = example("Divider", { "aria-orientation": "vertical" }, (props) => (
	<Panel>
		<Cluster>
			<Button variant="quiet">Edit</Button>
			<Button variant="quiet">Duplicate</Button>
			<Divider {...props} />
			<Button variant="quiet">Archive</Button>
		</Cluster>
	</Panel>
));
