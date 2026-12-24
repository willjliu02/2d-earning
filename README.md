# Market Grove

A small illustrated farm market for the web and iOS. All sprites are drawn locally. No game server, package installation or asset downloads are required.

## Play

Open `index.html` or serve this directory with `python3 -m http.server 8000 --bind 127.0.0.1`. Hold the mouse toward a destination, use arrow keys or WASD, or touch and drag to steer. Release to stop.

Walk into the carrots, then approach the striped market to unload. The first shopper waits for the quantity in their bubble. Walk over the gold tray next to the register to bank the proceeds. Check your basket for inventory and current prices. Each five completed orders increases the bonus on every subsequent sale by one coin.

Upgrades include larger baskets, walking speed, faster and more valuable crops, pickers and automatic banking. Staff work at the market where they were hired while the game is active. Buying a farm moves you there. Walk east or west along the main road to change farms. Tap your portrait to customize the farmer.

Progress uses localStorage on the current device and origin. The first load imports the MVP wallet and matching unlocks where possible. Its original save is left intact. Old station stock and partial payments are not converted. Open dialogs pause play.

## Extend the game

- Edit `web/world.js` for the item catalog, currency label and symbol, avatar palettes, maps and upgrade definitions. The initial visual layout supports one or two crop beds per area. Add a map by appending a unique ID, name, integer seed, crop IDs and cost. Keep existing map order for save compatibility.
- The map generator reserves the market, walking corridors and planting sites, then uses seeded interpolated value noise to place collidable forest edges. Change `generate` and `walkable` together when introducing a new layout.
- New crops automatically get price and production upgrades and customer orders. They use their icon until you add a custom sprite to `fruit` in `web/art.js`. Customize the farmer in `person` and the currency drawing in `coin`.
- Upgrades use an effect, gain, maximum level and base cost. Each level doubles the next price. Existing effects include capacity, speed, picker, bank and crop IDs. Set local for per-market purchases. Implement new job behavior in `web/game.js` and expose its upgrade in the catalog.
- `web/app.js` handles pointer capture, camera, saves, dialogs and the animation loop. `web/style.css` controls the responsive HUD.

## Swift app

Open `ios/MarketGrove.xcodeproj` in Xcode. Select the MarketGrove scheme and an iOS 16+ simulator. For physical devices select your signing team and a unique bundle identifier. SwiftUI hosts an offline WKWebView with the same index and web folder copied at build time. The app and browser have separate saves.

## Validation and release

| Requirement | Implementation | Evidence |
| --- | --- | --- |
| Map generation, obstacles and connections | web/world.js | tests/game.test.js checks seeds, boundaries and travel |
| Mouse, touch, camera and draw loop | web/app.js, web/art.js | tests/controls.test.js runs both input paths with simulated frames |
| Harvest, deposit, queues and banking | web/game.js | tests/game.test.js walks from spawn to a paid order |
| Automation, land and upgrades | web/game.js, web/world.js | tests/game.test.js exercises three farms, caps and persistence |
| HUD, shop and avatar dialogs | index.html, web/style.css | tests/browser.html checks two viewport sizes in Chrome CI |
| iOS shell and bundled assets | ios/MarketGrove.swift, ios/MarketGrove.xcodeproj | Swift resource tests on Ubuntu and manual Xcode build |

Run `node --test tests/*.test.js` with Node 22 or later. Run the browser check on a clean local origin by visiting `/tests/browser.html` on the local server. It expects a fresh farm. Playtest touch steering on a device before release.

Push a feature branch, review the web and iOS jobs and merge only after they pass. The iOS job compiles only the portable Swift resource loader and tests. Run `swiftc ios/MarketGrove.swift tests/OfflineGameTests.swift -o /tmp/offline-tests && /tmp/offline-tests` from the project root to repeat them locally. Use Actions → Build iOS app → Run workflow for the full Xcode build after changes to the native shell or packaging.

On main, Pages waits only for the web job and publishes index.html and web/ to GitHub Pages at https://game.willjliu.me. Local gameplay references are excluded.
