# Crab Times

Best times and places to crab from shore with a snare, for California, Oregon and Washington.

    npm start        # http://localhost:4173, this computer only
    npm run phone    # also reachable from phones on the same Wi-Fi

Needs Node 24 or newer and `pdftotext` (included with Git for Windows). The web app needs no packages; the iPhone app needs `npm install`.

- `app/server.mjs` serves the app, refreshes forecasts every 30 minutes and state rules once a day.
- `scripts/` reads crab rules from each state's site into `src/data/`. A failed read keeps the old rules. Run by hand with `npm run rules`.
- `app/app.html` is the app itself. `npm run build` writes the single-file demo, `prototype/crab-times-v2.html`.

## Website

https://ltran.github.io/water-and-waves/ is the same app on GitHub Pages. The phone fetches its own forecasts, every 30 minutes while the page is open.
`npm run site` builds it into `site-dist/`. A push that changes the app, and a daily job, rebuild it (`.github/workflows/rules.yml`).

## iPhone app

`npm run ios:build` builds the web files and copies them into the Xcode project in `ios/`. Steps to ship it are in `docs/ship-ios.md`.
On Windows, `npx cap sync ios` needs Developer Mode; the GitHub build runs it on a Mac instead.

## Design

The look, and the reasons behind it, are in `designs.md`. Read it before changing the design.
