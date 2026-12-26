import { choice, example, translated } from "@stories/example";
import { useEffect, useState } from "react";
import { fn } from "storybook/test";

import Field from "@/components/forms/Field";
import Avatar from "@/components/media/Avatar";

import Combobox from "./Combobox";

export default { title: "Forms/Combobox", component: Combobox };

const count = (one: string, many: string) => (entries: number) => `${String(entries)} ${entries === 1 ? one : many}`;
const customers = count("customer", "customers");
const logQuery = fn();
const logPick = fn();

const person = (value: string, label: string, description: string, disabled = false) => ({
	value,
	label,
	description,
	disabled,
	icon: <Avatar alt="" name={label} size="sm" />,
});

const people = [
	{
		label: "Regular customers",
		options: [
			person("c-101", "Maya Bennett", "maya@example.com"),
			person("c-102", "Omar Haddad", "omar@example.com"),
			person("c-103", "Zoë Park", "zoe@example.com"),
		],
	},
	{
		label: "New this month",
		options: [
			person("c-104", "Theo Lindqvist", "theo@example.com"),
			person("c-105", "Nadia Rahman", "Account closed", true),
		],
	},
];

export const Playground = example(
	"Combobox",
	{
		defaultValue: "c-102",
		emptyLabel: "No matching customers",
		loading: false,
		loadingLabel: "Loading customers…",
		name: "customer",
		onQueryChange: logQuery,
		onValueChange: logPick,
		options: people,
		resultsLabel: customers,
	},
	({ id, ...props }) => (
		<Field
			dir={props.dir}
			help={props.lang === "ar" ? "ابحث بالاسم أو البريد الإلكتروني." : "Search by name or email."}
			label={props.lang === "ar" ? "العميل" : "Customer"}
			lang={props.lang}
			{...(id === undefined ? {} : { controlId: id })}
		>
			{(control) => <Combobox {...control} {...props} />}
		</Field>
	),
	{
		createLabel: choice("Offer a new one", (text: string) => `Add “${text}”`),
		onQueryChange: choice("Log the text", logQuery),
		onValueChange: choice("Log the pick", logPick),
		removeLabel: choice("Name the button", (label: string) => `Remove ${label}`),
		pickedLabel: choice("Name the picks", (labels: string[]) => `Picked: ${labels.join(", ")}`),
		resultsLabel: choice("Count customers", customers),
	},
);

const labels = ["Fragile", "Gift", "New customer", "Return", "Sale", "Wholesale"].map((label) => ({
	value: label.toLowerCase(),
	label,
}));

export const SeveralPicks = {
	render: () => (
		<Field help="Pick as many as you need." label="Labels">
			{(control) => (
				<Combobox
					{...control}
					defaultValue={["gift", "sale"]}
					emptyLabel="No matching labels"
					name="label"
					options={labels}
					removeLabel={(label) => `Remove ${label}`}
					resultsLabel={count("label", "labels")}
					multiple
				/>
			)}
		</Field>
	),
};

const everyone = people.flatMap(({ options }) => options);

/** Stands in for a request: it answers after a moment and fails for "error". */
const useCustomers = (query: string) => {
	const [answer, setAnswer] = useState({ query: "", options: everyone });
	useEffect(() => {
		const timer = setTimeout(() => {
			const text = query.toLowerCase();
			setAnswer({
				query,
				options: everyone.filter(({ description, label }) =>
					`${label} ${description}`.toLowerCase().includes(text),
				),
			});
		}, 400);
		return () => {
			clearTimeout(timer);
		};
	}, [query]);
	return { ...answer, loading: answer.query !== query };
};

const ServerField = () => {
	const [query, setQuery] = useState("");
	const { loading, options } = useCustomers(query);
	return (
		<Field help={'Type "error" to see a failed search.'} label="Assign to">
			{(control) => (
				<Combobox
					{...control}
					emptyLabel="No matching customers"
					filter={false}
					loading={loading}
					loadingLabel="Loading customers…"
					name="assignee"
					options={query === "error" ? [] : options}
					placeholder="Search customers"
					resultsLabel={customers}
					onQueryChange={setQuery}
					{...(query === "error" && { errorLabel: "Could not load customers. Try another name." })}
				/>
			)}
		</Field>
	);
};

export const ServerSearch = { render: () => <ServerField /> };

export const Translated = translated(Playground, {
	defaultValue: "c-202",
	emptyLabel: "لا يوجد عميل مطابق",
	loadingLabel: "جارٍ تحميل العملاء…",
	options: [
		{
			label: "عملاء دائمون",
			options: [
				person("c-201", "ليلى منصور", "layla@example.com"),
				person("c-202", "عمر حداد", "omar@example.com"),
			],
		},
		{
			label: "جدد هذا الشهر",
			options: [
				person("c-203", "سارة خليل", "sara@example.com"),
				person("c-204", "نادية رحمن", "الحساب مغلق", true),
			],
		},
	],
	resultsLabel: (entries: number) => `عدد العملاء: ${String(entries)}`,
});
