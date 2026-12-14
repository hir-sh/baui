import { example } from "@stories/example";

import Avatar from "./Avatar";

export default { title: "Media/Avatar", component: Avatar };

export const Playground = example("Avatar", { src: "./profile.svg", alt: "Avery Lee" }, (props) => (
	<Avatar {...props} />
));
