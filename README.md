# Flour Fields

A small illustrated farm market for the web and iOS. All sprites are drawn locally. No game server, package installation or asset downloads are required.

## Play

Open `index.html` or serve the folder with `python3 -m http.server 8000 --bind 127.0.0.1`. Hold the mouse toward a destination, use WASD or arrows, or touch and drag to walk.

Hold Shift to move 50% faster while steering with keys, mouse or touch. On touchscreens, hold Sprint with a second finger while dragging. Release to return to normal speed. This also applies to the farm car.

The camera starts at 100%. Use the + and − buttons, keyboard or mouse wheel to adjust the view between 40% and 160%. Tap the percentage or press 0 to restore 100%. The overview always fits the entire town.

A new farmer starts by the fountain with 200 coins. Follow the direction signs to a garden gate, or tap Map (M) and select a locked plot to visit its nearest entrance for free. Stand on the gold arrows to pay and step away to pause. Every entrance to a plot shares the same balance. Before your first purchase you can redirect a partial deposit by standing at another starter garden. After the reveal, walk through the gate. Tap an open plot on Map to travel there or Square to come home. Public streets remain accessible.

| Business | Goods | Opening cost |
| --- | --- | --- |
| Clover Meadow | Carrots and tomatoes | 200 |
| Sunny Acres | Corn and strawberries | 200 |
| Egg Market | Eggs from the hen pen | 200 |
| Milk Market | Milk cartons from cows and vanilla beans from vines | 200 |
| Apple Vale | Apples and blueberries | 200 |
| Golden Fields | Sugar cane and wheat | 200 |
| Sugar Mill and Flour Mill | One cane makes sugar. One wheat makes flour. | 260 each |
| Cocoa Grove | Harvest cocoa beans from ripe pods | 200 |
| Chocolate works | Milk chocolate or dark chocolate | 300 or 340 |
| Cake-ville | Vanilla cake, carrot cake, strawberry shortcake, chocolate cake or dark chocolate cake | 460–600 each |
| Pie-town | Apple, strawberry or blueberry pie | 390–430 each |

Cocoa Grove sits south of Golden Fields. Take beans and milk east to the matching chocolate works. Carry the bars west to the corresponding bakery or let the bakery porters fetch them. The player waiting at the counter has priority on one finished item.

Each row makes one item. The same quantities appear on the machines, in the basket report and under **?**.

| Product | Ingredients per batch |
| --- | --- |
| Sugar or flour | 1 sugar cane or 1 wheat, respectively |
| Milk chocolate | 1 cocoa bean + 2 milk |
| Dark chocolate | 3 cocoa beans + 1 milk |
| Chocolate cake | 1 milk chocolate bar + 1 egg + 1 sugar + 1 flour |
| Dark chocolate cake | 1 dark chocolate bar + 1 egg + 1 sugar + 1 flour |
| Vanilla cake, carrot cake or strawberry shortcake | 1 vanilla bean, carrot or strawberry + 1 egg + 1 milk + 1 sugar + 1 flour |
| Apple, strawberry or blueberry pie | 1 matching fruit + 1 sugar + 1 flour |

Open all ingredient suppliers to enable a processing business. Stand at a gray gate for missing ingredients or tap **?** for the recipe directory.

Walk near each crop and carry it to the matching stall. Only the player collects coins from the register. Each product starts with ten basket slots. Shop deposits and pickups move one unit at a time. Each garden expansion doubles the planted area, up to eight beds and 96 harvest spots per crop. Stand on the equipment tile for You or a numbered picker or porter below the stall. Each person buys a vacuum for 110 coins and then a farm car for 220. Both reach 150 units, three times the starting 50, including eggs and milk. The car raises player speed from 225 to 410 units per second and worker speed from 154 to 332. Your equipment travels with you. Workers and their payments belong to their own market. Existing employees keep previously shared gear and new hires start by hand.

Pickers gather goods for holders. Cashiers transfer holder stock to stalls. At every processing business, porters fetch ingredients from supplier holders or stalls and deliver them to the machine. Makers stay in their own workshop area and carry finished goods to its holder, even without a porter. Only porters and the player travel between districts. Customers queue and leave locally, and residents walk around Town Square. You can also deliver to a machine yourself and carry finished goods to the shop. The basket shows per-item totals and opens the stock report.

Tap the portrait to customize the farmer, including overalls, a suit, a baker's uniform or a shopkeeper apron. Progress saves to local storage on this device and origin. Earlier farms keep their wallet, unlocked businesses, compatible inventory and upgrades. Hen Hollow splits into eggs, dairy and vanilla cake. Old partial gate deposits return to the wallet. Reset asks for confirmation and starts a new town.

## Extend the game

- Use permanent map IDs in `web/world.js`. Add ingredients and recipes to the catalog, assign each sale product one source and give new districts unique grid coordinates. Each neighbor creates a gate in `Grove.generate`. Configure directional signs in `web/art.js` and preserve walking lanes through the plot layout.
- `web/game.js` runs the economy, site growth, customer and supplier routes, payments and save migration. Recipes automatically determine purchase prerequisites.
- `web/art.js` prepares the shared landscape and locked previews, then draws active plots, people, equipment and transfers. `web/app.js` handles camera transitions, controls and dialogs.

## Swift app

Open `ios/FlourFields.xcodeproj` in Xcode. Select the FlourFields scheme and an iOS 16+ simulator. For physical devices select your signing team and a unique bundle identifier. SwiftUI hosts an offline WKWebView with the same index and web folder copied at build time. The app and browser have separate saves.

## Validation and release

| Requirement | Implementation | Evidence |
| --- | --- | --- |
| Map generation, obstacles and connections | web/world.js | tests/game.test.js checks seeds, boundaries and travel |
| Mouse, touch, camera and draw loop | web/app.js, web/art.js | tests/controls.test.js runs mouse, touch, keyboard and camera checks with simulated frames |
| Harvest, deposit, queues and banking | web/game.js | tests/game.test.js walks from the farm entrance to a paid order |
| Automation, land and upgrades | web/game.js, web/world.js | tests/game.test.js exercises seven starting choices, twelve recipes, staff, 8× plots, equipment and persistence |
| HUD, basket and avatar dialogs | index.html, web/style.css | tests/browser.html checks two viewport sizes in Chrome CI |
| iOS shell and bundled assets | ios/FlourFields.swift, ios/FlourFields.xcodeproj | Swift resource tests on Ubuntu and manual Xcode build |

Run `node --test tests/*.test.js` with Node 22 or later. Run the browser check on a clean local origin by visiting `/tests/browser.html` on the local server. It expects a fresh farm. Playtest touch steering on a device before release.

Push a feature branch, review the web and iOS jobs and merge only after they pass. The iOS job compiles only the portable Swift resource loader and tests. Run `swiftc ios/FlourFields.swift tests/OfflineGameTests.swift -o /tmp/offline-tests && /tmp/offline-tests` from the project root to repeat them locally. Use Actions → Build iOS app → Run workflow for the full Xcode build after changes to the native shell or packaging.

On main, Pages waits only for the web job and publishes index.html and web/ to GitHub Pages at [https://flour-fields.willjliu.me](https://flour-fields.willjliu.me/). Local gameplay references are excluded.
