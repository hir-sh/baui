// Short examples that `baui-catalog show <Name>` prints. Fields in which people choose or search.
import {
	Avatar,
	Checkbox,
	Chip,
	ChipGroup,
	Combobox,
	Field,
	FieldGroup,
	List,
	ListItem,
	Radio,
	Rating,
	Stack,
	Suggestions,
} from "baui";
import { useState } from "react";

export const CheckboxExample = () => (
	<FieldGroup help="Choose all that fit." label="What is wrong with the bike?">
		<Checkbox description="New tube or patch, from €14" label="Flat tire" name="repair" value="tire" />
		<Checkbox description="Squealing, weak or rubbing, from €22" label="Brakes" name="repair" value="brakes" />
		<Checkbox description="Skipping or not shifting, from €28" label="Gears" name="repair" value="gears" />
	</FieldGroup>
);

export const RadioExample = () => (
	<FieldGroup label="How should it arrive?">
		<Radio description="Tomorrow between 8 and 12" label="By van, €9" name="delivery" value="van" defaultChecked />
		<Radio description="In two to three days" label="By post, free" name="delivery" value="post" />
	</FieldGroup>
);

const products = [
	{ name: "Halm floor lamp", kind: "Lamps" },
	{ name: "Dune table lamp", kind: "Lamps" },
	{ name: "Falun oak stool", kind: "Seating" },
];

export const ChipGroupExample = () => {
	const [kind, setKind] = useState("All");
	return (
		<Stack>
			<ChipGroup legend="Kind">
				{["All", "Lamps", "Seating"].map((name) => (
					<Chip
						key={name}
						checked={kind === name}
						name="kind"
						type="radio"
						onChange={() => {
							setKind(name);
						}}
					>
						{name}
					</Chip>
				))}
			</ChipGroup>
			<List aria-label="Products">
				{products
					.filter((product) => kind === "All" || product.kind === kind)
					.map((product) => (
						<ListItem key={product.name} description={product.kind} title={product.name} />
					))}
			</List>
		</Stack>
	);
};

const customers = [
	{ value: "c-101", label: "Aylin Kaya", description: "aylin@example.com" },
	{ value: "c-102", label: "Jonas Weber", description: "jonas@example.com" },
	{ value: "c-103", label: "Lena Brandt", description: "lena@example.com" },
].map((customer) => ({ ...customer, icon: <Avatar alt="" name={customer.label} size="sm" /> }));

export const ComboboxExample = () => (
	<Field help="Search by name or email." label="Customer">
		{(control) => (
			<Combobox
				{...control}
				emptyLabel="Nobody by that name"
				name="customer"
				options={customers}
				resultsLabel={(count) => `${String(count)} found`}
			/>
		)}
	</Field>
);

export const SuggestionsExample = () => (
	<Field label="City">
		{(control) => (
			<Suggestions
				{...control}
				autoComplete="address-level2"
				emptyLabel="Not on the list. You can still use it."
				name="city"
				options={[{ value: "Freiburg" }, { value: "Hamburg" }, { value: "Ulm", description: "Pick up today" }]}
				resultsLabel={(count) => `${String(count)} found`}
			/>
		)}
	</Field>
);

export const RatingExample = () => {
	const [score, setScore] = useState<number | null>(null);
	return (
		<FieldGroup label="How was the delivery?">
			<Rating
				labels={["Bad", "Poor", "Fine", "Good", "Great"]}
				name="delivery-score"
				value={score}
				onValueChange={setScore}
			/>
		</FieldGroup>
	);
};
