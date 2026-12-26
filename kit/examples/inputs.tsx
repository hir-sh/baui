// Short examples that `baui-catalog show <Name>` prints. Numbers, secrets, colors and days people enter.
import {
	Cluster,
	CodeField,
	DatePicker,
	Field,
	FieldGroup,
	NumberField,
	PasswordField,
	RangeSlider,
	Slider,
	Stack,
	Swatch,
	Text,
} from "baui";
import { useState } from "react";

const euro = new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
const target = 3000;

export const SliderExample = () => {
	const [amount, setAmount] = useState(250);
	return (
		<Stack>
			<Field label="Save every month">
				{(control) => (
					<Slider
						{...control}
						formatValue={(value) => euro.format(value)}
						marks={[
							{ value: 50, label: "€50" },
							{ value: 1000, label: "€1,000" },
						]}
						max={1000}
						min={50}
						step={50}
						value={amount}
						onValueChange={setAmount}
					/>
				)}
			</Field>
			<Text>
				You have {euro.format(target)} in {Math.ceil(target / amount)} months.
			</Text>
		</Stack>
	);
};

const rents = [640, 780, 820, 890, 930, 990, 1040, 1080, 1150, 1240, 1390, 1650, 1900];
const steps = 10;
const highest = 2000;
const homesPerStep = Array.from(
	{ length: steps },
	(_, step) => rents.filter((rent) => Math.floor((rent / highest) * steps) === step).length,
);

export const RangeSliderExample = () => {
	const [range, setRange] = useState<readonly [number, number]>([800, 1200]);
	const [low, high] = range;
	return (
		<Stack>
			<FieldGroup label="Rent per month">
				<RangeSlider
					distribution={homesPerStep}
					formatValue={(value) => euro.format(value)}
					labels={["Lowest rent", "Highest rent"]}
					max={highest}
					step={50}
					value={range}
					onValueChange={setRange}
				/>
			</FieldGroup>
			<Text>{rents.filter((rent) => rent >= low && rent <= high).length} homes</Text>
		</Stack>
	);
};

export const NumberFieldExample = () => (
	<Field help="Up to 8 at one table." label="Guests">
		{(control) => (
			<NumberField
				{...control}
				decreaseLabel="Fewer guests"
				defaultValue={2}
				increaseLabel="More guests"
				max={8}
				min={1}
				name="guests"
			/>
		)}
	</Field>
);

export const PasswordFieldExample = () => (
	<Field label="New password">
		{(control) => (
			<PasswordField
				{...control}
				autoComplete="new-password"
				metLabel="done"
				name="password"
				rules={[{ label: "At least 12 characters", test: (password) => password.length >= 12 }]}
				showLabel="Show password"
			/>
		)}
	</Field>
);

export const CodeFieldExample = () => {
	const [wrong, setWrong] = useState(false);
	return (
		<Field
			error={wrong && "That code is not right. Check the last message."}
			help="We sent it to the number that ends in 41."
			label="Code"
		>
			{(control) => (
				<CodeField
					{...control}
					name="code"
					onComplete={(code) => {
						setWrong(code !== "482913");
					}}
				/>
			)}
		</Field>
	);
};

const woods = [
	{ name: "Natural oak", color: "#d7b98e", detail: "Included" },
	{ name: "Smoked oak", color: "#6b4a34", detail: "+ €40" },
	{ name: "White ash", color: "#f3efe6", detail: "Sold out" },
];

export const SwatchExample = () => (
	<FieldGroup label="Wood">
		<Cluster gap="lg">
			{woods.map(({ color, detail, name }) => (
				<Swatch
					key={name}
					color={color}
					defaultChecked={name === "Natural oak"}
					detail={detail}
					disabled={detail === "Sold out"}
					label={name}
					name="wood"
					value={name}
				/>
			))}
		</Cluster>
	</FieldGroup>
);

export const DatePickerExample = () => (
	<Field help="We do not deliver on Sundays." label="Delivery day">
		{(control) => (
			<DatePicker
				{...control}
				isDateDisabled={(date) => new Date(date).getUTCDay() === 0}
				labels={{ next: "Next month", open: "Open calendar", previous: "Previous month" }}
				lang="en-GB"
				min="2027-01-05"
				name="day"
			/>
		)}
	</Field>
);
