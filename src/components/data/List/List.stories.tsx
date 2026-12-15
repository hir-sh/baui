import { example, translated } from "@stories/example";

import Button from "@/components/actions/Button";
import Badge from "@/components/data/Badge";
import ListItem from "@/components/data/ListItem";
import Panel from "@/components/layout/Panel";
import Avatar from "@/components/media/Avatar";

import List from "./List";

export default { title: "Data/List", component: List };

const copy = {
	en: {
		reply: "A reply to a question about parking",
		ok: "Needs your OK",
		digest: "Weekly digest",
		day: "Wed 08:00",
		newsletter: "Newsletter",
		more: "Show 3 more",
	},
	ar: {
		reply: "رد على سؤال عن مواقف السيارات",
		ok: "بانتظار موافقتك",
		digest: "ملخص الأسبوع",
		day: "الأربعاء 08:00",
		newsletter: "النشرة الأسبوعية",
		more: "عرض 3 أخرى",
	},
};

export const Playground = example("List", { heading: "Tomorrow", variant: "cards" }, (props) => {
	const text = props.lang === "ar" ? copy.ar : copy.en;
	return (
		<List {...props} footer={<Button variant="quiet">{text.more}</Button>}>
			<ListItem
				attention="warning"
				description={text.reply}
				href="#reply"
				media={<Avatar alt="" name="Noor Haddad" />}
				title="Noor Haddad"
				trailing={<Badge tone="warning">{text.ok}</Badge>}
				chevron
			/>
			<ListItem description={text.digest} href="#digest" meta={text.day} title={text.newsletter} chevron />
		</List>
	);
});

export const Translated = translated(Playground, { heading: "مواعيد الغد" });

/** A settings list inside a panel. */
export const Divided = {
	render: () => (
		<Panel>
			<List variant="divided">
				<ListItem description="Every morning at 7" title="Daily summary" trailing="On" />
				<ListItem description="Only for stopped agents" title="Alerts" trailing="Off" />
			</List>
		</Panel>
	),
};
