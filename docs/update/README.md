# Loganth’s World verification

The Next.js production build passed, as did all 11 Node tests and the island layout check for 7 destinations and 58 palms. Next.js warned about the localhost fallback for social image URLs without VERCEL_PROJECT_PRODUCTION_URL.

## Visual checks

- Compare the [day](day.jpg) and [night](night.jpg) views from the same Observatory approach.
- See the opening at [390 × 844](lwfinal390.jpg) and [1024 × 720](lwfinal1024.jpg).
- Inspect the avatar [standing](front.jpg), [in profile](side.jpg), [up close](portrait.jpg), [seated](rider-detail.jpg) and [on the bike from the side](riding.jpg).
- Compare the [phone profile](profile.png), [dark profile](lw-dark.png) and [A4 printout](lw-print0.png).
- [Watch the 22.5-second recording](journey.mp4) for arrival, the Lab and the bike. The first two segments are silent. The final segment includes the app's Web Audio output. The pointer ring in the Lab is a recording overlay.

## Checks in Chrome

On a 390 × 844 touch viewport with WebGL disabled, the profile opened, displayed the revised DRDO entry and printed to one A4 page without world controls. Each preview used the selected PDF URL. All three downloaded files matched the supplied originals byte for byte. Escape returned focus from the viewer to Résumés and from the profile to View profile.

The TEJAS-CV URL reopened after refresh. Browser Back restored the profile. A separate reduced-motion run combined React, TypeScript and project search, copied the project URL and checked Escape restored focus. PyTorch and academic research produced zero matches and clearing reset the results. The API returned 42 repositories and two releases at test time. A simulated addition and release appeared on refresh and survived a simulated HTTP 503 and reload. No repository was published during testing.

Keyboard input completed the road loop on foot and by motorcycle. [Both actions appeared at the Lab](park.jpg) and at the Observatory. Tested repeated mounts and dismounts, reverse, sound toggle, and a switch to Dark with the bike stationary and audio enabled. In touch emulation, reverse changed position, the handbrake stopped the bike, the map followed tour order and typing movement keys in project search left the avatar stationary. The Lab accepted pointer sweeps before and after resizing and re-entry. The deleted recording was unavailable for exact comparison.

Lunar phase tests use [US Naval Observatory January 2025 event times](https://aa.usno.navy.mil/api/moon/phases/year?year=2025) with a one-degree tolerance. The sky uses a fixed decorative Moon position. The phase follows the current instant.

## Performance

| Chrome viewport | Original baseline | Restored build, run 1 | Restored build, run 2 | Median frame interval in each run |
| --- | ---: | ---: | ---: | ---: |
| 390 × 844 | 3423 ms | 3144 ms | 4554 ms | 16.7 ms |
| 1024 × 720 | 2310 ms | 3447 ms | 4470 ms | 16.7 ms |

Compared with the original baseline, mobile readiness varied from 279 ms faster to 1131 ms slower. Desktop readiness was 1137 to 2160 ms slower. Other browser tests started during the first benchmark. The second was run separately. Headless Chrome used SwiftShader and timed navigation to the ready marker. The frame median uses 41 intervals across 42 animation frame callbacks after startup. These local runs do not establish sustained device GPU performance or a consistent change in loading speed.

## Repeat the checks

Run `npm test`, `npm run check:island` and `npm run build`. Start the production build with `npm start -- -p 4381`. With Chrome and Python Playwright installed, run `python tests/profile.py http://localhost:4381` to check the phone flow, including the role mappings and downloaded bytes. The supplied originals in `Study Essentials/ESP/ATS_Resumes` also matched all three served files during verification.

Physical iOS and Android devices still need checks for inline PDF rendering and saving, touch steering, audio playback and sustained frame pacing.
