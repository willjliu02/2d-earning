# Market Grove

A small illustrated farm market for the web and iOS. All sprites are drawn locally. No game server, package installation or asset downloads are required.

## Play

Open `index.html` or serve this directory with `python3 -m http.server 8000 --bind 127.0.0.1`. Hold the mouse toward a destination, use arrow keys or WASD, or touch and drag to steer. Release to stop.

Approach individual plants to harvest carrots and tomatoes. Farmers and pickers must be within 50 world units of a ripe plant, animal collection spot or tree trunk. Each spot tracks its own availability. Each resource starts with its own 10-item capacity. Select the basket to check individual counts and market stock. Walk through the matching stall to unload. The farmer passes behind the counter. Customers wait for their full order. Inventory at the market, grocery, holder and bakery appears as stacks of up to 22 sprites per item. Open the basket to see exact quantities. Collect the coin stack next to the register. Every ten completed orders adds a bonus coin per sale, capped at three. Raw resources regenerate at 1.10 times their base rate.

Stand still for a quarter second on a labeled ground tile to start paying. Walk away to pause payments. Revisit a tile to buy the next tier. The basket gains four slots per resource per tier, up to 26 each. Grow plot adds a column to every local bed and increases production speed and prices. Pickers put harvested items on the dedicated wooden platform to the right of their stall. Cashiers carry up to 10 units per resource to one destination per trip. They depart with a partial load when the holder runs out. You can also stop beside the holder to take goods yourself. Only the player can collect sales from the register and fund upgrades. In Hen Hollow, the cashier delivers ingredients from the holder to the bakery. Pickers bring finished cakes back to the holder for the cashier to stock at the grocery. Open dialogs pause play.

| Area | Unlock route | Production |
| --- | --- | --- |
| Clover Meadow | Starting area | Carrots and tomatoes |
| Sunny Acres | East from Clover Meadow | Corn stalks and strawberry bushes |
| Hen Hollow | South from Sunny Acres | Pick up individual eggs from the straw and approach cows directly for milk cartons. The bakery consumes one of each to bake a cake in 2.5 seconds. Pick up the cake and deliver it to the grocery. |
| Apple Vale | West from Hen Hollow | Apple trees |

The game prepares the full world before the first frame. Tap Map or press M to pause and inspect all plots. Shaded farms remain locked, with no customers, production or purchases. Use Back, M or Escape to return.

Buying land starts a five-second reveal. The farmer stays on the purchase tile. Walk through the new gate to enter. Select the portrait to choose a guy or girl and customize your hairstyle, hair color, hat, shirt and skin tone. Each farmer has seven distinct hairstyles. Back and Next cycle in either direction. Choose Reset and confirm to start over on this device.

Progress uses localStorage on the current device and origin. Existing wallet, inventory and compatible upgrades carry forward. The old Hen Hollow moves south of Sunny Acres and its stocked eggs become bakery inputs. Walking speed upgrades are retired. Partial ground payments, bakery ingredients and work in progress survive reloads.

## Extend the game

- Edit `web/world.js` for the item catalog, recipes, currency label, avatar palettes and upgrade tile locations. Map order controls unlock order and saved progress. Append maps on unoccupied grid cells sharing an edge with the previous map. Reserve the gate tile and corridor when placing upgrades.
- Each map supports one or two sources. Supply a source type and sprite for new items. The market sells local crops by default. Set a map's recipe to the output item ID to route its crops through a processor. Define input quantities and duration in `recipes`. The current bakery layout fits two inputs and one output.
- The renderer draws grass, roads, fences and trees onto one shared landscape. Each crossing must join road endpoints of the same width on both sides. Locked areas share a soft shadow that follows the outer edge of the locked land. Keep `generate`, `walkable` and the terrain renderer aligned when changing a layout.
- `web/game.js` handles payment, inventory, production, workers, customers and saves. Add upgrade definitions to the catalog and apply their effects using the saved level. `web/art.js` draws sources, stalls, characters and transfers. `web/app.js` handles steering, camera transitions, saves and dialogs.

## Swift app

Open `ios/MarketGrove.xcodeproj` in Xcode. Select the MarketGrove scheme and an iOS 16+ simulator. For physical devices select your signing team and a unique bundle identifier. SwiftUI hosts an offline WKWebView with the same index and web folder copied at build time. The app and browser have separate saves.

## Validation and release

| Requirement | Implementation | Evidence |
| --- | --- | --- |
| Map generation, obstacles and connections | web/world.js | tests/game.test.js checks seeds, boundaries and travel |
| Mouse, touch, camera and draw loop | web/app.js, web/art.js | tests/controls.test.js runs mouse, touch, keyboard and camera checks with simulated frames |
| Harvest, deposit, queues and banking | web/game.js | tests/game.test.js walks from spawn to a paid order |
| Automation, land and upgrades | web/game.js, web/world.js | tests/game.test.js exercises four farms, staged payments, mixed inventory, crafting and persistence |
| HUD, basket and avatar dialogs | index.html, web/style.css | tests/browser.html checks two viewport sizes in Chrome CI |
| iOS shell and bundled assets | ios/MarketGrove.swift, ios/MarketGrove.xcodeproj | Swift resource tests on Ubuntu and manual Xcode build |

Run `node --test tests/*.test.js` with Node 22 or later. Run the browser check on a clean local origin by visiting `/tests/browser.html` on the local server. It expects a fresh farm. Playtest touch steering on a device before release.

Push a feature branch, review the web and iOS jobs and merge only after they pass. The iOS job compiles only the portable Swift resource loader and tests. Run `swiftc ios/MarketGrove.swift tests/OfflineGameTests.swift -o /tmp/offline-tests && /tmp/offline-tests` from the project root to repeat them locally. Use Actions → Build iOS app → Run workflow for the full Xcode build after changes to the native shell or packaging.

On main, Pages waits only for the web job and publishes index.html and web/ to GitHub Pages at https://game.willjliu.me. Local gameplay references are excluded.
