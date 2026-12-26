interface Cards {
	id: string;
	items: readonly { id: string }[];
}

interface Move {
	id: string;
	to: string;
	index: number;
}

/** The columns of a Board after a move. Call it in onMove, such as setColumns(moveCard(columns, move)), and save the move. */
export const moveCard = <Column extends Cards>(columns: readonly Column[], { id, index, to }: Move): Column[] => {
	const card = columns.flatMap(({ items }) => items).filter((item) => item.id === id);
	// A column that is gone takes no card.
	if (!columns.some((column) => column.id === to)) {
		return [...columns];
	}
	return columns.map((column) => {
		const rest = column.items.filter((item) => item.id !== id);
		return { ...column, items: column.id === to ? rest.toSpliced(index, 0, ...card) : rest };
	});
};
