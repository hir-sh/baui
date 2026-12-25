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
		name: "Noor Haddad",
		reply: "A reply to a question about parking",
		ok: "Needs your OK",
		digest: "Weekly digest",
		day: "Wed 08:00",
		newsletter: "Newsletter",
		more: "Show 3 more",
	},
	ar: {
		name: "نور حداد",
		reply: "رد على سؤال عن مواقف السيارات",
		ok: "بانتظار موافقتك",
		digest: "ملخص الأسبوع",
		day: "الأربعاء ٠٨:٠٠",
		newsletter: "النشرة الأسبوعية",
		more: "عرض ٣ أخرى",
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
				media={<Avatar alt="" name={text.name} />}
				title={text.name}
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

/** What a plan includes. */
export const Checks = {
	render: () => (
		<Panel>
			<List aria-label="What Studio includes" variant="checks">
				<ListItem title="Unlimited invoices" />
				<ListItem title="Reminders in your words" />
				<ListItem title="Tax set aside for you" />
			</List>
		</Panel>
	),
};
