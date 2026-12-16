# Home Care Asiyah Android APK

APK wrapper for the original Google Apps Script web application. It does not rewrite or remove the Apps Script functions; it loads the deployed Apps Script Web App URL in Android WebView.

## Build
GitHub Actions workflow: **Build Home Care Asiyah APK**. Run it manually from Actions or push a change under `android-app/`. Download the `Home-Care-Asiyah-APK` artifact after the workflow succeeds.

## First launch
Enter the deployed Google Apps Script Web App URL ending in `/exec`. The URL is not embedded because it has not yet been supplied/verified.

## Important compatibility note
Google Apps Script authentication, camera scanning, file uploads, printing, and popup flows must be tested on a real Android device. Google sign-in can be restricted inside embedded WebViews; if the Apps Script deployment requires a Google account login, publish/access it using the intended account policy or open the login in a supported browser. Never put real patient data into an untested build.

This wrapper preserves the server-side Apps Script implementation by loading it directly; it is not a standalone offline APK and requires internet access.
