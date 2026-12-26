import { choice, example, translated } from "@stories/example";
import { type ComponentProps, useState } from "react";
import { fn } from "storybook/test";

import Avatar from "@/components/media/Avatar";
import { moveCard } from "@/shared/moveCard";

import Board from "./Board";

export default { title: "Boards/Board", component: Board };

const [logAdd, logMove] = [fn(), fn()];

const Tasks = ({ columns: first, onAdd, onMove, ...props }: ComponentProps<typeof Board>) => {
	const [columns, setColumns] = useState(first);
	return (
		<Board
			{...props}
			columns={columns}
			onAdd={
				onAdd &&
				((to, title) => {
					onAdd(to, title);
					const card = { id: crypto.randomUUID(), title };
					setColumns(
						columns.map((column) =>
							column.id === to ? { ...column, items: [...column.items, card] } : column,
						),
					);
				})
			}
			onMove={
				onMove &&
				((move) => {
					onMove(move);
					setColumns(moveCard(columns, move));
				})
			}
		/>
	);
};

export const Playground = example(
	"Board",
	{
		"aria-label": "Tasks for the shop",
		columns: [
			{
				id: "todo",
				title: "To do",
				tone: "sky",
				items: [
					{ id: "photos", title: "Photos of the oak chairs", description: "Autumn catalog", meta: "Dec 18" },
					{
						id: "fair",
						title: "Answer the fair about our stand",
						people: <Avatar alt="Mia Brandt" size="sm" />,
					},
				],
			},
			{
				id: "doing",
				title: "In progress",
				tone: "peach",
				items: [{ id: "window", title: "Christmas window", people: <Avatar alt="Lina Park" size="sm" /> }],
			},
			{ id: "done", title: "Done", tone: "mint", items: [], empty: "Nothing done yet today." },
		],
		headingLevel: 2,
		onAdd: logAdd,
		onMove: logMove,
		labels: {
			move: (title) => `Move ${title}`,
			moveTo: (column) => `Move to ${column}`,
			moveUp: "Move up",
			moveDown: "Move down",
			moved: (title, column, position, count) => `${title} is now ${[position, count].join(" of ")} in ${column}`,
			add: { open: "Add task", field: "Title of the task", confirm: "Add", cancel: "Cancel" },
		},
	},
	(props) => <Tasks {...props} />,
	{ onAdd: choice("Log", logAdd), onMove: choice("Log", logMove), onSelect: choice("Log", fn()) },
);

const digits = new Intl.NumberFormat("ar-EG");

export const Translated = translated(Playground, {
	"aria-label": "مهام المتجر",
	columns: [
		{
			id: "todo",
			title: "للتنفيذ",
			tone: "sky",
			items: [
				{ id: "photos", title: "صور كراسي البلوط", description: "كتالوج الخريف", meta: "١٨ ديسمبر" },
				{ id: "fair", title: "الرد على المعرض بشأن جناحنا", people: <Avatar alt="ليلى حداد" size="sm" /> },
			],
		},
		{ id: "done", title: "منجز", tone: "mint", items: [], empty: "لا شيء بعد اليوم." },
	],
	labels: {
		move: (title: string) => `نقل ${title}`,
		moveTo: (column: string) => `نقل إلى ${column}`,
		moveUp: "نقل للأعلى",
		moveDown: "نقل للأسفل",
		moved: (title: string, column: string, position: number, count: number) =>
			`${title}: ${digits.format(position)} من ${digits.format(count)} في ${column}`,
		add: { open: "إضافة مهمة", field: "عنوان المهمة", confirm: "إضافة", cancel: "إلغاء" },
	},
});
