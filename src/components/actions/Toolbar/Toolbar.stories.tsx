import { example, translated } from "@stories/example";

import Button from "@/components/actions/Button";
import IconButton from "@/components/actions/IconButton";
import Icon from "@/components/foundations/Icon";
import Text from "@/components/foundations/Text";
import Cluster from "@/components/layout/Cluster";
import Panel from "@/components/layout/Panel";
import Stack from "@/components/layout/Stack";

import Toolbar from "./Toolbar";

export default { title: "Actions/Toolbar", component: Toolbar };

const english = {
	selected: "3 orders selected",
	ship: "Ship",
	print: "Print labels",
	archive: "Archive",
	remove: "Delete",
};
const arabic = {
	selected: "تم تحديد ٣ طلبات",
	ship: "شحن",
	print: "طباعة الملصقات",
	archive: "أرشفة",
	remove: "حذف",
};

export const Playground = example(
	"Toolbar",
	{ "aria-label": "Selected orders", orientation: "horizontal" },
	(props) => {
		const words = props.lang === "ar" ? arabic : english;
		return (
			<Panel dir={props.dir} lang={props.lang} style={{ maxInlineSize: "36rem" }}>
				<Stack>
					<Text>{words.selected}</Text>
					<Toolbar {...props}>
						<Button variant="primary">{words.ship}</Button>
						<Button variant="secondary">{words.print}</Button>
						{/* Grouped so the icon buttons wrap together. Controls inside groups still share the tab stop. */}
						<Cluster gap="sm">
							<IconButton aria-label={words.archive}>
								<Icon>
									<path d="M4 7h16M6 7v11a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V7M10 11h4M5 4h14v3H5z" />
								</Icon>
							</IconButton>
							<IconButton aria-label={words.remove}>
								<Icon>
									<path d="M5 7h14M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3" />
								</Icon>
							</IconButton>
						</Cluster>
					</Toolbar>
				</Stack>
			</Panel>
		);
	},
);

export const Translated = translated(Playground, { "aria-label": "الطلبات المحددة" });
