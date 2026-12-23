import { choice, example, translated } from "@stories/example";
import { fn } from "storybook/test";

import IconButton from "@/components/actions/IconButton";
import MenuItem from "@/components/actions/MenuItem";
import Icon from "@/components/foundations/Icon";
import Text from "@/components/foundations/Text";
import Cluster from "@/components/layout/Cluster";
import Panel from "@/components/layout/Panel";

import Menu from "./Menu";

export default { title: "Actions/Menu", component: Menu };

const english = (
	<>
		<MenuItem>Edit order</MenuItem>
		<MenuItem>Print packing slip</MenuItem>
		<MenuItem checked>Follow updates</MenuItem>
		<hr />
		<MenuItem variant="danger">Cancel order</MenuItem>
	</>
);

const arabic = (
	<>
		<MenuItem>تعديل الطلب</MenuItem>
		<MenuItem>طباعة قائمة التغليف</MenuItem>
		<MenuItem checked>متابعة التحديثات</MenuItem>
		<hr />
		<MenuItem variant="danger">إلغاء الطلب</MenuItem>
	</>
);

export const Playground = example(
	"Menu",
	{ id: "order-actions", "aria-label": "Actions for order 1042", popover: "auto" },
	(props) => (
		<Panel dir={props.dir} lang={props.lang} style={{ maxInlineSize: "32rem" }}>
			<Cluster justify="between">
				<Text>{props.lang === "ar" ? "الطلب رقم ١٠٤٢ · ليلى حسن" : "Order #1042 · Leila Hassan"}</Text>
				<IconButton
					aria-haspopup="menu"
					aria-label={props["aria-label"]}
					popoverTarget={props.id}
					variant="quiet"
				>
					<Icon>
						<path d="M5 12h.01M12 12h.01M19 12h.01" strokeWidth={3} />
					</Icon>
				</IconButton>
				<Menu {...props}>{props.lang === "ar" ? arabic : english}</Menu>
			</Cluster>
		</Panel>
	),
	{ onOpenChange: choice("Log", fn()) },
);

export const Translated = translated(Playground, { "aria-label": "إجراءات الطلب رقم ١٠٤٢" });
