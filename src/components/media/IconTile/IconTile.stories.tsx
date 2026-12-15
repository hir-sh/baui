import { example, translated } from "@stories/example";

import Icon from "@/components/foundations/Icon";

import IconTile from "./IconTile";

export default { title: "Media/IconTile", component: IconTile };

const pen = (
	<Icon>
		<path d="M4 20h4L19 9l-4-4L4 16Z" />
	</Icon>
);

export const Playground = example("IconTile", { label: "Story", size: "md", tone: "pink" }, (props) => (
	<IconTile {...props}>{pen}</IconTile>
));

export const Translated = translated(Playground, { label: "قصة" });
