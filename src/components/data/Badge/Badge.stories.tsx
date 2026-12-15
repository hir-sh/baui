import { example, translated } from "@stories/example";

import Icon from "@/components/foundations/Icon";
import Cluster from "@/components/layout/Cluster";
import { tones } from "@/shared/tones";

import Badge from "./Badge";

export default { title: "Data/Badge", component: Badge };

const check = (
	<Icon>
		<path d="m5 12 5 5 9-9" />
	</Icon>
);

export const Playground = example(
	"Badge",
	{ children: "Delivered", tone: "success" },
	(props) => <Badge {...props} />,
	{ icon: { control: "select", options: ["None", "Check"], mapping: { None: undefined, Check: check } } },
);

export const Translated = translated(Playground, { children: "تم تسليم الطلب بنجاح" });

/** Every tone with its dot, a status with an icon and a count. */
export const Tones = {
	render: () => (
		<Cluster>
			{tones.map((tone) => (
				<Badge key={tone} tone={tone}>
					{tone}
				</Badge>
			))}
			<Badge icon={check} tone="success">
				Ready
			</Badge>
			<Badge variant="count">4</Badge>
		</Cluster>
	),
};
