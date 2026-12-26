// Short examples that `baui-catalog show <Name>` prints. Work in columns and offers side by side.
import { Avatar, AvatarGroup, Badge, Board, type BoardColumn, CompareTable, Link, moveCard } from "baui";
import { useState } from "react";

const people = (...names: string[]) => (
	<AvatarGroup aria-label={names.join(", ")}>
		{names.map((name) => (
			<Avatar key={name} alt="" name={name} size="sm" />
		))}
	</AvatarGroup>
);

// Three to six states in the order of the work. Each card says who has it and when it is due.
const orders: readonly BoardColumn[] = [
	{
		id: "new",
		title: "New",
		tone: "sky",
		items: [
			{ id: "2048", title: "Floor lamp for Aylin Kaya", href: "#orders/2048", meta: "Send by Dec 18" },
			{
				id: "2047",
				title: "Two oak chairs for Jonas Weber",
				href: "#orders/2047",
				media: <Badge tone="danger">Late</Badge>,
				meta: "Send by Dec 12",
				people: people("Mia Brandt"),
			},
		],
	},
	{
		id: "packing",
		title: "Packing",
		tone: "peach",
		items: [{ id: "2041", title: "Linen for Clara Moreau", href: "#orders/2041", people: people("Lina Park") }],
	},
	{ id: "sent", title: "Sent", tone: "mint", items: [], empty: "Nothing has left today." },
];

export const BoardExample = () => {
	const [columns, setColumns] = useState(orders);
	return (
		<Board
			aria-label="Orders by state"
			columns={columns}
			labels={{
				move: (title) => `Move ${title}`,
				moveTo: (column) => `Move to ${column}`,
				moveUp: "Move up",
				moveDown: "Move down",
				moved: (title, column, position, count) =>
					`${title} is now ${String(position)} of ${String(count)} in ${column}`,
			}}
			onMove={(move) => {
				setColumns(moveCard(columns, move));
			}}
		/>
	);
};

export const CompareTableExample = () => (
	<CompareTable
		highlighted="studio"
		items={[
			{
				id: "solo",
				title: "Solo",
				description: "Free",
				action: (
					<Link href="#start/solo" variant="secondary">
						Start with Solo
					</Link>
				),
			},
			{
				id: "studio",
				title: "Studio",
				badge: <Badge tone="mint">Most popular</Badge>,
				description: "€12 a month",
				action: (
					<Link href="#start/studio" variant="primary">
						Try Studio
					</Link>
				),
			},
		]}
		label="Plans side by side"
		labels={{ yes: "Included", no: "Not included" }}
		rows={[
			{ label: "Invoices each month", values: { solo: "5", studio: "Unlimited" } },
			{ label: "Reminders", help: "They go out by themselves", values: { solo: true, studio: true } },
			{ label: "Tax set aside", values: { solo: false, studio: true } },
		]}
	/>
);
