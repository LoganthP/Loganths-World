# Verification record

The project was exercised on Windows with Node 24. Production URL [Loganth’s World](https://little-island-walk-e41f0ba.vercel.app).

- Eight Node tests passed. These cover independent interactions, transition guards, editor and repeat handling, safe dismount checks, wheel geometry, sphere bounds, logo files, pagination, exclusions, renames, deletion, retry, authentication scope and release refresh.
- The island check passed for seven stops and 15 palms. The Next.js production build passed. No separate type-checker or lint script was configured.
- Browser walkthroughs passed in Chrome, Firefox, Edge with a simulated Android viewport and Playwright WebKit with a simulated iPhone viewport. Chrome also passed a development walkthrough and a forced no-WebGL fallback. The development walkthrough did not reproduce the previous hydration warning.
- The resilience suite passed with delayed portrait and manifest requests, blur during running, conflicting inputs, a four-angle orbit, touch selection, repeated lab entry, a technology filter, a blocked gallery request after a good response and clipboard verification.
- Chrome recovered from a forced WebGL loss and restoration. The initial mobile WebKit attempt lost its context. A retest passed after reducing mobile rendering costs.
- The production project feed returned 46 repositories and two releases, with neither the stale nor the partial flag set. Counts will change as the account changes. The webhook is optional and was not configured or tested against a real signed delivery.

## Limits

No physical phones, Safari installation or representative desktop and mobile GPU benchmark was available. Frame-rate targets are unverified. The sphere simulation uses screen-space collisions and the motorcycle uses a kinematic surface-following rig. The avatar is a hand-authored likeness with simplified hair and facial detail. Motion tests and screenshots cannot rule out every possible contact or clipping issue. Three.js logs a nonfatal Clock deprecation from React Three Fiber. Next.js also reports an unrelated lockfile above the project root.

## Visual comparison

| Original | Updated |
| --- | --- |
| [World](screenshots/before-world.jpg) | [World](screenshots/desktop-world.jpg) |
| [Avatar](screenshots/before-avatar.jpg) | [Avatar and motorcycle](screenshots/desktop-avatar.jpg) |

[About](screenshots/desktop-about.jpg) · [Riding](screenshots/desktop-ride.jpg) · [Lab](screenshots/desktop-lab.jpg) · [Observatory](screenshots/desktop-gallery.jpg) · [Mobile](screenshots/ios-avatar.jpg)
