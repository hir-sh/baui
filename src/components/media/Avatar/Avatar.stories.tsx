import { example, translated } from "@stories/example";

import Avatar from "./Avatar";

export default { title: "Media/Avatar", component: Avatar };

export const Playground = example("Avatar", { src: "./profile.svg", alt: "Avery Lee" }, (props) => (
	<Avatar {...props} />
));

export const Translated = translated(Playground, { alt: "صورة الملف الشخصي لليلى حسن" });
