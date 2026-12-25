import { useState } from "react";

import * as Ui from "../../../src";
import { groupNames, groups, type Product } from "../data/products";
import { PanelForm, textOf } from "../PanelForm";
import { go } from "../route";
import { tell, useShop } from "../shop";
import { type Pair, useText } from "../text";

interface Errors {
	name?: string;
	price?: string;
	stock?: string;
}

const Numbers = ({ errors, product }: { errors: Errors; product: Product | undefined }) => {
	const { say } = useText();
	return (
		<Ui.Grid columns={2}>
			<Ui.Field error={errors.price} label={say("Price", "السعر")} required>
				{(control) => (
					<Ui.Input {...control} defaultValue={product?.price} inputMode="decimal" name="price" start="£" />
				)}
			</Ui.Field>
			<Ui.Field error={errors.stock} label={say("In stock", "المخزون")}>
				{(control) => (
					<Ui.Input {...control} defaultValue={product?.stock ?? 0} min={0} name="stock" type="number" />
				)}
			</Ui.Field>
		</Ui.Grid>
	);
};

const Fields = ({ errors, product }: { errors: Errors; product: Product | undefined }) => {
	const { of, say } = useText();
	const live = product?.draft === false;
	return (
		<>
			<Ui.Field error={errors.name} label={say("Name", "الاسم")} required>
				{(control) => <Ui.Input {...control} defaultValue={product && of(product.name)} name="name" />}
			</Ui.Field>
			<Ui.Field label={say("One line about it", "سطر واحد عنه")}>
				{(control) => (
					<Ui.Textarea {...control} defaultValue={product && of(product.line)} name="line" rows={2} />
				)}
			</Ui.Field>
			<Numbers errors={errors} product={product} />
			<Ui.Field label={say("Group", "المجموعة")}>
				{(control) => (
					// React leaves the choice of a select alone when its default changes, so a saved group needs a new one.
					<Ui.Select key={product?.group} {...control} defaultValue={product?.group} name="group">
						{Object.entries(groups).map(([id, name]) => (
							<option key={id} value={id}>
								{of(name)}
							</option>
						))}
					</Ui.Select>
				)}
			</Ui.Field>
			<Ui.Field label={say("Pictures", "الصور")}>
				{(control) => (
					<Ui.FileUpload {...control} accept="image/*" name="pictures" multiple>
						{say("Choose pictures or drop them here", "اختر صورًا أو أفلتها هنا")}
					</Ui.FileUpload>
				)}
			</Ui.Field>
			<Ui.FieldGroup label={say("Who can see it?", "من يراه؟")}>
				<Ui.Radio
					defaultChecked={live}
					description={say("They find it on the website.", "يجدونه في الموقع.")}
					label={say("All customers", "كل العملاء")}
					name="visible"
					value="yes"
				/>
				<Ui.Radio
					defaultChecked={!live}
					description={say("It waits as a draft.", "يبقى مسودة.")}
					label={say("Only your team", "فريقك فقط")}
					name="visible"
					value="no"
				/>
			</Ui.FieldGroup>
		</>
	);
};

const useSave = (product: Product | undefined) => {
	const { of } = useText();
	const { catalog, save } = useShop();
	// Words that stay the same keep their translation.
	const pair = (text: string, before?: Pair): Pair => (before && of(before) === text ? before : [text, text]);
	return (data: FormData) => {
		const [file] = data.getAll("pictures");
		const saved: Product = {
			...(product ?? {
				id: `own-${String(catalog.length)}`,
				image: null,
				shelf: "E1",
				tone: "sand",
				variants: [],
				weight: 0,
			}),
			name: pair(textOf(data, "name"), product?.name),
			line: pair(textOf(data, "line"), product?.line),
			group: groupNames.find((name) => name === data.get("group")) ?? "decoration",
			price: Number(textOf(data, "price")),
			stock: Number(textOf(data, "stock")),
			draft: data.get("visible") !== "yes",
			...(file instanceof File && file.size > 0 && { image: URL.createObjectURL(file) }),
		};
		save(saved);
		return saved;
	};
};

/** Adds a product or changes one. It opens beside the page, so the page stays in view. */
export const ProductForm = ({ onClose, open, product }: { onClose: () => void; open: boolean; product?: Product }) => {
	const { say } = useText();
	const [errors, setErrors] = useState<Errors>({});
	const save = useSave(product);
	const close = () => {
		setErrors({});
		onClose();
	};
	const submit = (data: FormData) => {
		const stock = Number(textOf(data, "stock"));
		const found: Errors = {
			...(textOf(data, "name") === "" && { name: say("Give the product a name.", "أدخل اسم المنتج.") }),
			...(!(Number(textOf(data, "price")) > 0) && {
				price: say("Enter a price above zero.", "أدخل سعرًا أكبر من صفر."),
			}),
			...(!(Number.isInteger(stock) && stock >= 0) && {
				stock: say("Enter a whole number from zero.", "أدخل عددًا صحيحًا من صفر."),
			}),
		};
		setErrors(found);
		if (Object.keys(found).length > 0) {
			return;
		}
		const { draft, id } = save(data);
		close();
		if (!product) {
			go(`products/${id}`);
		}
		tell(draft ? say("Saved as a draft", "حُفظ كمسودة") : say("Product saved", "حُفظ المنتج"), { tone: "success" });
	};
	return (
		<PanelForm
			action={submit}
			as="drawer"
			heading={product ? say("Edit product", "تعديل المنتج") : say("New product", "منتج جديد")}
			id="product-form"
			open={open}
			submit={say("Save", "حفظ")}
			onClose={close}
		>
			<Fields errors={errors} product={product} />
		</PanelForm>
	);
};
