import { example, translated } from "@stories/example";

import Panel from "@/components/layout/Panel";

import Prose from "./Prose";

export default { title: "Reading/Prose", component: Prose };

const english = (
	<>
		<h1>Send a lamp back</h1>
		<p>
			A lamp can go back within <strong>30 days</strong>. You do not need the box, and{" "}
			<a href="#money">we pay the postage</a>.
		</p>
		<h2>What goes into the parcel</h2>
		<ul>
			<li>The lamp with its bulb</li>
			<li>
				A note with the number of your order, such as <code>1042</code>
			</li>
		</ul>
		<blockquote>The parcel was at the shop two days later.</blockquote>
		<h2 id="money">When the money arrives</h2>
		<table>
			<thead>
				<tr>
					<th scope="col">You paid by</th>
					<th scope="col">Days</th>
				</tr>
			</thead>
			<tbody>
				<tr>
					<td>Card</td>
					<td>3 to 5</td>
				</tr>
				<tr>
					<td>Bank transfer</td>
					<td>1 to 2</td>
				</tr>
			</tbody>
		</table>
	</>
);

const arabic = (
	<>
		<h1>إعادة مصباح</h1>
		<p>
			يمكن إعادة المصباح خلال <strong>٣٠ يومًا</strong>. لا تحتاج إلى العلبة،{" "}
			<a href="#money">ونحن ندفع أجرة البريد</a>.
		</p>
		<h2>ماذا تضع في الطرد</h2>
		<ul>
			<li>المصباح مع لمبته</li>
			<li>ورقة عليها رقم طلبك</li>
		</ul>
		<h2 id="money">متى يصل المال</h2>
		<p>بعد ثلاثة إلى خمسة أيام من وصول الطرد إلينا.</p>
	</>
);

export const Playground = example("Prose", { children: english }, (props) => (
	<Panel>
		<Prose {...props} />
	</Panel>
));

export const Translated = translated(Playground, { children: arabic });
