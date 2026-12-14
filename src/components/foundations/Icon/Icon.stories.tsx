import { example, translated } from "@stories/example";

import Icon from "./Icon";

export default { title: "Foundations/Icon", component: Icon };

export const Playground = example("Icon", { viewBox: "0 0 24 24" }, (props) => (
	<Icon {...props}>
		<circle cx="10" cy="10" r="6" />
		<path d="m15 15 6 6" />
	</Icon>
));

export const Translated = translated(Playground);
