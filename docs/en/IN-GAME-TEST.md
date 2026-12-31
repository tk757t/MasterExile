[Français](../TEST-EN-JEU.md)

# In-game test

A list of about 15 minutes per phase, in order. Tick what gives the expected result and write down the rest. **Nothing below has been tried in the game yet.**

What you need: Windows 10 or 11, and Path of Exile 2 in windowed or borderless windowed mode.

## Phase 1: the basics

### Install (3 min)
- [ ] Download the three files of the [latest release](https://github.com/tk757t/MasterExile/releases/latest). → The `.exe` installer, the portable `.zip` and `SHA256SUMS.txt`.
- [ ] In PowerShell: `Get-FileHash .\MasterExile_*.exe`. → The same string as in `SHA256SUMS.txt` (upper and lower case are equivalent).
- [ ] Run the installer. → Windows may show "Windows protected your PC", because the installer is **not signed**. If the checksum is right: "More info", then "Run anyway". Otherwise, stop there.
- [ ] Open MasterExile. → A three-step welcome screen that you can skip.

### Campaign tracking (3 min)
- [ ] At step 3 of the welcome, turn on zone tracking. → "Following zones." Otherwise, enter the location of `Client.txt`.
- [ ] Change area in the game. → The guide moves forward when the area is new.
- [ ] Lock (Ctrl+Shift+L), then press Ctrl+Shift+F in the game. → The next objective is ticked; the game keeps the keyboard.
- [ ] Return to the encampment with objectives left unticked. → The guide stays on its stage; a reminder shows the shortcut if the encampment is the next stage.

### Items (7 min)
- [ ] Hover over a ring, Ctrl+C, then Ctrl+Shift+D. → Its sheet appears, every line is explained, and the verdict is "I cannot judge" with what to do about it.
- [ ] **Compare the sheet with the game, line by line.** → No line is missing. Report any line marked "Not understood".
- [ ] "Save this example". → The file location is shown. **These files are very useful: keep one per item type.**
- [ ] "Worn: ring 1", then copy and read another ring. → A verdict, two or three reasons, and the word "Estimate".
- [ ] Do the same with a weapon and a piece of armour. → The damage per second is close to the game's.
- [ ] Copy a unique item. → "I cannot judge".
- [ ] Copy any sentence, then Ctrl+Shift+D. → "This is not an item from the game", without showing the sentence.
- [ ] Ctrl+Shift+D a second time on the same item. → Back to the guide.

### Settings (2 min)
- [ ] Change a shortcut. → It works at once, and after a restart.
- [ ] Choose a shortcut already taken by another program. → A message says so.
- [ ] Settings → "Language": switch to French, then right-click the icon near the clock. → The screens and the menu change language.
- [ ] Set the game to French (optional) and copy an item. → It is understood too.

## Phase 2: what players need

### Staying out of the way (4 min)
- [ ] In the game, switch to another window (Alt+Tab). → The overlay disappears within a second.
- [ ] Return to the game. → The overlay comes back and **the game keeps the keyboard**: your character responds at once.
- [ ] Hide with Ctrl+Shift+G, leave the game, come back. → The overlay stays hidden.
- [ ] In the game, lock and unlock with Ctrl+Shift+L. → The game keeps the keyboard every time.
- [ ] With two screens: move the overlay, restart MasterExile. → It returns to the same place. Settings → "Screen" moves it.
- [ ] Unplug the screen it is on, then Ctrl+Shift+G twice. → It is on the main screen.

### Resistances (3 min)
- [ ] "Character" → "Review my resistances", copy the four values. → The lowest one is named first, with where to look.
- [ ] **Write down your resistances just before and just after reaching Act 2.** → Fire, cold and lightning drop by 10, chaos does not. Tell us if you see something else.

### Bonuses and death (2 min)
- [ ] Move on in the guide with a permanent bonus left unticked. → One reminder, only once, with the area.
- [ ] At your next death, follow "Cards" → "Understanding your death". → The icon is next to the resurrect buttons. **Write down its name.**

### Gems and next step (5 min)
- [ ] Copy a support gem (Ctrl+C), then Ctrl+Shift+D. → Its drawbacks are at the top. Save the example: the gem format has never been checked.
- [ ] Copy a normal, a magic and a rare item. → "Next" suggests a single thing, with the reason and the risk.
- [ ] Copy an orb. → Its effect matches the game's text.

## Phase 3: build, filter, portable version

### Build (4 min)
- [ ] "Character" → "Read a .build file", open a build from `Documents\My Games\Path of Exile 2\BuildPlanner`. → Its name, tips and skills appear. The file is not changed. If no window opens when you click, tell us: MasterExile cannot tell that failure from a cancel.
- [ ] Check that the tips are in the right slot, especially for weapons and the off hand.
- [ ] "Create this profile and use it", then read an item. → The verdict names this profile, and the build's tip appears under the verdict.
- [ ] Open any file renamed to `.build`. → A clear message, nothing else.

### Filter (5 min)
- [ ] "Character" → "Loot filter", choose a weapon, save it in `Documents\My Games\Path of Exile 2`. → The Windows dialog asks where.
- [ ] In the game: Escape, Options, Game tab, choose the filter. → **No error.** If there is one, write down the line it names.
- [ ] Pick up loot in an area. → Orbs and rare items stand out. **No item is hidden.**
- [ ] Try again with the game in French, if you can. → Same result; otherwise, tell us.

### Comfort (4 min)
- [ ] Settings → "Timer per act". → It appears in the guide, starts and pauses.
- [ ] "Export all my settings", change two settings, then "Import". → Everything returns to how it was; zone tracking is off.
- [ ] Extract the portable version and run `MasterExile.exe`. → It opens without installing, with the same settings.

### Uninstall (2 min)
- [ ] Windows Settings, Apps, MasterExile, Uninstall. → The program and its shortcuts are gone.

## Phase 4: the whole campaign and the cards

The guide has 117 stages written without playing. The most useful thing you can report is **the exact place where it goes wrong**.

### Check these first (5 min)
- [ ] Act 2, at the caravan: go to the **closed** Halani Gates, then come back. → The guide stays on the caravan stage. If it jumps, tell us.
- [ ] Enter a new act. → The guide moves to its first stage and offers the resistance review at the end of the previous one.
- [ ] A stage says "To confirm in game". → Tell us whether it is right.

### Any order and detours (6 min)
- [ ] Act 4: do two islands in a different order from the guide. → It shows the island you are on, and nothing is called "missed" in between.
- [ ] Pass through Kingsmarch between two islands. → The guide does not leave the islands while required ones remain.
- [ ] Enter an optional area, then come back. → It shows the optional area, then returns to the remaining objectives.
- [ ] The guide does not follow an area. → Write down its name: its ID needs correcting.

### Cards (4 min)
- [ ] "Cards", search for "fire res", "orbs", "dps". → Useful results.
- [ ] Read three cards about things you know. → They are right and can be understood without knowing the game.
