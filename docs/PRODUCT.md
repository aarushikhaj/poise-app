# Poise: Product & Behavior Spec

## Concept
Poise is a posture corrector: a shirt with **6 small sensors** plus a phone app. The app handles pairing, placement, calibration and alert settings. Day to day, the sensors detect slouching and give a gentle vibration.

Hardware (from the concept render): small rounded-square pods about 6 mm thick, with a matte white shell and a brushed steel face. The model name is P01.

## Sensors

| # | Location | Side |
|---|---|---|
| 1 | Upper back, between the shoulder blades | Back |
| 2 | Left shoulder | Back |
| 3 | Right shoulder | Back |
| 4 | Mid back | Back |
| 5 | Lower back | Back |
| 6 | Chest / sternum | Front |

Each sensor reports: connection state, battery %, whether it's worn (on body), orientation (right way up or not), and posture readings (assume an accelerometer/IMU tilt per sensor). Each sensor can also be told to vibrate.

## Setup and calibration flow (10 steps)

| # | Screen | Status | Leads to |
|---|---|---|---|
| 1 | Welcome | Designed | 2, or 5 via "Recalibrate" |
| 2 | Pair sensors | Designed | 3 |
| 3 | Put on shirt | Designed | 4 |
| 4 | Placement check | Designed | 5 |
| 5 | Get ready (voice guidance) | Designed | 6 |
| 6 | Standing capture | Wireframe only | 7 |
| 7 | Sitting capture | Wireframe only | 8 |
| 8 | Slouch capture | Wireframe only | 9 |
| 9 | Test the alert | Wireframe only | 10 (yes) / repeat 9 (no) |
| 10 | Alert preferences | Wireframe only | Home (not designed) |

Screens 6–10 wireframes are in `reference/wireframes/` (an HTML file and a PNG for each). Build them with the same components and tokens from `DESIGN.md`; their layouts are a guide, not a final design.

### Steps 6–10 in brief
- **6 · Standing capture.** "Stand tall against the wall." A checklist (heels, hips, shoulders, back of head) and a large countdown ring ("Hold still… 3"). Voice reads the countdown. **If the user moves, the count restarts.**
- **7 · Sitting capture.** "Sit at your desk the way you'd like to." A checklist (feet flat, hips back, shoulders relaxed, eyes level), then a capture and a "Captured ✓" state, with Redo and Next.
- **8 · Slouch capture.** "Now slouch on purpose." This captures the far end of the user's range and shows a range bar (Upright → Alert point → Slouched). *Open question: make it required (see calibration checks below).*
- **9 · Test the alert.** "Slouch now." When slouching is detected, sensor 1 vibrates ("Buzz!"). The user then answers "Yes, I felt it" or "No, try again".
- **10 · Alert preferences.** Alert type (Vibration / Notification / Both), delay before an alert (30 s to 5 min, default 1 min), sensitivity (Gentle / Medium / Strict, default Medium) and quiet hours (default 10 PM–7 AM, on). "Finish setup."

### Design rule: hands-free calibration
In steps 6–9 the user can't look down at the phone, because looking down ruins their posture. These screens must work **from about 6 ft away**: very large type and countdowns, and **voice guidance that speaks every instruction and state change** (`expo-speech` or a similar library). Voice guidance is set on step 5 and is on by default.

## Calibration checks (don't just trust the user)
Users often don't know what good posture feels like. Build these checks into steps 6–8:
1. **The wall is the reference (6).** Against a wall, sensors 1, 4 and 5 should line up almost vertically and sensors 2 and 3 should be level. If they don't, show a specific fix and retry.
2. **Sitting is checked against standing (7).** The hips bend, but the spine from the lower back up should match the standing baseline. If the upper back is noticeably more rounded, prompt: "Your upper back is more rounded than when you stood. Try lifting your chest slightly."
3. **The slouch capture is a check (8).** If "good" and "slouched" are nearly the same, the baseline is probably bad, so prompt a redo.
4. **Normal ranges.** Reject a calibration that falls outside sensible ranges in either direction. This also catches stiff overcorrection.

Alerts should fire on **sustained** slouching past the alert point (sensitivity sets the threshold; the delay sets the time), not on any movement away from the baseline.

## States that aren't designed yet (build with the existing components)
- A sensor that's never found (troubleshooting sheet from step 2)
- Moving during a capture (restart the countdown and say so by voice)
- A calibration check that fails (the specific fix, then retry)
- Leaving setup partway through (resume vs start over)
- Quick recalibration from Home (about 30 seconds: steps 5→7 only)
- Home / dashboard (not designed; the branding board shows a sample "Upright today 78%" card. The prototype now builds Home without a score: see the README)

## Engineering recommendations
- **Stack:** Expo (React Native) + TypeScript. Bluetooth later via `react-native-ble-plx`, which needs an Expo development build, not Expo Go.
- **Build against a mock first.** Put all hardware access behind a `SensorService` interface and ship a `MockSensorService` that simulates pairing (sensors show up over a few seconds), a low battery, a sensor that isn't worn yet, a sensor that's upside down, and posture readings. Add a debug menu to trigger each state. Swap in a Bluetooth implementation once the hardware protocol exists.
- **Navigation:** a stack-based setup flow (expo-router). Persist setup progress so the user can resume.
- **Accessibility:** real buttons and switches, labels on icon-only buttons, Dynamic Type support, and contrast as specified in `DESIGN.md`.
