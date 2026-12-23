# Micro Arcade

The catalogue includes two unlockable games. Search by title in the library or the m190 OS Start menu. Open the Arcade Pass at `/arcade/#pass` to check badge targets, install desktop shortcuts and transfer progress.

- `/arcade/`: game selector.
- `/arcade/chess/`: Pocket Gambit. Original chess rules, bounded computer search in a Web Worker, promotion picker, undo, board flip, and replay-based local saves. White is human; black is the computer. Search levels target 1–3 plies within a 1.6-second budget; this is a casual opponent, not a tournament engine. Draw handling includes stalemate, threefold repetition, the 50-move rule, and common insufficient-material positions, not exhaustive dead-position analysis.
- `/arcade/reload/`: Cache Money. Actual document reloads award bytes. Four upgrade tracks, capped offline production, opt-in visible-tab auto refresh, milestones, and a megabyte completion target. Blocked storage falls back to clearly labeled, in-memory simulated reloads.

- `/arcade/dunes/` is Byte Dunes. Collect 100 dunes of 10,000 bytes each. Hold the mouse, touch or Space to dig. Every 100 hand scoops doubles the next 12 scoops. Tool spending never reduces lifetime progress. Wind catchers work for up to four hours offline. The active sand surface and progress are stored in `m190.byte-dunes.v1`.

The other games use `/arcade/play.html?game=ID`. The catalogue in `pass.js` defines the IDs, display names and goals. Each group registers its games in `Cabinets.games`.

| File | Game IDs |
| --- | --- |
| sim.js | server, planet, ranch, download |
| puzzle.js | escape, mines, dig, button, echo |
| action.js | packet, battery, rain, dungeon, pulse |
| physics.js | gravity, golf, defence |
| packs/elements.js | sand |
| packs/tilt.js | tilt |
| packs/janitor.js | janitor |
| packs/liquid.js | liquid |
| packs/undo.js | undo |
| packs/resize.js | resize |
| packs/interview.js | interview |
| packs/archive.js | archive |
| packs/melt.js | melt |
| packs/still.js | still |
| packs/foundry.js | foundry |
| packs/ridge.js | ridge |
| packs/tabs.js | tabs |
| packs/loading.js | loading |
| packs/walker.js | walker |
| packs/keepsake.js | keepsake |
| packs/island.js | island |
| packs/tree.js | tree |
| packs/bottles.js | bottles |
| packs/aquarium.js | aquarium |
| packs/tower.js | tower |
| packs/charter.js | charter |
| packs/rail.js | rail |
| packs/boil.js | boil |
| packs/mural.js | mural |
| packs/walk.js | walk |
| packs/moon.js | moon |
| packs/century.js | century |
| packs/nested.js | nested |
| packs/cosmos.js | cosmos |
| packs/sculpt.js | sculpt |
| packs/blink.js | blink |
| packs/npc.js | npc |
| packs/roommate.js | roommate |
| packs/museum.js | museum |
| packs/diver.js | diver |
| packs/post.js | post |
| packs/brass.js | brass |
| packs/lantern.js | lantern |
| packs/ice.js | ice |
| packs/beats.js | beats |
| packs/loom.js | loom |
| packs/grove.js | grove |
| packs/rally.js | rally |
| packs/rescue.js | rescue |
| packs/starling.js | starling |
| packs/kiln.js | kiln |
| packs/court.js | court |
| packs/lift.js | lift |
| packs/crater.js | crater |
| packs/attic.js | attic |
| packs/rink.js | rink |
| packs/velvet.js | velvet |
| packs/koi.js | koi |
| packs/bids.js | bids |
| packs/griddle.js | griddle |
| packs/moth.js | moth |
| packs/regatta.js | regatta |
| packs/press.js | press |
| packs/bramble.js | bramble |
| packs/skyhook.js | skyhook |
| packs/beaver.js | beaver |
| packs/pantry.js | pantry |
| packs/choir.js | choir |
| packs/silk.js | silk |
| packs/vault.js | vault |
| packs/piste.js | piste |
| packs/rook.js | rook |
| packs/shunt.js | shunt |
| packs/foil.js | foil |
| packs/hide.js | hide |
| packs/orbit.js | orbit |
| packs/fossil.js | fossil |
| packs/spark.js | spark |
| packs/trick.js | trick |
| packs/radio.js | radio |
| packs/patrol.js | patrol |
| packs/halo.js | halo |
| packs/reef.js | reef |
| packs/hundred.js | hundred |
| packs/scope.js | scope |
| packs/rungs.js | rungs |
| packs/winch.js | winch |
| packs/fence.js | fence |
| packs/mint.js | mint |
| packs/bowl.js | bowl |
| packs/pip.js | pip |
| packs/toads.js | toads |
| packs/ember.js | ember |
| packs/haul.js | haul |
| packs/archery.js | archery |
| packs/inn.js | inn |
| packs/crag.js | crag |
| packs/circus.js | circus |
| packs/reel.js | reel |
| packs/sowing.js | sowing |
| packs/span.js | span |
| packs/bluff.js | bluff |
| packs/chime.js | chime |
| packs/soar.js | soar |
| packs/vista.js | vista |
| packs/velo.js | velo |
| packs/glade.js | glade |
| packs/orrery.js | orrery |
| packs/alibi.js | alibi |
| packs/angler.js | angler |
| packs/marquee.js | marquee |
| packs/shoves.js | shoves |
| packs/pinball.js | pinball |
| packs/radiance.js | radiance |
| packs/bazaar.js | bazaar |
| packs/stitch.js | stitch |
| packs/dugout.js | dugout |
| packs/ripple.js | ripple |
| packs/pigments.js | pigments |
| packs/balcony.js | balcony |
| packs/quay.js | quay |
| packs/escapement.js | escapement |
| packs/firewind.js | firewind |
| packs/halfpipe.js | halfpipe |
| packs/hinges.js | hinges |
| packs/bullseye.js | bullseye |
| packs/dominoes.js | dominoes |
| packs/kaiten.js | kaiten |
| packs/portals.js | portals |
| packs/shoals.js | shoals |
| packs/pressroom.js | pressroom |
| packs/marbles.js | marbles |
| packs/sheepdog.js | sheepdog |
| packs/midnight.js | midnight |
| packs/carom.js | carom |
| packs/cylinder.js | cylinder |
| packs/meadow.js | meadow |
| packs/inlay.js | inlay |
| packs/geodes.js | geodes |
| packs/vowels.js | vowels |
| packs/claw.js | claw |
| packs/pollen.js | pollen |
| packs/icing.js | icing |
| packs/fox.js | fox |
| packs/nacre.js | nacre |
| packs/squall.js | squall |
| packs/orbits.js | orbits |
| packs/batlight.js | batlight |
| packs/sluice.js | sluice |
| packs/nightfair.js | nightfair |
| packs/wick.js | wick |
| packs/dew.js | dew |
| packs/parcel.js | parcel |
| packs/twins.js | twins |
| packs/shuttle.js | shuttle |
| packs/puppet.js | puppet |
| packs/cloudbank.js | cloudbank |
| packs/loopline.js | loopline |
| packs/sugar.js | sugar |
| packs/seam.js | seam |
| packs/parade.js | parade |
| packs/derby.js | derby |
| packs/bento.js | bento |
| packs/railflip.js | railflip |
| packs/ferries.js | ferries |
| packs/operator.js | operator |
| packs/freekick.js | freekick |
| packs/tethers.js | tethers |
| packs/burrow.js | burrow |
| packs/whaleway.js | whaleway |
| packs/afterglow.js | afterglow |
| packs/poise.js | poise |
| packs/roots.js | roots |
| packs/skates.js | skates |
| packs/strata.js | strata |
| packs/boomerang.js | boomerang |
| packs/saucer.js | saucer |
| packs/harp.js | harp |
| packs/atlasair.js | atlasair |
| packs/vaulting.js | vaulting |
| packs/ribbon.js | ribbon |
| packs/tidemail.js | tidemail |
| packs/quartet.js | quartet |
| packs/showfloor.js | showfloor |
| packs/almanac.js | almanac |
| packs/crosskeep.js | crosskeep |
| packs/teeter.js | teeter |
| packs/quarry.js | quarry |
| packs/hitch.js | hitch |
| packs/toast.js | toast |
| packs/swell.js | swell |
| packs/understudy.js | understudy |
| packs/roost.js | roost |
| packs/decant.js | decant |
| packs/nestfall.js | nestfall |
| packs/vanishing.js | vanishing |
| packs/highwire.js | highwire |
| packs/tandem.js | tandem |
| packs/snowroll.js | snowroll |
| packs/wipers.js | wipers |
| packs/belfry.js | belfry |
| packs/mush.js | mush |
| packs/darkroom.js | darkroom |
| packs/hoopjet.js | hoopjet |
| packs/tribute.js | tribute |
| packs/icingwheel.js | icingwheel |
| packs/daylight.js | daylight |
| packs/pogo.js | pogo |
| packs/crossgrain.js | crossgrain |
| packs/northend.js | northend |
| packs/clothpull.js | clothpull |
| packs/brickbond.js | brickbond |
| packs/opera.js | opera |
| packs/jackal.js | jackal |
| packs/fieldglass.js | fieldglass |
| packs/leadtype.js | leadtype |
| packs/islandgrid.js | islandgrid |
| packs/topiary.js | topiary |
| packs/clockrace.js | clockrace |
| packs/swatch.js | swatch |
| packs/windfall.js | windfall |
| packs/penplot.js | penplot |
| packs/cleanhoops.js | cleanhoops |
| packs/icecrew.js | icecrew |
| packs/starlingo.js | starlingo |
| packs/twinwake.js | twinwake |
| packs/shortstrip.js | shortstrip |
| packs/bootbunny.js | bootbunny |
| packs/allrise.js | allrise |
| packs/knockback.js | knockback |
| packs/wirewalk.js | wirewalk |
| packs/gemtime.js | gemtime |
| packs/truenorth.js | truenorth |
| packs/quarter.js | quarter |
| packs/tinparade.js | tinparade |
| packs/hatpass.js | hatpass |
| packs/deeds.js | deeds |
| packs/council.js | council |

Build a Computer From Sand uses a four-bit accumulator. The eight-hour offline allowance is capped at twice the current invention cost. Grow a Mountain stores a 121-column height map with a four-hour wind allowance.

Civilization.exe starts paused. Run council advances one decade every 15 seconds, up to the end of the current charter. The Eternal Train resumes exactly one scheduled leg while away and waits at the next platform. Both use the browser clock.

Boil the Ocean carries upgrades between reservoirs and pauses automatic heat at each boiling point. One Billion Pixels has a 40,000 by 25,000 image split into 1,000 sections. Each section stores a starting offset and a count. Advancing by 7,919 modulo 1,000,000 visits every position once. The game computes the visible colors at the current zoom and stores no bitmap.

The Longest Walk tracks elapsed time only on the current leg. At a landmark the game waits for the player to choose a keepsake. Paint the Moon stores 800 surface patches and keeps the current colors when resuming. The 100-Year Game starts its calendar only on the first placement or explicit start. Milestones use UTC and February 29 birthdays use February 28 in non-leap years. Export Arcade Pass backups to keep the local timeline when replacing a device.

Recursive Rooms stores a move history for the active house. Its seeded layouts and move ordering are part of the save format. Pocket Universe uses the same fixed simulation step for aiming and actual flight. Reloading keeps the last completed capture and the current aim.

Time Sculptor saves completed studies, the three free drawing paths and their independent clock settings. Do Not Look Away stores turns and reconstructs the board on reload. Blur and visibility changes share a single blink until focus returns. Both games support keyboard and pointer input.

You Are the NPC replays the current week from a season, a schedule number and up to 21 decisions. Season victories survive undo and new weeks. Keep the schedule and action ordering stable for saved runs.

Something Lives in Your Desktop can also launch from the pixel visitor or its virtual folder in m190 OS. Puzzle progress transfers through Arcade Pass. Optional app counts stay on this device under `m190.roommate.favorites.v1`, start disabled, and can be erased in the game. The visitor only sees m190 OS launch categories.

The Museum of You reads the local Arcade Pass and the Server Tycoon save. The pass dates new first plays and badge wins, stores the coordinates of the first grain collected in a new Byte Dunes run and keeps up to 24 distinct winning Pocket Gambit positions. Previously played games remain undated. Earlier grains without coordinates appear as replicas. Opening a saved checkmate in Pocket Gambit adds its board. The workshop keeps a separate draft and restored sculpture for each puzzle. One badge opens the trophy vault and three reveal Starlight.

Window Walker can open one room per click in separate browser windows. After window placement settles, each title bar drag uses the same collision checks and undo history as the board. Browsers that block pop-ups can play every desk on the main board. Gathering rooms leaves any window that has navigated away untouched.

New games specify a pack filename without the extension in the last catalogue field. The play page loads that file on demand. Register a function under the matching game ID and export the rules for tests. Add an initial state and validation in `models.js` for games with persistent progress, plus artwork in `art.js`. Append catalogue entries to preserve the original numbering.

Playing three titles unlocks Echo Chamber. Completing three badges unlocks Pulse Stop. Each daily task uses UTC and awards 75 XP once. Badge progress and records survive individual game restarts. Playtime counts visible game pages, including time spent reading instructions. Multiple windows can accumulate time independently.

The pass is stored under `m190.arcade.v1`. Stateful games listed in `models.js` save under `m190.arcade.ID.v1`. Short rounds restart on reload and retain personal records. Golf saves the hole and stroke count, resuming at the tee. Idle simulations process up to 24 hours away. Download Simulator uses a fictional connection and never transfers a real payload. The escape puzzle uses a simulated page.

`backups.js` validates only the listed arcade keys, including the three original formats. Imports replace those keys, so close other games first. The backup limit is 5 MB. Backups cover personal progress only. No accounts are required.

## Shared worlds

Serve `coast.php` with PHP 8+ and give PHP write access to `arcade/data/`. Preserve that directory across deployments. Its deny rule and PHP exit headers keep the snapshots private. A seven-day anonymous cookie identifies a browser for contribution limits. Only a per-game digest and expiry are kept for active timers. Use Refresh world to see changes from other visitors. Solo play works without the shared service.

One Shared Island resets the edit allowance at midnight UTC. The Last Tree accepts a resource every 15 seconds. Messages in Bottles accepts a preset note and seal every two minutes and keeps the latest 64. No freeform messages are shared.

Internet Aquarium keeps the latest fish from up to 24 browsers and polls every 20 seconds while visible. The four-minute lighting cycle can be overridden to visit three caves. Discovered donors stay local. A feeding uses the same two-minute rest as releasing a fish. Fill all three feeders in ten minutes to attract a Sun Lantern for five minutes. Older saves have no cave discoveries. The Infinite Tower keeps the original six hex digits per public floor plus two separate digits for lighting, furniture, decoration and a resident. Existing floors default to Sunrise, Bench, Plant and Keeper. The lift returns up to 24 floors at a time. The private skyline keeps the four most recent builds, including their 3D interiors. Each game allows one public contribution per two minutes. The homepage requests only the height without sending cookies. Imported data and personal restarts never modify a shared world.

## Local preview

From the repository root:

```powershell
php -S 127.0.0.1:8765 -t .
```

Open `http://127.0.0.1:8765/arcade/`. Serve over HTTP(S) so the chess worker can load. Deploy the `arcade/` directory alongside the updated root `index.html` using the site's existing deployment process.

## Validation

```powershell
node --test "tests/*-test.cjs"
```

The tests cover chess, clicker progression, dune conservation, the pass, simulation rules, Minesweeper, timed rounds, gravity puzzle solutions, water routing, salvage contracts, material reactions and backup validation and rollback.

Browser smoke checks: make a chess move and wait for the reply, reload to restore, take back, flip, and test keyboard navigation. For the clicker, reload to earn, buy an upgrade, verify the increased reward survives refresh, and check mobile layout. Auto refresh pauses in hidden tabs and during the reset dialog; a fresh visit starts with auto refresh paused.

Saves use `m190.pocket-gambit.v1` and `m190.cache-money.v1` in localStorage. They are local, user-editable game data and are not suitable for trusted scores or shared currency. Multiple chess tabs keep independent in-memory matches; use one tab per match. Clearing browser storage clears progress.
