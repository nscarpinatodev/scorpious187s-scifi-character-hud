# Scorpious187's HUD UI for 5e and PF2e/SF2e

Turns the Foundry VTT interface into the device your character is wearing — a **Mass Effect
omni-tool**, a **synthwave wrist computer**, a **Command & Conquer EVA console**, or a **TRON
identity disc** — or, for fantasy games, an **Adventurer's Journal** opened across the table or a
**Runic Vambrace** whose runes weave the sheet in spell-light, or, for action games, a **High-rise**
whose floors are the sheet's tabs, on Foundry v14.

The foot of the screen becomes the device, Foundry's macro bar rides on it, and the device's
switch raises a projected character sheet over the canvas.

**Nothing about how the game system works changes.** Every roll, rest, condition and item
use goes through the system's own code. The HUD shows the numbers and passes on what you
pressed; it never rolls anything itself.

---

## Installation

In Foundry: **Add-on Modules → Install Module**, and paste this manifest URL:

```
https://github.com/nscarpinatodev/scorpious187s-scifi-character-hud/releases/latest/download/module.json
```

### Requirements

- Foundry VTT **v14**
- **[Scorpious187's Module Library](https://github.com/nscarpinatodev/scorpious187s-lib)**
- One of: **PF2e** 7.0+, **SF2e** 1.0+, **D&D 5e** 5.0+, **D&D 3.5e** (the "Dungeons & Dragons
  3.5 SRD" system, D35E) 3.0+, **Outgunned** 14.0+, or **Fallout 2d20** 11.0+ (see below)

**In a D&D 3.5e world** the projection has the system's own sheet in eight tabs: Character,
Attacks, Skills, Spells, Feats, Inventory, Effects and Biography. Prepared casters prepare copies
of a spell from the Spells tab, and spontaneous casters spend their slots there. Every roll goes
through the system's own, with its dialogs, as from its sheet.

**In an Outgunned world** the projection has the Hero Sheet in six tabs: Skills, Feats, You Look,
Gear, Rides and Hero, with Grit, Adrenaline, Spotlight and the Death Roulette as the vitals and
the five Attributes, the Cash and the Heat beside them. Every roll is the system's own, with its
dialog. The world starts on the High-rise; any other device can be chosen.

**In a Fallout 2d20 world** the HUD has no projection of its own. The interface, chat, carousel
and scene bar work as in any system, and with
**[Scorpious187's Pip-Boy](https://github.com/nscarpinatodev/scorpious187s-pip-boy)** active, the
device's switch brings up the Pip-Boy instead: a player's own character's, and the GM's for the
token selected on the canvas. Closing the Pip-Boy turns the device off. Everyone wears the
**Pip-Boy Lonestar Edition** there, the Pip-Boy's own forearm unit, in place of a device of their
choosing; it is offered in no other system. The system's AP tracker rides on it, Overseer AP to
the left of the macro bar and Party AP to the right.

The devices' fonts (Michroma, Orbitron, Rajdhani, Share Tech Mono, Chakra Petch, VT323,
Oxanium, Audiowide; IM Fell English, EB Garamond and Caveat for the Journal; Cinzel and Alegreya
for the Vambrace) ship with the module under the SIL Open Font License, so the HUD looks the same
at a table with no internet connection.

## Using it

Enable the module and the device appears at the foot of the screen. Raise the projection
with the device's switch:

- **Omni-tool** — click the glowing emitter band on the forearm.
- **TRON** — click the identity disc on the deck.
- **Wrist computer and EVA** — the power key at the left end of the macro bar.

A player's projection shows their assigned character (set it in the player list), or, if they own
exactly one character and have none assigned, that one. It never shows anyone else.

The GM's projection follows the canvas: select a character's or an NPC's token and it shows that
sheet, and stays on it until another is selected. An NPC is drawn as its own sheet has it — in
PF2e and SF2e its traits, its own tabs and its notes; in D&D 5e its creature type, challenge rating
and legendary actions and resistance.

## What you get

- **Ten devices, and seventeen looks.** Omni-tool, wrist computer, EVA (GDI), EVA (Nod) and TRON,
  for fantasy games the Adventurer's Journal, the Runic Vambrace, the Raised Shield and the War
  Banner, and for action games the High-rise. Over them, ten fantasy looks, sorted with the
  fantasy devices under Magician, Adventurer and Warrior,
  and seven for science fiction (the Holoprojector, Armored gauntlet, Comm unit, Datapad, Crystal
  core, Retro terminal and Cyberdeck). Every device and look works with every system. The GM sets
  the world default; each player can pick their own in the module settings.
- **The Adventurer's Journal.** The sheet is a leather journal kept in a satchel at the foot of
  the screen: the straps pull free, the flap turns back, a traveler's odds and ends come up out
  of the bag, and the book slides out, swings open on its spine and its writing fades in as you
  watch. There is a spread to each tab. The tab is written on the left page. On the first
  spread everything else is kept as notes on the right; on every other the right page is for
  reading, with whatever you point at written out in full under a running head of hit points,
  armor and saves. Going to another tab turns the pages between them, and the index tabs cut
  into the pages turn with them: those already turned on the left edge, the rest on the right.
  The interface around the book is in ink on paper, dark enough to read wherever it falls:
  the controls Foundry fades until they are pointed at stop fading while the page still reads.
- **The High-rise.** A tower at night in brass and smoked glass. Its floors are the tabs: press
  one and it lights, and the elevator rides the shaft to it. The sheet is the floor you are on,
  the building's desk down the right, and the macro bar the elevator's panel of round buttons.
- **The Runic Vambrace.** An engraved bracer whose runes kindle one after another; a sigil turns
  open behind the board and the panels are drawn out of the light in dark glass edged in blue.
- **The Raised Shield and the War Banner.** Two sheets for a warrior, neither of them projected.
  The Raised Shield is the back of a shield held up in front of you: planks and an iron rim, the
  tabs as studded tags along the arm strap, the sheet a hide nailed to the boards. The War Banner
  hangs from a spar: red cloth, everything on it in black ink, the tabs a row of blocks under the
  name.
- **Ten fantasy looks.** For the Magician, over the Vambrace: the Reliquary (white gold and
  stained glass, for a cleric or a paladin), the Runeforge (stone and brass, runes like coals),
  Witchfire (bone and a green witch-fire), the Scrying Orb (a crystal ball, violet glass), the
  Astrolabe (brass rings and a night sky) and the Fortune Cards (black ink on violet card); and
  the Lantern (a brass lantern that throws the sheet in its own warm light). For the Adventurer,
  over the Journal: the Grove (green leather, with leaves pressed in its pages), the Chart Case
  (blue canvas and sea-chart paper) and the Smuggler's Log (black oilskin, black ink on sea-green
  pages). The Warrior's two, the Raised Shield and the War Banner, are devices of their own.
  Each has its own art, colors and bolts, and otherwise works as the device it dresses.
- **Seven sci-fi looks.** The Holoprojector (a disc emitter and a flickering blue hologram), the
  Armored gauntlet (hammered steel and a red display) and the Comm unit (a teal and orange wrist
  slab) over the omni-tool; the Datapad (amber on a worn handheld) over the wrist computer; the
  Crystal core (white ceramic and frosted glass, lettered in deep cyan) over the Vambrace; the Retro terminal (an old
  green terminal in a chunky steel monitor, typing itself out) over the wrist computer's layout; and the Cyberdeck (neon magenta
  and cyan, glitching open) over TRON.
- **The macro bar on the device.** It is Foundry's own `#hotbar`, moved and resized — drag,
  drop, paging and keybinds all work as they always do.
- **The projection.** Identity, vitals, defenses, effects and a tabbed main panel, laid out
  to each device's design:
  - **Hit points** are typed: an amount with Heal and Damage, the value itself editable, and
    right-click for maximum and temporary hit points. Damage goes through the system's own
    damage application where it has one.
  - **Rolls** — skills, saves, perception, initiative, strikes and damage — are the
    system's own.
  - **Weapons** (PF2e and SF2e) keep the sheet's controls on the Actions tab: drawing, stowing and
    changing grip, reloading, unloading and choosing ammunition, and other usages such as
    auto-fire. A held shield shows its hit points, with Raise a Shield.
  - **Abilities** (PF2e and SF2e): the Actions tab lists feats that cost an action as well as
    action items, and Use counts down limited uses as the sheet does.
  - **Dying** (PF2e and SF2e) offers the recovery check, consumables have a Use button, and focus
    points are set from the Spells tab.
  - **Roll options** (PF2e and SF2e) — the toggles feats and effects add, such as a rage or a
    stance's benefit — are buttons at the head of the Actions tab (the Spells tab for
    spellcasting's), with their choices beside them.
  - **Stamina and Resolve** (with PF2e's Stamina variant) and special resources such as mythic
    points are typed beside hit points.
  - **Initiative** (PF2e and SF2e) is rolled with the statistic chosen on the Character tab —
    Perception or a skill, such as Stealth — and the Initiative box shows its modifier. The
    Character tab also has every speed, the senses and the reach.
  - **Magazines** (SF2e, and PF2e's loaded ammunition): the rounds left are typed in place.
  - **Conditions** are added from the effects panel's picker — the system's own list — and
    removed from their chips. PF2e's valued conditions, and effects with a counter, are raised and
    lowered on the chip.
  - **Spells** are cast from the Spells tab through the system, which spends the slot, focus
    point or use. PF2e's prepared, spontaneous, focus and innate entries all show as the
    system's own sheet lays them out.
  - **Restoring spells** (PF2e and SF2e): Restore on a prepared spell once it is cast, on a rank
    of spontaneous slots, or on an innate spell's uses. They are the sheet's own controls. Spell
    Preparation on a prepared entry opens the system's window for it.
  - **Skill training** (PF2e and SF2e) changes from the letter beside each skill.
  - **Carrying and equipping** (PF2e and SF2e) use the same choices as the sheet's carry menu,
    on each item in the Inventory tab: held in one or two hands, Worn (Armor) to put armor on,
    worn, implanted, stowed or dropped, with the gem for investing what can be invested.
  - **Money** (PF2e and SF2e) has + and − beside the Currency line, which open the system's own
    dialog.
  - **Giving and trading** (PF2e and SF2e): each item's Give list hands it to another character
    or the party's stash, by the same route as dragging it onto their sheet. A GM moves it
    directly; a player sends the system's trade request, which the other player has to be online
    to answer.
  - **Quick search** (PF2e and SF2e) on the Inventory tab finds equipment as you type, using the
    Compendium Browser's own index. Add puts a result straight into the inventory, free, as the
    browser's Take button does; Buy pays its price first, as its Buy button does. Browse opens
    the browser itself on its equipment tab.
  - **The book button** opens the system's own sheet, for anything that changes at level-up.
- **The canvas when you need it.** While you place a spell's area or a weapon's burst on the
  map, the device and the projection clear out of the way, and come back on the same tab when
  you confirm or dismiss it. It works however the placement started: the projection, the
  system's own sheet or a chat card.
- **The latest roll** (PF2e and SF2e), in a strip over the main panel: what you rolled, the total,
  the outcome if the world shows it, and Damage and Critical for an attack. It stays out of the
  way until you roll, and never shows a roll you could not see in chat.
- **A readout panel** describing whatever you point at or click. It keeps showing the last thing
  you chose, even when you change page, so you can move onto it and scroll a long description.
- **A Mass Effect dossier**, when the
  [Mass Effect conversion](https://github.com/nscarpinatodev/mass-effect-sf2e-conversion) is
  active: shields and the Paragon/Renegade tracks. It reads that module's data, and its two
  shield buttons change the shields the way the module does.
- **The whole interface in the device's colors** — sidebar (directories, Compendium, Settings and
  tabs popped out of it), chat, scene bar, controls and player list. Sheets and dialogs keep their own look. The scene controls also take sci-fi
  icons; each control still does exactly what it did.
- **D&D 5e sheet tabs as a labeled row**, if you switch it on. The system's character, NPC and
  vehicle sheets hang their tabs down the side as icons; with the setting on they lie in a row
  across the sheet, under its header, each with its name, as Carolingian UI's horizontal sheet
  tabs do. They are still the system's tabs in the system's colors, and the rest of the sheet
  is untouched, apart from the character's ability scores, which sit just under the row. A row
  too long for a narrow sheet scrolls with the wheel or the arrow at its end. If Carolingian
  UI's own option is on, the HUD leaves the tabs to it.
- **Headings that fit.** The sidebar's headings scale to fit its width in whatever face is
  showing, and take the device's main color or one you choose.
- **Your own fonts.** Each player can set a heading, text and number font of their own:
  one installed on their computer (Myriad Pro, say), one the GM has added under
  *Additional Fonts* in Foundry's Core settings, or any Google Fonts family, fetched when
  it is not installed. The omni-tool's own headings are Michroma, wide squared capitals
  in the manner of Mass Effect's.
- **The same HUD in D&D 5e**, through 5e's own calls: attacks and features to use, spell slots to
  spend and restore, preparing spells, equipping and attuning, typed coins, quick search with Add
  and Buy, an editable Biography and the latest-roll strip. Giving an item to a character you do not
  own goes through the GM's client, so a GM has to be online. An item is named in the color of
  its rarity as D&D Beyond colors them (green, blue, purple, orange and tan, from uncommon to
  artifact), and a character's spells that are not prepared are grayed. Both are done on the
  D&D 5e sheets as well as in the projection, and each has a setting to switch it off.
- **A scene bar** in place of Foundry's scene list: the scenes in navigation across the top left,
  a drawer of every scene by folder with a search, and a preview of each one with Preload,
  Activate, Pull all and the rest. It keeps clear of Calendaria's HUD at the top center. With
  Scorpious187's Compendium Scene Viewer active, the GM's preview also has **Full preview**, which
  opens the whole scene in a window without going to it.
- **A carousel combat tracker**, if you turn it on: the turn order as a row of portraits across
  the top of the screen, in your device's style, with the current turn on the left or centered, as
  you choose. Hover to light a token, click to pan to it, double-click for its sheet, right-click
  for the same menu as the sidebar tracker, and the wheel scrolls a long row. Everyone can target
  from a card, and the GM can also mark a combatant hidden or defeated, and has the sidebar
  tracker's encounter menu on the round bar. It shows only what the sidebar tracker would show you.
- **Power sequences.** The omni-tool's panels rise out of the band, the wrist computer's
  case swings up from its base, the EVA's picture opens out of a scan line, and TRON's panels
  rez in behind a ribbon of light.

### Tabs

| PF2e / SF2e | D&D 5e |
|---|---|
| Character, Actions, Inventory, Spells, Feats, Skills, Effects, Biography | Details, Inventory, Features, Spells, Effects, Biography |

## Small screens

**Alt+H** (rebindable in *Configure Controls*) hides the device and the projection without
switching anything off, and brings them back on the same tab and scroll position. The macro
bar stays, with an eye key on it that also brings the HUD back. Raising the projection
un-hides it too, so a hidden HUD is never a lost one.

## Settings

A setting marked *user* is your own, kept with your user in the world: each world has its own, and it
follows you to another browser or computer. These used to be kept in the browser, where every
world played at one Foundry address shared them; what the browser kept is carried into each world the
first time you load it.

| Setting | Scope | What it does |
|---|---|---|
| Default device | world | The device players get before they choose one: a category (science fiction or fantasy), then a device or look from it. |
| My device | user | The device you wear, chosen the same way, or the world's default. |
| Power sequences | user | Play the rise/fold/scan animations. |
| Macro key size | user | Size of the macro bar keys. The omni-tool's arm and TRON's deck follow it, and their projections follow them. |
| Wrist computer and EVA projection size | user | How much of the free space those projections take (55% by default). The omni-tool's and TRON's are not affected. |
| Journal size | user | How large the Journal's book opens, as a share of the room it could take (100% by default). The Grove, the Chart Case and the Smuggler's Log follow it too. |
| Turn the Journal's pages | user | With the Adventurer's Journal, the Grove, the Chart Case or the Smuggler's Log, going from one tab to another turns the pages between them. Turned off, the new pages are simply there. On by default; never played for someone whose system asks for less motion. |
| D&D 5e sheet tabs as a labeled row | user | In a D&D 5e world: the tabs of the character, NPC and vehicle sheets in a row across the sheet with their names, instead of icons down its side. Off by default. |
| D&D 5e: items named in the color of their rarity | user | In a D&D 5e world: an item's name in its rarity's color, as D&D Beyond colors them, on the projection and on the D&D 5e sheets. On by default. |
| D&D 5e: gray out unprepared spells | user | In a D&D 5e world: a character's spells that have to be prepared and are not, grayed on the projection and on the character sheet. On by default. |
| Etched grid | user | The etching on the projection: hexes on the omni-tool, a square grid on TRON. |
| Sci-fi control icons | user | Sci-fi icons on the scene controls (astronaut, radar, datapad…). Off keeps Foundry's own. |
| The Journal's interface in the dark | user | With the Adventurer's Journal, the Grove, the Chart Case or the Smuggler's Log, the sidebar, chat, player list, controls, scene bar and turn order in dark leather with pale ink instead of paper. The journal itself stays paper. Off by default. |
| Chat cards in the device's colors | user | Draws chat messages and rolls on the device's panels. Off keeps Foundry's parchment, if a system's or module's cards are hard to read this way. |
| Heading font, Text font, Number font | user | Your own font in place of the device's. Type its name; the settings window suggests the fonts it finds. Empty keeps the device's. |
| Clicking a scene in the Scenes tab | user | Views the scene (Shift+click opens its configuration), or Foundry's way round. A GM with Scorpious187's Compendium Scene Viewer active can also have it open the scene's preview (Shift+click then goes to the scene). |
| Carousel combat tracker | user | Also shows the turn order as portraits across the top of the screen. Off by default. |
| Carousel layout | user | The current turn on the left, or centered with who just went on its left. |
| Carousel size | user | How large the carousel is, from 50% to 200%. |
| Heading color | user | The color of the interface's headings. Empty keeps the main color of the device you are wearing. |
| Fetch fonts from Google Fonts | user | Fetch a font named above from Google Fonts when it is not installed or in Foundry. Off keeps the table offline. |

## For macro writers

```js
const hud = game.modules.get('scorpious187s-scifi-character-hud').api;
hud.toggle();          // raise or lower the projection
hud.setPower(true);    // raise it
hud.hide();            // hide the HUD; hud.hide(false) brings it back
hud.debug();           // log what is mounted and where
```

## License

MIT. The fonts in `fonts/` are under the SIL Open Font License; each one's license is
beside it.
