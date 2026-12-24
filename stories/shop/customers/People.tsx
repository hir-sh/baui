import { useState } from "react";

import * as Ui from "../../../src";
import { customers } from "../data/stats";
import { icon, Portrait } from "../parts";
import { useText } from "../text";
import { orderForms } from "../words";

export const People = ({ current }: { current: number | undefined }) => {
	const { count, join, money, of, plural, say } = useText();
	const [query, setQuery] = useState("");
	const [shown, setShown] = useState(20);
	const words = query.trim().toLowerCase();
	const found = customers.filter(({ city, name }) =>
		[...name, ...city].some((text) => text.toLowerCase().includes(words)),
	);
	return (
		<Ui.Stack>
			<Ui.Cluster className="shop-head" justify="between">
				<Ui.Heading level={1}>{say("Customers", "العملاء")}</Ui.Heading>
				<Ui.Text tone="muted">{count(found.length)}</Ui.Text>
			</Ui.Cluster>
			<Ui.Input
				aria-label={say("Search by name or city", "ابحث بالاسم أو المدينة")}
				placeholder={say("Name or city", "الاسم أو المدينة")}
				start={icon("search")}
				type="search"
				value={query}
				onChange={({ currentTarget }) => {
					setQuery(currentTarget.value);
				}}
			/>
			<Ui.List
				aria-label={say("Customers", "العملاء")}
				footer={
					found.length > shown && (
						<Ui.Button
							variant="secondary"
							onClick={() => {
								setShown(shown + 20);
							}}
						>
							{say("Show more", "عرض المزيد")}
						</Ui.Button>
					)
				}
			>
				{found.slice(0, shown).map((person) => (
					<Ui.ListItem
						key={person.id}
						description={join(plural(person.orders.length, ...orderForms), money(person.value))}
						href={`#customers/${String(person.id)}`}
						media={<Portrait customer={person} />}
						selected={person.id === current}
						title={of(person.name)}
					/>
				))}
			</Ui.List>
			{found.length === 0 && (
				<Ui.EmptyState>
					<p>{say("Nobody by that name.", "لا أحد بهذا الاسم.")}</p>
				</Ui.EmptyState>
			)}
		</Ui.Stack>
	);
};
