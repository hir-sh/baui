import { useState } from "react";

import * as Ui from "../../../src";
import { today } from "../data";
import { dayNumber, iso } from "../format";
import { icon } from "../icons";
import { useCopy } from "../locale";
import { type Closure, toasts, useShop } from "../shop";
import { Setup, Shortcuts } from "./Setup";

const Details = () => {
	const t = useCopy();
	const s = t.settings;
	const [state, setState] = useState<"untouched" | "edited" | "saved">("untouched");
	return (
		<Ui.Panel aria-labelledby="details-title">
			<Ui.PanelHeader>
				<Ui.Heading id="details-title">{s.details}</Ui.Heading>
			</Ui.PanelHeader>
			<form
				className="store-form"
				onChange={() => {
					setState("edited");
				}}
				onSubmit={(event) => {
					event.preventDefault();
					setState("saved");
				}}
			>
				<Ui.Field label={s.storeName}>
					{(props) => <Ui.Input {...props} defaultValue={t.header.brand} name="store" required />}
				</Ui.Field>
				<div className="store-pair-fields">
					<Ui.Field label={s.currency}>
						{(props) => (
							<Ui.Select {...props} defaultValue="USD" name="currency">
								<option value="USD">{s.currencies[0]}</option>
								<option value="EUR">{s.currencies[1]}</option>
								<option value="GBP">{s.currencies[2]}</option>
							</Ui.Select>
						)}
					</Ui.Field>
					<Ui.Field label={s.zone}>
						{(props) => (
							<Ui.Select {...props} defaultValue="ny" name="zone">
								{s.zones.map(({ label, value }) => (
									<option key={value} value={value}>
										{label}
									</option>
								))}
							</Ui.Select>
						)}
					</Ui.Field>
				</div>
				<Ui.Cluster justify="end">
					{/* Always there, because screen readers only announce text that enters it. */}
					<Ui.Status tone="success">{state === "saved" && s.saved}</Ui.Status>
					{state !== "saved" && (
						<Ui.Text tone="muted">{state === "edited" ? s.unsaved : s.lastSaved}</Ui.Text>
					)}
					<Ui.Button type="submit">{s.save}</Ui.Button>
				</Ui.Cluster>
			</form>
		</Ui.Panel>
	);
};

const Alerts = () => {
	const t = useCopy();
	const s = t.settings;
	return (
		<Ui.Panel aria-labelledby="alerts-title">
			<Ui.PanelHeader>
				<Ui.Heading id="alerts-title">{s.alerts}</Ui.Heading>
			</Ui.PanelHeader>
			<Ui.Stack gap="md">
				<div className="store-switches">
					<Ui.Switch label={s.newOrders} name="new-orders" defaultChecked />
					<Ui.Switch label={s.lowStock} name="low-stock" defaultChecked />
					<Ui.Switch label={s.weekly} name="weekly" />
				</div>
				<Ui.Divider />
				<Ui.Stack gap="sm">
					<Ui.Text weight="medium">{s.sound}</Ui.Text>
					<Ui.Audio
						aria-label={s.sound}
						captions={{ src: "./chime.vtt", srcLang: "en", label: t.analytics.captions, default: true }}
						labels={t.player.audio}
						preload="metadata"
						src="./chime.wav"
					/>
					<Ui.Text size="sm" tone="muted">
						{s.soundHint}
					</Ui.Text>
				</Ui.Stack>
			</Ui.Stack>
		</Ui.Panel>
	);
};

const Reviews = () => {
	const t = useCopy();
	const s = t.settings;
	return (
		<Ui.Panel aria-labelledby="reviews-title">
			<Ui.PanelHeader>
				<Ui.Heading id="reviews-title">{s.reviews}</Ui.Heading>
			</Ui.PanelHeader>
			<Ui.Stack gap="md">
				<Ui.Stack gap="sm">
					<Ui.Text weight="medium">{s.minimum}</Ui.Text>
					<Ui.Rating aria-label={s.minimum} defaultValue={4} labels={s.stars} name="minimum" />
				</Ui.Stack>
				<Ui.Checkbox description={s.askHint} label={s.ask} name="ask" defaultChecked />
				<Ui.Checkbox label={s.photos} name="photos" />
			</Ui.Stack>
		</Ui.Panel>
	);
};

const Closures = () => {
	const t = useCopy();
	const { closure, setClosure } = useShop();
	const [month, setMonth] = useState(() => iso(today).slice(0, 7));
	const days = ({ end, start }: Closure) =>
		end === undefined ? t.f.day(dayNumber(start)) : t.f.days(dayNumber(start), dayNumber(end));
	return (
		<Ui.Panel aria-labelledby="closures-title">
			<Ui.PanelHeader subtitle={t.settings.closuresHint}>
				<Ui.Heading id="closures-title">{t.settings.closures}</Ui.Heading>
			</Ui.PanelHeader>
			<Ui.Calendar
				lang={t.f.locale}
				min={iso(today)}
				month={month}
				nextLabel={t.plan.labels.next}
				previousLabel={t.plan.labels.previous}
				selected={closure}
				today={iso(today)}
				weekStartsOn={t.plan.weekStart}
				onMonthChange={setMonth}
				onSelectDate={(_date, next) => {
					setClosure(next);
				}}
			/>
			<Ui.Cluster justify="between">
				<Ui.Text aria-live="polite" size="sm" tone="muted">
					{closure ? t.settings.closed(days(closure)) : t.settings.noClosures}
				</Ui.Text>
				<Ui.Button
					disabled={!closure}
					variant="secondary"
					onClick={() => {
						setClosure(undefined);
					}}
				>
					{t.settings.clearClosures}
				</Ui.Button>
			</Ui.Cluster>
		</Ui.Panel>
	);
};

const Opening = () => {
	const t = useCopy();
	const { paused, setPaused } = useShop();
	return (
		<Ui.Panel aria-labelledby="opening-title">
			<Ui.PanelHeader>
				<Ui.Heading id="opening-title">{t.settings.opening}</Ui.Heading>
				<Ui.Badge tone={paused ? "warning" : "success"}>{paused ? t.nav.closed : t.nav.open}</Ui.Badge>
			</Ui.PanelHeader>
			<Ui.Disclosure summary={paused ? t.settings.reopen : t.settings.pause}>
				<Ui.Stack gap="md">
					<p>{t.settings.dangerDetail}</p>
					<Ui.Cluster>
						<Ui.Button
							startIcon={icon(paused ? "store" : "archive")}
							variant={paused ? "secondary" : "danger"}
							onClick={() => {
								setPaused(!paused);
								toasts.show(paused ? t.settings.reopened : t.settings.paused, {
									tone: paused ? "success" : "warning",
								});
							}}
						>
							{paused ? t.settings.reopen : t.settings.pause}
						</Ui.Button>
					</Ui.Cluster>
				</Ui.Stack>
			</Ui.Disclosure>
		</Ui.Panel>
	);
};

export const Settings = () => (
	<section className="store-page" id="settings" tabIndex={-1}>
		<div className="store-settings">
			<Details />
			<Alerts />
			<Setup />
			<Reviews />
			<Closures />
			<Opening />
			<Shortcuts />
		</div>
	</section>
);
