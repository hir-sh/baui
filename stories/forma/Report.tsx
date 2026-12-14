import * as Ui from "../../src";
import { metrics, periods, products } from "./data";
import { icon } from "./Header";
import { Term } from "./Overview";

const Fields = () => (
	<div className="store-fields">
		<Ui.Field label="Report name">
			{(props) => (
				<Ui.Input
					{...props}
					defaultValue="December sales"
					maxLength={90}
					placeholder="Name your report"
					type="text"
				/>
			)}
		</Ui.Field>
		<Ui.Field label="Recipient email">
			{(props) => <Ui.Input {...props} placeholder="name@example.com" type="email" />}
		</Ui.Field>
		<Ui.Field label="Notes">
			{(props) => <Ui.Textarea {...props} placeholder="Add context for your team" rows={3} />}
		</Ui.Field>
	</div>
);

const Summary = () => (
	<section aria-label="Report summary" className="store-summary" id="summary">
		<dl>
			{metrics.slice(0, 2).map(([label, asset, , long, short]) => (
				<div key={label} className={`result-${asset}`}>
					<dt>{label}</dt>
					<dd>
						<Term long={long} short={short} />
					</dd>
				</div>
			))}
			<div className="result-product">
				<dt>Top product</dt>
				<dd>{products[0][0]}</dd>
			</div>
		</dl>
		<p>Choose at least one item to include in the summary.</p>
	</section>
);

export const Report = () => (
	<Ui.Panel aria-labelledby="builder-title" className="store-report home-only" id="builder" tabIndex={-1} fullWidth>
		<Ui.PanelHeader>
			<Ui.Heading id="builder-title">Create a report</Ui.Heading>
			<Ui.Link aria-label="Open report form" href="#builder" variant="secondary">
				Open {icon("angle")}
			</Ui.Link>
			<Ui.Link aria-label="Close report form" href="#report-end" variant="secondary">
				Close {icon("angle")}
			</Ui.Link>
			<small className="desktop">
				<Term long={periods.fortnight.range} short={periods.week.range} />
			</small>
		</Ui.PanelHeader>
		<form aria-labelledby="builder-title" autoComplete="off">
			<div className="store-body">
				<Fields />
				<fieldset>
					<legend>Include in summary</legend>
					<Ui.Switch label="Revenue" name="revenue" defaultChecked />
					<Ui.Switch label="Order count" name="orders" defaultChecked />
					<Ui.Switch label="Top product" name="product" />
				</fieldset>
			</div>
			<Ui.Cluster justify="end">
				<small>Preview only. No email will be sent.</small>
				<Ui.Button type="reset" variant="secondary">
					{icon("reset")} Reset
				</Ui.Button>
				<label className="baui-action">
					<input aria-controls="summary" className="baui-sr" name="preview" type="checkbox" />
					<span>Show summary</span>
					<span>Hide summary</span>
					{icon("angle")}
				</label>
			</Ui.Cluster>
			<Summary />
		</form>
	</Ui.Panel>
);
