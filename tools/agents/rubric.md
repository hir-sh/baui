# Forma rubric

Score a generated screen against the Forma references in `ref/`. Compare at the same width: desktop with `forma-desktop-preview.png`, phone with `forma-mobile-preview.png`, forms with `forma-form.png` and `forma-controls.png`. Judge what is visible. Ignore the sample data and the brand.

Give each criterion a whole score from 1 to 5. A 5 could sit next to the reference without looking out of place. A 3 is acceptable but generic. A 1 contradicts the reference.

| Criterion  | 5 looks like                                                                                                                                           | 1 looks like                                                                                               |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------- |
| Hierarchy  | One page title with its period or context beside it. The key numbers lead, then one main chart or form, then the records. One filled primary action.   | Everything has the same weight. Several filled buttons or headings compete. The answer is buried.          |
| Spacing    | Panels share one gap. Content sits well inside each panel. Labels, values and rows align on shared edges. No stacked margins or stretched empty areas. | Uneven gaps, content touching panel edges, ad hoc margins, rows that drift.                                |
| Density    | Compact but readable like the reference: a few metrics, a short list, a handful of table rows, fields with room between them.                          | Sparse page with huge gaps, or a crowded wall of controls and text.                                        |
| Color      | Neutral surfaces. Color carries data, status and the pastel metric tiles only. One near-black primary action. Quiet shadows and no heavy borders.      | Arbitrary brand colors, saturated backgrounds, gradients on reading surfaces, colored text for decoration. |
| Components | BAUI panels, metrics, charts, tables, badges, fields and buttons draw the screen. Corners, type and controls match the reference.                      | Mostly custom-styled divs, default browser controls or another visual language.                            |
| Phone      | The phone capture fits the width, stacks in reading order and keeps text readable.                                                                     | Horizontal overflow, clipped content, or desktop layout squeezed down.                                     |

Report the total out of 30 and one sentence per criterion that names the visible evidence.
