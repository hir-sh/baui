import { example, translated } from "@stories/example";

import Button from "@/components/actions/Button";
import IconButton from "@/components/actions/IconButton";
import Heading from "@/components/foundations/Heading";
import Icon from "@/components/foundations/Icon";
import Cluster from "@/components/layout/Cluster";

import ActionBar from "./ActionBar";

export default { title: "Layout/ActionBar", component: ActionBar };

/** On a phone the buttons hold on to the bottom of the screen. */
export const Playground = example("ActionBar", {}, (props) => {
	const arabic = props.lang === "ar";
	return (
		<Cluster dir={props.dir} justify="between" lang={props.lang}>
			<Heading level={1}>{arabic ? "الطلب ٢٠٤٦" : "Order 2046"}</Heading>
			<ActionBar {...props}>
				<IconButton aria-label={arabic ? "المزيد" : "More actions"}>
					<Icon>
						<path d="M5 12h.01M12 12h.01M19 12h.01" strokeWidth={3} />
					</Icon>
				</IconButton>
				<Button>{arabic ? "تحديد كمغلّف" : "Mark as packed"}</Button>
			</ActionBar>
		</Cluster>
	);
});

export const Translated = translated(Playground);
