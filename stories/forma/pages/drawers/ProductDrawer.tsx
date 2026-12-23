import * as Ui from "../../../../src";
import { icon } from "../../icons";
import { useCopy } from "../../locale";
import { toasts } from "../../shop";

const megabyte = 1024 * 1024;
// Whole dollars or dollars and cents, in Latin or Arabic digits.
const price = "[0-9٠-٩]+([.,٫][0-9٠-٩]{1,2})?";

// Up to four photos of 5 MB each. Errors name the file, in the store's language.
const Photos = () => {
	const p = useCopy().newProduct;
	return (
		<Ui.Field label={p.photos}>
			{(props) => (
				<Ui.FileUpload
					{...props}
					accept="image/*"
					countError={p.tooMany}
					listLabel={p.chosen}
					maxFiles={4}
					maxSize={5 * megabyte}
					name="photos"
					removeLabel={(file) => p.remove(file.name)}
					sizeError={(file) => p.tooBig(file.name)}
					typeError={(file) => p.wrongType(file.name)}
					multiple
				>
					{p.drop}
					<small>{p.dropHint}</small>
				</Ui.FileUpload>
			)}
		</Ui.Field>
	);
};

const Fields = () => {
	const t = useCopy();
	const p = t.newProduct;
	return (
		<>
			<Ui.Field label={p.name} required>
				{(props) => <Ui.Input {...props} name="name" placeholder={p.namePlaceholder} required />}
			</Ui.Field>
			<div className="store-pair-fields">
				<Ui.Field label={p.price} required>
					{(props) => (
						<Ui.Input
							{...props}
							inputMode="decimal"
							name="price"
							pattern={price}
							placeholder="0.00"
							start="$"
							title={p.priceFormat}
							required
						/>
					)}
				</Ui.Field>
				<Ui.Field label={p.status}>
					{(props) => (
						<Ui.Select {...props} defaultValue="draft" name="status">
							<option value="draft">{p.draft}</option>
							<option value="active">{p.active}</option>
						</Ui.Select>
					)}
				</Ui.Field>
			</div>
			<Ui.Field help={p.categoryHelp} label={p.category}>
				{(props) => (
					<Ui.Suggestions
						{...props}
						name="category"
						options={Object.values(t.products.category).map((value) => ({ value }))}
					/>
				)}
			</Ui.Field>
			<Ui.Field label={p.description}>
				{(props) => (
					<Ui.Textarea {...props} name="description" placeholder={p.descriptionPlaceholder} rows={3} />
				)}
			</Ui.Field>
			<Photos />
			<Ui.Switch description={p.storefrontHint} label={p.storefront} name="storefront" defaultChecked />
		</>
	);
};

/** Opened from the catalog or from search. Saving reports in the store's toast. */
export const ProductDrawer = () => {
	const t = useCopy();
	return (
		<Ui.Drawer
			closeLabel={t.close}
			footer={
				<>
					<Ui.Button command="close" commandfor="new-product" variant="secondary">
						{t.newProduct.cancel}
					</Ui.Button>
					<Ui.Button form="new-product-form" startIcon={icon("check")} type="submit">
						{t.newProduct.save}
					</Ui.Button>
				</>
			}
			heading={t.products.add}
			id="new-product"
			onClose={({ currentTarget }) => {
				currentTarget.querySelector("form")?.reset();
			}}
		>
			<form
				className="store-form"
				id="new-product-form"
				method="dialog"
				onSubmit={(event) => {
					const active = new FormData(event.currentTarget).get("status") === "active";
					toasts.show(active ? t.newProduct.savedActive : t.newProduct.saved, { tone: "success" });
				}}
			>
				<Fields />
			</form>
		</Ui.Drawer>
	);
};
