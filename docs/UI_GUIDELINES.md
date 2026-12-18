# Design evidence — extracted read-only from High-Fidelity
All 125 named frames have width 390; heights vary 891–2912. Treat long frames as scroll content, not viewport height. Use logical RN units, responsive width and safe area; do not scale text blindly or duplicate mock system bars. Preserve per-node layout, text styles, fills, gradients, strokes, shadows, spacing and alignment. Use actual Figma details for each retained frame; frequency data below is not a semantic token mapping.
Observed frequent solid fills (including text and repeated nested layers): #151c27 (2727), #464554 (2213), #ffffff (2138), #2a14b4 (1494), #4338ca (703), #f0f3ff (637), #e7eefe (559), #fd761a (532), #9d4300 (518), #777586 (470), #605c70 (404), #f9f9ff (403), #e2e8f8 (355), #ffdbca (331), #341100 (234), #e3dfff (206), #dce2f3 (189), #ba1a1a (127), #5c2400 (96), #efedff (94).
Observed fonts: Inter Bold 10, Medium 11, Semi Bold 12/10/11/17, Bold 12; Plus Jakarta Sans SemiBold 14/9/16, Regular 13/14, Bold 18/14/16. These are frequent combinations, not exhaustive; inspect line height, letter spacing, weight and larger headings directly. Font files not included; obtain licensed original families and load via Expo Font; check Vietnamese and IPA glyph coverage. Frequent radii: 9999 (pill), 12, 8, 4, 16, 6, 24. Use exact component values where known. Preserve English UI wording where appropriate; demo data may vary. No redesign, full-screen screenshot UI or generic Material substitution. Provide coherent loading/empty/error states using same visual language. Remove cut feature controls and reflow minimally.

## Layout corrections for Android
Match the intended order, placement and styling of the Figma elements. Correct accidental misalignment, spacing, overflow, collisions, clipping and container dimensions locally. Intentional overlaps and decoration are part of the visual design.

- Use Flexbox for screen and card layout. Let text wrap and containers grow. Use minimum heights for touch targets and apply ellipses only where the full value is available in a detail view.
- Support narrow and wide Android viewports, device insets, system font scale, and long Supabase text. Make dense rows wrap or stack where space is constrained.
- Scroll long screens, keep focused fields and submit actions reachable with the keyboard shown, and make pinned actions inset-aware.
- When the prototype contains an obvious defect, prioritize usable implementation of the intended layout with the smallest visual change. Keep the original Figma unchanged.

## High-Fidelity restoration

The reviewed high-fidelity frames apply #F9F9FF to the canvas, #4338CA to primary progress and selected controls, #2A14B4 to saturated accents, and #FD761A to calls to action. Use the Moodboard colors as tonal references and the frame values on their corresponding components. The shared title row uses the frame's 64dp rhythm inside the native safe area. Detail screens can show the contextual tab bar while keeping their back button. Use compact horizontal rails, selection rows, visible statuses and surface variations when the reference calls for them.

Use Inter labels and Plus Jakarta Sans headings and body copy. Treat sample measurements, names, rewards and learning analytics as examples of hierarchy. Fill those positions with actual data where the same concept is supported. See UI_FIDELITY_AUDIT.md for unresolved screen differences.
