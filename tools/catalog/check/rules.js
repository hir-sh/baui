import { bento } from "./bento.js";
import { controls } from "./controls.js";
import { layout } from "./layout.js";

// What goes wrong on pages made with BAUI and can be seen in the code. Each rule returns the elements it is about, or
// places in the text. A rule with `look` may have a reason behind it, so it asks instead of failing the check.
// The groups are functions, so mutation testing knows which tests reach a rule and does not run all others for it.
export const rules = () => [...controls(), ...layout(), ...bento()];
