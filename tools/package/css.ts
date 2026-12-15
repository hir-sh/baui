import { transformSync } from "esbuild";

import { libraryCSS } from "../styles.ts";

// The package check expects each source file, minified alone, to appear unchanged in the bundle.
// That holds while esbuild does not merge or reorder rules across file boundaries. If an esbuild
// update breaks it, "Missing or altered CSS" fails even though no style was lost.
export const minifyCSS = (css: string) => transformSync(css, { loader: "css", minify: true }).code.trimEnd();

export const shippedCSS = () => `${minifyCSS(libraryCSS())}\n`;
