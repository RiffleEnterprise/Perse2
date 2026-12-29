# Perse Visualizer 1.3.0 submission draft

Live version when drafted: 1.2.5. Status on 2026-12-29: version 1.3.0 exists in App Store Connect with build 1, What's New, support and marketing URLs, privacy policy URL, encryption answer (none) and the App Privacy answers below (published). Copyright was not changed. **Not submitted for review.** Sections below are the drafting record.

## Fields to change on the new version
- Support URL: https://dylanriffle.com (now https://envisionbit.com)
- Marketing URL: https://dylanriffle.com (now https://envisionbit.com; AdMob reads app-ads.txt from the developer website)
- Privacy Policy URL: https://dylanriffle.com/privacy/perse (now http://dylanriffle.com/perseprivacy.txt)
- Copyright: 2026 Dylan Riffle
- Description, keywords, name, age rating (4+), screenshots: unchanged

## What's New
- Favorites are saved on your iPhone and open without a connection.
- Share a picture of the structure.
- Open .pdb and .ent files from Files, Mail or AirDrop.
- Clearer privacy choices and a link to our privacy policy.
- Search errors now say what went wrong, plus layout fixes.

## App Review notes
No account or sign-in is needed.

1. Offline: tap the heart on the structure shown at launch. Turn on Airplane Mode, reopen the app, and open it from the Favorites tab.
2. Share: tap Share.
3. Open a file: in Files, choose a .pdb file and open it with Perse.

Privacy: open the Favorites tab (heart icon). Google's consent form appears first where the law requires it, then iOS asks for tracking permission, and only then are ads started. The privacy policy link is at the top of that tab.

## App Privacy answers
Published now: Advertising Data only (third-party advertising, tracking, not linked). Changes to data types go live as soon as they are published.

| Data type | Linked | Tracking | Purposes |
|---|---|---|---|
| Device ID | yes | yes | Third-party advertising, developer's advertising, analytics |
| Advertising Data | yes | yes (keep as published; see note) | Third-party advertising, developer's advertising, analytics |
| Coarse Location | yes | no | Third-party advertising, developer's advertising, analytics, app functionality |
| Product Interaction | yes | no | Third-party advertising, developer's advertising, analytics, app functionality |
| Crash Data | no | no | Analytics |
| Performance Data | no | no | Third-party advertising, developer's advertising, analytics, app functionality |
| Other Diagnostic Data | no | no | Third-party advertising, developer's advertising, analytics |

Basis: privacy manifests of the Google Mobile Ads 13.13.0 and User Messaging Platform 3.1.0 SDKs in this build. Apple requires third-party SDK collection to be declared.
Note: the SDK manifest marks only Device ID as tracking. "Tracking: yes" for Advertising Data keeps the current, more cautious answer.

## Decisions and unknowns
- Encryption: the app only uses HTTPS. ITSAppUsesNonExemptEncryption is not set; the usual answer is "No" to non-exempt encryption. Owner to confirm.
- Search text sent to the lookup service is not declared as Search History; confirm the service does not keep it for longer than serving the request.
- China mainland: Security Assessment and AI content declarations are missing (due 2027-01-31).
- AdMob settings (mediation, personalization) can change these answers.

## Before submitting
- Try the build through TestFlight on a real iPhone.
- Recheck that ads load with European consent.

## Consent test and rotation (2026-12-29)

AdMob European and US state messages are published. Tested on the iPhone 17 simulator with temporary debug geography (not in source or archives).

- European: form shown at first use of Favorites with Do not consent, Consent and Manage options; Privacy Choices reopens it.
- US states: no form up front; Privacy Choices opens the sale/sharing opt-out.
- Ads: test banners fill with no forced region and with US settings. With European settings and full consent the app's own ad unit returned "No ad to show" (Google's demo unit filled). Cause not confirmed. **Recheck before release or on a real device in Europe.**
- Not tested: saving a US opt-out, real iPhone or iPad.

Perse now supports portrait as well as landscape (Info.plist), with its own portrait layout and camera distance.

**Uploaded 2026-12-29:** 1.3.0 (build 1), from `Archives/2026-12-29`, to App Store Connect. Not submitted for review. Also tested on iPad mini and 13-inch iPad simulators; no real device.
Suggested What's New line: "Works in portrait and landscape."
