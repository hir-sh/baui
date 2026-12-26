import { type ComponentPropsWithRef, type ReactNode, useId } from "react";

import Button from "@/components/actions/Button";
import Popover from "@/components/feedback/Popover";
import Field from "@/components/forms/Field";
import Input from "@/components/forms/Input";
import Icon from "@/components/foundations/Icon";
import VisuallyHidden from "@/components/foundations/VisuallyHidden";
import { useControlled } from "@/hooks/useControlled";
import { dateFormat, wallClock } from "@/shared/calendar/dates";
import { type Period, type PeriodDates, periodDates } from "@/shared/calendar/periods";
import { classes } from "@/shared/classes";
import { check } from "@/shared/glyphs";

/** One preset in the list of a PeriodPicker. */
export interface PeriodChoice {
	/** A name that periodDates turns into dates, such as "last-30-days", or one of your own. */
	value: string;
	/** Visible text, such as "Last 30 days". */
	label: string;
}

interface PeriodLabels {
	/** Name of the picker, such as "Period". Screen readers hear it before the chosen period, and it shows while none is chosen. */
	name: string;
	/** Label of the first day, such as "From". */
	start: string;
	/** Label of the last day, such as "To". */
	end: string;
	/** Text of the button that takes the two days, such as "Show". */
	apply: string;
}

type PeriodPickerProps = Omit<ComponentPropsWithRef<"form">, "defaultValue"> & {
	/** Periods to offer, the most used first. */
	presets: readonly PeriodChoice[];
	/** Translated visible text and accessible names. */
	labels: PeriodLabels;
	/** BCP 47 language for the chosen days on the button. */
	lang: string;
	/** Chosen period: the value of a preset, or { start, end } with two ISO dates. */
	value?: Period;
	/** Initial period when value is not controlled, such as the one in the page's address. */
	defaultValue?: Period;
	/** Called with a preset's value or with two dates in order, instead of sending the form. Without it the form sends the choice to its action. */
	onValueChange?: (period: Period) => void;
	/** Name of the preset in the sent form. The two days add -start and -end to it. */
	name?: string;
	/** First and last day that people can choose, as ISO dates. */
	min?: string;
	max?: string;
	/** Decorative icon at the start of the button. */
	icon?: ReactNode;
	/** Hidden fields that a sent form keeps, such as the chosen shop. */
	children?: ReactNode;
};

type Own = Pick<PeriodPickerProps, "labels" | "lang" | "presets"> & {
	max: string | undefined;
	min: string | undefined;
	name: string;
	period: Period | undefined;
};

const textOf = ({ labels, lang, period, presets }: Own) => {
	if (typeof period === "object") {
		const format = dateFormat(lang, { day: "numeric", month: "short", year: "numeric" });
		return format.formatRange(wallClock(period.start), wallClock(period.end));
	}
	return presets.find(({ value }) => value === period)?.label ?? labels.name;
};

const trigger = (own: Own, id: string, icon: ReactNode) => {
	const text = textOf(own);
	const { name } = own.labels;
	return (
		<Button
			endIcon={<span aria-hidden="true" className="baui-chevron" />}
			popoverTarget={id}
			startIcon={icon}
			variant="secondary"
		>
			<span>
				{text !== name && <VisuallyHidden>{`${name} `}</VisuallyHidden>}
				{text}
			</span>
		</Button>
	);
};

const close = (form: HTMLFormElement | null) => {
	const panel: Partial<HTMLElement> | null | undefined = form?.querySelector<HTMLElement>("[popover]");
	panel?.hidePopover?.();
};

const presetList = ({ name, period, presets }: Own, choose: ((preset: string) => void) | undefined) => (
	<ul>
		{presets.map(({ label, value }) => (
			<li key={value}>
				<button
					aria-current={value === period ? "true" : undefined}
					className="baui-menu-item"
					name={name}
					type="submit"
					value={value}
					formNoValidate
					onClick={(event) => {
						if (choose) {
							event.preventDefault();
							choose(value);
							close(event.currentTarget.closest("form"));
						}
					}}
				>
					{label}
					{value === period && (
						<Icon className="baui-menu-check">
							<path d={check} />
						</Icon>
					)}
				</button>
			</li>
		))}
	</ul>
);

const dayFields = ({ labels, max, min, name, period }: Own) => {
	const dates: Partial<PeriodDates> = typeof period === "object" ? period : {};
	return (
		// Another choice starts the two fields over.
		<div key={`${dates.start ?? ""} ${dates.end ?? ""}`} className="baui-period-days">
			{(["start", "end"] as const).map((side) => (
				<Field key={side} label={labels[side]}>
					{(control) => (
						<Input
							{...control}
							defaultValue={dates[side]?.slice(0, 10)}
							max={max}
							min={min}
							name={`${name}-${side}`}
							type="date"
							required
						/>
					)}
				</Field>
			))}
			<Button type="submit">{labels.apply}</Button>
		</div>
	);
};

const daysOf = (form: HTMLFormElement, name: string) => {
	const fields = form.querySelectorAll<HTMLInputElement>('input[type="date"]');
	const days = Array.from(fields, (field) => [field.name.slice(name.length + 1), field.value] as const);
	return periodDates({ start: "", end: "", ...Object.fromEntries(days) });
};

/**
 * One button that opens periods to choose from and two native date fields. It is a GET form, so it works without
 * scripts: a preset sends `?period=last-30-days`, two days send `?period-start=2026-12-01&period-end=2026-12-14`.
 *
 * @use A report about any stretch of time, such as the last 30 days or from one day to another.
 * @instead Select with variant="period" when people never need days of their own.
 * @instead Segmented for two to four periods that stay in view.
 * @tip Turn the choice into days with `periodDates`, on the server too. It gives undefined for anything it cannot read.
 * @avoid Changing one chart while the other numbers keep their old period.
 */
const PeriodPicker = ({
	children,
	className,
	defaultValue,
	icon,
	labels,
	max,
	min,
	name = "period",
	onSubmit,
	onValueChange,
	presets,
	value,
	...props
}: PeriodPickerProps) => {
	const id = useId();
	const [period, setPeriod] = useControlled<Period, undefined>(value, () => defaultValue, onValueChange);
	const own = { labels, lang: props.lang, max, min, name, period, presets };
	return (
		<form
			{...props}
			className={classes("baui-period", className)}
			onSubmit={(event) => {
				onSubmit?.(event);
				if (onValueChange && !event.defaultPrevented) {
					event.preventDefault();
					const days = daysOf(event.currentTarget, name);
					if (days) {
						setPeriod(days);
						close(event.currentTarget);
					}
				}
			}}
		>
			{trigger(own, id, icon)}
			<Popover aria-label={labels.name} id={id}>
				{/* Enter in a date field presses the first submit button of the form. This one takes the days. */}
				<button aria-hidden="true" className="baui-sr" tabIndex={-1} type="submit" />
				{presetList(own, onValueChange && setPeriod)}
				{dayFields(own)}
			</Popover>
			{children}
		</form>
	);
};

export default PeriodPicker;
