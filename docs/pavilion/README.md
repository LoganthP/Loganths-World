# Interests Pavilion verification

The second camera study shows the Observatory entrance above an uninterrupted path. The bay follows the lower left shoreline. The first view makes the entrance smaller and the third tilts the path and crops the rim. The selected camera uses a 62° vertical field of view, adjusted framing on short and portrait screens and a separate walking camera.

[Candidate 1](candidate-1.jpg) · [Candidate 2](candidate-2.jpg) · [Candidate 3](candidate-3.jpg)

[Desktop daylight](light1440.jpg) · [Desktop night](dark1440.jpg) · [Phone daylight](light390.jpg) · [Phone night](dark390.jpg)

## Performance

Three alternating runs per build in headless Chrome 158.0.8127.109 on Windows, SwiftShader enabled, 1024 × 720, device scale 1, Light, localhost, no CPU or network throttling. Each run opened separate fresh browser contexts for the profile and island. Table entries are medians across the three runs. Individual measurements are in base1–3.json and final1–3.json.

| Measurement | Before | After |
| --- | ---: | ---: |
| Open profile and reach Résumés, ms | 1,810 | 654 |
| Island ready for input, ms | 2,153 | 2,173 |
| Initial transfer, bytes | 559,440 | 542,278 |
| Walk back, median / p95 ms | 16.7 / 16.8 | 16.7 / 17 |
| Walk forward, median / p95 ms | 16.6 / 16.8 | 16.7 / 16.9 |
| Mount, median / p95 ms | 16.7 / 16.8 | 16.7 / 16.8 |
| Ride, median / p95 ms | 16.7 / 16.8 | 16.7 / 16.9 |
| Switch to Dark, median / p95 ms | 16.7 / 50 | 16.7 / 33.3 |
| Open fourth destination, median / p95 ms | 16.7 / 16.8 | 16.7 / 16.8 |

Profile timing includes navigation, the automated click and waiting for the document button. Island readiness is the first ready status observed in the DOM. Transfer totals include navigation and completed resources 950 ms after readiness. Timing windows use requestAnimationFrame intervals after input. The route starts at About Me, walks backward and forward for 18 frames each, mounts, rides forward for 32 frames, brakes, switches theme and opens map entry four. The arrays in the JSON files contain median, p95 and maximum. The samples are short and exclude events before the first sampled frame. These are browser callback timings, not GPU presentation times.

## Functional checks

- A clean npm ci from the repository lockfile and production build passed with Vercel production environment settings. Public asset paths were checked with case-sensitive directory comparisons. No live deployment was made.
- Verified the [photo shortcut](shortcut.jpg), [profile](photo.jpg), all three résumé downloads and [one-page print](print.png). The publication row is absent. EarVan remains a featured software project. The internship wording is intact.
- Visited the [Pavilion](pavilion.jpg) by map, walked beyond the entrance trigger, returned on foot, entered with E and exited with Escape. The [interior](interior.jpg) uses the editable collection in app/interests.js. The old building hash redirects to #interests and #project/EarVan works offline using the saved collection.
- Checked the [left](left.jpg) and [right](right.jpg) ears, [daylight](face.jpg), [night fill](face-night.jpg), [signature](badge.jpg), [front](ride-front.jpg), [side](ride-side.jpg), [acceleration](w.jpg) and [reverse](s.jpg). The [steering capture](steering.mp4) uses a close tracking camera with controls hidden. The animated fork reached both limits of ±0.34 radians. Hand anchors tracked grip centres within 0.000001 world units throughout the measured ride.
- Physical iOS and Android devices still need checks for GPU performance under sustained load, touch handling, embedded PDF support and playback. The stylized face was reviewed visually, without color calibration.
