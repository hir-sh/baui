import * as Ui from "../../../src";
import { customerOf } from "../data/customers";
import { channels, type State } from "../data/order";
import { icon, useStateName } from "../parts";
import { useText } from "../text";
import { orderForms } from "../words";

export interface Filters {
	query: string;
	state: State | "";
	channel: keyof typeof channels | "";
	/** Number of the customer, when people came from their page. */
	customer: number | "";
}

export const noFilters: Filters = { query: "", state: "", channel: "", customer: "" };

const states: readonly State[] = ["new", "packed", "sent", "delivered", "returned"];
const sources = ["website", "instagram", "search", "newsletter", "store"] as const;

const useActive = ({ channel, customer, state }: Filters) => {
	const { of, say } = useText();
	const stateName = useStateName();
	return [
		...(customer === ""
			? []
			: [
					{
						id: "customer",
						label: of(customerOf(customer).name),
						removeLabel: say("Show the orders of everybody", "عرض طلبات الجميع"),
					},
				]),
		...(state === ""
			? []
			: [
					{
						id: "state",
						label: stateName(state),
						removeLabel: say("Remove the status filter", "إزالة تصفية الحالة"),
					},
				]),
		...(channel === ""
			? []
			: [
					{
						id: "channel",
						label: of(channels[channel]),
						removeLabel: say("Remove the source filter", "إزالة تصفية المصدر"),
					},
				]),
	];
};

interface ChoiceProps<T extends string> {
	/** Stands for no filter. */
	all: string;
	label: string;
	onChange: (value: T | "") => void;
	options: readonly (readonly [T, string])[];
	value: T | "";
}

const Choice = <T extends string>({ all, label, onChange, options, value }: ChoiceProps<T>) => (
	<Ui.Select
		aria-label={label}
		value={value}
		onChange={({ currentTarget }) => {
			onChange(options.find(([id]) => id === currentTarget.value)?.[0] ?? "");
		}}
	>
		<option value="">{all}</option>
		{options.map(([id, name]) => (
			<option key={id} value={id}>
				{name}
			</option>
		))}
	</Ui.Select>
);

/** Narrows the orders down by a word, a status and where people came from. */
export const OrderFilters = ({
	filters,
	found,
	onChange,
}: {
	filters: Filters;
	found: number;
	onChange: (filters: Filters) => void;
}) => {
	const { of, plural, say } = useText();
	const stateName = useStateName();
	const { channel, query, state } = filters;
	return (
		<Ui.FilterBar
			aria-label={say("Filter the orders", "تصفية الطلبات")}
			clearLabel={say("Clear all", "مسح الكل")}
			filters={useActive(filters)}
			filtersLabel={say("Active filters", "عوامل التصفية النشطة")}
			onClear={() => {
				onChange(noFilters);
			}}
			onRemove={(id) => {
				onChange({ ...filters, [id]: "" });
			}}
		>
			<Ui.Input
				aria-label={say("Name, city or number", "الاسم أو المدينة أو الرقم")}
				placeholder={say("Name, city or number", "الاسم أو المدينة أو الرقم")}
				start={icon("search")}
				type="search"
				value={query}
				onChange={({ currentTarget }) => {
					onChange({ ...filters, query: currentTarget.value });
				}}
			/>
			<Choice
				all={say("Any status", "كل الحالات")}
				label={say("Status", "الحالة")}
				options={states.map((item) => [item, stateName(item)])}
				value={state}
				onChange={(value) => {
					onChange({ ...filters, state: value });
				}}
			/>
			<Choice
				all={say("Any source", "كل المصادر")}
				label={say("Came from", "المصدر")}
				options={sources.map((item) => [item, of(channels[item])])}
				value={channel}
				onChange={(value) => {
					onChange({ ...filters, channel: value });
				}}
			/>
			<Ui.Text tone="muted">{plural(found, ...orderForms)}</Ui.Text>
		</Ui.FilterBar>
	);
};
