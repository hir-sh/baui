import { example, translated } from "@stories/example";

import Cluster from "@/components/layout/Cluster";

import Avatar from "./Avatar";

export default { title: "Media/Avatar", component: Avatar };

export const Playground = example("Avatar", { src: "./profile.svg", alt: "Avery Lee" }, (props) => (
	<Avatar {...props} />
));

export const Translated = translated(Playground, { alt: "صورة الملف الشخصي لليلى حسن" });

/** Without a portrait, initials sit on a tone picked from the name. */
export const Initials = {
	render: () => (
		<Cluster>
			<Avatar alt="Sam Rivera" size="sm" />
			<Avatar alt="Noor Haddad" size="md" />
			<Avatar alt="Lena Park" size="lg" />
			<Avatar alt="Kofi Mensah" size="xl" />
			<Avatar alt="Ops team" tone="lavender" />
		</Cluster>
	),
};
