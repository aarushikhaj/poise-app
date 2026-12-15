# Poise: Handoff for Claude Code

Everything needed to start building the Poise app. Unzip this into a new project folder (or into `docs/` of an existing one) and open that folder in Claude Code.

## What's here
| Path | What it is |
|---|---|
| `DESIGN.md` | Brand, colors, type, spacing, components and the 5 designed screens |
| `PRODUCT.md` | How the product works: sensors, the 10-step flow, calibration logic, undesigned states, recommended stack |
| `design-tokens.json` | The same design values in machine-readable form |
| `assets/` | Logo mark (navy, blue, white) as SVG + PNG, and the 1024 px app icon |
| `reference/screens/` | Designed screens 1–5, each as an HTML file + 2× PNG. **The source of truth for visuals** |
| `reference/wireframes/` | Wireframes for screens 6–10, as HTML + PNG (layout guide only) |

## Suggested first prompt in Claude Code
> Read README.md, DESIGN.md and PRODUCT.md, and look at every PNG in reference/screens. Set up an Expo + TypeScript app with expo-router. Create a theme from design-tokens.json and load Manrope and Inter. Build setup screens 1–5 to match the reference screens closely, using a MockSensorService (as described in PRODUCT.md) with a debug menu to trigger each sensor state. Don't start on screens 6–10 yet. When you're done, tell me how to run it on my phone.

Later prompts: build screens 6–10 from the wireframes using the same components; add voice guidance; then the calibration checks.

## Tips
- Ask Claude Code to compare its screens against the PNGs and list any differences.
- If you change the design in the canvas later, export the changed screens and replace the files in `reference/screens/`.
