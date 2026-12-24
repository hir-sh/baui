---
name: forma-design
description: Apply Forma to BAUI components and screens. Use before adding, styling, fixing or visually reviewing UI, including Storybook examples and components missing from the wireframe.
---

# Build and review Forma UI

1. Read the [approved look](references/approved-look.md), then the [design rules](../../../ref/design-rules.md). Where they differ, the approved look wins. Open the [wireframe](../../../ref/dashboard.html) and capture the closest task on a phone and desktop. Use the same size, font and theme when comparing. For an existing component, capture its current state too.
2. Name the user's decision, what should stand out first and the next action. Match a wireframe counterpart pixel for pixel, including borders and outlines, wherever the approved look says nothing else. Without a match, use the [pattern guide](references/design-principles.md) and inspect the [approved examples](references/approved-examples.md) before choosing a layout. Choose every tint and accent with the [color guide](references/color.md).
3. Build the smallest real example in the component's Playground. Show the surrounding task, with realistic content. Reuse components and [tokens](../../../src/tokens). Start with native HTML and mobile-first CSS. Put layout fixes in the component, not in the story. Follow the [source rules](../../../docs/source-checks.md).
4. Run the [visual review](references/visual-review.md). Compare rest, hover, keyboard focus and both together. Fix visible problems and recapture them. For review-only work, report findings without edits.
5. For visual changes, request an independent read-only review of the final screenshots. Give the reviewer the task, references, image paths and scope. Ask for the location, consequence and evidence of each mismatch. No nested review. Resolve verified findings under the [delivery limits](../baui-delivery/SKILL.md).
6. Check `reports/visual/all/evidence.json` after verification. Record the reviewer, image paths, manual findings and fixes in the handoff. Block delivery if review is missing or a material issue remains. Link phone and desktop images. Add an approved example only with user consent.

## Interaction states

Check each state of a changed control next to a sibling from the same family: [Select](../../../src/components/forms/Select) for triggers, [Input](../../../src/components/forms/Input) for fields, [Checkbox](../../../src/components/forms/Checkbox) for choices, [Tooltip](../../../src/components/feedback/Tooltip) for hover readouts. The sweep measures most of this, so look for what it cannot judge.

- [ ] **Hover:** a field shows the same outline as on focus. A fill keeps even room around its content and never touches it.
- [ ] **Focus:** the keyboard outline is visible, not clipped, and as wide as the sibling's.
- [ ] **Invalid:** one error outline, as wide as the focus outline. Focus does not add a second one.
- [ ] **Right to left:** padding, chevrons and motion mirror. Popovers, menus and tooltips open beside their trigger.
- [ ] **Dark:** outlines, fills and chevrons stay visible, with the same shape as in light mode.
- [ ] **Rest:** nothing is open or highlighted unless a prop opens it.
