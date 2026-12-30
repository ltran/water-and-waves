# Getting Crab Times onto iPhones

You don't need a Mac. GitHub's Macs build, sign and upload the app.

## Once
1. **Apple Developer Program**: join at developer.apple.com/programs (yearly fee).
2. **GitHub**: put this project in a repository with a `main` branch. The free plan needs it to be public for the web pages in step 3.
3. **Web pages**: in the repository, Settings > Pages > Source: GitHub Actions. Then Actions > Website and daily crab rules > Run workflow. This puts up the crab rules the app checks, the privacy policy and the support page.
4. **Settings**: fill in `app.config.json`.
   - `siteUrl`: the Pages address, such as `https://NAME.github.io/REPO`
   - `supportEmail`: public, so use one made for this app
   - `bundleId`: your choice, but permanent after the first upload
5. **App Store Connect**: register the same bundle ID at developer.apple.com (Identifiers), then create the app at appstoreconnect.apple.com. App names are unique, so have a second choice.
6. **Key**: App Store Connect > Users and Access > Integrations > App Store Connect API. Create a team key with the Admin role. Signing without a Mac needs that role.
7. **Secrets**: repository Settings > Secrets and variables > Actions:
   `APPLE_TEAM_ID`, `ASC_KEY_ID`, `ASC_ISSUER_ID`, `ASC_KEY_P8` (the whole contents of the .p8 file). Never commit the key.

## Each release
1. Change `version` in `app.config.json` if the last one is already on the store.
2. Actions > iPhone app > Run workflow, with "Send to TestFlight" ticked.
3. Install it from TestFlight and try it on a real iPhone.
4. In App Store Connect, add the text from `store/listing.md` and the pictures in `store/screenshots/`, pick the build, and submit.

## Before the public release
- **Open-Meteo**: its free service is for non-commercial use only. A paid app, ads or subscriptions needs its paid plan, or another wave and weather source.
- **SDK deadline**: from April 2027 Apple requires the iOS 27 SDK. Change `macos-26` in `.github/workflows/ios.yml` when GitHub offers it.
