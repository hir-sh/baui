import * as Ui from "../../src";
import { periods } from "./chart";
import { metrics, products } from "./data";
import { icon } from "./icons";
import { useCopy } from "./locale";
import { Term } from "./Overview";

const Fields = () => {
	const t = useCopy();
	return (
		<div className="store-fields">
			<Ui.Field label={t.report.name}>
				{(props) => (
					<Ui.Input
						{...props}
						defaultValue={t.report.defaultName}
						maxLength={90}
						placeholder={t.report.namePlaceholder}
						type="text"
					/>
				)}
			</Ui.Field>
			<Ui.Field label={t.report.email}>
				{(props) => <Ui.Input {...props} placeholder="name@example.com" type="email" />}
			</Ui.Field>
			<Ui.Field label={t.report.notes}>
				{(props) => <Ui.Textarea {...props} placeholder={t.report.notesPlaceholder} rows={3} />}
			</Ui.Field>
		</div>
	);
};

const Summary = () => {
	const t = useCopy();
	return (
		<section aria-label={t.report.summary} className="store-summary" id="summary">
			<dl>
				{metrics.slice(0, 2).map(({ key, values: [long, short] }) => (
					<div key={key} className={`result-${key}`}>
						<dt>{t.metrics[key]}</dt>
						<dd>
							<Term
								long={key === "revenue" ? t.f.money(long) : t.f.count(long)}
								short={key === "revenue" ? t.f.money(short) : t.f.count(short)}
							/>
						</dd>
					</div>
				))}
				<div className="result-product">
					<dt>{t.report.topProduct}</dt>
					<dd>{t.products.names[products[0].id]}</dd>
				</div>
			</dl>
			<p>{t.report.empty}</p>
		</section>
	);
};

const Toggle = () => {
	const t = useCopy();
	return (
		<label className="baui-action">
			<input aria-controls="summary" className="baui-sr" name="preview" type="checkbox" />
			<span>{t.report.show}</span>
			<span>{t.report.hide}</span>
			{icon("angle")}
		</label>
	);
};

export const Report = () => {
	const t = useCopy();
	const { fortnight, week } = periods(t);
	return (
		<Ui.Panel
			aria-labelledby="builder-title"
			className="store-report home-only"
			id="builder"
			tabIndex={-1}
			fullWidth
		>
			<Ui.PanelHeader>
				<Ui.Heading id="builder-title">{t.report.title}</Ui.Heading>
				<Ui.Link aria-label={t.report.openLabel} href="#builder" variant="secondary">
					{t.report.open} {icon("angle")}
				</Ui.Link>
				<Ui.Link aria-label={t.report.closeLabel} href="#report-end" variant="secondary">
					{t.close} {icon("angle")}
				</Ui.Link>
				<small className="desktop">
					<Term long={fortnight.range} short={week.range} />
				</small>
			</Ui.PanelHeader>
			<form aria-labelledby="builder-title" autoComplete="off">
				<div className="store-body">
					<Fields />
					<fieldset>
						<legend>{t.report.include}</legend>
						<Ui.Switch label={t.chart.title} name="revenue" defaultChecked />
						<Ui.Switch label={t.report.orderCount} name="orders" defaultChecked />
						<Ui.Switch label={t.report.topProduct} name="product" />
					</fieldset>
				</div>
				<Ui.Cluster justify="end">
					<Ui.Button type="reset" variant="secondary">
						{icon("reset")} {t.report.reset}
					</Ui.Button>
					<Toggle />
				</Ui.Cluster>
				<Summary />
			</form>
		</Ui.Panel>
	);
};
