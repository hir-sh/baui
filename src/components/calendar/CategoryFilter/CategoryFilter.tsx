import type { CalendarCategory } from "@/types/calendar";

interface CategoryFilterProps {
	categories: readonly CalendarCategory[];
	/** Category ids whose events are hidden. */
	hidden: readonly string[];
	/** Name of the group, such as "Show categories". */
	label: string;
	onChange: (hidden: readonly string[]) => void;
}

/** Legend of the categories. Each chip is a checkbox that shows or hides its events. */
const CategoryFilter = ({ categories, hidden, label, onChange }: CategoryFilterProps) => (
	<fieldset aria-label={label} className="baui-category-filter">
		<div className="baui-category-row baui-scroll-fade">
			{categories.map(({ icon, id, label: name, tone }) => (
				<label key={id} className="baui-category" data-tone={tone}>
					<input
						checked={!hidden.includes(id)}
						type="checkbox"
						value={id}
						onChange={(event) => {
							onChange(
								event.currentTarget.checked ? hidden.filter((item) => item !== id) : [...hidden, id],
							);
						}}
					/>
					{icon}
					<span>{name}</span>
				</label>
			))}
		</div>
	</fieldset>
);

export default CategoryFilter;
