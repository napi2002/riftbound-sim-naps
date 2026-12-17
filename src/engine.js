/* Rift Table engine: card parser, rules, AI. No DOM access except reading the embedded card JSON. */
'use strict';
var RT = (function () {
  var WIN = 8;
  var DOMAIN_COLORS = { Fury: '#d8413a', Calm: '#3a9d57', Mind: '#3b78d6', Body: '#e88a2a', Chaos: '#8a4bc8', Order: '#cfa22a', Colorless: '#8a8f98' };
  var norm = function (s) { return String(s).toLowerCase().replace(/[^a-z0-9]/g, ''); };

  /* ---------------- decks ---------------- */
  // Decklist names missing from Riftcodex, mapped to the closest real card. Currently none are needed.
  var FIXES = {};
  function L(s) { return s.split(';').map(function (x) { x = x.trim(); var i = x.indexOf(' '); return [+x.slice(0, i), x.slice(i + 1)]; }); }
  // Tournament lists (riftbound.gg, Radiance, Oct-Nov 2026), made legal for the Nov 23 2026 bans ('post-ban':
  // banned cards swapped for the most-played legal cards of that legend; see quant/results/decklists_2026-11.md).
  var DECKS = [
    { id: "kennen", name: "Kennen", label: "Las Vegas RC 5th of 373 · ThunderTrees", legend: "Kennen - Heart of the Tempest", champion: "Kennen, Storm of Shuriken", runes: { Chaos: 9, Order: 3 },
      bfs: ["Trifarian War Camp", "Zaun Warrens", "Minefield"],
      list: L("1 Kennen, Storm of Shuriken; 3 Traveling Merchant; 2 Bedeviling Stranger; 3 Trifarian Captain; 2 Fizz - Trickster; 1 Ezreal, Prodigy; 3 Tornado Warrior; 2 Vex - Apathetic; 3 Tail-Cloaked Matriarch; 1 Kharox; 2 Gust; 3 Lightning Rush; 1 Rebuke; 1 Ride The Wind; 1 Flash; 1 Switcheroo; 2 Star-Crossed; 3 Seal of Discord; 1 An Offer You Can't Refuse; 2 Boots of Swiftness; 2 Edge of Night") },
    { id: "yasuowind", name: "Yasuo (Windrider)", label: "Lille Regional Qualifier 18th of 1,949 (Apr 2026) · banned cards replaced from its sideboard", legend: "Yasuo - Unforgiven", champion: "Yasuo - Windrider", runes: { Calm: 6, Chaos: 6 },
      bfs: ["Seat of Power", "Sunken Temple", "Targon's Peak"],
      list: L("1 Yasuo - Windrider; 3 Defy; 3 Discipline; 3 En Garde; 2 Hard Bargain; 2 Heart of Dark Ice; 3 Irelia - Fervent; 3 Lonely Poro; 2 Mask of Foresight; 3 Ride the Wind; 3 Charm; 2 Switcheroo; 1 Teemo - Scout; 3 Tideturner; 2 Traveling Merchant; 2 Adaptatron; 2 Rebuke") },
    { id: "yasuomove", name: "Yasuo (Windrider, movement)", label: "Player-submitted list (Dec 2026)", legend: "Yasuo - Unforgiven", champion: "Yasuo - Windrider", runes: { Chaos: 8, Calm: 4 },
      bfs: ["Seat of Power", "Sunken Temple", "Targon's Peak"],
      list: L("3 Yasuo - Windrider; 3 Akali - Silent; 3 Blade of the Exile; 3 Fae Porter; 3 Pakaa Protector; 3 Ride the Wind; 3 Scuttle Crab; 3 Shadow Order Disciple; 3 The Syren; 3 Tideturner; 3 Traveling Merchant; 3 Vex - Apathetic; 2 Kayn - Unleashed; 2 Last Breath") },
    { id: "jhin", name: "Jhin", label: "Manila Showdown 25th of 513 · post-ban", legend: "Jhin, Virtuoso", champion: "Jhin, Meticulous Killer", runes: { Fury: 5, Mind: 7}, 
      bfs: ["Forbidding Waste", "Frozen Fortress", "Sigil of the Storm"],
      list: L("1 Jhin, Meticulous Killer; 3 Consult the Past; 3 Curtain Call; 3 Deadly Flourish; 1 Falling Comet; 1 Falling Star; 1 Ferrous Forerunner; 3 Forecaster; 1 Kai'Sa, Survivor; 3 Noxus Hopeful; 1 Orb of Regret; 3 Plundering Poro; 1 Progress Day; 2 Rocket Barrage; 2 Singularity; 3 Sprite Burst; 3 Stupefy; 2 Thousand-Tailed Watcher; 2 Time Warp; 1 Unchecked Power") },
    { id: "zed", name: "Zed", label: "Manila Showdown 27th of 513 · post-ban", legend: "Zed, Master of Shadows", champion: "Zed, Without a Sound", runes: { Chaos: 8, Fury: 4}, 
      bfs: ["Bandle Scouts' Academy", "Minefield", "Zaun Warrens"],
      list: L("1 Zed, Without a Sound; 1 Abandon; 2 Bedeviling Stranger; 2 Boots of Swiftness; 2 Death Mark; 3 Edge of Night; 2 Gust; 3 Katarina, Reckless; 2 Mischievous Marai; 3 Noxus Hopeful; 2 Perfect Execution; 3 Pyke, Returned; 3 Rek'Sai, Breacher; 2 Star-Crossed; 2 Switcheroo; 3 Traveling Merchant; 2 Up from the Deep; 2 Vex, Apathetic") },
    { id: "mel", name: "Mel", label: "Manila Showdown 52nd of 513 · post-ban", legend: "Mel, Soul's Reflection", champion: "Mel, Defiant Soul", runes: { Chaos: 5, Mind: 7}, 
      bfs: ["Forbidding Waste", "Ravenbloom Conservatory", "Threshold of the Gray"],
      list: L("1 Mel, Defiant Soul; 3 Applied Researchers; 1 Bellows Breath; 1 Consult the Past; 3 Dredge Up; 1 Gust; 1 Lecturing Yordle; 3 Ravenbloom Student; 3 Rebuttal; 3 Shock Blast; 2 Singularity; 1 Smoke Screen; 1 Star-Crossed; 3 Stupefy; 1 Switcheroo; 2 Thousand-Tailed Watcher; 2 Time Warp; 3 Traveling Merchant; 3 Up from the Deep; 2 Vex, Apathetic") },
    { id: "vi", name: "Vi", label: "Manila Showdown 53rd of 513 · post-ban", legend: "Vi, Piltover Enforcer", champion: "Vi, Peacekeeper", runes: { Fury: 7, Order: 5}, 
      bfs: ["Forge of the Fluft", "Seat of Power", "Vilemaw's Lair"],
      list: L("1 Vi, Peacekeeper; 1 Bilgewater Tracker; 2 Cleave; 1 Deathgrip; 2 Falling Star; 2 Gem Jammer; 3 Hextech Gauntlets; 2 Hidden Blade; 3 Honest Broker; 2 Jhin, Murderous Artist; 2 Kai'Sa, Survivor; 2 Kennen, Keeper of Balance; 1 Ki Barrier; 2 Long Sword; 1 Lost to the Sands; 2 Noxus Hopeful; 2 Pyke, Dockside Butcher; 1 Rengar, Pouncing; 2 Rengar, Unseen; 2 Seal of Rage; 1 Shen, Kinkou; 3 Trifarian Captain") },
    { id: "pyke", name: "Pyke", label: "Manila Showdown 56th of 513 · post-ban", legend: "Pyke, Bloodharbor Ripper", champion: "Pyke, Dockside Butcher", runes: { Chaos: 5, Fury: 7}, 
      bfs: ["Frozen Fortress", "Ripper's Bay", "Void Gate"],
      list: L("1 Pyke, Dockside Butcher; 2 Amateur Demolitionist; 3 Bewitching Spirit; 3 Bilgewater Tracker; 1 Downwell; 2 Ezreal, Prodigy; 3 Falling Star; 2 Fizz, Trickster; 2 Gust; 1 Lingering Animus; 2 Lost to the Sands; 1 Mindsplitter; 3 Pack of Wonders; 1 Perfect Execution; 3 Shimmering Swimmer; 2 Star-Crossed; 3 The List; 2 Treasure Trove; 2 Vex, Apathetic; 1 Void Seeker") },
    { id: "poppy", name: "Poppy", label: "Manila Showdown 63rd of 513 · post-ban", legend: "Poppy, Keeper of the Hammer", champion: "Poppy, Paragon", runes: { Body: 8, Order: 4}, 
      bfs: ["Fortified Position", "Packed Amphitheater", "Trifarian War Camp"],
      list: L("1 Poppy, Paragon; 1 Demacian Diplomat; 2 Elnuk Herd; 3 Enthralling Protector; 3 Fiora, Victorious; 1 First Mate; 1 Gemhand Hunter; 2 Hidden Blade; 2 Hunter's Machete; 1 Kayle, Justified; 2 Keeper's Verdict; 2 Kennen, Keeper of Balance; 1 Kinkou Initiate; 2 Master Yi, Tempered; 3 Punch First; 2 Rampage; 1 Rengar, Trophy Hunter; 1 Repulse; 1 Salvage; 1 Shen, Kinkou; 3 Shepherd's Heirloom; 3 Trifarian Captain; 1 Vi, Peacekeeper") },
    { id: "jarvan", name: "Jarvan IV", label: "Manila Showdown 75th of 513 · post-ban", legend: "Jarvan IV, Exemplar of Demacia", champion: "Jarvan IV, Martial Paragon", runes: { Body: 7, Order: 5}, 
      bfs: ["Hunters' Circle", "Monastery of Hirana", "Ornn's Forge"],
      list: L("1 Jarvan IV, Martial Paragon; 2 B.F. Sword; 3 Call to Glory; 1 Concert Poster; 3 Demacian Standard; 2 Kinkou Initiate; 3 Pillaged Armory; 2 Pit Rookie; 3 Punch First; 3 Qiyana, Victorious; 3 Rampage; 1 Rengar, Trophy Hunter; 1 Ruin Runner; 1 Sabotage; 1 Seal of Strength; 1 Shepherd's Heirloom; 3 Skystrike Squadron; 2 Trifarian Captain; 3 Unsung Hero; 1 Vi, Peacekeeper") },
    { id: "viktor", name: "Viktor", label: "Las Vegas RC Day 1 · TSS housesarebig", legend: "Viktor - Herald of the Arcane", champion: "Viktor - Leader", runes: { Mind: 5, Order: 7 },
      bfs: ["Vilemaw's Lair", "Rockfall Path", "Threshold of the Gray"],
      list: L("1 Viktor - Leader; 3 Mordekaiser - Dominating; 3 Rift Herald; 1 Thousand-Tailed Watcher; 3 The Empyrean; 1 Dune Devourer; 1 Chakram Dancer; 3 Escaped Grayback; 3 Plundering Poro; 3 Honest Broker; 1 Bellows Breath; 1 Sacrifice; 3 Temporal Breach; 2 Deathgrip; 2 Stupefy; 3 Hidden Blade; 3 Wages of Pain; 3 Shady Spectacles") },
    { id: "yasuo", name: "Yasuo", label: "Haven Online Challenger #3 16th (Aug 2026) · banned cards replaced", legend: "Yasuo - Unforgiven", champion: "Yasuo - Remorseful", runes: { Calm: 6, Chaos: 6 },
      bfs: ["Forbidding Waste", "Targon's Peak", "The Candlelit Sanctum"],
      list: L("1 Yasuo - Remorseful; 3 Steel Paws; 1 Scuttle Crab; 2 Tideturner; 2 Treasure Hunter; 3 Tornado Warrior; 3 Akali - Silent; 2 Vex - Apathetic; 2 Adaptatron; 1 Charm; 3 Defy; 2 Back Off; 1 Mystic Reversal; 1 Twilight Shroud; 3 Discipline; 1 Flash; 1 Not So Fast; 2 Ride the Wind; 1 Switcheroo; 1 Last Breath; 2 Star-Crossed; 1 Wind and Ghosts; 1 Boots of Swiftness") },
    { id: "lux", name: "Lux", label: "MFG Riftbound $2k 11th (Nov 2026)", legend: "Lux - Lady of Luminosity", champion: "Lux - Crownguard", runes: { Order: 6, Mind: 6 },
      bfs: ["Frozen Fortress", "Sigil of the Storm", "Vilemaw's Lair"],
      list: L("1 Lux - Crownguard; 2 The Empyrean; 3 Mordekaiser - Dominating; 3 Bellows Breath; 3 Stupefy; 3 Cull the Weak; 2 Temporal Breach; 3 Wages of Pain; 3 Drag Under; 3 Falling Comet; 2 Imperial Decree; 3 Sprite Burst; 3 The Ruination; 3 Seal of Unity; 3 Vanguard Armory") },
    { id: "ahri", name: "Ahri", label: "Pittsburgh Showdown 11th (Jul 2026) · banned battlefield replaced", legend: "Ahri - Nine-Tailed Fox", champion: "Ahri - Inquisitive", runes: { Calm: 6, Mind: 6 },
      bfs: ["Dusk Rose Lab", "Forbidding Waste", "Abandoned Hall"],
      list: L("1 Ahri - Inquisitive; 3 Plundering Poro; 3 Ravenbloom Student; 3 Chakram Dancer; 3 Sprite Mother; 3 Charm; 3 Defy; 2 En Garde; 3 Stupefy; 3 Desert's Call; 3 Discipline; 3 Eclipse; 3 Sprite Burst; 3 Sprite Fountain; 1 Heart of Dark Ice") },
    { id: "teemo", name: "Teemo", label: "Sydney Regional 6th (May 2026) · banned cards replaced", legend: "Teemo - Swift Scout", champion: "Teemo - Strategist", runes: { Chaos: 5, Mind: 7 },
      bfs: ["Grove of the God-Willow", "Startipped Peak", "Bandle Scouts' Academy"],
      list: L("1 Teemo - Strategist; 1 Evelynn - Entrancing; 3 Teemo - Scout; 2 Teemo - Strategist; 3 Tideturner; 3 Windsinger; 2 Sneaky Deckhand; 2 Rebuke; 1 Thousand-Tailed Watcher; 1 Baron Nashor; 2 Existential Dread; 1 Abandon; 2 Bone Skewer; 2 Guerilla Warfare; 1 Ride the Wind; 3 Switcheroo; 3 Sprite Call; 3 Consult the Past; 1 Singularity; 3 Sprite Fountain") },
    { id: "jinx", name: "Jinx", label: "Lille Regional (Apr 2026, best Jinx) · banned cards replaced", legend: "Jinx - Loose Cannon", champion: "Jinx - Rebel", runes: { Chaos: 6, Fury: 6 },
      bfs: ["Grove of the God-Willow", "The Candlelit Sanctum", "Zaun Warrens"],
      list: L("1 Jinx - Rebel; 3 Tideturner; 3 Traveling Merchant; 3 Treasure Hunter; 3 Kai'Sa - Survivor; 3 Noxus Hopeful; 3 Darius - Trifarian; 3 Ferrous Forerunner; 2 Blood Rush; 3 Gust; 1 Switcheroo; 2 Hard Bargain; 2 Piercing Light; 2 Rebuke; 3 Ride the Wind; 1 Super Mega Death Rocket!; 2 Edge of Night") },
    { id: "lillia", name: "Lillia", label: "Las Vegas RC Day 2 · Fatpoe", legend: "Lillia - Bashful Bloom", champion: "Lillia - Fae Fawn", runes: { Calm: 7, Mind: 5 },
      bfs: ["Seat of Power", "Abandoned Hall", "Dusk Rose Lab"],
      list: L("1 Lillia - Fae Fawn; 3 Ravenbloom Student; 2 Scuttle Crab; 1 Janna - Savior; 3 Irelia - Fervent; 2 Charm; 3 Defy; 3 Stupefy; 3 Life from Stone; 3 Hunker Down; 3 Discipline; 2 Battle Preparations; 3 Smoke and Mirrors; 1 Back Off; 3 Consult the Past; 3 Frigid Jewel; 1 Sprite Fountain") },
    { id: "khazix", name: "Kha'Zix", label: "Budapest Showdown 37th of 545 · post-ban", legend: "Kha'Zix, Voidreaver", champion: "Kha'Zix, Mutating Horror", runes: { Body: 6, Chaos: 6 },
      bfs: ["Forbidding Waste", "Packed Amphitheater", "Sandswept Tomb"],
      list: L("1 Kha'Zix, Mutating Horror; 1 Evelynn, Entrancing; 3 Irresistible Faefolk; 3 Shadow Order Disciple; 2 Traveling Merchant; 2 Fizz, Trickster; 1 Pyke, Returned; 2 Reckless Innovator; 2 Vex, Apathetic; 2 Rengar, Trophy Hunter; 2 Zed, Without a Sound; 2 Gust; 3 Punch First; 1 Sabotage; 1 Ride the Wind; 1 Switcheroo; 3 Void Assault; 2 Rampage; 2 Star-Crossed; 2 Up from the Deep; 1 Onslaught; 1 The Good Stuff") },
    { id: "draven", name: "Draven", label: "Las Vegas RC Day 1 · bloody", legend: "Draven - Glorious Executioner", champion: "Draven, Showboat", runes: { Fury: 6, Chaos: 6 },
      bfs: ["Startipped Peak", "Bandle Scouts' Academy", "Hunters' Circle"],
      list: L("1 Draven, Showboat; 3 Tideturner; 3 Bedeviling Stranger; 3 Evelynn - Entrancing; 3 Reckless Innovator; 1 Pyke - Dockside Butcher; 3 Noxus Hopeful; 3 Jhin - Murderous Artist; 3 Vex - Apathetic; 2 Ferrous Forerunner; 1 Cleave; 1 Gust; 2 Falling Star; 3 Rebuke; 2 Switcheroo; 3 Spinning Axe; 2 Boots of Swiftness; 1 Edge of Night") },
    { id: "diana", name: "Diana", label: "Las Vegas RC Day 2 · DSG Sehnbon", legend: "Diana - Scorn of the Moon", champion: "Diana - Lunari", runes: { Mind: 6, Chaos: 6 },
      bfs: ["Zaun Warrens", "Ruined Monastery", "Frozen Fortress"],
      list: L("1 Diana - Lunari; 3 Ravenbloom Student; 1 Lecturing Yordle; 1 Fizz - Trickster; 3 Vex - Apathetic; 3 Vex - Cheerless; 2 Thousand-Tailed Watcher; 3 The Empyrean; 3 Stupefy; 2 Gust; 2 Bellows Breath; 2 Smoke Screen; 2 Flash; 2 Hard Bargain; 2 Temporal Breach; 2 Eclipse; 2 Star-Crossed; 3 Moonfall; 1 An Offer You Can't Refuse") },
    { id: "kennenpack", name: "Kennen (Pack)", label: "Manila Showdown 3rd · post-ban", legend: "Heart of the Tempest", champion: "Kennen - Storm of Shuriken", runes: { Chaos: 7, Order: 5 },
      bfs: ["Ruined Monastery", "Sigil of the Storm", "Zaun Warrens"],
      list: L("1 Kennen - Storm of Shuriken; 2 Soaring Scout; 3 Tideturner; 3 Trifarian Captain; 2 Fizz - Trickster; 2 Vanguard Captain; 3 Rift Herald; 2 Mordekaiser - Dominating; 2 Baron Nashor; 2 Gust; 3 Lightning Rush; 2 Sacrifice; 2 Deathgrip; 2 Ride the Wind; 1 Switcheroo; 1 Star-Crossed; 1 The Harrowing; 3 Pack of Wonders; 3 Treasure Trove") },
    { id: "lucian", name: "Lucian", label: "Lucca Showdown 3rd · KRISMAS", legend: "Lucian, Purifier", champion: "Lucian, Merciless", runes: { Body: 6, Fury: 6 },
      bfs: ["Forbidding Waste", "Forge of the Fluft", "Windswept Hillock"],
      list: L("1 Lucian, Merciless; 3 Irresistible Faefolk; 1 Legion Marauder; 3 Pit Rookie; 3 First Mate; 3 Kinkou Initiate; 2 Undying Legion; 3 Kai'Sa, Survivor; 3 Noxus Hopeful; 2 Ferrous Forerunner; 3 Doran's Blade; 3 Long Sword; 2 Blighted Battleaxe; 3 Punch First; 2 Sabotage; 3 Falling Star") },
    { id: "jax", name: "Jax", label: "Los Angeles RQ 162nd · T1WIN", legend: "Jax, Grandmaster at Arms", champion: "Jax, Unmatched", runes: { Body: 6, Calm: 6 },
      bfs: ["Forbidding Waste", "Ornn's Forge", "Sunken Temple"],
      list: L("1 Jax, Unmatched; 3 Brutalizer; 3 Counter Strike; 3 Defy; 3 Discipline; 2 Doran's Blade; 3 First Mate; 3 Guardian Angel; 2 Irelia, Fervent; 3 Irresistible Faefolk; 3 Lucian, Merciless; 2 Punch First; 3 Rampage; 3 Rengar, Trophy Hunter; 3 Scuttle Crab") },
    { id: "ivernhold", name: "Ivern (Hold, tournament consensus)", label: "Radiance-era consensus of 11 Showdown lists (Budapest, Manila, Sacramento; Oct-Nov 2026), Friendship tuned", legend: "Ivern - Green Father", champion: "Ivern - Nurturer", runes: { Calm: 7, Order: 5 },
      bfs: ["Vilemaw's Lair", "Rockfall Path", "Forbidding Waste"],
      list: L("1 Ivern - Nurturer; 3 Mutated Mouser; 3 Stalwart Poro; 3 Trusty Ramhound; 2 Iridescent Avian; 2 Frisky Hunter; 2 Hunting Dog; 3 Ultrasoft Poro; 1 Daisy!; 1 Azir - Sovereign; 3 Defy; 3 Hunker Down; 3 Friendship; 1 Discipline; 3 Raucous Anthem; 2 Hidden Blade; 1 Emperor's Divide; 1 Back Off; 2 Hunting Blind") },
    { id: "ekko", name: "Ekko (Deathknell)", label: "Combo build: Ekko legend discount on units that want to die (Clocktower Guardian, Ruined Rex, Ferrous Forerunner)", legend: "Ekko - Boy Who Shattered Time", champion: "Ekko - Revolutionary", runes: { Fury: 7, Mind: 5 },
      bfs: ["Void Gate", "Rockfall Path", "Frozen Fortress"],
      list: L("3 Ekko - Revolutionary; 3 Plundering Poro; 3 Lecturing Yordle; 2 Watchful Sentry; 3 Ferrous Forerunner; 3 Ruined Rex; 3 Clocktower Guardian; 3 Thousand-Tailed Watcher; 3 The Empyrean; 3 Falling Star; 3 Hextech Ray; 3 Sky Splitter; 3 Stupefy; 2 Time Warp") },
    { id: "ivernplaza", name: "Ivern (Plaza Birds)", label: "Combo build: Ivern hold with The Grand Plaza alternate win and Flurry of Feathers (always plays The Grand Plaza)", legend: "Ivern - Green Father", champion: "Ivern - Nurturer", runes: { Calm: 7, Order: 5 }, bfPick: "The Grand Plaza",
      bfs: ["The Grand Plaza", "Vilemaw's Lair", "Forbidding Waste"],
      list: L("1 Ivern - Nurturer; 3 Mutated Mouser; 3 Stalwart Poro; 3 Trusty Ramhound; 2 Iridescent Avian; 2 Frisky Hunter; 2 Hunting Dog; 3 Ultrasoft Poro; 1 Daisy!; 2 Vilemaw; 3 Defy; 3 Hunker Down; 3 Friendship; 1 Discipline; 3 Raucous Anthem; 1 Hidden Blade; 2 Hunting Blind; 2 Flurry of Feathers") },
    { id: "ivernsvell", name: "Ivern (Svellsongur all-in)", label: "Designed build · Friend to All + Svellsongur + Reckoner's Arena", legend: "Ivern - Green Father", champion: "Ivern - Friend to All", runes: { Calm: 8, Order: 4 },
      bfs: ["Reckoner's Arena", "Vilemaw's Lair", "Forbidding Waste"],
      list: L("3 Ivern - Friend to All; 3 Svellsongur; 3 Mutated Mouser; 3 Stalwart Poro; 3 Trusty Ramhound; 2 Hunting Dog; 3 Iridescent Avian; 1 Frisky Hunter; 2 Daisy!; 1 Alpha Wildclaw; 3 Friendship; 3 Defy; 2 Block; 2 Not So Fast; 2 Discipline; 2 Back Off; 1 Flurry of Feathers; 1 Hidden Blade") },
    { id: "ivernreckoner", name: "Ivern (Four-tag Reckoner combo)", label: "Designed build · Friend to All + Reckoner's Arena, community core", legend: "Ivern - Green Father", champion: "Ivern - Friend to All", runes: { Calm: 7, Order: 5 },
      bfs: ["Reckoner's Arena", "Vilemaw's Lair", "Forbidding Waste"],
      list: L("3 Ivern - Friend to All; 3 Mutated Mouser; 3 Stalwart Poro; 3 Trusty Ramhound; 2 Hunting Dog; 3 Iridescent Avian; 2 Frisky Hunter; 3 Daisy!; 1 Alpha Wildclaw; 1 Ivern - Nurturer; 3 Friendship; 3 Defy; 2 Discipline; 2 Block; 1 Not So Fast; 2 Back Off; 1 Flurry of Feathers; 2 Hidden Blade") },
    { id: "ivernsim", name: "Ivern (Pets, sim-optimised)", label: "Sim build · cross-entropy search from scratch", legend: "Ivern - Green Father", champion: "Ivern - Friend to All", runes: { Calm: 3, Order: 9 },
      bfs: ["Hall of Legends", "Bandle Tree", "Windswept Hillock"],
      list: L("3 Ivern - Friend to All; 3 Mordekaiser - Dominating; 3 Hunting Dog; 3 Crimson Pigeons; 3 Soaring Scout; 3 Ivern - Nurturer; 3 Frostcoat Mother; 3 Hungry Wolf; 3 Pakaa Protector; 3 Solari Sunhawk; 3 Lonely Poro; 1 Affectionate Poro; 1 Xin Zhao - Vigilant; 1 Bonds of Strength; 1 Ultrasoft Poro; 1 Azir - Sovereign; 1 Astral Heron; 1 Field Musicians") },
    { id: "ivern", name: "Ivern (Pets, Calm/Order)", label: "Melbourne Showdown Oct 2026 · 48th · Sadnath", legend: "Ivern - Green Father", champion: "Ivern - Nurturer", runes: { Calm: 6, Order: 6 },
      bfs: ["Forbidding Waste", "Rockfall Path", "Vilemaw's Lair"],
      list: L("1 Ivern - Nurturer; 2 Fallen Feline; 3 Mutated Mouser; 3 Stalwart Poro; 3 Trusty Ramhound; 3 Affectionate Poro; 2 Iridescent Avian; 1 Janna - Savior; 1 Kennen - Keeper of Balance; 1 Blitzcrank - Impassive; 3 Astral Heron; 1 Daisy!; 3 Defy; 2 Friendship; 2 Block; 3 Discipline; 1 Not So Fast; 2 Back Off; 1 For Demacia!; 2 Raucous Anthem") },
    { id: "jinxbaron", name: "Jinx (Baron reanimator)", label: "Sim build · Vegas 1st-place Kennen core on Jinx", legend: "Jinx - Loose Cannon", champion: "Jinx - Rebel", runes: { Chaos: 10, Fury: 2 },
      bfs: ["Zaun Warrens", "Ruined Monastery", "Minefield"],
      list: L("1 Jinx - Rebel; 3 Jinx - Demolitionist; 3 Chemtech Enforcer; 3 Evershade Stalker; 3 Traveling Merchant; 3 Tideturner; 1 Bedeviling Stranger; 1 Vex - Apathetic; 3 Illaoi - Prophet of the Great Kraken; 1 Soulgorger; 3 Baron Nashor; 1 Gust; 2 Rebuke; 2 Ride the Wind; 2 Switcheroo; 3 Up from the Deep; 3 The Harrowing; 2 Edge of Night") },
    { id: "kennenchaos", name: "Kennen (Keeper, mono-Chaos runes)", label: "Las Vegas RC Day 2 · asc-a-turtle", legend: "Heart of the Tempest", champion: "Kennen - Keeper of Balance", runes: { Chaos: 12 },
      bfs: ["Zaun Warrens", "Ruined Monastery", "Minefield"],
      list: L("1 Kennen - Keeper of Balance; 3 Traveling Merchant; 3 Tideturner; 1 Bedeviling Stranger; 3 Carrion Dredger; 3 Hunting Dog; 1 Vex - Apathetic; 3 Illaoi - Prophet of the Great Kraken; 1 Soulgorger; 3 Baron Nashor; 1 Gust; 3 Lightning Rush; 2 Rebuke; 2 Ride the Wind; 2 Switcheroo; 3 Up from the Deep; 3 The Harrowing; 2 Edge of Night") },
    { id: "leblanc", name: "LeBlanc", label: "Las Vegas RC Day 1 · 100T AliEldrazi", legend: "LeBlanc - Deceiver", champion: "LeBlanc - Everywhere At Once", runes: { Mind: 5, Order: 7 },
      bfs: ["Windswept Hillock", "Forgotten Monument", "Dusk Rose Lab"],
      list: L("1 LeBlanc - Everywhere At Once; 3 Soaring Scout; 3 Honest Broker; 3 Karthus - Eternal; 3 Black Rose Dignitary; 3 Sprite Queen; 3 The Empyrean; 3 Clocktower Guardian; 3 Rift Herald; 3 Mordekaiser - Dominating; 3 Sacrifice; 2 Deathgrip; 2 Mirror Image; 2 Meticulous Restorationist; 3 Shady Spectacles") },
    { id: "rengar", name: "Rengar", label: "Las Vegas RC Day 1 · DSG Prismaticism", legend: "Rengar - Pridestalker", champion: "Rengar - Trophy Hunter", runes: { Fury: 5, Body: 7 },
      bfs: ["Hunters' Circle", "Seat of Power", "Sunken Temple"],
      list: L("1 Rengar - Trophy Hunter; 3 Pit Rookie; 2 Inferna; 3 Irresistible Faefolk; 3 First Mate; 3 Grim Apothecary; 3 Kinkou Initiate; 1 Nidalee - Cat Form; 3 Noxus Hopeful; 3 Kai'Sa - Survivor; 3 Elnuk Herd; 3 Ferrous Forerunner; 1 Dunebreaker; 3 Punch First; 2 Thrill of the Hunt; 2 Rampage; 1 Long Sword") },
    { id: "irelia", name: "Irelia", label: "Las Vegas RC Day 2 · lets see lol", legend: "Irelia - Blade Dancer", champion: "Irelia - Fervent", runes: { Calm: 5, Chaos: 7 },
      bfs: ["Targon's Peak", "Sunken Temple", "Abandoned Hall"],
      list: L("1 Irelia - Fervent; 3 Tideturner; 3 Scuttle Crab; 3 Reckless Innovator; 1 Vex - Apathetic; 1 Charm; 3 Defy; 1 En Garde; 1 Gust; 2 Hunker Down; 3 Defiant Dance; 1 Twilight Shroud; 1 Meditation; 3 Discipline; 1 Rebuke; 1 Ride The Wind; 1 Battle Preparations; 1 Not So Fast; 1 Switcheroo; 2 Find Your Center; 1 Star-Crossed; 2 Guardian Angel; 1 The Good Stuff; 2 Boots of Swiftness") },
    { id: "akali", name: "Akali", label: "Manila Showdown 6th of 513 · post-ban", legend: "Akali, Rogue Assassin", champion: "Akali, Deadly Weapon", runes: { Calm: 5, Fury: 7 },
      bfs: ["Targon's Peak", "Threshold of the Gray", "Void Gate"],
      list: L("1 Akali, Deadly Weapon; 3 Lonely Poro; 3 Scuttle Crab; 3 Jhin, Murderous Artist; 3 Kai'Sa, Survivor; 2 Blitzcrank, Impassive; 3 Ferrous Forerunner; 2 Vilemaw; 3 Defy; 1 En Garde; 3 Shuriken Flip; 3 Discipline; 3 Falling Star; 1 Not So Fast; 2 Guardian Angel; 3 Long Sword; 1 Sterak's Gage") },
    { id: "jayce", name: "Jayce", label: "Budapest Showdown 26th of 545 · post-ban", legend: "Jayce, Defender of Tomorrow", champion: "Jayce, Brilliant Inventor", runes: { Body: 6, Mind: 6 },
      bfs: ["Forgotten Monument", "Sigil of the Storm", "The Papertree"],
      list: L("1 Jayce, Brilliant Inventor; 3 Herald of Scales; 3 Dune Drake; 3 Cloud Drake; 3 Gentle Gemdragon; 3 The Empyrean; 1 Elder Dragon; 2 Retreat; 1 Sabotage; 3 Dredge Up; 1 Premonition; 1 Show of Strength; 3 Temporal Breach; 2 Acceleration Gate; 3 Catalyst of Aeons; 1 Clairvoyance; 1 Garbage Grabber; 2 Energy Conduit; 3 Platewyrm Egg") },
    { id: "masteryi", name: "Master Yi", label: "Las Vegas RC Day 2 · Sand Bird", legend: "Master Yi - Wuju Bladesman", champion: "Master Yi - Tempered", runes: { Calm: 5, Body: 7 },
      bfs: ["Grove of the God-Willow", "Zaun Warrens", "Seat of Power"],
      list: L("1 Master Yi - Tempered; 3 Pit Rookie; 3 Lonely Poro; 3 Scuttle Crab; 2 First Mate; 1 Stalwart Goatherd; 3 Rengar - Trophy Hunter; 3 Elnuk Herd; 2 Ruin Runner; 3 Charm; 3 Defy; 2 En Garde; 1 Sabotage; 3 Punch First; 3 Discipline; 1 Back Off; 2 Alpha Strike; 1 Rampage") },
    // MFG's Riftbound $2k (22 Nov 2026) Top 8, "Greedy"; counts from riftbound.zone's listing. Measured +3.6 points vs the
    // field over the LDXP Sacramento 38th list (880 games each, same seeds).
    { id: "azir", name: "Azir", label: "Las Vegas RC 4th of 373 · pieisgood15", legend: "Azir - Emperor of the Sands", champion: "Azir - Sovereign", runes: { Calm: 7, Order: 5 },
      bfs: ["Trifarian War Camp", "Hall of Legends", "Seat of Power"],
      list: L("1 Azir - Sovereign; 1 Vi - Peacekeeper; 3 Defy; 3 Discipline; 3 Hidden Blade; 2 Battle Preparations; 2 Deathgrip; 3 Guards!; 2 Back Off; 3 Arise!; 3 Doran's Shield; 3 Eye of the Herald; 3 Soul Sword; 3 Brutalizer; 2 Hand Hammer; 3 B.F. Sword") },
    { id: "vex", name: "Vex", label: "Las Vegas RC Day 2 · TCR Ch0b1", legend: "Vex - Gloomist", champion: "Vex - Apathetic", runes: { Calm: 5, Chaos: 7 },
      bfs: ["Startipped Peak", "Bandle Scouts' Academy", "Hunters' Circle"],
      list: L("1 Vex - Apathetic; 3 Steel Paws; 3 Bedeviling Stranger; 2 Scuttle Crab; 2 Evelynn - Entrancing; 3 Orianna - Exquisite; 3 Tornado Warrior; 1 Kharox; 3 Astral Heron; 1 Charm; 3 Defy; 1 Gust; 2 Discipline; 1 Rebuke; 2 Switcheroo; 2 Star-Crossed; 1 Guardian Angel; 1 The Good Stuff; 3 Boots of Swiftness; 2 Edge of Night") },
    { id: "reksai", name: "Rek'Sai", label: "Las Vegas RC 3rd of 373 · DSS Ddragon999", legend: "Rek'sai - Void Burrower", champion: "Rek'Sai - Breacher", runes: { Fury: 7, Order: 5 },
      bfs: ["The Candlelit Sanctum", "Hunters' Circle", "Forbidding Waste"],
      list: L("1 Rek'Sai - Breacher; 1 Lingering Animus; 3 Inferna; 1 Mischievous Marai; 3 Carrion Dredger; 1 Faithful Manufactor; 3 Bilgewater Tracker; 3 Hunting Dog; 3 Noxus Hopeful; 1 Ferrous Forerunner; 3 Undertitan; 3 Cleave; 1 Blood Rush; 3 Falling Star; 3 Cull the Weak; 1 Hidden Blade; 1 Salvage; 2 Imperial Decree; 3 Concert Poster") },
    { id: "riven", name: "Riven", label: "Manila Showdown 4th of 513 · post-ban", legend: "Riven, The Exile", champion: "Riven, Deserter", runes: { Calm: 6, Chaos: 6 },
      bfs: ["Forge of the Fluft", "Hunters' Circle", "Rakelstake"],
      list: L("1 Riven, Deserter; 3 Bedeviling Stranger; 2 Tideturner; 2 Traveling Merchant; 3 Reckless Innovator; 3 Vex, Apathetic; 2 Blitzcrank, Impassive; 1 Irelia, Fervent; 3 Astral Heron; 1 Baron Nashor; 2 Defy; 2 Gust; 1 Twilight Shroud; 1 An Offer You Can't Refuse; 3 Discipline; 1 Not So Fast; 1 Rebuke; 2 Switcheroo; 3 Blade of the Exile; 3 The Good Stuff") },
    { id: "evelynn", name: "Evelynn", label: "Manila Showdown 1st of 513 · post-ban", legend: "Evelynn, Agony's Embrace", champion: "Evelynn, Entrancing", runes: { Body: 6, Chaos: 6 },
      bfs: ["Bandle Scouts' Academy", "Packed Amphitheater", "Startipped Peak"],
      list: L("1 Evelynn, Entrancing; 2 Bedeviling Stranger; 1 Ezreal, Prodigy; 3 Gutter Guardian; 3 Pyke, Returned; 2 Ember Monk; 1 Momentary Companion; 3 Vex, Apathetic; 2 K'Sante, Courageous; 3 Rengar, Trophy Hunter; 2 Gust; 2 Punch First; 2 Switcheroo; 3 Hold 'Em; 2 Rampage; 2 Star-Crossed; 2 Boots of Swiftness; 2 Edge of Night; 2 The Good Stuff") },
    { id: "mordekaiser", name: "Mordekaiser", label: "Budapest Showdown 18th of 545 · post-ban", legend: "Mordekaiser, Iron Revenant", champion: "Mordekaiser, Dominating", runes: { Fury: 6, Order: 6 },
      bfs: ["Minefield", "Ruined Monastery", "Zaun Warrens"],
      list: L("1 Mordekaiser, Dominating; 3 Honest Broker; 2 Meticulous Restorationist; 3 Trifarian Captain; 2 Rek'Sai, Breacher; 1 Shen, Kinkou; 1 Undying Legion; 3 Kai'Sa, Survivor; 2 Rengar, Unseen; 2 Vi, Peacekeeper; 1 Antagonistic Apparatus; 2 Ferrous Forerunner; 2 Jarvan IV, Royal Heir; 2 Harnessed Dragon; 2 Rift Herald; 2 Sacrifice; 1 Deathgrip; 1 Forbidden Technique; 3 Realm of Death; 1 Divining Shells; 2 Long Sword; 1 Shady Spectacles") },
    { id: "orianna", name: "Orianna", label: "Manila Showdown 51st of 513 · post-ban", legend: "Orianna, Lady of Clockwork", champion: "Orianna, Exquisite", runes: { Calm: 7, Mind: 5 },
      bfs: ["Abandoned Hall", "Ornn's Forge", "Veiled Temple"],
      list: L("1 Orianna, Exquisite; 3 Ravenbloom Student; 2 Irelia, Fervent; 2 Thousand-Tailed Watcher; 2 Bellows Breath; 2 Charm; 3 Defy; 3 Stupefy; 3 Battle Preparations; 3 Discipline; 1 Not So Fast; 1 Back Off; 3 Consult the Past; 2 Cloth Armor; 3 Brutalizer; 3 Frigid Jewel; 3 The Ball") },
    { id: "seraphine", name: "Seraphine", label: "LDXP Sacramento 106th of 755", legend: "Seraphine - Starry-Eyed Songstress", champion: "Seraphine - Inspiring", runes: { Order: 7, Mind: 5 },
      bfs: ["Vilemaw's Lair", "Void Gate", "Forbidding Waste"],
      list: L("3 Stupefy; 2 Thousand-Tailed Watcher; 3 Cull the Weak; 2 Faithful Manufactor; 2 Hidden Blade; 3 Vanguard Captain; 2 Imperial Decree; 2 Seal of Unity; 1 Seraphine - Inspiring; 3 Concert Poster; 3 Trifarian Captain; 1 Mordekaiser - Dominating; 3 Encore; 3 Bellows Breath; 2 Carrion Dredger; 2 Shadow's Call; 2 Vi - Peacekeeper; 1 Kennen, Keeper of Balance") },
    { id: "sett", name: "Sett", label: "Las Vegas RC 2nd of 373 · 100T Collin K", legend: "Sett - The Boss", champion: "Sett - Kingpin", runes: { Body: 6, Order: 6 },
      bfs: ["Monastery of Hirana", "Amateur Recital", "Valley of Idols"],
      list: L("1 Sett - Kingpin; 2 Rengar - Trophy Hunter; 2 Kayle, Justified; 3 Fiora - Victorious; 3 Irresistible Faefolk; 1 Nidalee - Cat Form; 2 Vi - Peacekeeper; 3 Trifarian Captain; 2 Ruin Runner; 3 First Mate; 3 Pit Rookie; 1 Kinkou Initiate; 3 Showstopper; 2 Rampage; 3 Call to Glory; 3 Punch First; 3 Pillaged Armory") },
    { id: "fiora", name: "Fiora", label: "Las Vegas RC Day 2 · Htpiper151", legend: "Fiora - Grand Duelist", champion: "Fiora - Victorious", runes: { Body: 7, Order: 5 },
      bfs: ["Forgotten Monument", "Sunken Temple", "Sandswept Tomb"],
      list: L("1 Fiora - Victorious; 3 Pit Rookie; 1 Portable Portal; 3 Trifarian Captain; 1 First Mate; 3 Kinkou Initiate; 3 Kayle, Justified; 1 Poppy - Paragon; 1 Rengar - Trophy Hunter; 3 Rift Herald; 2 Mordekaiser - Dominating; 3 Elder Dragon; 3 Punch First; 3 Sacrifice; 3 Riposte; 1 Ki Barrier; 2 Rampage; 3 Shepherd's Heirloom") },
    { id: "volibear", name: "Volibear", label: "Convergence IV 116th of 272 · post-ban", legend: "Volibear - Relentless Storm", champion: "Volibear - Furious", runes: { Body: 7, Fury: 5 },
      bfs: ["Sigil of the Storm", "Sunken Temple", "The Papertree"],
      list: L("3 Sky Splitter; 2 Kadregrin the Infernal; 1 Volibear - Furious; 3 Mobilize; 2 Deadbloom Predator; 3 Stormbringer; 1 Avalanche; 1 Portable Portal; 2 Seraphic Wyvern; 3 Minotaur Reckoner; 1 Ferrous Forerunner; 3 Punch First; 1 Trinity Force; 3 Elder Dragon; 3 Platewyrm Egg; 3 Jayce, Hammer in Hand; 3 Rengar - Trophy Hunter; 2 Noxus Hopeful") },
    { id: "kaisa", name: "Kai'Sa", label: "Las Vegas RC Day 1 · Cash", legend: "Kai'Sa - Daughter of the Void", champion: "Kai'Sa - Survivor", runes: { Fury: 7, Mind: 5 },
      bfs: ["Void Gate", "Rockfall Path", "Frozen Fortress"],
      list: L("1 Kai'Sa - Survivor; 3 Plundering Poro; 3 Thousand-Tailed Watcher; 3 Ferrous Forerunner; 3 The Empyrean; 3 Noxus Hopeful; 2 Lecturing Yordle; 1 Bilgewater Tracker; 2 Time Warp; 3 Falling Star; 1 Bellows Breath; 2 Temporal Breach; 1 Singularity; 3 Hextech Ray; 3 Sky Splitter; 2 Smoke Screen; 3 Stupefy; 1 Brittle Steel") },
    { id: "ezreal", name: "Ezreal", label: "Budapest Showdown 51st of 545 · post-ban", legend: "Ezreal, Prodigal Explorer", champion: "Ezreal, Prodigy", runes: { Chaos: 6, Mind: 6 },
      bfs: ["Frozen Fortress", "Sigil of the Storm", "Vilemaw's Lair"],
      list: L("1 Ezreal, Prodigy; 3 Bewitching Spirit; 3 Fizz, Trickster; 3 Vex, Apathetic; 2 Thousand-Tailed Watcher; 3 Bellows Breath; 3 Gust; 3 Stupefy; 1 Hard Bargain; 1 Eclipse; 2 Star-Crossed; 3 Wages of Pain; 3 Deadly Flourish; 1 Singularity; 1 Unchecked Power; 2 The List; 3 Pack of Wonders; 2 Treasure Trove") },
    { id: "settkingpin", name: "Sett (Kingpin)", label: "Las Vegas RC Day 2 · ASC samdsherman", legend: "Sett - The Boss", champion: "Sett - Kingpin", runes: { Body: 7, Order: 5 },
      bfs: ["Monastery of Hirana", "Valley of Idols", "Risen Altar"],
      list: L("1 Sett - Kingpin; 3 Pit Rookie; 1 Portable Portal; 3 Trifarian Captain; 3 Irresistible Faefolk; 3 First Mate; 3 Nidalee - Cat Form; 3 Kayle, Justified; 1 Vi - Peacekeeper; 1 Rengar - Trophy Hunter; 1 Sabotage; 3 Showstopper; 3 Punch First; 3 Call to Glory; 3 Rampage; 3 Pillaged Armory; 2 Arena Bar") },
    { id: "ornn", name: "Ornn", label: "Budapest Showdown 1st of 545 · post-ban", legend: "Ornn - Fire Below the Mountain", champion: "Ornn - Blacksmith", runes: { Calm: 9, Mind: 3 },
      bfs: ["Ornn's Forge", "Seat of Power", "Veiled Temple"],
      list: L("1 Ornn - Blacksmith; 2 Aspiring Engineer; 3 Brutalizer; 2 Charm; 3 Clockwork Keeper; 1 Cloth Armor; 3 Defy; 2 Guardian Angel; 1 Mask of Foresight; 3 Patched Porobot; 3 Pit Crew; 3 Poro Snax; 3 Scuttle Crab; 3 Seal of Focus; 3 Sprite Fountain; 3 Sterak's Gage; 1 Twilight Shroud") },
    { id: "nasus", name: "Nasus", label: "Las Vegas RC 6th of 373 · ASC weiseguy", legend: "Nasus - Curator of the Sands", champion: "Nasus, Ascended", runes: { Calm: 5, Mind: 7 },
      bfs: ["Sigil of the Storm", "Rockfall Path", "Frozen Fortress"],
      list: L("1 Nasus, Ascended; 3 Steel Paws; 3 Ravenbloom Student; 3 Lonely Poro; 1 Tomb-Raider Barbara; 3 Thousand-Tailed Watcher; 3 The Empyrean; 1 Charm; 3 Defy; 3 Stupefy; 3 Life from Stone; 3 Bellows Breath; 3 Discipline; 3 Temporal Breach; 3 Find Your Center; 1 Time Warp") }
  ];

  // Real tournament results from riftbound.gg's meta snapshot (2026-11-15, 18526 matches over 14 days of Radiance):
  // win rate, sample size, tier, top-8 rate, and the head-to-head matchups the free data includes.
  var REAL = {"kennen":{"wr":0.55,"n":3704,"tier":"S","top8":0.0318,"mu":{"jayce":[0.7,126],"masteryi":[0.45,160]}},"leblanc":{"wr":0.46,"n":707,"tier":"D","top8":0.018,"mu":{"akali":[0.86,22],"riven":[0.26,179]}},"rengar":{"wr":0.49,"n":1390,"tier":"C","top8":0.0192,"mu":{"jayce":[0.29,57]}},"irelia":{"wr":0.45,"n":827,"tier":"D","top8":0.0306,"mu":{"evelynn":[0.73,12],"azir":[0.29,14]}},"akali":{"wr":0.41,"n":733,"tier":"D","top8":0.0054,"mu":{"leblanc":[0.14,22]}},"jayce":{"wr":0.56,"n":986,"tier":"S","top8":0.0182,"mu":{"masteryi":[0.8,51],"vex":[0.27,24]}},"masteryi":{"wr":0.51,"n":1135,"tier":"B","top8":0.0356,"mu":{"akali":[0.76,19],"jayce":[0.2,51]}},"azir":{"wr":0.45,"n":493,"tier":"D","top8":0.0276,"mu":{"vex":[0.21,16]}},"vex":{"wr":0.5,"n":864,"tier":"C","top8":0.0333,"mu":{"azir":[0.79,16],"reksai":[0.19,22]}},"reksai":{"wr":0.53,"n":1002,"tier":"A","top8":0.0281,"mu":{"vex":[0.81,22]}},"riven":{"wr":0.58,"n":6437,"tier":"S","top8":0.0348,"mu":{"leblanc":[0.74,179],"reksai":[0.44,286]}},"evelynn":{"wr":0.38,"n":394,"tier":"D","top8":0.0157,"mu":{"akali":[0.58,13],"masteryi":[0.18,12]}},"mordekaiser":{"wr":0.34,"n":262,"tier":null,"top8":0.0101,"mu":{"evelynn":[0.57,14],"kaisa":[0.18,30]}},"orianna":{"wr":0.36,"n":268,"tier":null,"top8":0.0244,"mu":{"kaisa":[0.37,40],"riven":[0.25,57]}},"seraphine":{"wr":0.37,"n":137,"tier":null,"top8":0,"mu":{"kennen":[0.46,13],"riven":[0,16]}},"sett":{"wr":0.52,"n":309,"tier":"A","top8":0.0513,"mu":{"rengar":[0.6,10],"jayce":[0.36,11]}},"fiora":{"wr":0.45,"n":159,"tier":null,"top8":0,"mu":{"kaisa":[0.43,23],"riven":[0.37,46]}},"volibear":{"wr":0.36,"n":151,"tier":null,"top8":0,"mu":{"kaisa":[0.56,28],"kennen":[0.2,23]}},"kaisa":{"wr":0.52,"n":4914,"tier":"B","top8":0.0295,"mu":{"azir":[0.36,93]}},"ezreal":{"wr":0.4,"n":139,"tier":null,"top8":0.0278,"mu":{}},"settkingpin":{"wr":0.52,"n":309,"tier":"A","top8":0.0513,"mu":{"rengar":[0.6,10],"jayce":[0.36,11]}},"ornn":{"wr":0.43,"n":500,"tier":"D","top8":0.0091,"mu":{}},"nasus":{"wr":0.42,"n":195,"tier":null,"top8":null,"mu":{}}};
  var REAL_DATE = '2026-11-15', REAL_MATCHES = 18526;
  // Current tier list (written by quant/adjust_tierlist.py): adjusted win rate vs the field, raw simulated win rate and
  // the real post-ban win rate per deck. Shown on the deck selection screen.
  // TIER_LIST_START
  var TIER_LIST = {"date":"2026-12-17","source":"Budapest + Manila Showdowns, 28-29 Nov 2026","loo_mae":0.056,"decks":{"ornn":{"tier":"S","adj":0.592,"sim":0.541,"real":0.609,"n":87,"rank":1,"capped":false},"irelia":{"tier":"S","adj":0.581,"sim":0.42,"real":0.602,"n":180,"rank":2,"capped":false},"masteryi":{"tier":"A","adj":0.577,"sim":0.685,"real":0.617,"n":112,"rank":3,"capped":false},"settkingpin":{"tier":"A","adj":0.576,"sim":0.639,"real":0.604,"n":93,"rank":4,"capped":false},"vex":{"tier":"A","adj":0.564,"sim":0.602,"real":0.571,"n":428,"rank":5,"capped":false},"kaisa":{"tier":"A","adj":0.561,"sim":0.75,"real":0.583,"n":265,"rank":6,"capped":false},"sett":{"tier":"A","adj":0.557,"sim":0.684,"real":0.604,"n":93,"rank":7,"capped":false},"evelynn":{"tier":"A","adj":0.554,"sim":0.635,"real":0.517,"n":401,"rank":8,"capped":false},"reksai":{"tier":"A","adj":0.553,"sim":0.581,"real":0.474,"n":104,"rank":9,"capped":false},"fiora":{"tier":"A","adj":0.552,"sim":0.776,"real":0.38,"n":16,"rank":10,"capped":false},"rengar":{"tier":"A","adj":0.543,"sim":0.755,"real":0.547,"n":365,"rank":11,"capped":false},"lillia":{"tier":"A","adj":0.537,"sim":0.243,"real":0.584,"n":312,"rank":12,"capped":false},"ahri":{"tier":"B","adj":0.53,"sim":0.473,"real":null,"n":0,"rank":13,"capped":true},"draven":{"tier":"B","adj":0.53,"sim":0.748,"real":null,"n":0,"rank":14,"capped":true},"ivern":{"tier":"B","adj":0.53,"sim":0.543,"real":null,"n":0,"rank":15,"capped":true},"ivernhold":{"tier":"B","adj":0.53,"sim":0.612,"real":null,"n":0,"rank":16,"capped":true},"jax":{"tier":"B","adj":0.53,"sim":0.407,"real":null,"n":0,"rank":17,"capped":true},"jhin":{"tier":"B","adj":0.53,"sim":0.627,"real":null,"n":0,"rank":18,"capped":true},"jinx":{"tier":"B","adj":0.53,"sim":0.57,"real":null,"n":0,"rank":19,"capped":true},"kennenchaos":{"tier":"B","adj":0.53,"sim":0.572,"real":null,"n":0,"rank":20,"capped":true},"lucian":{"tier":"B","adj":0.53,"sim":0.641,"real":null,"n":0,"rank":21,"capped":true},"mel":{"tier":"B","adj":0.53,"sim":0.536,"real":null,"n":0,"rank":22,"capped":true},"poppy":{"tier":"B","adj":0.53,"sim":0.576,"real":null,"n":0,"rank":23,"capped":true},"vi":{"tier":"B","adj":0.53,"sim":0.538,"real":null,"n":0,"rank":24,"capped":true},"yasuo":{"tier":"B","adj":0.53,"sim":0.403,"real":null,"n":0,"rank":25,"capped":true},"khazix":{"tier":"B","adj":0.529,"sim":0.462,"real":0.516,"n":170,"rank":26,"capped":false},"ezreal":{"tier":"B","adj":0.529,"sim":0.369,"real":0.449,"n":51,"rank":27,"capped":false},"akali":{"tier":"B","adj":0.523,"sim":0.497,"real":0.511,"n":193,"rank":28,"capped":false},"mordekaiser":{"tier":"B","adj":0.521,"sim":0.664,"real":0.479,"n":255,"rank":29,"capped":false},"kennen":{"tier":"B","adj":0.52,"sim":0.401,"real":0.585,"n":222,"rank":30,"capped":false},"jinxbaron":{"tier":"B","adj":0.517,"sim":0.587,"real":null,"n":0,"rank":31,"capped":false},"nasus":{"tier":"B","adj":0.514,"sim":0.43,"real":0.529,"n":345,"rank":32,"capped":false},"viktor":{"tier":"B","adj":0.512,"sim":0.606,"real":null,"n":0,"rank":33,"capped":false},"pyke":{"tier":"B","adj":0.512,"sim":0.349,"real":null,"n":0,"rank":34,"capped":false},"zed":{"tier":"B","adj":0.51,"sim":0.419,"real":null,"n":0,"rank":35,"capped":false},"yasuowind":{"tier":"B","adj":0.51,"sim":0.23,"real":null,"n":0,"rank":36,"capped":false},"orianna":{"tier":"B","adj":0.509,"sim":0.246,"real":0.441,"n":273,"rank":37,"capped":false},"diana":{"tier":"B","adj":0.507,"sim":0.457,"real":0.525,"n":291,"rank":38,"capped":false},"lux":{"tier":"B","adj":0.505,"sim":0.499,"real":null,"n":0,"rank":39,"capped":false},"jarvan":{"tier":"B","adj":0.503,"sim":0.335,"real":null,"n":0,"rank":40,"capped":false},"volibear":{"tier":"B","adj":0.503,"sim":0.739,"real":null,"n":0,"rank":41,"capped":false},"seraphine":{"tier":"B","adj":0.5,"sim":0.284,"real":0.304,"n":167,"rank":42,"capped":false},"riven":{"tier":"B","adj":0.496,"sim":0.429,"real":0.529,"n":262,"rank":43,"capped":false},"azir":{"tier":"B","adj":0.495,"sim":0.134,"real":0.587,"n":129,"rank":44,"capped":false},"teemo":{"tier":"B","adj":0.488,"sim":0.158,"real":null,"n":0,"rank":45,"capped":false},"leblanc":{"tier":"C","adj":0.475,"sim":0.553,"real":0.51,"n":317,"rank":46,"capped":false},"kennenpack":{"tier":"C","adj":0.475,"sim":0.344,"real":null,"n":0,"rank":47,"capped":false},"jayce":{"tier":"D","adj":0.428,"sim":0.251,"real":0.409,"n":114,"rank":48,"capped":false}}};
  // TIER_LIST_END

  /* ---------------- card data + parser ---------------- */
  var CARDS = [], BYNORM = {};
  function loadCards(arr) {
    CARDS = arr; BYNORM = {}; CHAMP_TAGS = null;
    arr.forEach(function (c) { BYNORM[norm(c.name)] = c; });
    arr.forEach(function (c) {
      c.P = parseCard(c);
      applyCardScript(c);
      var sc = c.type === 'Legend' && LEGEND_SCRIPTS[norm(c.name)];
      if (sc) {
        c.P.script = sc;
        c.P.lines.forEach(function (l) { l.sim = true; });
        if (sc.acts) c.P.legendActs = sc.acts;
        if (sc.flags) Object.assign(c.P, sc.flags);
      }
    });
    DECKS.forEach(resolveDeck);
    pruneBannedFromPlans();
  }
  // Ban lists change: keep the researched plans' key cards, AI priorities and tips to legal cards, and say what was banned.
  function pruneBannedFromPlans() {
    var banned = CARDS.filter(function (c) { return c.banned; }).map(function (c) { return c.name; });
    var hits = function (txt) { return banned.filter(function (b) { return norm(txt).indexOf(norm(b)) >= 0; }); };
    Object.keys(PLANS).forEach(function (id) {
      var pl = PLANS[id], gone = {};
      pl.keys = (pl.keys || []).filter(function (k) { var h = hits(k); h.forEach(function (b) { gone[b] = 1; }); return !h.length; });
      pl.tips = (pl.tips || []).filter(function (t) { var h = hits(t); h.forEach(function (b) { gone[b] = 1; }); return !h.length; });
      if (pl.ai && pl.ai.key) Object.keys(pl.ai.key).forEach(function (k) { if (hits(k).length) { gone[k] = 1; delete pl.ai.key[k]; } });
      if (pl.ai) pl.ai.keyN = null;
      hits(pl.plan || '').forEach(function (b) { gone[b] = 1; });
      var g = Object.keys(gone);
      if (g.length && pl.plan.indexOf('Banned from') < 0) pl.plan += ' (Banned from Nov 23 2026: ' + g.join(', ') + '; the list replaces ' + (g.length > 1 ? 'them' : 'it') + '.)';
    });
  }
  function findCard(name) {
    var c = BYNORM[norm(name)];
    if (c) return { c: c, fixed: null };
    if (FIXES[name] && BYNORM[norm(FIXES[name])]) return { c: BYNORM[norm(FIXES[name])], fixed: FIXES[name] };
    return { c: null, fixed: null };
  }
  function resolveDeck(d) {
    d.fixes = []; d.found = 0; d.total = 0; d.cards = [];
    var fixes = d.fixes;
    fixes.push = function (pair) { if (!fixes.some(function (f) { return f[0] === pair[0]; })) Array.prototype.push.call(fixes, pair); };
    var leg = findCard(d.legend), ch = findCard(d.champion);
    if (leg.fixed) d.fixes.push([d.legend, leg.fixed]);
    if (ch.fixed) d.fixes.push([d.champion, ch.fixed]);
    d.legendCard = leg.c; d.championCard = ch.c;
    d.bfCards = d.bfs.map(function (n) { var r = findCard(n); if (r.fixed) d.fixes.push([n, r.fixed]); return r.c; }).filter(Boolean);
    d.list.forEach(function (e) {
      d.total += e[0];
      var r = findCard(e[1]);
      if (r.fixed) d.fixes.push([e[1], r.fixed]);
      if (r.c) { d.found += e[0]; for (var i = 0; i < e[0]; i++) d.cards.push(r.c); }
    });
  }

  /* ---------------- custom decks: rules check, build, text import/export (Core Rules 103) ---------------- */
  var DOMAIN_LIST = ['Fury', 'Calm', 'Mind', 'Body', 'Chaos', 'Order'];
  function cardDomList(c) { return (c.domain || []).filter(function (d) { return DOMAIN_LIST.indexOf(d) >= 0; }); }
  // 103.2.b: a card is legal if all of its domains are in the legend's identity (no domain = any deck).
  function legalFor(c, legend) { var id = cardDomList(legend); return cardDomList(c).every(function (d) { return id.indexOf(d) >= 0; }); }
  // Only champion tags count (e.g. "Kennen"), not region/species tags like "Yordle" (103.3.a.2, 133.8.b)
  var CHAMP_TAGS = null;
  function champTags() {
    if (!CHAMP_TAGS) { CHAMP_TAGS = {}; CARDS.forEach(function (c) { if (c.type === 'Legend' || c.supertype === 'Champion') CHAMP_TAGS[c.name.split(/ - |, /)[0]] = true; }); }
    return CHAMP_TAGS;
  }
  function sharesTag(c, legend) { var ct = champTags(); return (c.tags || []).some(function (t) { return ct[t] && (legend.tags || []).indexOf(t) >= 0; }); }
  // 103.3.a.2: champion units with a champion tag matching the legend
  function championsFor(legend) { return CARDS.filter(function (c) { return c.type === 'Unit' && c.supertype === 'Champion' && sharesTag(c, legend); }); }
  function deckPool(legend) {
    return CARDS.filter(function (c) {
      if (c.type === 'Legend' || c.type === 'Battlefield' || !legalFor(c, legend)) return false;
      return c.supertype !== 'Signature' || sharesTag(c, legend);
    });
  }
  function battlefieldPool(legend) { return CARDS.filter(function (c) { return c.type === 'Battlefield' && (!legend || legalFor(c, legend)); }); }
  function cardSimulated(c) { return c.P.lines.every(function (l) { return l.sim; }); }
  // Check a deck spec { legend, champion, runes: {Domain: n}, bfs: [names], list: [[n, name]] } against Core Rules 103.
  function validateDeck(spec) {
    var errors = [], warns = [], leg = spec.legend && findCard(spec.legend).c, total = 0, sig = 0, unsim = [], banned = [];
    if (!leg || leg.type !== 'Legend') errors.push('Choose a Champion Legend.');
    var champ = spec.champion && findCard(spec.champion).c;
    if (leg && (!champ || champ.type !== 'Unit' || champ.supertype !== 'Champion' || !sharesTag(champ, leg))) errors.push('Choose a Chosen Champion whose champion tag matches ' + (leg ? leg.name : 'the legend') + '.');
    var seen = {};
    (spec.list || []).forEach(function (e) {
      var c = findCard(e[1]).c;
      if (!c) { errors.push('Unknown card: ' + e[1] + '.'); return; }
      total += e[0]; seen[c.name] = (seen[c.name] || 0) + e[0];
      if (c.type === 'Legend' || c.type === 'Battlefield') errors.push(c.name + " can't be in the main deck.");
      if (leg && !legalFor(c, leg)) errors.push(c.name + ' (' + cardDomList(c).join('/') + ") is outside " + leg.name + "'s domains.");
      if (c.supertype === 'Signature') { sig += e[0]; if (leg && !sharesTag(c, leg)) errors.push(c.name + ' is a Signature card of another champion.'); }
      if (!cardSimulated(c) && unsim.indexOf(c.name) < 0) unsim.push(c.name);
      if (c.banned && banned.indexOf(c.name) < 0) banned.push(c.name);
    });
    Object.keys(seen).forEach(function (n) { if (seen[n] > 3) errors.push('At most 3 copies of ' + n + ' (you have ' + seen[n] + ').'); });
    if (champ && !seen[champ.name]) errors.push('The main deck must include your Chosen Champion, ' + champ.name + '.');
    if (total < 40) errors.push('The main deck needs at least 40 cards, champion included (' + total + ' now).');
    if (sig > 3) errors.push('At most 3 Signature cards (' + sig + ' now).');
    var runes = 0, idt = leg ? cardDomList(leg) : [];
    Object.keys(spec.runes || {}).forEach(function (d) { runes += spec.runes[d]; if (leg && spec.runes[d] && idt.indexOf(d) < 0) errors.push(d + ' runes are outside the legend\'s domains.'); });
    if (runes !== 12) errors.push('The rune deck needs exactly 12 runes (' + runes + ' now).');
    var bfs = (spec.bfs || []).map(function (n) { return findCard(n).c; });
    if (bfs.length !== 3 || bfs.some(function (b) { return !b || b.type !== 'Battlefield'; })) errors.push('Choose 3 battlefields.');
    if (bfs.filter(Boolean).some(function (b, i, a) { return a.indexOf(b) !== i; })) errors.push('Battlefields must have different names.');
    if (leg && !cardSimulated(leg) && unsim.indexOf(leg.name) < 0) unsim.unshift(leg.name);
    bfs.forEach(function (b) { if (b && !cardSimulated(b) && unsim.indexOf(b.name) < 0) unsim.push(b.name); });
    bfs.forEach(function (b) { if (b && b.banned && banned.indexOf(b.name) < 0) banned.push(b.name); });
    if (leg && leg.banned) banned.unshift(leg.name);
    // 103.3.e: banned cards are illegal in tournaments; allowed here for casual games, with a warning.
    if (banned.length) warns.push('Banned in tournament play: ' + banned.join(', ') + '.');
    if (unsim.length) warns.push(unsim.length + " card" + (unsim.length > 1 ? 's have' : ' has') + " text the simulator doesn't fully handle yet: " + unsim.join(', ') + '.');
    return { ok: !errors.length, errors: errors, warnings: warns, total: total, runes: runes, signature: sig, unsimulated: unsim, banned: banned };
  }
  function makeDeck(spec) {
    var d = { id: spec.id, name: spec.name || 'Custom deck', label: spec.label || 'Your deck', legend: spec.legend, champion: spec.champion,
      runes: Object.assign({}, spec.runes), bfs: (spec.bfs || []).slice(), list: (spec.list || []).map(function (e) { return [e[0], e[1]]; }), custom: true };
    if (spec.planId) d.planId = spec.planId;   // play with another deck's researched plan (tester decks)
    if (spec.bfPick) d.bfPick = spec.bfPick;
    resolveDeck(d);
    return d;
  }
  // Text decklists: section headers (Legend, Champion, Main Deck, Battlefields, Runes, Sideboard) are optional;
  // lines are "3 Card Name", "3x Card Name" or "Card Name x3"; rune lines are "6 Fury Rune" or "6 Fury".
  function parseDeckText(text) {
    var spec = { name: '', legend: null, champion: null, runes: {}, bfs: [], list: [] }, unknown = [], section = null, mainSeen = {};
    String(text || '').split(/\r?\n/).forEach(function (raw) {
      var line = raw.replace(/\s+/g, ' ').trim();
      if (!line || /^(#|\/\/)/.test(line)) return;
      var hm = line.match(/^(legend|champion legend|chosen champion|champion|main ?deck|main|deck|battlefields?|runes?|rune deck|side ?board|sideboard|name|deck name)\s*:?\s*(.*)$/i);
      if (hm && (/:\s*/.test(line) || !hm[2])) {
        var h = hm[1].toLowerCase();
        section = /side/.test(h) ? 'side' : /rune/.test(h) ? 'runes' : /battle/.test(h) ? 'bfs' : /chosen|^champion$/.test(h) ? 'champion' : /legend/.test(h) ? 'legend' : /name/.test(h) ? 'name' : 'main';
        if (section === 'name') { spec.name = hm[2]; section = null; return; }
        if (!hm[2]) return;
        line = hm[2];
      }
      if (section === 'side') return;
      var m = line.match(/^(\d+)\s*x?\s+(.+)$/i) || line.match(/^(.+?)\s+x\s*(\d+)$/i), n = 1, name = line;
      if (m) { if (/^\d+$/.test(m[1])) { n = +m[1]; name = m[2]; } else { name = m[1]; n = +m[2]; } }
      name = name.replace(/\s*\[[A-Za-z0-9*-]+\]\s*$/, '').replace(/\s*\([A-Z0-9]{2,5}\)\s*[\w-]*$/, '').replace(/\s+[A-Z]{2,4}-\d{3}[a-z*]?$/, '').trim();
      var rd = name.match(/^(fury|calm|mind|body|chaos|order)( rune)?s?$/i);
      if (rd || section === 'runes') {
        var dom = rd ? rd[1][0].toUpperCase() + rd[1].slice(1).toLowerCase() : null;
        if (dom) spec.runes[dom] = (spec.runes[dom] || 0) + n; else unknown.push(line);
        return;
      }
      var c = findCard(name).c;
      if (!c) { unknown.push(line); return; }
      if (c.type === 'Legend') { spec.legend = c.name; return; }
      if (c.type === 'Battlefield') { for (var i = 0; i < n; i++) if (spec.bfs.indexOf(c.name) < 0) spec.bfs.push(c.name); return; }
      if (section === 'champion') { spec.champion = c.name; if (mainSeen.__champ !== c.name) { mainSeen.__champ = c.name; addMain(c.name, n); } return; }
      addMain(c.name, n);
    });
    function addMain(name, n) { var e = spec.list.filter(function (x) { return x[1] === name; })[0]; if (e) e[0] += n; else spec.list.push([n, name]); }
    // No champion section: pick the first champion unit in the list that matches the legend.
    var leg = spec.legend && findCard(spec.legend).c;
    if (!spec.champion && leg) { var ce = spec.list.filter(function (e) { var c = findCard(e[1]).c; return c && c.supertype === 'Champion' && sharesTag(c, leg); })[0]; if (ce) spec.champion = ce[1]; }
    if (!spec.name && leg) spec.name = leg.name.split(/ - |, /)[0] + ' (imported)';
    return { spec: spec, unknown: unknown };
  }
  function deckToText(spec) {
    var champ = spec.champion, rest = (spec.list || []).map(function (e) { return [e[1] === champ ? e[0] - 1 : e[0], e[1]]; }).filter(function (e) { return e[0] > 0; });
    var byType = function (t) { return rest.filter(function (e) { var c = findCard(e[1]).c; return c && c.type === t; }); };
    var out = ['Legend:', '1 ' + (spec.legend || ''), '', 'Champion:', '1 ' + (champ || ''), '', 'Main Deck:'];
    ['Unit', 'Spell', 'Gear'].forEach(function (t) { byType(t).forEach(function (e) { out.push(e[0] + ' ' + e[1]); }); });
    out.push('', 'Battlefields:'); (spec.bfs || []).forEach(function (b) { out.push('1 ' + b); });
    out.push('', 'Runes:'); Object.keys(spec.runes || {}).forEach(function (d) { if (spec.runes[d]) out.push(spec.runes[d] + ' ' + d + ' Rune'); });
    return out.join('\n');
  }
  // Canonical spec (official card names) for a built-in or custom deck.
  function specOf(d) {
    var cn = function (n) { var c = findCard(n).c; return c ? c.name : n; }, list = [];
    d.list.forEach(function (e) { var n = cn(e[1]), x = list.filter(function (y) { return y[1] === n; })[0]; if (x) x[0] += e[0]; else list.push([e[0], n]); });
    return { id: d.id, name: d.name, legend: cn(d.legend), champion: cn(d.champion), runes: Object.assign({}, d.runes), bfs: d.bfs.map(cn), list: list, bfPick: d.bfPick ? cn(d.bfPick) : undefined };
  }

  var KNOWN_KW = ['Assault', 'Shield', 'Tank', 'Ganking', 'Accelerate', 'Deflect', 'Backline', 'Hunt', 'Temporary', 'Ambush', 'Hidden', 'Reaction', 'Action', 'Equip', 'Disarm', 'Quick-Draw', 'Deploy'];
  var SKIP = /\b(if|unless|for each|instead|choose one|counter|copy|banish|reveal|look at|while|can't|costs?|recycle|from your trash|predict|spend)\b/i;

  function richToLines(rich) {
    var s = String(rich || '')
      .replace(/<\/p>\s*<p>/gi, '\n').replace(/<br\s*\/?>/gi, '\n').replace(/<li>/gi, '\n').replace(/<[^>]+>/g, '')
      .replace(/&gt;/g, '>').replace(/&lt;/g, '<').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&')
      .replace(/:rb_might:/g, ' Might ').replace(/:rb_energy_(\d+):/g, ' $1 energy ').replace(/:rb_exhaust:/g, ' exhaust ')
      .replace(/:rb_rune_(\w+?):/g, function (m, x) { return ' ' + x + ' rune '; });
    return s.split('\n').map(function (l) { return l.replace(/[ \t]+/g, ' ').replace(/ ([,.:])/g, '$1').trim(); }).filter(Boolean);
  }
  function stripReminder(t) {
    var prev;
    do { prev = t; t = t.replace(/\s*\([^()]*\)/g, ''); } while (t !== prev);
    return t.replace(/\s+/g, ' ').trim();
  }

  var NUMW = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5 };
  function parseTarget(s) {
    var maxMight = null;
    s = s.replace(/ with (\d+) might or less/, function (m, n) { maxMight = +n; return ''; }).trim();
    s = s.replace(/^up to one /, 'an ');
    var t = null;
    if (s === 'me' || s === 'this') t = { sel: 'self' };
    else if (s === 'it') t = { sel: 'it' };
    else if (s === 'all enemy units here') t = { sel: 'allEnemyHere' };
    else if (s === 'your other units here') t = { sel: 'otherFriendlyHere' };
    else {
      var m = s.match(/^(an? enemy unit|(?:a|another) friendly unit|another unit|a unit)( at a battlefield| here)?$/);
      if (!m) return null;
      var sel = /enemy/.test(m[1]) ? 'enemy' : /friendly/.test(m[1]) ? 'friendly' : 'any';
      t = { sel: sel, where: m[2] ? (m[2].indexOf('here') >= 0 ? 'here' : 'bf') : null, other: /another/.test(m[1]) };
    }
    if (maxMight != null) t.maxMight = maxMight;
    return t;
  }
  function parseEffect(p) {
    var s = p.toLowerCase().replace(/\.$/, '').replace(/^(you may|then) /, '').trim(), m, t;
    if ((m = s.match(/^draw (\d+)$/))) return { op: 'draw', n: +m[1] };
    if ((m = s.match(/^deal (\d+) to (.+)$/)) && (t = parseTarget(m[2]))) return { op: 'deal', n: +m[1], t: t };
    if ((m = s.match(/^kill (.+)$/)) && (t = parseTarget(m[1]))) return { op: 'kill', t: t };
    if ((m = s.match(/^\[?stun\]? (.+)$/)) && (t = parseTarget(m[1]))) return { op: 'stun', t: t };
    if ((m = s.match(/^\[?buff\]? (.+)$/)) && (t = parseTarget(m[1]))) return { op: 'buff', t: t };
    if ((m = s.match(/^give (.+?) ([+-]\d+) might this turn$/)) && (t = parseTarget(m[1]))) return { op: 'might', n: +m[2], t: t };
    if ((m = s.match(/^ready (.+)$/)) && (t = parseTarget(m[1]))) return { op: 'ready', t: t };
    if ((m = s.match(/^(?:move|return) (.+?) to (?:its|their) (?:owner's |owners' )?base$/)) && (t = parseTarget(m[1]))) return { op: 'tobase', t: t };
    if ((m = s.match(/^return (.+?) to (?:its|their) owner'?s'? hands?$/)) && (t = parseTarget(m[1]))) return { op: 'tohand', t: t };
    if ((m = s.match(/^channel (\d+) runes? exhausted$/))) return { op: 'channel', n: +m[1] };
    if ((m = s.match(/^channel (\d+) runes?$/))) return { op: 'channel', n: +m[1], ready: true };
    if ((m = s.match(/^gain (\d+) xp$/))) return { op: 'xp', n: +m[1] };
    if ((m = s.match(/^play (a|an|one|two|three|four|\d+) (ready )?(\d+) might ([a-z' -]+?) unit tokens?(?: with \[(\w+)(?: (\d+))?\])?(?: (here|to your base|in your base))?$/))) {
      var kw = {};
      if (m[5]) kw[m[5].toLowerCase()] = m[6] ? +m[6] : true;
      return { op: 'token', count: NUMW[m[1]] || +m[1], ready: !!m[2], might: +m[3], name: m[4].replace(/\b\w/g, function (x) { return x.toUpperCase(); }), kw: kw, here: m[7] === 'here' };
    }
    if ((m = s.match(/^discard (\d+)$/))) return { op: 'discard', n: +m[1] };
    if ((m = s.match(/^\[burn (\d+)\]$|^burn (\d+)$/))) return { op: 'burn', n: +(m[1] || m[2]) };
    if ((m = s.match(/^play (a|an|one|two|\d+) gold gear tokens? exhausted$/))) return { op: 'gold', n: NUMW[m[1]] || +m[1] };
    if ((m = s.match(/^score (\d+) points?$/))) return { op: 'score', n: +m[1] };
    return null;
  }
  var VERBS = '(?:draw|deal|kill|\\[?stun|\\[?buff|give|ready|move|return|channel|gain|play|discard|score)\\b';
  function parseEffects(s) {
    s = s.trim().replace(/\.$/, '');
    // "you may X to Y": X is an optional cost; Y only happens if you do X.
    var gm = s.match(/^you may (.+?) to (.+)$/i);
    if (gm) {
      var cost = parseEffects(gm[1]), rest = parseEffects(gm[2]);
      if (cost && rest) { cost[0].opt = true; cost[0].gate = true; return cost.concat(rest); }
    }
    var parts = s.split(new RegExp('\\. |, then |,? and (?=' + VERBS + ')', 'i'));
    var out = [];
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i].trim();
      if (!p) continue;
      var e = parseEffect(p);
      if (!e) return null;
      if (/^(then )?you may /i.test(p)) e.opt = true;
      out.push(e);
    }
    return out.length ? out : null;
  }

  function parseCard(c) {
    var P = { lines: [], kw: {}, trig: {}, spell: [], legendActs: [], legendTrig: {}, equip: false, equipBonus: 0 };
    var type = c.type;
    var addTrig = function (ev, effs, once) { (P.trig[ev] = P.trig[ev] || []).push({ effs: effs, once: !!once }); };
    richToLines(c.rich).forEach(function (raw) {
      var t = stripReminder(raw);
      if (!t) return;
      var line = { text: t.replace(/\]\[>\]\s*/g, '] — '), sim: false };
      P.lines.push(line);
      // Equipment: "+N Might <ability>" — the Might is mightBonus; the ability belongs to the unit it's attached to
      // ("I"/"me" = the equipped unit), so parse it as unit text into hostTrig / grantKw.
      var hm = type === 'Gear' && t.match(/^\+(\d+) Might\b\s*(.*)$/i);
      if (hm) {
        var ht = hm[2].trim();
        if (!ht) { line.sim = true; return; }
        var sub = parseCard({ name: c.name, type: 'Unit', rich: '<p>' + ht + '</p>', plain: ht, tags: [] });
        if (sub.lines.length && sub.lines.every(function (l) { return l.sim; })) {
          P.hostTrig = P.hostTrig || {};
          Object.keys(sub.trig).forEach(function (ev) { P.hostTrig[ev] = (P.hostTrig[ev] || []).concat(sub.trig[ev]); });
          var hk = Object.assign({}, sub.kw); delete hk.entersready;
          if (Object.keys(hk).length) P.grantKw = Object.assign(P.grantKw || {}, hk);
          line.sim = true;
        }
        return;
      }
      var rest = t, m, kws = [];
      for (;;) {
        if ((m = rest.match(/^\[>\]\s*|^(?:—|-)\s+/))) { rest = rest.slice(m[0].length); continue; }
        m = rest.match(/^\[([A-Za-z-]+)(?: (\d+))?\]\s*/);
        if (!m || m[1] === 'Deathknell' || m[1] === 'Stun' || m[1] === 'Buff') break;
        if (KNOWN_KW.indexOf(m[1]) < 0) return; // unknown keyword: not simulated
        kws.push([m[1], m[2] ? +m[2] : null]);
        rest = rest.slice(m[0].length);
      }
      var applyKw = function () {
        kws.forEach(function (k) {
          var key = k[0].toLowerCase();
          if (key === 'assault' || key === 'shield' || key === 'hunt' || key === 'disarm' || key === 'deflect') P.kw[key] = (P.kw[key] || 0) + (k[1] || 1);
          else if (key === 'quick-draw') { P.kw.quickdraw = true; P.kw.reaction = true; }
          else P.kw[key] = true;
          if (key === 'equip') P.equip = true;
        });
      };
      if (kws.some(function (k) { return k[0] === 'Equip'; })) {
        applyKw(); line.sim = true;
        var ec = { energy: 0, power: [], recycleTrash: 0 }, em;
        if ((em = rest.match(/(\d+) energy/))) ec.energy = +em[1];
        (rest.match(/(\w+) rune/g) || []).forEach(function (x) { var d = x.split(' ')[0]; ec.power.push(d === 'rainbow' ? 'any' : d[0].toUpperCase() + d.slice(1)); });
        if ((em = rest.match(/recycle (\d+) cards? from your trash/i))) ec.recycleTrash = +em[1];
        if ((em = rest.match(/spend (\d+) xp/i))) ec.xp = +em[1];
        if (/kill a friendly unit/i.test(rest)) ec.killFriendly = true;
        P.equipCost = ec;
        return;
      } // rest is the equip cost
      rest = rest.trim();
      if (!rest) { applyKw(); line.sim = true; return; }
      if (SKIP.test(rest)) return;
      var effs;
      if (/^i enter ready\.?$/i.test(rest) && type === 'Unit') { applyKw(); P.kw.entersready = true; line.sim = true; return; }
      if (type === 'Spell') {
        if ((effs = parseEffects(rest))) { applyKw(); P.spell = P.spell.concat(effs); line.sim = true; }
        return;
      }
      if (type === 'Legend') {
        if ((m = rest.match(/^(?:(\d+) energy, )?exhaust: (.+)$/i)) && (effs = parseEffects(m[2]))) {
          applyKw(); P.legendActs.push({ label: describeEffects(effs), energy: m[1] ? +m[1] : 0, effs: effs, exhaust: true, timing: kws.some(function (k) { return k[0] === 'Reaction'; }) ? 'reaction' : kws.some(function (k) { return k[0] === 'Action'; }) ? 'action' : null }); line.sim = true; return;
        }
        if ((m = rest.match(/^when you (or an ally hold|conquer or hold|conquer|hold|play a unit|play a spell|win a combat), (.+)$/i))) {
          var body = m[2], once = false, mm = body.match(/^you may exhaust me to (.+)$/i);
          if (mm) { body = mm[1]; once = true; }
          if ((effs = parseEffects(body))) {
            var ev = { 'or an ally hold': 'hold', 'conquer or hold': 'conquerOrHold', 'conquer': 'conquer', 'hold': 'hold', 'play a unit': 'playUnit', 'play a spell': 'playSpell', 'win a combat': 'winCombat' }[m[1].toLowerCase()];
            (P.legendTrig[ev] = P.legendTrig[ev] || []).push({ effs: effs, once: once });
            applyKw(); line.sim = true;
          }
        }
        return;
      }
      if (type === 'Battlefield') {
        if ((m = rest.match(/^when you (conquer|hold) here, (.+)$/i)) && (effs = parseEffects(m[2]))) { addTrig('bf' + m[1].toLowerCase(), effs); line.sim = true; }
        return;
      }
      // Units and gear
      if ((m = rest.match(/^\[Deathknell\]\s*(?:\[>\]|—|-)?\s*(.+)$/i))) {
        if ((effs = parseEffects(m[1]))) { applyKw(); addTrig('deathknell', effs); line.sim = true; }
        return;
      }
      if ((m = rest.match(/^when you play (?:me|this), (.+)$/i))) {
        if ((effs = parseEffects(m[1]))) { applyKw(); addTrig('play', effs); line.sim = true; }
        return;
      }
      if ((m = rest.match(/^when i (conquer or hold|conquer|hold|attack or defend|attack|defend|move to a battlefield|move|win a combat), (.+)$/i))) {
        if ((effs = parseEffects(m[2]))) {
          var k = m[1].toLowerCase();
          if (k === 'conquer or hold') { addTrig('conquer', effs); addTrig('hold', effs); }
          else if (k === 'attack or defend') { addTrig('attack', effs); addTrig('defend', effs); }
          else addTrig({ 'move to a battlefield': 'moveBf', 'win a combat': 'winCombat' }[k] || k, effs);
          applyKw(); line.sim = true;
        }
      }
    });
    if (type === 'Gear' && (P.equip || (c.tags || []).indexOf('Equipment') >= 0)) {
      P.equip = true;
            // Real Might bonus from riftbound.gg when known; otherwise an estimate from cost.
      P.equipBonus = c.mightBonus != null ? c.mightBonus : c.might != null ? c.might : Math.max(1, Math.ceil((c.energy || 0) / 2));
      P.bonusEstimated = c.mightBonus == null;
    }
    return P;
  }

  /* ---------------- helpers ---------------- */
  var UID = 1;
  function shuffle(a, rnd) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function inst(c) { return { iid: UID++, c: c }; }
  function opp(pi) { return 1 - pi; }
  function deflectN(u) { var d = kwOf(u).deflect; return d === true ? 1 : (d || 0); }   // Deflect X: X extra power to choose me
  // Assault and Shield values from separate sources add together; other keywords just merge.
  function mergeKw(k, add) {
    var r = Object.assign({}, k);
    Object.keys(add).forEach(function (key) {
      if ((key === 'assault' || key === 'shield') && r[key] && add[key]) r[key] = (r[key] === true ? 1 : +r[key]) + (add[key] === true ? 1 : +add[key]);
      else r[key] = add[key];
    });
    return r;
  }
  function kwOf(u) {
    var k = u.c.P ? u.c.P.kw : {};
    var lv = u.c.P && u.c.P.levelKw;
    if (lv && u.G && u.G.players[u.ctrl].xp >= lv.level) k = Object.assign({}, k, lv.kw);
    if (u.equips && u.equips.some(function (g) { return g.c.P.grantKw; })) { k = Object.assign({}, k); u.equips.forEach(function (g) { if (g.c.P.grantKw) Object.assign(k, g.c.P.grantKw); }); }
    // Nov 2026 decks: keywords while Mighty (Fiora, Victorious), chosen on becoming ready (Jayce, Hammer in Hand),
    // at three Empowers (Kayle, Justified), and Ganking from friendly gear here (Portable Portal)
    if (u.c.P.mightyKw && baseMight(u) + (u.G ? auraMight(u.G, u) + bfMightBonus(u) : 0) >= 5) k = mergeKw(k, u.c.P.mightyKw);
    if (u.turnKw && u.G && u.turnKw.turn === u.G.turnNo) k = mergeKw(k, u.turnKw.kw);
    if (u.c.P.empoweredKw && u.empowered) k = mergeKw(k, u.c.P.empoweredKw);
    if (u.c.P.empKw && (u.empCount || 0) >= 3) k = mergeKw(k, u.c.P.empKw);
    if (u.G && u.equips && u.equips.length) { var lgL = u.G.players[u.ctrl].legend; if (lgL && lgL.c && lgL.c.P.equipAssault) k = Object.assign({}, k, { assault: (+k.assault || 0) + u.equips.length }); }
    if (u.G && u.loc !== 'base' && u.G.players[u.ctrl].gear.some(function (g) { return g.loc === u.loc && g.c.P.gankHere; })) k = Object.assign({}, k, { ganking: true });
    if (u.G) {   // Ivern block: keyword auras
      var G1 = u.G, add = null, mates = G1.units.filter(function (v) { return v !== u && v.ctrl === u.ctrl && !v.dead && v.loc === u.loc; });
      if (u.loc !== 'base' && mates.some(function (v) { return v.c.P.deflectHere; }) && !k.deflect) add = Object.assign(add || {}, { deflect: 1 });
      if (u.c.P.pairKw && u.loc !== 'base' && mates.length === 1) add = mergeKw(add || {}, u.c.P.pairKw);
      if (u.buff && !k.deflect && G1.players[u.ctrl].gear.some(function (g) { return g.c.P.buffedDeflect; })) add = Object.assign(add || {}, { deflect: 1 });
      if (mates.some(function (v) { return v.c.P.shieldHereAura; })) add = mergeKw(add || {}, { shield: 1 });
      if (u.token && G1.units.some(function (v) { return v.ctrl === u.ctrl && !v.dead && v.c.P.lilliaTokens; })) add = Object.assign(add || {}, { tank: true });
      if (add) k = mergeKw(k, add);
    }
    return u.kwx ? Object.assign({}, k, u.kwx) : k;
  }
  // Might without keyword-based parts (used to decide Mighty-only keywords without recursion)
  function bfMightBonus(u) {
    var G0 = u.G; if (!G0 || u.loc === 'base' || !G0.bfs[u.loc]) return 0;
    var bn = norm(G0.bfs[u.loc].c.name);
    return (bn === 'trifarianwarcamp' ? 1 : 0) + (bn === 'packedamphitheater' && u.c.supertype === 'Champion' ? 1 : 0) + brushBonus(u);
  }
  function baseMight(u) {
    return (u.mightOverride != null ? u.mightOverride : (u.c.might || 0)) + u.buff + u.temp + equipBonus(u) + (u.empowered && u.c.P.empoweredMight || 0) +
      (u.c.P.bonusMight && u.G ? u.c.P.bonusMight(u.G, u) : 0);
  }
  // Does this unit deal combat damage? (stunned units don't; Orianna, Exquisite needs a friendly gear at her location)
  // Imperial Decree: a unit dies if it takes damage after Decree resolved this turn.
  function decreeKills(G, u) { return G.decreeTurn === G.turnNo && (u.damage || 0) > ((G.decreeDmg && G.decreeDmg[u.uid]) || 0); }
  function combatRole(G, u) { return G && G.combatAt != null && u.loc === G.combatAt ? (G.combatAtt && G.combatAtt.indexOf(u) >= 0 ? 'att' : 'def') : undefined; }
  // A unit is attacking if it is one of the active player's units in the current combat or showdown.
  function isAttacking(G, u) {
    if (u.loc === 'base' || u.ctrl !== G.active) return false;
    if (G.combatAtt && G.combatAt != null) return G.combatAtt.indexOf(u) >= 0;
    return G.showdownAt != null && u.loc === G.showdownAt;
  }
  function dealsDamage(u) {
    if (u.stun) return false;
    if (u.c.P.noCombatDamage && (typeof u.c.P.noCombatDamage !== 'function' || u.c.P.noCombatDamage(u))) return false;   // Graves, Blasting Through deals his damage on attack/defend instead
    if (u.G && u.loc !== 'base' && u.G.units.some(function (v) { return v.ctrl !== u.ctrl && !v.dead && v.loc === u.loc && v.c.P.vilemaw && might(u, combatRole(u.G, u)) < might(v, combatRole(u.G, v)); })) return false;   // Vilemaw
    if (u.c.P.needsGearHere && u.G && !gearAtLoc(u.G, u.ctrl, u.loc)) return false;
    return true;
  }
  function gearAtLoc(G, pi, loc) {
    return G.players[pi].gear.some(function (g) { return (g.loc || 'base') === loc; }) ||
      G.units.some(function (v) { return v.ctrl === pi && v.loc === loc && (v.equips.length || v.animatedGear); });
  }
  function equipBonus(u) {
    var G = u.G;
    return u.equips.reduce(function (s, g) {
      var P = g.c.P, b = P.equipBonus || 0;
      if (P.freshBonus && G && g.attachTurn === G.turnNo) b += P.freshBonus;                       // Brutalizer
      if (P.levelBonus && G && G.players[u.ctrl].xp >= P.levelBonus.level) b += P.levelBonus.n;   // Soul Sword
      if (P.pairBonus && G && u.loc !== 'base' && unitsAt(G, u.loc, u.ctrl).length === 2) b += P.pairBonus;   // Hand Hammer
      if (P.copyBest && G) { var cb = G.units.filter(function (v) { return v !== u && v.ctrl === u.ctrl && !v.dead; }).reduce(function (m2, v) { return Math.max(m2, v.c.might || 0); }, 0); b += Math.max(0, cb - (u.c.might || 0)); }   // Shady Spectacles (copies Might only)
      return s + b;
    }, 0);
  }
  function might(u, role) {
    var k = kwOf(u);
    var m = (u.mightOverride != null ? u.mightOverride : (u.c.might || 0)) + u.buff + u.temp + equipBonus(u) + (u.empowered && u.c.P.empoweredMight || 0) + (u.G ? auraMight(u.G, u) : 0) +
      (u.c.P.bonusMight && u.G ? u.c.P.bonusMight(u.G, u) : 0);
    if (role === 'att') m += (k.assault || 0) + (u.tempAssault || 0);
    if (role === 'def') m += (k.shield || 0) + (u.combatShield || 0) + (u.G && u.shieldTurn === u.G.turnNo ? 1 : 0) + (u.G && u.loc !== 'base' ? u.G.players[u.ctrl].gear.reduce(function (s3, g) { return s3 + (g.loc === u.loc && g.c.P.shieldHere ? g.c.P.shieldHere : 0); }, 0) : 0);
    var G0 = u.G;
    if (G0 && u.loc !== 'base') {
      var bn = norm(G0.bfs[u.loc].c.name);
      if (bn === 'trifarianwarcamp') m += 1;
      if (bn === 'packedamphitheater' && u.c.supertype === 'Champion') m += 1;
      m += brushBonus(u);   // Ivern's Brush
      if (role === 'def' && unitsAt(G0, u.loc, u.ctrl).length === 1) {
        if (bn === 'forbiddingwaste') m -= 2;
        var lg = G0.players[u.ctrl].legend.c;
        if (lg && lg.P.defendAloneBonus) m += lg.P.defendAloneBonus;
      }
    }
    if (u.stun && G0 && G0.units.some(function (v) { return v.ctrl !== u.ctrl && !v.dead && v.loc === u.loc && v.c.P.leonaShrink; })) m = Math.min(m, Math.max(1, m - 8));   // Leona, Zealot
    return Math.max(0, m);
  }
  function auraMight(G, u) {
    var p = G.players[u.ctrl];
    return G.units.reduce(function (s, v) {
      if (v.ctrl !== u.ctrl || v.dead) return s;
      if (v !== u && v.c.P.auraOthers) s += v.c.P.auraOthers;
      if (v !== u && v.c.P.auraHere && v.loc === u.loc) s += v.c.P.auraHere;        // Garen, Commander; Darius, Executioner
      if (v.c.P.aurok && v.empowered && u.empowered) s += 2;                          // Aurok General
      return s;
    }, 0) + (p ? p.gear.reduce(function (s, g) { return s + (g.c.P.wardAura || 0); }, 0) : 0) +   // Ephemeral Ward
      (p && u.buff && p.standTurn === G.turnNo ? 1 : 0);                                            // Stand United
  }
  function unitValue(u) { return (u.c.energy || 0) + might(u) + (u.c.power || 0) * 0.5; }
  function cardDomains(c) { return (c.domain || []).filter(function (d) { return d !== 'Colorless'; }); }
  function unitsAt(G, loc, pi) { return G.units.filter(function (u) { return u.loc === loc && (pi == null || u.ctrl === pi); }); }
  function bfName(G, i) { return G.bfs[i].c.name; }
  function locName(G, loc) { return loc === 'base' ? 'base' : bfName(G, loc); }

  function log(G, msg, pi) {
    G.log.push({ t: msg, p: pi == null ? -1 : pi, turn: G.turnNo });
    if (G.onLog) G.onLog(msg, pi);
  }

  /* ---------------- game setup ---------------- */
  async function newGame(deckA, deckB, opts) {
    opts = opts || {};
    var rnd = opts.rnd || Math.random;
    var G = { players: [], units: [], bfs: [], active: 0, playedThisTurn: 0, playedBy: [0, 0], turnNo: 0, log: [], winner: null, rnd: rnd, onLog: opts.onLog || null, maxTurns: opts.maxTurns || 0,
      aiLevel: opts.aiLevel || [AI_LEVEL, AI_LEVEL] };
    [deckA, deckB].forEach(function (d, pi) {
      var main = d.cards.slice();
      var ci = d.championCard ? main.indexOf(d.championCard) : -1;
      if (ci >= 0) main.splice(ci, 1);
      var runeDeck = [];
      Object.keys(d.runes).forEach(function (k) { for (var i = 0; i < d.runes[k]; i++) runeDeck.push(k); });
      var p = {
        pi: pi, name: (opts.names || ['You', 'AI'])[pi], deck: shuffle(main.map(inst), rnd), deckDef: d, hand: [], trash: [],
        runeDeck: shuffle(runeDeck, rnd), runes: [], points: 0, xp: 0, scored: {}, turns: 0,
        legend: { c: d.legendCard, exhausted: false, used: {}, empowered: false }, G: G, champion: d.championCard ? inst(d.championCard) : null, gear: [], hidden: [], readyRunesEOT: 0
      };
      G.players.push(p);
    });
    G.bfs = [deckA, deckB].map(function (d) { var k = Math.floor(rnd() * d.bfCards.length), pick = d.bfPick ? findCard(d.bfPick).c : null; return { c: pick || d.bfCards[k], ctrl: null }; });   // bfPick: the deck always uses that battlefield
    G.players.forEach(function (p) { for (var i = 0; i < 4; i++) drawOne(G, p.pi, true); });
    G.human = opts.human != null ? opts.human : -1;
    G.ask = opts.ask || null;
    if (opts.onCreate) opts.onCreate(G);
    G.first = Math.floor(rnd() * 2);
    for (var mp = 0; mp < 2; mp++) await mulligan(G, (G.first + mp) % 2);
    G.active = G.first;
    log(G, (G.first === 0 ? G.players[0].name + ' go' : G.players[1].name + ' goes') + ' first. Battlefields: ' + bfName(G, 0) + ' and ' + bfName(G, 1) + '.');
    // Per-player stats used for the post-game tips.
    G.stats = [0, 1].map(function () { return { unspent: 0, idle: 0, attacks: 0, attacksWon: 0, attacksBounced: 0, attacksLost: 0, conquerPts: 0, holdPts: 0, otherPts: 0, unitsLost: 0, played: 0, turns: 0, emptyBfTurns: 0, cardsLeft: 0 }; });
    await startTurn(G);
    return G;
  }

  // Mulligan: set aside up to 2 cards from the opening hand, draw that many, then put the set-aside cards on the bottom of the deck.
  async function mulligan(G, pi) {
    var p = G.players[pi], aside = [], opening = p.hand.map(function (c) { return c.c.name; });
    while (aside.length < 2) {
      var hand = p.hand.filter(function (c) { return aside.indexOf(c) < 0; });
      var k = await ask(G, pi, { type: 'choice', title: 'Mulligan', text: 'Pick a card to set aside and redraw (' + (2 - aside.length) + ' left). Set-aside cards go to the bottom of your deck.',
        options: hand.map(function (c) { return c.c.name + (c.c.type === 'Unit' ? ' (' + (c.c.energy || 0) + ' energy, ' + (c.c.might || 0) + ' Might)' : ' (' + (c.c.energy || 0) + ' energy)'); }),
        cards: hand.map(function (c) { return c.c.name; }), optional: true, skipLabel: aside.length ? 'Keep the rest' : 'Keep this hand', auto: aiMulliganPick(G, pi, hand) });
      if (k == null || !hand[k]) break;
      aside.push(hand[k]);
    }
    event(G, { t: 'mulligan', pi: pi, hand: opening, aside: aside.map(function (c) { return c.c.name; }) });   // for the post-game coach
    if (!aside.length) return;
    aside.forEach(function (c) { p.hand.splice(p.hand.indexOf(c), 1); });
    for (var i = 0; i < aside.length; i++) drawOne(G, pi, true);
    shuffle(aside, G.rnd).forEach(function (c) { p.deck.push(c); });
    log(G, p.name + ' mulligan' + (pi === 0 ? '' : 's') + ' ' + aside.length + ' card' + (aside.length > 1 ? 's' : '') + (pi === 0 ? ' (' + aside.map(function (c) { return c.c.name; }).join(', ') + ')' : '') + '.', pi);
  }
  // AI mulligan: keep the cards the deck guide says pros keep; send back the guide's "toss" cards, then expensive cards.
  function aiMulliganPick(G, pi, hand) {
    var A = aiOf(G, pi), keep = A.mullN || {}, toss = A.tossN || {}, best = null, bv = 0;
    hand.forEach(function (c, i) {
      var nm = norm(c.c.name), e = c.c.energy || 0, v = 0;
      if (keep[nm]) return;
      if (toss[nm]) v = 3 + e * 0.1;
      else if (e >= 5) v = 1 + e * 0.1;
      else if (Object.keys(keep).length && e >= 4) v = 0.5 + e * 0.1;
      if (v > bv) { bv = v; best = i; }
    });
    return best;
  }

  /* ---------------- resources ---------------- */
  function drawOne(G, pi, silent) {
    var p = G.players[pi];
    // Burn out repeats while deck and trash stay empty, 1 point to the opponent each time (432.3)
    while (!p.deck.length && G.winner == null) {
      p.deck = shuffle(p.trash.splice(0), G.rnd);
      log(G, p.name + ' burned out: trash shuffled into a new deck, ' + G.players[opp(pi)].name + ' scores 1.', pi);
      addPoints(G, opp(pi), 1, p.name + ' burned out');
    }
    if (G.winner != null) return;
    p.hand.push(p.deck.shift());
    p.drawsTurn = (p.drawsTurn || 0) + 1;
    if (p.drawsTurn === 2 && p.gear.some(function (g) { return g.c.P.secondDrawBonus; })) p.jewelPending = (p.jewelPending || 0) + p.gear.filter(function (g) { return g.c.P.secondDrawBonus; }).length;
  }
  function draw(G, pi, n) {
    for (var i = 0; i < n && G.winner == null; i++) drawOne(G, pi);
    log(G, G.players[pi].name + ' draw' + (pi === 0 ? '' : 's') + ' ' + n + '.', pi);
  }
  function channel(G, pi, n, exhausted) {
    var p = G.players[pi], got = 0;
    for (var i = 0; i < n && p.runeDeck.length; i++) { p.runes.push({ d: p.runeDeck.shift(), ex: !!exhausted }); got++; }
    // Seraphic Wyvern: channel that many runes plus 1 exhausted rune instead
    if (got && G.units.some(function (v) { return v.ctrl === pi && v.c.P.extraChannel && !v.dead; }) && p.runeDeck.length) { p.runes.push({ d: p.runeDeck.shift(), ex: true }); got++; log(G, 'Seraphic Wyvern: +1 rune channelled exhausted.', pi); }
    return got;
  }
  function recycleRune(p, r) { var i = r ? p.runes.indexOf(r) : -1; if (i < 0) return false; p.runes.splice(i, 1); p.runeDeck.push(r.d); return true; }
  // Ready gear that can [Add] power of one of these domains (Seal of Discord).
  function powerGear(p, domains) { return p.gear.filter(function (g) { return !g.ex && g.c.P.addPower && (g.c.P.addPower === 'any' || domains.indexOf(g.c.P.addPower) >= 0); }); }
  // Energy you can spend now: ready runes, energy [Add]ed this turn (pool), and ready energy gear (Platewyrm Egg).
  function energyGear(p) { return p.gear.filter(function (g) { return !g.ex && g.c.P.addEnergy; }); }
  function energyAvail(p) {
    return p.runes.filter(function (r) { return !r.ex; }).length + (p.pool || 0) + legendShowdownEnergy(p) + crownguards(p).length * 2 +
      energyGear(p).reduce(function (s2, g) { return s2 + (g.empowered ? 2 : 1); }, 0);
  }
  // Diana, Scorn of the Moon: "exhaust: add 1 energy, spend it only during showdowns" - used automatically when paying in a showdown.
  // Lux, Crownguard: "exhaust: [Reaction] add 2 energy, spend it only on spells" - used automatically when paying for a spell.
  function crownguards(p) { return p.payingSpell && p.G ? p.G.units.filter(function (u) { return u.ctrl === p.pi && !u.ex && !u.dead && u.c.P.spellEnergy; }) : []; }
  function legendShowdownEnergy(p) { var L = p.legend; return L && L.c && L.c.P.autoEnergy === 'showdown' && !L.exhausted && p.inShowdown ? 1 : 0; }
  function poolPowerFor(p) { return (p.poolPower || 0) + (p.payingUnitOrGear ? (p.poolPowerUG || 0) : 0) + (p.payingSpell ? (p.poolPowerSpell || 0) : 0) + (p.payingGear ? (p.poolPowerGear || 0) : 0); }
  // Ornn / Kai'Sa: the legend's "exhaust: add 1 power for gear / for spells" is used automatically when paying for one
  // (like a Seal), instead of the AI firing it at the end of its turn with nothing to pay for.
  function legendAutoPower(p) {
    var L = p.legend, k = L && L.c && L.c.P.autoPower;
    return k && !L.exhausted && ((k === 'gear' && p.payingGear) || (k === 'spell' && p.payingSpell)) ? 1 : 0;
  }
  function useLegendAutoPower(G, pi) {
    var p = G.players[pi]; if (!legendAutoPower(p)) return false;
    p.legend.exhausted = true; log(G, p.legend.c.name + ' adds 1 power (' + (p.legend.c.P.autoPower === 'gear' ? 'gear' : 'spell') + ').', pi); return true;
  }
  var ALL_DOMAINS = ['Fury', 'Calm', 'Mind', 'Body', 'Chaos', 'Order'];
  function canPay(p, energy, power, domains) {
    if (!domains.length && power > 0) domains = ALL_DOMAINS;   // [C] on a card with no domain is processed as [A] (151.3)
    var ready = energyAvail(p);
    var match = p.runes.filter(function (r) { return domains.indexOf(r.d) >= 0; }).length + powerGear(p, domains).length + poolPowerFor(p) + legendAutoPower(p) +
      domains.reduce(function (s2, d) { return s2 + ((p.poolDom || {})[d] || 0); }, 0);
    return ready >= energy && match >= power;
  }
  function pay(G, pi, energy, power, domains) {
    var p = G.players[pi];
    if (!domains.length && power > 0) domains = ALL_DOMAINS;
    var isMatch = function (r) { return domains.indexOf(r.d) >= 0; };
    while (power > 0 && p.payingUnitOrGear && p.poolPowerUG > 0) { p.poolPowerUG--; power--; }
    while (power > 0 && p.payingSpell && p.poolPowerSpell > 0) { p.poolPowerSpell--; power--; }
    while (power > 0 && p.payingGear && p.poolPowerGear > 0) { p.poolPowerGear--; power--; }
    while (power > 0 && p.poolPower > 0) { p.poolPower--; power--; }
    domains.forEach(function (d) { while (power > 0 && p.poolDom && p.poolDom[d] > 0) { p.poolDom[d]--; power--; } });
    if (power > 0 && useLegendAutoPower(G, pi)) power--;
    var seals = powerGear(p, domains);
    seals.sort(function (a, b) { return (a.c.P.addPower === 'any') - (b.c.P.addPower === 'any'); });
    while (power > 0 && seals.length) {
      var g = seals.shift(); power--;
      if (g.c.P.consumed) { p.gear.splice(p.gear.indexOf(g), 1); log(G, 'A Gold token is spent for 1 power.', pi); }
      else { g.ex = true; log(G, g.c.name + ' adds ' + g.c.P.addPower + ' power.', pi); }
    }
    while (energy > 0 && p.pool > 0) { p.pool--; energy--; }
    var cgs = crownguards(p), runesUp = p.runes.filter(function (r) { return !r.ex; }).length + (p.pool || 0);
    while (energy > runesUp && cgs.length) { var cg = cgs.shift(); cg.ex = true; energy = Math.max(0, energy - 2); log(G, cg.c.name + ' adds 2 energy for the spell.', pi); }
    if (energy > 0 && legendShowdownEnergy(p)) { p.legend.exhausted = true; energy--; log(G, p.legend.c.name + ' adds 1 energy (showdown).', pi); }
    energyGear(p).forEach(function (g) {
      if (energy <= 0) return;
      var n = g.empowered ? 2 : 1; g.ex = true; energy = Math.max(0, energy - n);
      log(G, g.c.name + ' adds ' + n + ' energy.', pi);
    });
    for (var i = 0; i < energy; i++) {
      var ready = p.runes.filter(function (r) { return !r.ex; });
      var exMatch = p.runes.filter(function (r) { return r.ex && isMatch(r); }).length;
      // exhaust matching runes first when they'll be recycled for power anyway
      ready.sort(function (a, b) { return exMatch < power ? (isMatch(b) - isMatch(a)) : (isMatch(a) - isMatch(b)); });
      if (!ready.length) break; // nothing left to exhaust (e.g. a cost reduction already counted)
      ready[0].ex = true;
    }
    for (var j = 0; j < power; j++) {
      var cand = p.runes.filter(isMatch).sort(function (a, b) { return b.ex - a.ex; });
      recycleRune(p, cand[0]);
    }
  }
  // Baron Pit: battlefield token added by Baron Nashor. "Units can move here from anywhere." It stays if Baron dies.
  var BARON_PIT = { name: 'Baron Pit', type: 'Battlefield', supertype: 'Token', domain: ['Colorless'], energy: 0, power: 0, rich: '', plain: 'Units can move here from anywhere.', tags: [],
    P: { lines: [{ text: 'Units can move here from anywhere.', sim: true }], kw: {}, trig: {}, spell: [], legendActs: [], legendTrig: {} } };
  var GOLD = { name: 'Gold', type: 'Gear', supertype: 'Token', domain: ['Colorless'], energy: 0, power: 0, rich: '', plain: '', tags: [],
    P: { lines: [{ text: 'Kill this, exhaust: add 1 power of any domain (used automatically when you pay).', sim: true }], kw: {}, trig: {}, spell: [], legendActs: [], legendTrig: {}, addPower: 'any', consumed: true } };
  // Energy cost after Legion and similar reductions. from === 'hidden' means played from face down (0 energy).
  function spellTargetsFriendly(c) { return (c.P.spell || []).some(function (e) { return e.t && (e.t.sel === 'friendly' || e.t.sel === 'any'); }); }
  function cardCost(c, accel, G, pi, from) {
    var e = c.energy || 0, pw = c.power || 0;
    if (G && c.P.costMod) e = Math.max(0, e + c.P.costMod(G, pi));
    if (G && c.P.powerMod) pw = Math.max(0, pw + c.P.powerMod(G, pi));
    if (G && c.type === 'Spell') G.players[opp(pi)].gear.forEach(function (g) { if (g.c.P.helm) { e += 1; if (g.empowered) pw += 1; } });   // Helm of Suppression
    if (G && c.type === 'Gear' && c.supertype !== 'Token' && G.players[pi].gearTurn !== G.turnNo &&
        G.bfs.some(function (b) { return b.ctrl === pi && norm(b.c.name) === 'ornnsforge'; })) e = Math.max(0, e - 1);
    var disc = G && G.players[pi].discountNext;
    if (disc && disc.turn === G.turnNo) { e = Math.max(0, e - disc.energy); pw = Math.max(0, pw - disc.power); }
    var ekn = G && c.type === 'Unit' && G.players[pi].ekkoNext;   // Ekko, Boy Who Shattered Time
    if (ekn && ekn.turn === G.turnNo) { e = Math.max(0, e - 2); pw = Math.max(0, pw - 1); }
    if (G && (c.tags || []).indexOf('Dragon') >= 0 && e > 1 && G.units.some(function (u) { return u.ctrl === pi && !u.dead && u.c.P.dragonDiscount; })) e = Math.max(1, e - 2);   // Herald of Scales
    if (G && c.type === 'Spell' && pw > 0 && spellTargetsFriendly(c) && G.bfs.some(function (b, i) { return bfNorm(G, i) === 'sandswepttomb' && unitsAt(G, i, pi).length; })) pw--;   // Sandswept Tomb (approx.)
    if (G && c.P.jhinCheap && G.players[pi].bigSpellTurn === G.turnNo) { e = 0; pw = 1; }   // Jhin, Meticulous Killer: play me for 1 Mind power
    if (G && c.P.shockBlast && (G.units.some(function (u) { return u.ctrl === pi && !u.dead && u.empowered; }) || G.players[pi].legend.empowered)) e = Math.max(0, e - 2);
    if (G && c.type === 'Spell' && G.units.some(function (u) { return u.ctrl === pi && !u.dead && u.empowered && u.c.P.researcherDiscount; })) { if (e > 1) e = Math.max(1, e - 1); if (pw > 0) pw--; }   // Applied Researchers
    if (G && c.type === 'Spell' && e > 1) G.units.forEach(function (u) { if (u.ctrl === pi && !u.dead && u.loc !== 'base' && u.c.P.apprentice && e > 1) e--; });   // Eager Apprentice
    if (from === 'trash' && c.P.trashCost) { e = c.P.trashCost.energy; pw = c.P.trashCost.power; }
    if (from === 'hidden') { e = 0; pw = 0; }
    if (accel) { e += 1; pw += 1; }
    // Vex, Cheerless: while she's in combat, friendly spells cost [1][A] less (min 1 energy), enemy spells [1][A] more
    if (G && c.type === 'Spell' && G.combatAt != null) {
      G.units.forEach(function (v) {
        if (v.dead || v.loc !== G.combatAt || norm(v.c.name) !== 'vexcheerless') return;
        if (v.ctrl === pi) { if (e > 1) e = Math.max(1, e - 1); pw = Math.max(0, pw - 1); } else { e += 1; pw += 1; }
      });
    }
    return { energy: e, power: pw, domains: cardDomains(c) };
  }

  /* ---------------- scoring ---------------- */
  // Every point goes through here so the log (and the UI pop-up) can say who scored, why, and the new total.
  // Every XP gain goes through here: it logs the new total and announces Level thresholds reached.
  function levelCards(G, pi) {
    var d = G.players[pi].deckDef, seen = {}, out = [];
    (d ? d.cards.concat(d.championCard ? [d.championCard] : []) : []).forEach(function (c) { if (c.P.levelKw && !seen[c.name]) { seen[c.name] = 1; out.push({ name: c.name, level: c.P.levelKw.level, kw: Object.keys(c.P.levelKw.kw) }); } });
    return out.sort(function (a, b) { return a.level - b.level; });
  }
  function gainXp(G, pi, n, src) {
    var p = G.players[pi], before = p.xp;
    p.xp += n;
    log(G, '⬆ ' + p.name + ' +' + n + ' XP — ' + src + '  (total ' + p.xp + ' XP)', pi);
    levelCards(G, pi).forEach(function (lc) {
      if (before < lc.level && p.xp >= lc.level) log(G, '⬆ Level ' + lc.level + ' reached: ' + lc.name + ' now has ' + lc.kw.map(function (k) { return k[0].toUpperCase() + k.slice(1); }).join(' and ') + '.', pi);
    });
  }
  function addPoints(G, pi, n, why) {
    if (G.winner != null) return;
    var p = G.players[pi];
    if (G.units.some(function (v) { return v.ctrl !== pi && !v.dead && v.loc !== 'base' && v.c.P.noOppScore; })) { log(G, 'Tianna Crownguard: ' + p.name + " can't score points.", pi); return; }
    p.points = p.points + n;   // not capped: a player needs 8+ AND more points than the opponent to win (140-141, 474)
    log(G, '★ ' + p.name + ' +' + n + ' point' + (n > 1 ? 's' : '') + (why ? ' — ' + why : '') + '  (' + p.points + '/' + WIN + ')', pi);
    event(G, { t: 'pts', pi: pi, n: n, why: why || '' });
    if (G.stats) { var st = G.stats[pi]; if (/^conquered/.test(why || '')) st.conquerPts += n; else if (/^held/.test(why || '')) st.holdPts += n; else st.otherPts += n; }
    if (p.points >= WIN && p.points > G.players[opp(pi)].points) { G.winner = pi; log(G, p.name + (pi === 0 ? ' win' : ' wins') + '!', pi); }
  }
  function scoreBf(G, pi, bi, how) {
    var p = G.players[pi];
    if (p.scored[bi] || G.winner != null) return;
    if (norm(G.bfs[bi].c.name) === 'forgottenmonument' && p.turns < 3) { log(G, '★ Forgotten Monument: ' + p.name + " can't score here until their third turn.", pi); return; }
    p.scored[bi] = true;
    if (how === 'conquer' && p.points === WIN - 1) {
      var all = G.bfs.every(function (b, i) { return i === bi || p.scored[i]; });
      if (!all) { log(G, '★ ' + p.name + ' can\'t take the final point by conquering (not every battlefield is scored this turn): draw 1 instead.', pi); drawOne(G, pi); return; }
    }
    var before = p.points;
    addPoints(G, pi, 1, (how === 'conquer' ? 'conquered ' : 'held ') + bfName(G, bi));
    if (how === 'hold' && p.points > before) { if (p.holdTurn !== G.turnNo) { p.holdTurn = G.turnNo; p.holdPts = 0; } p.holdPts++; }
    if (how === 'hold' && p.asheHeld && p.asheHeld.length) { p.asheHeld.splice(0).forEach(function (x) { p.hand.push(x); log(G, x.c.name + ' returns to ' + p.name + "'s hand (Ashe).", pi); }); }
    if (G.bfs[bi].orig) G.pendingBrush = { pi: pi, bi: bi };
  }

  /* ---------------- decisions ---------------- */
  // Ask the human (if this player is the human and the UI provided G.ask); otherwise use the automatic answer.
  // req: {type:'confirm', title, text, auto} -> bool, or {type:'target', title, text, cands:[uid], optional, auto} -> uid|null
  async function ask(G, pi, req) {
    if (G.ask && G.human === pi && G.winner == null) {
      var ans = await G.ask(req, pi);
      if (G.recordHuman && req.type !== 'combat' && req.type !== 'info') recordDecision(G, pi, { k: 'ask', type: req.type, title: req.title || '', text: req.text || '',
        options: req.options || (req.cands ? req.cands.map(function (id) { var u = G.units.filter(function (x) { return x.uid === id; })[0]; return u ? u.c.name : String(id); }) : null),
        human: ans == null ? null : ans, bot: req.auto == null ? null : req.auto });
      return ans;
    }
    return req.auto;
  }
  async function confirm(G, pi, title, text, auto) {
    return !!(await ask(G, pi, { type: 'confirm', title: title, text: text, auto: auto !== false }));
  }

  /* ---------------- scripted legends ---------------- */
  // Legends whose text the generic parser can't handle. Each one simulates its printed abilities.
  function anyRuneCount(p) { return p.runes.length; }
  function recycleAnyRune(p) { recycleRune(p, p.runes.slice().sort(function (a, b) { return b.ex - a.ex; })[0]); }
  // Power of any domain ("rainbow"): added power first, then Seal/Gold gear, then recycle runes.
  function anyPowerAvail(p) {
    var dom = Object.keys(p.poolDom || {}).reduce(function (s2, k) { return s2 + p.poolDom[k]; }, 0);
    return p.runes.length + (p.poolPower || 0) + dom + (p.payingUnitOrGear ? (p.poolPowerUG || 0) : 0) + (p.payingSpell ? (p.poolPowerSpell || 0) : 0) + (p.payingGear ? (p.poolPowerGear || 0) : 0) + p.gear.filter(function (g) { return !g.ex && g.c.P.addPower; }).length + legendAutoPower(p);
  }
  function payAnyPower(G, pi, n, why) {
    var p = G.players[pi];
    for (var i = 0; i < n; i++) {
      if (p.payingUnitOrGear && p.poolPowerUG > 0) { p.poolPowerUG--; continue; }
      if (p.payingSpell && p.poolPowerSpell > 0) { p.poolPowerSpell--; continue; }
      if (p.payingGear && p.poolPowerGear > 0) { p.poolPowerGear--; continue; }
      if (p.poolPower > 0) { p.poolPower--; continue; }
      var dk = Object.keys(p.poolDom || {}).filter(function (k) { return p.poolDom[k] > 0; })[0];
      if (dk) { p.poolDom[dk]--; continue; }
      if (useLegendAutoPower(G, pi)) continue;
      var g = p.gear.filter(function (x) { return !x.ex && x.c.P.addPower; }).sort(function (a, b) { return !!a.c.P.consumed - !!b.c.P.consumed; })[0];
      if (g) {
        if (g.c.P.consumed) { p.gear.splice(p.gear.indexOf(g), 1); log(G, 'A Gold token is spent for 1 power' + (why ? ' (' + why + ')' : '') + '.', pi); }
        else { g.ex = true; log(G, g.c.name + ' adds ' + g.c.P.addPower + ' power' + (why ? ' (' + why + ')' : '') + '.', pi); }
        continue;
      }
      if (p.runes.length) recycleAnyRune(p);
    }
  }
  var KENNEN = {
    // When you play a card from anywhere other than your hand (here: the champion zone), empower me.
    onPlayCard: function (G, pi, from) {
      var L = G.players[pi].legend;
      if (from === 'hand') return;
      if (!L.empowered) { L.empowered = true; log(G, '✦ ' + L.c.name + ' is empowered (you played a card from ' + ({ champion: 'your champion zone', hidden: 'face down', trash: 'your trash' }[from] || 'outside your hand') + ').', pi); }
      else log(G, L.c.name + ' is already empowered.', pi);
    },
    acts: [{
      label: 'Disempower me, exhaust: give a unit [Assault 2] this turn', energy: 0, exhaust: true, timing: 'action',
      req: function (G, pi, L) { return L.empowered ? null : 'Kennen must be empowered first (play a card from your champion zone).'; },
      effs: [{ op: 'assault', n: 2, t: { sel: 'friendly', where: null } }],
      pay: function (G, pi, L) { L.empowered = false; }
    }]
  };
  var AKALI = {
    acts: [{
      id: 'empower', label: 'Empower me (3 energy + 1 power)', energy: 3, power: 1, powerAny: true, exhaust: false,
      req: function (G, pi, L) { return L.empowered ? 'Already empowered.' : null; },
      effs: [], pay: function (G, pi, L) { L.empowered = true; log(G, '✦ ' + L.c.name + ' is empowered.', pi); }
    }, {
      label: 'Exhaust: on your turn, move a friendly unit in this showdown to base (and ready it if I\'m empowered)', energy: 0, exhaust: true, timing: 'action',
      req: function (G, pi) { return G.active !== pi ? 'Only on your turn.' : G.showdownAt == null ? 'Only during a showdown.' : null; },
      getEffs: function (G, pi, L) {
        var e = [{ op: 'tobase', t: { sel: 'friendly', where: 'here' } }];
        if (L.empowered) e.push({ op: 'ready', t: { sel: 'it' } });
        return e;
      }
    }]
  };
  var IRELIA = {
    // When you choose a friendly unit, you may exhaust me and pay 1 power to ready it.
    onChoose: async function (G, pi, u) {
      var p = G.players[pi], L = p.legend;
      if (L.exhausted || !anyPowerAvail(p) || u.dead || u.ctrl !== pi) return;
      // AI: only worth it on your own turn outside combat, when the readied unit can still move.
      var later = G.showdownAt == null || kwOf(u).ganking || unitsAt(G, 'base', opp(pi)).some(function (x) { return !x.ex; });   // it can still move, or defend
      if (!(await confirm(G, pi, L.c.name, 'Exhaust Irelia and recycle 1 rune to ready ' + u.c.name + '?', u.ex && G.active === pi && later && G.players[pi].runes.length >= 4))) return;
      L.exhausted = true; payAnyPower(G, pi, 1, L.c.name); u.ex = false;
      log(G, L.c.name + ': recycled a rune to ready ' + u.c.name + '.', pi);
    },
    // When you conquer, you may pay 1 energy to ready me.
    on: {
      conquer: async function (G, pi) {
        var p = G.players[pi], L = p.legend;
        if (!L.exhausted || !energyAvail(p) > 0) return;
        if (!(await confirm(G, pi, L.c.name, 'Pay 1 energy to ready Irelia?', true))) return;
        pay(G, pi, 1, 0, []); L.exhausted = false; L.used = {}; log(G, L.c.name + ' readies.', pi);
      }
    }
  };
  async function leblancTrigger(G, pi, ctx) {
    var p = G.players[pi], L = p.legend, loc = ctx.loc;
    if (L.exhausted || !p.hand.length || loc == null) return;
    var others = unitsAt(G, loc);
    if (!others.length) return;
    var worst = p.hand.slice().sort(function (a, b) { return (a.c.energy || 0) - (b.c.energy || 0); })[0];
    var best = others.slice().sort(function (a, b) { return unitValue(b) - unitValue(a); })[0];
    if (noUnitsPlayedAt(G, loc)) return;
    if (!(await confirm(G, pi, L.c.name, 'Discard a card and exhaust LeBlanc to play a ready Reflection at ' + bfName(G, loc) + ' that copies a unit there (it has Temporary)?', true))) return;
    // the player picks the discard (the AI defaults to its cheapest card)
    G.cardsHint = p.hand; var di = await choose(G, pi, L.c.name, 'Choose a card to discard', p.hand.map(function (x) { return x.c.name; }), false, p.hand.indexOf(worst));
    if (di != null && p.hand[di]) worst = p.hand[di];
    var pick = await ask(G, pi, { type: 'target', title: L.c.name, text: 'Choose a unit to copy', cands: others.map(function (u) { return u.uid; }), optional: false, auto: best.uid });
    var src = others.filter(function (u) { return u.uid === pick; })[0] || best;
    p.hand.splice(p.hand.indexOf(worst), 1); p.trash.push(worst);
    L.exhausted = true;
    var r = makeUnit(G, pi, src.c, UID++, loc, true, true);
    r.kwx = { temporary: true }; r.reflection = true;
    log(G, p.name + ' discard' + (pi === 0 ? '' : 's') + ' ' + worst.c.name + '; a Reflection of ' + src.c.name + ' appears at ' + bfName(G, loc) + '.', pi);
  }
  var LEBLANC = { on: { conquer: leblancTrigger, hold: leblancTrigger } };
  var JAYCE = {
    acts: [{
      label: 'Empower me (2 energy + 2 power)', energy: 2, power: 2, exhaust: false,
      req: function (G, pi, L) { return L.empowered ? 'Already empowered.' : null; },
      effs: [], pay: function (G, pi, L) { L.empowered = true; log(G, '✦ ' + L.c.name + ' is empowered.', pi); }
    }, {
      label: '1 energy, exhaust: ready a gear (2 gear if empowered)', energy: 1, exhaust: true,
      req: function (G, pi) { return G.players[pi].gear.some(function (g) { return g.ex && !g.token; }) ? null : 'You have no exhausted gear.'; },
      getEffs: function (G, pi, L) { return [{ op: 'readyGear', n: L.empowered ? 2 : 1 }]; }
    }]
  };
  var AZIR = {
    flags: { sandWeaponmaster: true },
    acts: [{
      label: '1 energy, exhaust: play a 2 Might Sand Soldier to your base', energy: 1, exhaust: true,
      req: function (G, pi) { return G.players[pi].equipTurn === G.turnNo ? null : 'Use only if you\'ve played an Equipment this turn.'; },
      effs: [{ op: 'token', count: 1, ready: false, might: 2, name: 'Sand Soldier', kw: {}, here: false }]
    }]
  };
  var MASTERYI = { flags: { defendAloneBonus: 2 } };
  var REKSAI = {
    on: {
      conquer: async function (G, pi) {
        var p = G.players[pi], L = p.legend;
        if (L.exhausted || !p.deck.length) return;
        if (!(await confirm(G, pi, L.c.name, "Exhaust Rek'Sai to reveal the top 2 cards of your deck and maybe play one?", true))) return;
        L.exhausted = true;
        await revealAndPlay(G, pi, 2, 0, L.c.name, 'recycle');
      }
    }
  };
  var LEGEND_SCRIPTS = {
    jaycedefenderoftomorrow: JAYCE, aziremperorofthesands: AZIR, masteryiwujubladesman: MASTERYI, reksaivoidburrower: REKSAI,
    heartofthetempest: KENNEN, yordlekennenheartofthetempest: KENNEN,
    akalirogueassassin: AKALI, rogueassassin: AKALI,
    ireliabladedancer: IRELIA,
    leblancdeceiver: LEBLANC
  };

  /* ---------------- scripted spells & gear ---------------- */
  async function choose(G, pi, title, text, options, optional, auto) {
    if (!options.length) return null;
    var hint = G.cardsHint; G.cardsHint = null;
    var cards = hint && hint.length === options.length ? hint.map(function (x) { return x && x.c ? x.c.name : null; }) : null;
    var r = await ask(G, pi, { type: 'choice', title: title, text: text, options: options, cards: cards, optional: !!optional, auto: auto == null ? (optional ? null : 0) : auto });
    return r == null ? null : r;
  }
  function destinations(G, u) {
    var d = [];
    if (u.loc !== 'base') d.push('base');
    G.bfs.forEach(function (b, i) { if (i !== u.loc) d.push(i); });
    return d;
  }
  // Move a unit by an effect (no exhaust). Arriving at a battlefield works like a normal move for its controller.
  // Jinx, Rebel: when you discard one or more cards, ready me and give me +1 Might this turn.
  async function discarded(G, pi) {
    var js = G.units.filter(function (u) { return u.ctrl === pi && !u.dead && u.c.P.onDiscard; });
    for (var i = 0; i < js.length; i++) { var was = js[i].ex; js[i].ex = false; js[i].temp += 1; log(G, js[i].c.name + ': you discarded, ready and +1 Might this turn.', pi); if (was) await becameReady(G, js[i]); }
  }
  // Super Mega Death Rocket!: when you conquer, you may discard 1 to return this from your trash to your hand.
  async function rocketReturn(G, pi) {
    var p = G.players[pi], r = p.trash.filter(function (x) { return x.c.P.rocket; })[0];
    if (!r || !p.hand.length || G.winner != null) return;
    var worst = p.hand.slice().sort(function (a, b) { return (a.c.energy || 0) - (b.c.energy || 0); })[0];
    if (!(await confirm(G, pi, r.c.name, 'Discard 1 to return ' + r.c.name + ' from your trash to your hand?', (worst.c.energy || 0) <= 3))) return;
    await applyEffect(G, pi, { op: 'discard', n: 1 }, [], { srcName: r.c.name });
    p.trash.splice(p.trash.indexOf(r), 1); p.hand.push(r); log(G, r.c.name + ' returns from the trash to hand.', pi);
  }
  // Meticulous Restorationist / Forbidden Technique: when you play a card costing 7+ energy, they may be played from your trash.
  // A gear died (not by its Temporary cleanup, which handles this itself): [Deathknell] gear effects (Sprite Fountain).
  async function gearDied(G, q, g) {
    if (g && g.c.P.gearDeathknell && G.winner == null) await resolveEffects(G, q, g.c.P.gearDeathknell, { src: null, loc: 'base', srcName: g.c.name });
  }
  async function bigCardHooks(G, pi, c) {
    if ((c.energy || 0) < 7 || G.winner != null) return;
    var p = G.players[pi];
    var rs = p.trash.filter(function (x) { return x.c.P.restorer; });
    for (var i = 0; i < rs.length; i++) {
      if (!canPay(p, 0, 1, ['Order']) || !(await confirm(G, pi, rs[i].c.name, 'Pay 1 Order power to play ' + rs[i].c.name + ' from your trash?', true))) break;
      pay(G, pi, 0, 1, ['Order']); p.trash.splice(p.trash.indexOf(rs[i]), 1); await castFrom(G, pi, rs[i], 0, false, rs[i].c.name);
    }
    var ft = p.trash.filter(function (x) { return x.c.P.forbiddenTech; })[0];
    if (ft && canPay(p, 1, 2, ['Fury']) && unitsOf(G, pi).some(function (u) { return u.ex; }) && (await confirm(G, pi, ft.c.name, 'Pay 1 energy + 2 Fury power to play ' + ft.c.name + ' from your trash (ready a unit; then banish it)?', true))) {
      pay(G, pi, 1, 2, ['Fury']); p.trash.splice(p.trash.indexOf(ft), 1); log(G, ft.c.name + ' is played from the trash and banished.', pi);
      await resolveEffects(G, pi, ft.c.P.spell, { src: null, loc: null, srcName: ft.c.name });
    }
  }
  async function effectMove(G, u, dest) {
    var pi = u.ctrl;
    leaveBonus(G, u);
    u.movedFrom = u.loc; u.loc = dest;
    log(G, u.c.name + ' moves to ' + locName(G, dest) + '.', pi);
    updateControl(G);
    await fireUnit(G, u, 'move'); if (dest !== 'base') await fireUnit(G, u, 'moveBf');
    if (dest !== 'base' && !u.dead && G.winner == null) {
      var enemies = unitsAt(G, dest, opp(pi));
      if (enemies.length) await combat(G, pi, dest, [u], enemies);
      else if (G.bfs[dest].ctrl !== pi) await conquer(G, pi, dest, [u]);
    }
  }
  async function moveChosen(G, pi, u, title) {
    var ds = destinations(G, u);
    var auto = G.windHint && G.windHint.u === u && ds.indexOf(G.windHint.dest) >= 0 ? ds.indexOf(G.windHint.dest) : u.ctrl === pi ? ds.indexOf(ds.filter(function (d) { return d !== 'base' && G.bfs[d].ctrl !== pi && !unitsAt(G, d, opp(pi)).length; })[0]) : ds.indexOf('base');
    var k = await choose(G, pi, title, 'Move ' + u.c.name + ' to:', ds.map(function (d) { return d === 'base' ? (u.ctrl === pi ? 'Your base' : 'Its base') : bfName(G, d); }), false, auto < 0 ? 0 : auto);
    if (k == null) return;
    await effectMove(G, u, ds[k]);
  }
  function reflectionOf(G, pi, src, loc) {
    if (noUnitsPlayedAt(G, loc)) return null;
    var r = makeUnit(G, pi, src.c, UID++, loc, true, true);
    r.kwx = { temporary: true }; r.reflection = true;
    return r;
  }
  // Rockfall Path: "Units can't be played here" (cards, tokens, Reflections, free plays).
  function noUnitsPlayedAt(G, loc) { return loc != null && loc !== 'base' && G.bfs[loc] && bfNorm(G, loc) === 'rockfallpath'; }
  // [Repeat]: after the spell resolves, pay the Repeat cost to resolve it again. Ezreal, Prodigy makes optional additional
  // costs 1 energy or 1 power cheaper (we take the power off first: paying power recycles a rune).
  function repeatCost(G, pi, c) {
    var rp = c.P.repeat; if (!rp) return null;
    var e = rp.energy != null ? rp.energy : rp, pw = rp.power || 0, d = rp.domain ? [rp.domain] : [];
    if (hasEzreal(G, pi)) { if (pw > 0) pw--; else e = Math.max(0, e - 1); }
    return { energy: e, power: pw, domains: pw ? d : [], domain: rp.domain };
  }
  async function offerRepeat(G, pi, c) {
    var p = G.players[pi], rc = repeatCost(G, pi, c);
    if (!rc || G.winner != null || !canPay(p, rc.energy, rc.power, rc.domains)) return;
    var want = evalEffects(G, pi, c.P.spell, { src: null, loc: null }).value >= 1.5;
    if (!(await confirm(G, pi, c.name, 'Pay ' + rc.energy + ' energy' + (rc.power ? ' + ' + rc.power + ' ' + rc.domain + ' power' : '') + (hasEzreal(G, pi) ? ' (Ezreal: 1 cheaper)' : '') + ' to repeat ' + c.name + '?', want))) return;
    pay(G, pi, rc.energy, rc.power, rc.domains); log(G, p.name + ' repeat' + (pi === 0 ? '' : 's') + ' ' + c.name + '.', pi);
    await resolveEffects(G, pi, c.P.spell, { src: null, loc: null, srcName: c.name, noReact: true, spell: { c: c } });
  }
  async function playFree(G, pi, card, loc, title, paid) {
    var c = card.c, p = G.players[pi];
    // Baron Nashor played by an effect (The Harrowing, ...): he still adds the Baron Pit and enters there.
    var pitNew = false;
    if (c.P.baronPit && !G.bfs.some(function (b) { return norm(b.c.name) === 'baronpit'; })) {
      G.bfs.push({ c: BARON_PIT, ctrl: null }); loc = G.bfs.length - 1; pitNew = true;
      log(G, 'Baron Nashor adds the Baron Pit battlefield.', pi);
    }
    if (noUnitsPlayedAt(G, loc)) { log(G, title + ": units can't be played to Rockfall Path, so " + c.name + ' is not played.', pi); return null; }
    var u = makeUnit(G, pi, c, card.iid, loc, !!c.P.kw.entersready, false);
    log(G, title + ': ' + p.name + ' play' + (pi === 0 ? '' : 's') + ' ' + c.name + ' to ' + locName(G, loc) + (paid ? '' : ' for free') + '.', pi);

    G.playedThisTurn++; G.playedBy[pi]++;
    var lsc = p.legend.c && p.legend.c.P.script;
    if (lsc && lsc.onPlayCard) lsc.onPlayCard(G, pi, 'elsewhere');
    await unitEntered(G, pi, u, 'elsewhere');
    await fireLegend(G, pi, 'playUnit', { loc: loc });
    await resolveEffects(G, pi, playEffects(c), { src: u, loc: loc, srcName: c.name });
    if (loc !== 'base' && !u.dead && G.winner == null) {
      var enemies = unitsAt(G, loc, opp(pi));
      if (enemies.length) await combat(G, pi, loc, [u], enemies);
      else if (G.bfs[loc].ctrl !== pi) await contest(G, pi, loc);
    }
    return u;
  }
  var OPS = {
    mark: async function () {},
    burn: async function (G, pi, e, tg, ctx) { var n = burn(G, pi, e.n); log(G, (ctx.srcName || 'Effect') + ': ' + G.players[pi].name + ' burn' + (pi === 0 ? '' : 's') + ' ' + n + ' (top of deck to trash).', pi); },
    gold: async function (G, pi, e, tg, ctx) { addGold(G, pi, e.n || 1, ctx.srcName); },
    pull: async function (G, pi, e, tg, ctx) {
      var u = tg[0], dest = ctx.src ? ctx.src.loc : ctx.loc;
      if (!u || dest == null || dest === 'base') return;
      u.loc = dest; updateControl(G);
      log(G, (ctx.srcName || 'Effect') + ' pulls ' + u.c.name + ' to ' + bfName(G, dest) + '.', pi);
    },
    lookUnit: async function (G, pi, e, tg, ctx) {
      var p = G.players[pi], top = p.deck.splice(0, e.n), units = top.filter(function (x) { return x.c.type === 'Unit'; });
      var k = null;
      if (units.length) {
        var v = units.map(function (x) { return (x.c.energy || 0) + (x.c.might || 0); });
        G.cardsHint = units; k = await choose(G, pi, ctx.srcName, 'Top ' + e.n + ': ' + top.map(function (x) { return x.c.name; }).join(', ') + '. Reveal a unit and draw it?', units.map(function (x) { return x.c.name; }), true, v.indexOf(Math.max.apply(null, v)));
      }
      var got = k != null ? units[k] : null;
      if (got) { p.hand.push(got); log(G, (ctx.srcName || 'Effect') + ': ' + p.name + ' reveal' + (pi === 0 ? '' : 's') + ' and draw' + (pi === 0 ? '' : 's') + ' ' + got.c.name + '.', pi); }
      top.forEach(function (x) { if (x !== got) p.deck.push(x); });
    },
    fromHand: async function (G, pi, e, tg, ctx) {
      var p = G.players[pi], units = p.hand.filter(function (x) { return x.c.type === 'Unit' && canPay(p, 0, x.c.power || 0, cardDomains(x.c)); });
      if (!units.length) return;
      var v = units.map(function (x) { return (x.c.energy || 0) + (x.c.might || 0); });
      G.cardsHint = units; var k = await choose(G, pi, ctx.srcName, 'Play a unit from your hand to your base, ignoring its Energy cost (you pay its power):', units.map(function (x) { return x.c.name; }), false, v.indexOf(Math.max.apply(null, v)));
      if (k == null) return;
      var card = units[k];
      pay(G, pi, 0, card.c.power || 0, cardDomains(card.c));
      p.hand.splice(p.hand.indexOf(card), 1);
      await playFree(G, pi, card, 'base', ctx.srcName);
    },
    revealHand: async function (G, pi, e, tg, ctx) {
      var o = G.players[opp(pi)];
      log(G, (ctx.srcName || 'Effect') + ': ' + o.name + "'s hand is " + (o.hand.map(function (x) { return x.c.name; }).join(', ') || 'empty') +
        (o.hidden.length ? '; face-down: ' + o.hidden.map(function (h) { return h.card.c.name + ' at ' + bfName(G, h.loc); }).join(', ') : '') + '.', pi);
    },
    drawIfAlone: async function (G, pi, e, tg, ctx) { if (ctx.diedAlone) { drawOne(G, pi); log(G, (ctx.srcName || 'Effect') + ' died alone: draw 1.', pi); } },
    grantFlow: async function (G, pi, e, tg, ctx) {
      var p = G.players[pi], spells = p.trash.filter(function (x) { return x.c.type === 'Spell'; });
      if (!spells.length) return;
      var v = spells.map(function (x) { return x.c.energy || 0; });
      G.cardsHint = spells; var k = await choose(G, pi, ctx.srcName, 'Give a spell in your trash Flow (cast it again this turn from the Trash for its cost):', spells.map(function (x) { return x.c.name + ' (' + (x.c.energy || 0) + ' energy)'; }), false, v.indexOf(Math.max.apply(null, v)));
      if (k == null) return;
      spells[k].tempFlow = { energy: spells[k].c.energy || 0, power: spells[k].c.power || 0 };
      log(G, (ctx.srcName || 'Effect') + ': ' + spells[k].c.name + ' gains Flow this turn.', pi);
    },
    shrinkAll: async function (G, pi, e) {
      G.units.filter(function (u) { return u.ctrl !== pi; }).forEach(function (u) { var m = might(u); var d = Math.min(e.n, Math.max(0, m - 1)); u.temp -= d; });
      log(G, 'Enemy units get -' + e.n + ' Might this turn (minimum 1).', pi);
    },
    drawIfMight: async function (G, pi, e, tg, ctx) {
      var tot = unitsOf(G, pi).filter(function (u) { return u !== ctx.src; }).reduce(function (s2, u) { return s2 + might(u); }, 0);
      if (tot >= e.n) { drawOne(G, pi); log(G, (ctx.srcName || 'Effect') + ': your other units have ' + tot + ' Might, draw 1.', pi); }
    },
    swapLoc: async function (G, pi, e, tg, ctx) {
      var me = ctx.src, u = tg[0];
      if (!me || !u || me === u) return;
      var a = me.loc; me.movedFrom = me.loc; u.movedFrom = u.loc; me.loc = u.loc; u.loc = a; updateControl(G);
      log(G, me.c.name + ' and ' + u.c.name + ' swap places.', pi);
      await fireUnit(G, me, 'move'); await fireUnit(G, u, 'move');
    },
    fizz: async function (G, pi, e, tg, ctx) {
      var p = G.players[pi], spells = p.trash.filter(function (x) { return x.c.type === 'Spell' && (x.c.energy || 0) <= 3 && x.c.P.spell.length && !x.c.P.counter && canPay(p, 0, x.c.power || 0, cardDomains(x.c)); });
      if (!spells.length) return;
      var v = spells.map(function (x) { return evalEffects(G, pi, x.c.P.spell, { src: null, loc: null }).value; });
      G.cardsHint = spells; var k = await choose(G, pi, ctx.srcName, 'Play a spell (3 energy or less) from your trash for free (you pay its power)? It is recycled after.', spells.map(function (x) { return x.c.name; }), true, Math.max.apply(null, v) >= 1.5 ? v.indexOf(Math.max.apply(null, v)) : null);
      if (k == null) return;
      var card = spells[k];
      pay(G, pi, 0, card.c.power || 0, cardDomains(card.c));
      p.trash.splice(p.trash.indexOf(card), 1);
      log(G, (ctx.srcName || 'Effect') + ': ' + p.name + ' cast' + (pi === 0 ? '' : 's') + ' ' + card.c.name + ' from the trash.', pi);
      var sc = p.legend.c && p.legend.c.P.script; if (sc && sc.onPlayCard) sc.onPlayCard(G, pi, 'trash');
      var fctx = { src: null, loc: null, srcName: card.c.name, spell: card, caster: pi };
      if (await reactTo(G, opp(pi), fctx, null)) fctx.countered = true;
      else { await resolveEffects(G, pi, card.c.P.spell, fctx); if (!fctx.countered) await offerRepeat(G, pi, card.c); }
      if (fctx.countered === 'hand') p.hand.push(card); else p.deck.push(card);   // recycled after it's played
      if (!fctx.countered) { await fireLegend(G, pi, 'playSpell', { spellCard: card.c }); await spellPlayedHooks(G, pi); }
    },
    empowerTemp: async function (G, pi, e, tg, ctx) { tg.forEach(function (u) { if (!u.empowered) { u.empowered = true; u.tempEmpowered = true; } }); log(G, '✦ ' + (ctx.srcName || 'Effect') + ' empowers ' + tg[0].c.name + ' until end of turn.', pi); },
    predict: async function (G, pi, e, tg, ctx) {
      var p = G.players[pi];
      if (!p.deck.length) return;
      var top = p.deck[0];
      if (await confirm(G, pi, ctx.srcName || 'Predict', 'Predict: the top card of your deck is ' + top.c.name + '. Recycle it (put it on the bottom)?', (top.c.energy || 0) > 5)) { p.deck.push(p.deck.shift()); log(G, p.name + ' recycle' + (pi === 0 ? '' : 's') + ' the top card (Predict).', pi); }
    },
    // Hwei, Brooding Painter: when I move, draw 1, then discard 1; spell -> draw 1, gear -> ready up to 2 runes, unit -> +3 Might this turn.
    hwei: async function (G, pi, e, tg, ctx) {
      var p = G.players[pi], n0 = p.trash.length;
      drawOne(G, pi); log(G, (ctx.srcName || 'Hwei') + ': draw 1.', pi);
      await applyEffect(G, pi, { op: 'discard', n: 1 }, [], ctx);
      if (p.trash.length === n0) return;
      var d = p.trash[p.trash.length - 1].c;
      if (d.type === 'Spell') { drawOne(G, pi); log(G, (ctx.srcName || 'Hwei') + ': discarded a spell, draw 1.', pi); }
      else if (d.type === 'Gear') { var ex = p.runes.filter(function (r) { return r.ex; }).slice(0, 2); ex.forEach(function (r) { r.ex = false; }); log(G, (ctx.srcName || 'Hwei') + ': discarded a gear, ready ' + ex.length + ' rune' + (ex.length === 1 ? '' : 's') + '.', pi); }
      else if (d.type === 'Unit' && ctx.src && !ctx.src.dead) { ctx.src.temp += 3; log(G, (ctx.srcName || 'Hwei') + ': discarded a unit, +3 Might this turn.', pi); }
    },
    // Yasuo's legend: move a friendly unit (even exhausted) from base to a battlefield it can take, or home from a battlefield.
    yasuoMove: async function (G, pi, e, tg, ctx) {
      var mine = G.units.filter(function (u) { return u.ctrl === pi && !u.dead && !u.noMove; }); if (!mine.length) return;
      var pl = yasuoPlan(G, pi);
      var k = await choose(G, pi, ctx.srcName || 'Yasuo', 'Move which friendly unit to or from its base?', mine.map(function (u) { return u.c.name + ' (' + locName(G, u.loc) + ')'; }), true, pl ? mine.indexOf(pl.u) : null);
      if (k == null) return;
      var u = mine[k], dests = u.loc === 'base' ? G.bfs.map(function (b, i) { return i; }).filter(function (i) { return !noUnitsPlayedAt(G, i) || true; }) : ['base'];
      var dk = dests.length > 1 ? await choose(G, pi, ctx.srcName || 'Yasuo', 'Move ' + u.c.name + ' to:', dests.map(function (d) { return locName(G, d); }), false, pl && pl.u === u ? Math.max(0, dests.indexOf(pl.loc)) : 0) : 0;
      var dest = dests[dk == null ? 0 : dk];
      await effectMove(G, u, dest);
      if (dest !== 'base' && !u.dead && G.winner == null && G.active === pi && G.showdownAt == null) {
        var en = unitsAt(G, dest, opp(pi));
        if (en.length) await combat(G, pi, dest, unitsAt(G, dest, pi), en);
        else if (G.bfs[dest].ctrl !== pi) await contest(G, pi, dest);
      }
    },
    // Yasuo, Remorseful: when I attack, deal damage equal to my Might to an enemy unit here.
    mightStrike: async function (G, pi, e, tg, ctx) {
      var u = ctx.src; if (!u || u.dead || ctx.loc == null) return;
      var foes = unitsAt(G, ctx.loc, opp(pi)).filter(function (v) { return !v.dead && !v.shrouded && v.c.P.untargetable !== 'always'; }); if (!foes.length) return;
      var m = might(u), kill = foes.filter(function (v) { return might(v, 'def') - (v.damage || 0) <= m; }).sort(function (a, b) { return unitValue(b) - unitValue(a); });
      var best = kill[0] || foes.slice().sort(function (a, b) { return unitValue(b) - unitValue(a); })[0];
      var id = await ask(G, pi, { type: 'target', title: u.c.name, text: 'Deal ' + m + ' to an enemy unit here', cands: foes.map(function (v) { return v.uid; }), optional: false, auto: best.uid });
      var t2 = foes.filter(function (v) { return v.uid === id; })[0] || best;
      t2.damage += m; log(G, u.c.name + ' deals ' + m + ' to ' + t2.c.name + '.', pi); await checkDeaths(G);
    },
    // Adaptatron: when I conquer, you may kill a gear; if you do, buff me.
    adaptKill: async function (G, pi, e, tg, ctx) {
      var u = ctx.src; if (!u || u.dead) return;
      var cand = []; G.players.forEach(function (pl, q) { pl.gear.forEach(function (g) { cand.push({ g: g, pl: pl, q: q }); }); });
      if (!cand.length) return;
      var en = cand.filter(function (x) { return x.q !== pi; }).sort(function (a, b) { return (b.g.c.energy || 0) - (a.g.c.energy || 0); });
      var auto = en.length ? cand.indexOf(en[0]) : (!u.buff ? cand.indexOf(cand.filter(function (x) { return x.g.c.supertype === 'Token'; })[0]) : -1);
      var k = await choose(G, pi, u.c.name, 'Kill a gear to buff ' + u.c.name + '?', cand.map(function (x) { return x.g.c.name + (x.q === pi ? ' (yours)' : ' (enemy)'); }), true, auto >= 0 ? auto : null);
      if (k == null) return;
      var x = cand[k]; x.pl.gear.splice(x.pl.gear.indexOf(x.g), 1); if (x.g.c.supertype !== 'Token') x.pl.trash.push(x.g);
      if (!u.buff) u.buff = 1; log(G, u.c.name + ' kills ' + x.g.c.name + ' and is buffed.', pi); await gearDied(G, x.pl.pi, x.g);
    },
    // Last Breath: ready a friendly unit; it deals damage equal to its Might to an enemy unit at a battlefield.
    lastBreath: async function (G, pi, e, tg, ctx) {
      var mine = G.units.filter(function (u) { return u.ctrl === pi && !u.dead; }); if (!mine.length) return;
      var foes = G.units.filter(function (v) { return v.ctrl !== pi && !v.dead && v.loc !== 'base' && !v.shrouded && v.c.P.untargetable !== 'always'; });
      var best = mine.slice().sort(function (a, b) { return might(b) - might(a) || a.ex - b.ex; })[0];
      var k = await choose(G, pi, ctx.srcName || 'Last Breath', 'Ready which friendly unit?', mine.map(function (u) { return u.c.name + ' (' + might(u) + ')'; }), false, mine.indexOf(best));
      var u = mine[k == null ? 0 : k]; var was = u.ex; u.ex = false; log(G, (ctx.srcName || 'Last Breath') + ' readies ' + u.c.name + '.', pi);
      if (was) await becameReady(G, u);
      if (!foes.length) return;
      var m = might(u), kill = foes.filter(function (v) { return might(v, 'def') - (v.damage || 0) <= m; }).sort(function (a, b) { return unitValue(b) - unitValue(a); });
      var tgt = kill[0] || foes.slice().sort(function (a, b) { return unitValue(b) - unitValue(a); })[0];
      var id = await ask(G, pi, { type: 'target', title: ctx.srcName || 'Last Breath', text: u.c.name + ' deals ' + m + ' to an enemy unit at a battlefield', cands: foes.map(function (v) { return v.uid; }), optional: false, auto: tgt.uid });
      var t2 = foes.filter(function (v) { return v.uid === id; })[0] || tgt;
      t2.damage += m; log(G, u.c.name + ' deals ' + m + ' to ' + t2.c.name + '.', pi); await checkDeaths(G);
    },
    // Wind and Ghosts: a unit at a battlefield with 3 Might or less is banished; otherwise returned to its owner's hand.
    windGhosts: async function (G, pi, e, tg, ctx) {
      var foes = G.units.filter(function (v) { return !v.dead && v.loc !== 'base' && (v.ctrl === pi || (!v.shrouded && v.c.P.untargetable !== 'always')); });
      if (!foes.length) return;
      var en = foes.filter(function (v) { return v.ctrl !== pi; }).sort(function (a, b) { return unitValue(b) - unitValue(a); });
      var id = await ask(G, pi, { type: 'target', title: ctx.srcName || 'Wind and Ghosts', text: 'Choose a unit at a battlefield: banish it if it has 3 Might or less, otherwise return it to hand', cands: foes.map(function (v) { return v.uid; }), optional: false, auto: (en[0] || foes[0]).uid });
      var u = foes.filter(function (v) { return v.uid === id; })[0] || en[0] || foes[0];
      removeUnit(G, u); u.dead = true;
      if (might(u) <= 3) log(G, (ctx.srcName || 'Wind and Ghosts') + ' banishes ' + u.c.name + '.', pi);
      else { if (!u.token) G.players[u.owner].hand.push({ iid: u.iid, c: u.c }); log(G, (ctx.srcName || 'Wind and Ghosts') + ' returns ' + u.c.name + ' to hand.', pi); }
      updateControl(G);
    },


    // Gem Jammer: give a unit Ganking this turn.
    gemJam: async function (G, pi, e, tg, ctx) {
      var us = unitsOf(G, pi).filter(function (u) { return u !== ctx.src; }); if (!us.length) us = unitsOf(G, pi); if (!us.length) return;
      var t = us.sort(function (a, b) { return (b.loc !== 'base') - (a.loc !== 'base') || might(b) - might(a); })[0];
      t.turnKw = { turn: G.turnNo, kw: { ganking: true } }; log(G, (ctx.srcName || 'Gem Jammer') + ': ' + t.c.name + ' gains Ganking this turn.', pi);
    },
    // Jhin, Murderous Artist: when I move, add 1 energy and 1 power of any domain.
    // Yasuo, Windrider: the third time he moves in a turn, score 1 point.
    // Curtain Call: choose modes (each once): draw 1 / deal 2 to a unit at a battlefield / deal 3 to a unit at a base / -4 Might to a unit at a battlefield.
    // First mode free; Repeat for 1 energy, then 1 power, then 1 energy + 1 power.
    curtainCall: async function (G, pi, e, tg, ctx) {
      var p = G.players[pi], used = {}, extra = [[0, 0], [1, 0], [0, 1], [1, 1]];
      var modes = [
        { k: 'draw', label: 'Draw 1', effs: [{ op: 'draw', n: 1 }], v: function () { return 1.2; } },
        { k: 'bf', label: 'Deal 2 to a unit at a battlefield', effs: [{ op: 'deal', n: 2, t: T('enemy', 'bf') }], v: function () { return G.units.some(function (u) { return u.ctrl !== pi && !u.dead && u.loc !== 'base' && might(u) - u.damage <= 2; }) ? 3 : 0.5; } },
        { k: 'base', label: 'Deal 3 to a unit at a base', effs: [{ op: 'deal', n: 3, t: T('enemy', 'inbase') }], v: function () { return G.units.some(function (u) { return u.ctrl !== pi && !u.dead && u.loc === 'base' && might(u) - u.damage <= 3; }) ? 3 : 0.3; } },
        { k: 'shrink', label: 'Give a unit at a battlefield -4 Might this turn', effs: [{ op: 'might', n: -4, t: T('enemy', 'bf') }], v: function () { return G.showdownAt != null && unitsAt(G, G.showdownAt, opp(pi)).length ? 2.5 : 0; } }];
      for (var r = 0; r < 4 && G.winner == null; r++) {
        var c = extra[r], left = modes.filter(function (m) { return !used[m.k]; });
        if (!left.length || (r > 0 && !canPay(p, c[0], c[1], []))) break;
        var best = left.slice().sort(function (a, b) { return b.v() - a.v(); })[0];
        var wantMore = r === 0 || best.v() >= 1.2;
        var k = await choose(G, pi, ctx.srcName || 'Curtain Call', r === 0 ? 'Choose a mode:' : 'Repeat (pay ' + (c[0] ? '1 energy' : '') + (c[0] && c[1] ? ' + ' : '') + (c[1] ? '1 power' : '') + ') for another mode?', left.map(function (m) { return m.label; }), r > 0, wantMore ? left.indexOf(best) : null);
        if (k == null) break;
        if (r > 0) { if (c[1]) payAnyPower(G, pi, 1, ctx.srcName || 'Curtain Call'); if (c[0]) pay(G, pi, c[0], 0, []); }
        used[left[k].k] = 1;
        await resolveEffects(G, pi, left[k].effs, ctx);
      }
    },
    loot: async function (G, pi, e, tg, ctx) {
      var p = G.players[pi]; if (!p.hand.length) return;
      var w = reanimDiscard(G, pi, p.hand.slice().sort(function (a, b) { return ((a.c.energy || 0) + (a.c.power || 0)) - ((b.c.energy || 0) + (b.c.power || 0)); })[0]);
      G.cardsHint = p.hand; var k = await choose(G, pi, ctx.srcName || 'Discard', 'Discard a card, then draw 1:', p.hand.map(function (x) { return x.c.name; }), false, p.hand.indexOf(w));
      var x = p.hand.splice(k == null ? 0 : k, 1)[0]; p.trash.push(x); drawOne(G, pi); log(G, (ctx.srcName || 'Effect') + ': discard ' + x.c.name + ', draw 1.', pi);
    },
    // Lost to the Sands: deal 4 to a unit at a battlefield, or kill a gear.
    lostSands: async function (G, pi, e, tg, ctx) {
      var unitT = G.units.some(function (u) { return u.ctrl !== pi && !u.dead && u.loc !== 'base'; }), gearT = G.players[opp(pi)].gear.length || G.units.some(function (u) { return u.ctrl !== pi && u.equips.length; });
      var k = await choose(G, pi, ctx.srcName || 'Lost to the Sands', 'Choose one:', ['Deal 4 to a unit at a battlefield', 'Kill a gear'], false, unitT || !gearT ? 0 : 1);
      await resolveEffects(G, pi, k === 1 ? [{ op: 'killGear' }] : [{ op: 'deal', n: 4, t: T('enemy', 'bf') }], ctx);
    },
    // Downwell: return all units and gear to their owners' hands (tokens cease to exist).
    downwell: async function (G, pi, e, tg, ctx) {
      G.units.slice().forEach(function (u) { if (u.dead) return; removeUnit(G, u); u.dead = true; (u.equips || []).forEach(function (g) { G.players[g.owner != null ? g.owner : u.owner].hand.push({ iid: g.iid, c: g.c }); }); if (!u.token) G.players[u.owner].hand.push({ iid: u.iid, c: u.c }); });
      G.players.forEach(function (q) { q.gear.splice(0).forEach(function (g) { if (g.c.supertype !== 'Token') q.hand.push({ iid: g.iid, c: g.c }); }); });
      updateControl(G); log(G, (ctx.srcName || 'Downwell') + ': all units and gear return to their owners\' hands.', pi);
    },
    // Mindsplitter: look at the opponent's hand and make them discard a card you choose.
    mindsplit: async function (G, pi, e, tg, ctx) {
      var o = G.players[opp(pi)]; if (!o.hand.length) return;
      var best = o.hand.slice().sort(function (a, b) { return ((b.c.energy || 0) + (b.c.power || 0)) - ((a.c.energy || 0) + (a.c.power || 0)); })[0];
      G.cardsHint = o.hand;
      var k = await choose(G, pi, ctx.srcName || 'Mindsplitter', 'Their hand: choose a card for them to discard.', o.hand.map(function (x) { return x.c.name; }), false, o.hand.indexOf(best));
      var x = o.hand.splice(k == null ? 0 : k, 1)[0]; o.trash.push(x); log(G, (ctx.srcName || 'Mindsplitter') + ': ' + o.name + ' discard' + (opp(pi) === 0 ? '' : 's') + ' ' + x.c.name + '.', pi);
    },
    // Keeper's Verdict: an enemy unit at a battlefield goes to the top or bottom of its owner's Main Deck (owner chooses: top).
    verdict: async function (G, pi, e, tg, ctx) {
      tg.forEach(function (u) { removeUnit(G, u); u.dead = true; if (!u.token) G.players[u.owner].deck.unshift({ iid: u.iid, c: u.c }); log(G, (ctx.srcName || "Keeper's Verdict") + ': ' + u.c.name + ' goes on top of its owner\'s deck.', pi); });
      updateControl(G);
    },
    // Burn Away: banish a unit with 3 Might or less, or a gear; then burn 2.
    burnAway: async function (G, pi, e, tg, ctx) {
      var us = G.units.filter(function (u) { return u.ctrl !== pi && !u.dead && might(u) <= 3; }).sort(function (a, b) { return unitValue(b) - unitValue(a); });
      var gs = []; G.players[opp(pi)].gear.forEach(function (g) { gs.push({ g: g, host: null }); }); G.units.forEach(function (u) { if (u.ctrl !== pi) u.equips.forEach(function (g) { gs.push({ g: g, host: u }); }); });
      var opts = us.map(function (u) { return u.c.name + ' (' + locName(G, u.loc) + ')'; }).concat(gs.map(function (x) { return x.g.c.name + ' (gear)'; }));
      if (opts.length) {
        var k = await choose(G, pi, ctx.srcName || 'Burn Away', 'Banish a unit with 3 Might or less, or a gear:', opts, false, 0);
        k = k == null ? 0 : k;
        if (k < us.length) { var u = us[k]; removeUnit(G, u); u.dead = true; updateControl(G); log(G, (ctx.srcName || 'Burn Away') + ' banishes ' + u.c.name + '.', pi); }
        else { var x = gs[k - us.length]; if (x.host) x.host.equips.splice(x.host.equips.indexOf(x.g), 1); else G.players[opp(pi)].gear.splice(G.players[opp(pi)].gear.indexOf(x.g), 1); log(G, (ctx.srcName || 'Burn Away') + ' banishes ' + x.g.c.name + '.', pi); }
      }
      var n = burn(G, pi, 2); log(G, (ctx.srcName || 'Burn Away') + ': burn ' + n + '.', pi);
    },
    // Facebreaker: stun a friendly unit and an enemy unit at the same battlefield.
    facebreaker: async function (G, pi, e, tg, ctx) {
      var spots = G.bfs.map(function (b, i) { return i; }).filter(function (i) { return unitsAt(G, i, pi).length && unitsAt(G, i, opp(pi)).length; });
      if (!spots.length) return;
      var bi = G.showdownAt != null && spots.indexOf(G.showdownAt) >= 0 ? G.showdownAt : spots[0];
      var mine = unitsAt(G, bi, pi).sort(function (a, b) { return might(a) - might(b); })[0], foe = unitsAt(G, bi, opp(pi)).sort(function (a, b) { return might(b) - might(a); })[0];
      mine.stun = Math.max(mine.stun || 0, 1); mine.stunTurn = G.turnNo; foe.stun = Math.max(foe.stun || 0, 1); foe.stunTurn = G.turnNo;
      log(G, (ctx.srcName || 'Facebreaker') + ' stuns ' + mine.c.name + ' and ' + foe.c.name + '.', pi);
    },
    // Mel, Defiant Soul: when empowered, banish an enemy unit at a battlefield with 3 Might or less (and Mel's legend empowers).
    melBanish: async function (G, pi, e, tg, ctx) {
      if (ctx.src) { ctx.src.empowered = true; log(G, '✦ ' + ctx.src.c.name + ' is empowered.', pi); }
      await melEmpowered(G, pi);
      var us = G.units.filter(function (u) { return u.ctrl !== pi && !u.dead && u.loc !== 'base' && might(u) <= 3; }).sort(function (a, b) { return unitValue(b) - unitValue(a); });
      if (!us.length) return;
      G.cardsHint = us;
      var k = await choose(G, pi, ctx.srcName || 'Mel', 'Banish an enemy unit at a battlefield (3 Might or less):', us.map(function (u) { return u.c.name + ' (' + locName(G, u.loc) + ')'; }), false, 0);
      var u = us[k == null ? 0 : k]; removeUnit(G, u); u.dead = true; updateControl(G); log(G, (ctx.srcName || 'Mel') + ' banishes ' + u.c.name + '.', pi);
    },
    empowerMel: async function (G, pi, e, tg, ctx) { if (ctx.src) { ctx.src.empowered = true; log(G, '✦ ' + ctx.src.c.name + ' is empowered.', pi); } await melEmpowered(G, pi); },
    // Qiyana, Victorious: when I conquer, draw 1 or channel 1 rune exhausted.
    qiyana: async function (G, pi, e, tg, ctx) {
      var p = G.players[pi], k = await choose(G, pi, ctx.srcName || 'Qiyana', 'Choose one:', ['Draw 1', 'Channel 1 rune exhausted'], false, p.runes.length < 8 ? 1 : 0);
      if (k === 1) { var got = channel(G, pi, 1, true); log(G, (ctx.srcName || 'Qiyana') + ': channel ' + got + ' rune exhausted.', pi); } else { drawOne(G, pi); log(G, (ctx.srcName || 'Qiyana') + ': draw 1.', pi); }
    },
    // Jarvan IV, Martial Paragon: when I conquer, if a friendly gear with Deploy is here, channel 1 rune exhausted.
    jarvanChannel: async function (G, pi, e, tg, ctx) {
      var u = ctx.src; if (!u || u.loc === 'base') return;
      if (G.players[pi].gear.some(function (g) { return g.loc === u.loc && g.c.P.kw.deploy; })) { var got = channel(G, pi, 1, true); log(G, (ctx.srcName || 'Jarvan IV') + ': channel ' + got + ' rune exhausted (Deploy gear here).', pi); }
    },
    // Hextech Gauntlets: when the equipped unit conquers with 3+ excess damage, draw 1.
    excessDraw: async function (G, pi, e, tg, ctx) {
      if (G.excess && G.excess.turn === G.turnNo && G.excess.pi === pi && G.excess.n >= 3) { drawOne(G, pi); log(G, (ctx.srcName || 'Hextech Gauntlets') + ': 3+ excess damage, draw 1.', pi); }
    },
    readyOncePerTurn: async function (G, pi, e, tg, ctx) {
      var u = ctx.src; if (!u || u.dead || u.readyConqTurn === G.turnNo) return; u.readyConqTurn = G.turnNo;
      if (u.ex) { u.ex = false; log(G, u.c.name + ' readies (first conquer this turn).', pi); await becameReady(G, u); }
    },
    counterStrike: async function (G, pi, e, tg, ctx) {
      var us = unitsOf(G, pi); if (!us.length) return;
      var best = us.slice().sort(function (a, b) { return (b.damage || 0) - (a.damage || 0) || (G.showdownAt != null ? (b.loc === G.showdownAt) - (a.loc === G.showdownAt) : 0) || might(b) - might(a); })[0];
      var id = await ask(G, pi, { type: 'target', title: ctx.srcName || 'Counter Strike', text: 'Prevent the next damage to which unit this turn?', cands: us.map(function (u) { return u.uid; }), optional: false, auto: best.uid });
      var u = us.filter(function (x) { return x.uid === id; })[0] || best;
      u.prevent = { turn: G.turnNo, n: 99 }; log(G, (ctx.srcName || 'Counter Strike') + ': prevent the next damage to ' + u.c.name + ' this turn.', pi); await checkDeaths(G);
    },
    // Zed, From the Shadows: you may discard 1 as an additional cost; if you did, play a 0 Might Shadow Clone token.
    // (Simplified: the choice is made as I'm played.) The AI pays when it has another card to spare.
    zedFts: async function (G, pi, e, tg, ctx) {
      var p = G.players[pi]; if (!p.hand.length) return;
      var k = await choose(G, pi, ctx.srcName || 'Zed', 'Discard 1 to play a Shadow Clone?', ['Discard 1: play a Shadow Clone', 'Don\'t'], false, p.hand.length >= 2 || reanimDiscard(G, pi, null) ? 0 : 1);
      if (k !== 0) return;
      await resolveEffects(G, pi, [{ op: 'discard', n: 1 }, { op: 'token', count: 1, ready: false, might: 0, name: 'Shadow Clone', kw: {}, here: false }], ctx);
    },
    // Death Mark: burn 3, then play a 0 Might Shadow Clone.
    deathMark: async function (G, pi, e, tg, ctx) { var n = burn(G, pi, 3); log(G, (ctx.srcName || 'Death Mark') + ': burn ' + n + '.', pi); },
    // Ravenbloom Conservatory: when you defend here, reveal the top card: a spell goes to hand, otherwise recycle it.
    conservatory: async function (G, pi, e, tg, ctx) {
      var p = G.players[pi]; if (!p.deck.length) return;
      var top = p.deck.shift();
      if (top.c.type === 'Spell') { p.hand.push(top); log(G, 'Ravenbloom Conservatory: ' + top.c.name + ' goes to hand.', pi); } else { p.deck.push(top); log(G, 'Ravenbloom Conservatory: ' + top.c.name + ' is recycled.', pi); }
    },
    // Sea Monkey: you may pay 1 extra energy as you play it; if you did, buff it.
    seaMonkey: async function (G, pi, e, tg, ctx) {
      var p = G.players[pi], u = ctx.src; if (!u || !canPay(p, 1, 0, [])) return;
      if (!(await confirm(G, pi, ctx.srcName || 'Sea Monkey', 'Pay 1 more energy to buff Sea Monkey (+1 Might)?', true))) return;
      pay(G, pi, 1, 0, []); log(G, (ctx.srcName || 'Sea Monkey') + ': paid 1 more energy.', pi);
      await applyEffect(G, pi, { op: 'buff', t: { sel: 'self' } }, [u], ctx);
    },
    // Pakaa Protector: when I move, reveal the top card: a unit is drawn; otherwise trash it and I get +2 Might this turn.
    pakaa: async function (G, pi, e, tg, ctx) {
      var p = G.players[pi], u = ctx.src; if (!p.deck.length || !u) return;
      var top = p.deck[0];
      if (top.c.type === 'Unit') { p.deck.shift(); p.hand.push(top); log(G, (ctx.srcName || 'Pakaa Protector') + ' reveals ' + top.c.name + ': drawn.', pi); }
      else { p.deck.shift(); p.trash.push(top); u.temp += 2; log(G, (ctx.srcName || 'Pakaa Protector') + ' reveals ' + top.c.name + ': trashed, +2 Might this turn.', pi); }
    },
    // Fae Porter: when I move to a battlefield, you may pay 1 Chaos power to move another unit you control there too.
    faePorter: async function (G, pi, e, tg, ctx) {
      var p = G.players[pi], me = ctx.src; if (!me || me.loc === 'base' || !canPay(p, 0, 1, ['Chaos'])) return;
      var cands = G.units.filter(function (u) { return u.ctrl === pi && !u.dead && u !== me && u.loc !== me.loc && !u.noMove; });
      if (!cands.length) return;
      var en = unitsAt(G, me.loc, opp(pi)).reduce(function (s2, v) { return s2 + might(v, 'def'); }, 0);
      var have = unitsAt(G, me.loc, pi).reduce(function (s2, v) { return s2 + might(v, 'att'); }, 0);
      var pick = cands.filter(function (u) { return windNext(G, u); })[0] || (en && have <= en ? cands.slice().sort(function (a, b) { return might(b, 'att') - might(a, 'att'); }).filter(function (u) { return u.loc === 'base'; })[0] : null);
      G.cardsHint = cands;
      var k = await choose(G, pi, ctx.srcName || 'Fae Porter', 'Pay 1 Chaos power to move another unit you control here?', cands.map(function (u) { return u.c.name + ' (' + locName(G, u.loc) + ')'; }), true, pick ? cands.indexOf(pick) : null);
      if (k == null) return;
      var u = cands[k]; pay(G, pi, 0, 1, ['Chaos']);
      leaveBonus(G, u); u.movedFrom = u.loc; u.loc = me.loc; u.porterJoin = G.turnNo;
      log(G, (ctx.srcName || 'Fae Porter') + ': ' + u.c.name + ' moves here too.', pi);
      updateControl(G);
      await fireUnit(G, u, 'move'); await fireUnit(G, u, 'moveBf');
    },
    // The Syren: move a friendly unit at a battlefield to your base.
    syren: async function (G, pi, e, tg, ctx) {
      var mine = G.units.filter(function (u) { return u.ctrl === pi && !u.dead && u.loc !== 'base' && !u.noMove; }); if (!mine.length) return;
      var t = syrenTarget(G, pi);
      G.cardsHint = mine;
      var k = await choose(G, pi, ctx.srcName || 'The Syren', 'Move which unit to your base?', mine.map(function (u) { return u.c.name + ' (' + locName(G, u.loc) + ')'; }), false, t ? Math.max(0, mine.indexOf(t.u)) : 0);
      await effectMove(G, mine[k == null ? 0 : k], 'base');
    },
    windrider: async function (G, pi, e, tg, ctx) {
      var u = ctx.src; if (!u) return;
      if (u.moveTurn === G.turnNo && u.moveN === 3) addPoints(G, pi, 1, (ctx.srcName || 'Yasuo') + ' moved a third time this turn');
    },
    jhinAdd: async function (G, pi, e, tg, ctx) { var p = G.players[pi]; p.pool = (p.pool || 0) + 1; p.poolPower = (p.poolPower || 0) + 1; log(G, (ctx.srcName || 'Jhin') + ': add 1 energy and 1 power.', pi); },
    // Ki Barrier: prevent the next 7 damage to a unit this turn.
    kiBarrier: async function (G, pi, e, tg, ctx) { tg.forEach(function (u) { u.prevent = { turn: G.turnNo, n: 7 }; log(G, (ctx.srcName || 'Ki Barrier') + ': prevent the next 7 damage to ' + u.c.name + ' this turn.', pi); }); await checkDeaths(G); },
    // Shimmering Swimmer: may kill a friendly unit or gear as an extra cost; then deal 2 to a unit.
    swimmer: async function (G, pi, e, tg, ctx) {
      var p = G.players[pi], foes = G.units.filter(function (v) { return v.ctrl !== pi && !v.dead && !v.shrouded && v.c.P.untargetable !== 'always'; });
      if (!foes.length) return;
      var gold = p.gear.filter(function (g) { return g.c.supertype === 'Token'; })[0], tok = unitsOf(G, pi).filter(function (u) { return u !== ctx.src && (u.token || kwOf(u).temporary); })[0];
      if (!gold && !tok) return;
      if (!(await confirm(G, pi, ctx.srcName || 'Shimmering Swimmer', 'Kill ' + (gold ? gold.c.name : tok.c.name) + ' to deal 2 to a unit?', true))) return;
      if (gold) { p.gear.splice(p.gear.indexOf(gold), 1); log(G, gold.c.name + ' is killed.', pi); } else await killUnit(G, tok);
      var kill = foes.filter(function (v) { return might(v, 'def') - v.damage <= 2; }).sort(function (a, b) { return unitValue(b) - unitValue(a); })[0] || foes.sort(function (a, b) { return unitValue(b) - unitValue(a); })[0];
      var id = await ask(G, pi, { type: 'target', title: ctx.srcName || 'Shimmering Swimmer', text: 'Deal 2 to a unit', cands: foes.map(function (v) { return v.uid; }), optional: false, auto: kill.uid });
      var t = foes.filter(function (v) { return v.uid === id; })[0] || kill; t.damage += 2; log(G, (ctx.srcName || 'Shimmering Swimmer') + ' deals 2 to ' + t.c.name + '.', pi); await checkDeaths(G);
    },
    // Undertitan: give your other units +2 Might this turn.
    undertitan: async function (G, pi, e, tg, ctx) { var o = unitsOf(G, pi).filter(function (u) { return u !== ctx.src; }); o.forEach(function (u) { u.temp += 2; }); if (o.length) log(G, (ctx.srcName || 'Undertitan') + ': your other units get +2 Might this turn.', pi); },
    // Lacerate: choose a unit; disempower it; kill it if it has 3 Might or less.
    lacerate: async function (G, pi, e, tg, ctx) {
      var foes = G.units.filter(function (v) { return v.ctrl !== pi && !v.dead && !v.shrouded && v.c.P.untargetable !== 'always'; }); if (!foes.length) return;
      var mt = function (v) { return might(v) - (v.empowered && v.c.P.empoweredMight || 0); };
      var t = foes.filter(function (v) { return mt(v) <= 3; }).sort(function (a, b) { return unitValue(b) - unitValue(a); })[0] || foes.sort(function (a, b) { return mt(a) - mt(b); })[0];
      var id = await ask(G, pi, { type: 'target', title: ctx.srcName || 'Lacerate', text: 'Disempower a unit, then kill it if it has 3 Might or less', cands: foes.map(function (v) { return v.uid; }), optional: false, auto: t.uid });
      t = foes.filter(function (v) { return v.uid === id; })[0] || t;
      if (t.empowered) { t.empowered = false; log(G, t.c.name + ' is disempowered.', pi); }
      if (might(t) <= 3) { log(G, (ctx.srcName || 'Lacerate') + ' kills ' + t.c.name + '.', pi); await killUnit(G, t); } else log(G, t.c.name + ' has more than 3 Might and survives.', pi);
    },
    // Jarvan IV, Royal Heir: when I attack, you may move a unit you control to my battlefield (it joins the attack).
    jarvanRally: async function (G, pi, e, tg, ctx) {
      var u = ctx.src; if (!u || u.loc === 'base') return;
      var cands = unitsOf(G, pi).filter(function (v) { return v !== u && v.loc !== u.loc && !v.dead; }); if (!cands.length) return;
      var best = cands.sort(function (a, b) { return might(b) - might(a); })[0];
      var id = await ask(G, pi, { type: 'target', title: u.c.name, text: 'Move a unit you control to ' + bfName(G, u.loc) + '?', cands: cands.map(function (v) { return v.uid; }), optional: true, auto: best.uid });
      var m = cands.filter(function (v) { return v.uid === id; })[0]; if (!m) return;
      leaveBonus(G, m); m.movedFrom = m.loc; m.loc = u.loc; log(G, u.c.name + ': ' + m.c.name + ' moves to ' + bfName(G, u.loc) + ' and joins the attack.', pi);
      if (G.combatAtt && G.combatAtt.indexOf(m) < 0) G.combatAtt.push(m);
      updateControl(G);
    },
    // Divining Shells [Vision]: look at the top card of your deck; you may recycle it.
    vision: async function (G, pi, e, tg, ctx) {
      var p = G.players[pi], top = p.deck[0]; if (!top) return;
      var bad = (top.c.energy || 0) > energyAvail(p) + p.runes.length / 2 + 2;
      if (await confirm(G, pi, ctx.srcName || 'Vision', 'Top card: ' + top.c.name + '. Recycle it?', bad)) { p.deck.push(p.deck.shift()); log(G, (ctx.srcName || 'Vision') + ': recycle the top card.', pi); }
      else log(G, (ctx.srcName || 'Vision') + ': keep the top card.', pi);
    },
    // Dune Drake: when I attack, +2 Might this turn if there is a ready enemy unit here.
    duneDrake: async function (G, pi, e, tg, ctx) { var u = ctx.src; if (u && u.loc !== 'base' && unitsAt(G, u.loc, opp(pi)).some(function (v) { return !v.ex; })) { u.temp += 2; log(G, u.c.name + ': a ready enemy is here, +2 Might this turn.', pi); } },
    // Show of Strength: draw 1 for each of your Mighty units.
    showStrength: async function (G, pi, e, tg, ctx) { var n = unitsOf(G, pi).filter(function (u) { return might(u) >= 5; }).length; for (var i = 0; i < n; i++) drawOne(G, pi); log(G, (ctx.srcName || 'Show of Strength') + ': draw ' + n + '.', pi); },
    // Acceleration Gate: ready up to 4 units, gear and/or runes (AI: exhausted runes first, then units).
    accelGate: async function (G, pi, e, tg, ctx) {
      var p = G.players[pi], left = 4, rr = p.runes.filter(function (r) { return r.ex; }).slice(0, left); rr.forEach(function (r) { r.ex = false; }); left -= rr.length;
      var us = unitsOf(G, pi).filter(function (u) { return u.ex; }).sort(function (a, b) { return might(b) - might(a); }).slice(0, left);
      for (var i = 0; i < us.length; i++) { us[i].ex = false; await becameReady(G, us[i]); }
      log(G, (ctx.srcName || 'Acceleration Gate') + ': ready ' + rr.length + ' rune' + (rr.length === 1 ? '' : 's') + (us.length ? ' and ' + us.map(function (u) { return u.c.name; }).join(', ') : '') + '.', pi);
    },
    // Zed, Without a Sound: move me and a Shadow Clone you control to each other's locations.
    zedSwap: async function (G, pi, e, tg, ctx) {
      var z = ctx.src, cl = unitsOf(G, pi).filter(function (u) { return u.c.name === 'Shadow Clone' && u.loc !== z.loc; }).sort(function (a, b) { return (b.loc !== 'base') - (a.loc !== 'base'); })[0];
      if (!z || !cl) return;
      var a = z.loc, b = cl.loc; leaveBonus(G, z); leaveBonus(G, cl); z.movedFrom = a; cl.movedFrom = b; z.loc = b; cl.loc = a;
      log(G, z.c.name + ' and a Shadow Clone swap places: ' + z.c.name + ' to ' + locName(G, b) + '.', pi); updateControl(G);
      if (b !== 'base' && !z.dead) { var en = unitsAt(G, b, opp(pi)); if (en.length) await combat(G, pi, b, [z], en); else if (G.bfs[b].ctrl !== pi) await conquer(G, pi, b, [z]); }
    },
    // Forge of the Fluft: attach an Equipment you control to a unit you control (no Equip cost).
    forgeAttach: async function (G, pi, e, tg, ctx) {
      var p = G.players[pi], g = p.gear.filter(function (x) { return x.c.P.equip; }).sort(function (a, b) { return (b.c.P.equipBonus || 0) - (a.c.P.equipBonus || 0); })[0], us = unitsOf(G, pi);
      if (!g || !us.length) return;
      var host = us.sort(function (a, b) { return (b.loc !== 'base') - (a.loc !== 'base') || might(b) - might(a); })[0];
      var id = await ask(G, pi, { type: 'target', title: ctx.srcName || 'Forge of the Fluft', text: 'Attach ' + g.c.name + ' to which unit?', cands: us.map(function (u) { return u.uid; }), optional: false, auto: host.uid });
      host = us.filter(function (u) { return u.uid === id; })[0] || host;
      p.gear.splice(p.gear.indexOf(g), 1); host.equips.push(g); g.attachTurn = G.turnNo; log(G, (ctx.srcName || 'Forge of the Fluft') + ': ' + g.c.name + ' is attached to ' + host.c.name + '.', pi);
    },
    // The Ruination: kill all units.
    ruination: async function (G, pi, e, tg, ctx) {
      var all = G.units.filter(function (u) { return !u.dead; }); log(G, (ctx.srcName || 'The Ruination') + ': kill all units.', pi);
      for (var i = 0; i < all.length && G.winner == null; i++) if (!all[i].dead) await killUnit(G, all[i]);
      await checkDeaths(G);
    },
    // Ahri, Inquisitive: when I attack or defend, give an enemy unit here -2 Might this turn (minimum 1).
    ahriShrink: async function (G, pi, e, tg, ctx) {
      var u = ctx.src; if (!u || u.loc === 'base') return;
      var foes = unitsAt(G, u.loc, opp(pi)).filter(function (v) { return !v.dead && might(v) > 1; }); if (!foes.length) return;
      var t = foes.sort(function (a, b) { return might(b) - might(a); })[0], d = Math.min(e.n || 2, might(t) - 1);
      t.temp -= d; log(G, u.c.name + ' gives ' + t.c.name + ' -' + d + ' Might this turn.', pi);
    },
    // Chakram Dancer: give your other units here Shield this turn.
    chakram: async function (G, pi, e, tg, ctx) {
      var u = ctx.src; if (!u) return;
      var oth = unitsAt(G, u.loc, pi).filter(function (v) { return v !== u; }); oth.forEach(function (v) { v.shieldTurn = G.turnNo; });
      if (oth.length) log(G, u.c.name + ': your other units here get Shield this turn.', pi);
    },
    // Teemo, Strategist: reveal the top 5; deal 1 to an enemy unit here per card with Hidden; recycle them.
    teemoReveal: async function (G, pi, e, tg, ctx) {
      var u = ctx.src, p = G.players[pi]; if (!u || u.loc === 'base') return;
      var top = p.deck.splice(0, 5), n = top.filter(function (x) { return x.c.P.kw.hidden; }).length;
      top.forEach(function (x) { p.deck.push(x); });
      log(G, u.c.name + ' reveals ' + top.length + ' cards: ' + n + ' with Hidden.', pi);
      for (var i = 0; i < n && G.winner == null; i++) {
        var foes = unitsAt(G, u.loc, opp(pi)).filter(function (v) { return !v.dead; }); if (!foes.length) break;
        var kill = foes.filter(function (v) { return might(v, 'def') - v.damage <= 1; })[0] || foes.sort(function (a, b) { return unitValue(b) - unitValue(a); })[0];
        kill.damage += 1; log(G, u.c.name + ' deals 1 to ' + kill.c.name + '.', pi);
      }
      await checkDeaths(G);
    },
    // Bone Skewer: choose a battlefield; the opponent plays a unit from their hand (your pick) there, stunned.
    // AI: pull the best unit your units at that battlefield can beat; it then fights them (it deals no damage, being stunned).
    boneSkewer: async function (G, pi, e, tg, ctx) {
      var o = opp(pi), op = G.players[o], units = op.hand.filter(function (x) { return x.c.type === 'Unit'; }); if (!units.length) { log(G, (ctx.srcName || 'Bone Skewer') + ': no unit in hand.', pi); return; }
      var bfs = G.bfs.map(function (b, i) { return i; }), mineAt = function (i) { return unitsAt(G, i, pi).reduce(function (s2, v) { return s2 + might(v, 'def'); }, 0); };
      var bi = bfs.slice().sort(function (a, b) { return mineAt(b) - mineAt(a); })[0];
      var kb = await choose(G, pi, ctx.srcName || 'Bone Skewer', 'Choose a battlefield', bfs.map(function (i) { return bfName(G, i); }), false, bi);
      if (kb != null) bi = bfs[kb];
      var my = mineAt(bi), beat = units.filter(function (x) { return (x.c.might || 0) <= my; }).sort(function (a, b) { return (b.c.energy || 0) - (a.c.energy || 0); });
      var pick = beat[0] || units.slice().sort(function (a, b) { return (a.c.might || 0) - (b.c.might || 0); })[0];
      G.cardsHint = units; var k = await choose(G, pi, ctx.srcName || 'Bone Skewer', 'Choose a unit from their hand', units.map(function (x) { return x.c.name; }), true, units.indexOf(pick));
      if (k == null) return; pick = units[k] || pick;
      op.hand.splice(op.hand.indexOf(pick), 1);
      var u = makeUnit(G, o, pick.c, pick.iid, bi, false); u.stun = 1;
      log(G, (ctx.srcName || 'Bone Skewer') + ': ' + op.name + ' play' + (o === 0 ? '' : 's') + ' ' + pick.c.name + ' to ' + bfName(G, bi) + ', stunned.', pi);
      updateControl(G);
      var mine = unitsAt(G, bi, pi);
      if (mine.length) await combat(G, o, bi, [u], mine);
      else if (G.bfs[bi].ctrl !== o) await conquer(G, o, bi, [u]);
    },
    // Guerilla Warfare: return up to two cards with Hidden from your trash to your hand; hide cards ignoring costs this turn.
    guerilla: async function (G, pi, e, tg, ctx) {
      var p = G.players[pi], hid = p.trash.filter(function (x) { return x.c.P.kw.hidden; }).sort(function (a, b) { return (b.c.energy || 0) - (a.c.energy || 0); }).slice(0, 2);
      hid.forEach(function (x) { p.trash.splice(p.trash.indexOf(x), 1); p.hand.push(x); });
      p.freeHide = G.turnNo;
      log(G, (ctx.srcName || 'Guerilla Warfare') + ': return ' + (hid.length ? hid.map(function (x) { return x.c.name; }).join(', ') : 'nothing') + ' to hand; hiding is free this turn.', pi);
    },
    // Teemo, Swift Scout: 1 energy, exhaust: put a Teemo unit you own into your hand from your Champion Zone or the board.
    teemoReturn: async function (G, pi, e, tg, ctx) {
      var p = G.players[pi];
      if (p.champion && /^Teemo/.test(p.champion.c.name)) { p.hand.push(p.champion); log(G, p.legend.c.name + ': ' + p.champion.c.name + ' goes from the Champion Zone to hand.', pi); p.champion = null; return; }
      var ts = G.units.filter(function (u) { return u.owner === pi && !u.dead && !u.token && /^Teemo/.test(u.c.name); }); if (!ts.length) return;
      var t = ts.sort(function (a, b) { return (b.damage || 0) - (a.damage || 0); })[0];
      removeUnit(G, t); t.dead = true; p.hand.push({ iid: t.iid, c: t.c }); log(G, p.legend.c.name + ': ' + t.c.name + ' returns to hand.', pi); updateControl(G);
    },
    // Lillia, Fae Fawn: when I move from a location, play a 3 Might Sprite with Temporary there.
    faeSprite: async function (G, pi, e, tg, ctx) {
      var from = ctx.src && ctx.src.movedFrom; if (from == null) return;
      await applyEffect(G, pi, { op: 'token', count: 1, ready: false, might: 3, name: 'Sprite', kw: { temporary: true }, here: true }, [], { src: ctx.src, loc: from === 'base' ? null : from, srcName: ctx.srcName });
    },
    // Smoke and Mirrors: two friendly units at different locations, at least one Temporary: swap them. (AI: in a showdown, swap a
    // stronger unit in, or pull a non-Temporary unit out of a lost fight; otherwise just draw.)
    smokeMirrors: async function (G, pi, e, tg, ctx) {
      var mine = G.units.filter(function (u) { return u.ctrl === pi && !u.dead; }), pairs = [];
      mine.forEach(function (a) { mine.forEach(function (b) { if (a.uid < b.uid && a.loc !== b.loc && (kwOf(a).temporary || kwOf(b).temporary)) pairs.push([a, b]); }); });
      if (!pairs.length) return;
      var at = G.showdownAt, best = null, bv = 0;
      if (at != null) pairs.forEach(function (pr) {
        var inn = pr[0].loc === at ? pr[0] : pr[1].loc === at ? pr[1] : null; if (!inn) return;
        var out = inn === pr[0] ? pr[1] : pr[0], gain = might(out) - might(inn);
        var save = !kwOf(inn).temporary && kwOf(out).temporary && !(G.active === pi ? fightOutcome(G, pi, at).attackerWins : fightOutcome(G, opp(pi), at).defenderHolds) ? 2 : 0;
        if (gain + save > bv) { bv = gain + save; best = pr; }
      });
      var labels = pairs.map(function (pr) { return pr[0].c.name + ' (' + locName(G, pr[0].loc) + ') <-> ' + pr[1].c.name + ' (' + locName(G, pr[1].loc) + ')'; });
      var k = await choose(G, pi, ctx.srcName || 'Smoke and Mirrors', 'Swap two of your units?', labels, true, best ? pairs.indexOf(best) : null);
      if (k == null) return;
      var a = pairs[k][0], b = pairs[k][1], la = a.loc; a.loc = b.loc; b.loc = la; updateControl(G);
      log(G, (ctx.srcName || 'Smoke and Mirrors') + ' swaps ' + a.c.name + ' and ' + b.c.name + '.', pi);
    },
    bloomDraw: async function (G, pi, e, tg, ctx) {
      var u = G.units.filter(function (x) { return x.ctrl === pi && !x.dead && !x.ex && might(x) >= 5; }).sort(function (a, b) { return (a.loc === 'base') - (b.loc === 'base'); }).reverse()[0];
      if (!u) return; u.ex = true; drawOne(G, pi); log(G, (ctx.srcName || 'Invigorating Bloom') + ': exhaust ' + u.c.name + ', draw 1.', pi);
    },
    // Akshan: optional extra cost (2 Body power): take an enemy gear (Equipment attaches to him). Not returned when he leaves (simplification).
    akshanSteal: async function (G, pi, e, tg, ctx) {
      var p = G.players[pi], o = G.players[opp(pi)], cand = [];
      o.gear.forEach(function (g) { cand.push({ g: g, host: null }); });
      G.units.forEach(function (u) { if (u.ctrl !== pi) (u.equips || []).forEach(function (g) { cand.push({ g: g, host: u }); }); });
      if (!cand.length || !canPay(p, 0, 2, ['Body']) || !ctx.src || ctx.src.dead) return;
      var vals = cand.map(function (x) { return (x.g.c.energy || 0) + (x.g.c.power || 0) + (x.host ? 2 : 0); });
      var k = await choose(G, pi, ctx.srcName || 'Akshan', 'Pay 2 Body power to take an enemy gear?', cand.map(function (x) { return x.g.c.name + (x.host ? ' (on ' + x.host.c.name + ')' : ''); }), true, vals.indexOf(Math.max.apply(null, vals)));
      if (k == null) return;
      pay(G, pi, 0, 2, ['Body']);
      var x = cand[k];
      if (x.host) x.host.equips.splice(x.host.equips.indexOf(x.g), 1); else o.gear.splice(o.gear.indexOf(x.g), 1);
      if (x.g.c.P.kw && (x.g.c.P.equip || /Equipment/.test((x.g.c.tags || []).join(',')))) { ctx.src.equips.push(x.g); log(G, (ctx.srcName || 'Akshan') + ' takes ' + x.g.c.name + ' and equips it.', pi); }
      else { x.g.loc = 'base'; p.gear.push(x.g); log(G, (ctx.srcName || 'Akshan') + ' takes ' + x.g.c.name + '.', pi); }
    },
    // Void Assault: move a friendly unit, then an enemy unit. AI: send a lone defender home and move in to take the battlefield.
    voidAssault: async function (G, pi, e, tg, ctx) {
      var mine = G.units.filter(function (u) { return u.ctrl === pi && !u.dead; }); if (!mine.length) return;
      var big = mine.slice().sort(function (a, b) { return might(b) - might(a); });
      var plan = null;
      G.bfs.forEach(function (b, i) {
        if (noUnitsPlayedAt(G, i) && false) return;
        var en = unitsAt(G, i, opp(pi)), me = big.filter(function (u) { return u.loc !== i; })[0];
        if (!me) return;
        var v = (b.ctrl === opp(pi) ? 3 : b.ctrl == null ? 2 : 0) - (en.length > 1 ? 9 : 0);
        if (en.length === 1 && might(me) <= 0) v = -9;
        if (!plan || v > plan.v) plan = { v: v, loc: i, me: me, foe: en[0] || null };
      });
      var mk = await choose(G, pi, ctx.srcName || 'Void Assault', 'Move which friendly unit?', mine.map(function (u) { return u.c.name + ' (' + locName(G, u.loc) + ')'; }), false, plan && plan.v > 0 ? mine.indexOf(plan.me) : 0);
      var u = mine[mk == null ? 0 : mk], dests = destinations(G, u);
      var dk = await choose(G, pi, ctx.srcName || 'Void Assault', 'Move ' + u.c.name + ' to:', dests.map(function (d) { return locName(G, d); }), false, plan && plan.v > 0 && dests.indexOf(plan.loc) >= 0 ? dests.indexOf(plan.loc) : 0);
      var dest = dests[dk == null ? 0 : dk];
      if (dest == null) return;
      await effectMove(G, u, dest);
      var foes = G.units.filter(function (v) { return v.ctrl !== pi && !v.dead && v.c.P.untargetable !== 'always'; });
      if (foes.length) {
        var auto = plan && plan.foe && foes.indexOf(plan.foe) >= 0 ? foes.indexOf(plan.foe) : null;
        var fk = await choose(G, pi, ctx.srcName || 'Void Assault', 'Move an enemy unit to its base?', foes.map(function (v) { return v.c.name + ' (' + locName(G, v.loc) + ')'; }), true, auto);
        if (fk != null && foes[fk].loc !== 'base') { var f = foes[fk]; f.movedFrom = f.loc; f.loc = 'base'; updateControl(G); log(G, (ctx.srcName || 'Void Assault') + ' moves ' + f.c.name + ' to its base.', pi); }
      }
      if (dest !== 'base' && !u.dead && G.winner == null && G.active === pi && G.showdownAt == null) {
        var en2 = unitsAt(G, dest, opp(pi));
        if (en2.length) await combat(G, pi, dest, unitsAt(G, dest, pi), en2);
        else if (G.bfs[dest].ctrl !== pi) await contest(G, pi, dest);
      }
    },
    // Overzealous Fan: when I defend, you may kill me to move an attacking unit to its base.
    fanBounce: async function (G, pi, e, tg, ctx) {
      var fan = ctx.src; if (!fan || fan.dead || ctx.loc == null) return;
      var att = unitsAt(G, ctx.loc, opp(pi)).filter(function (u) { return !u.dead; }); if (!att.length) return;
      var big = att.slice().sort(function (a, b) { return might(b) - might(a); })[0];
      var k = await choose(G, pi, ctx.srcName || 'Overzealous Fan', 'Kill Overzealous Fan to send an attacker to its base?', att.map(function (u) { return u.c.name + ' (' + might(u) + ' Might)'; }), true, might(big) >= 3 ? att.indexOf(big) : null);
      if (k == null) return;
      log(G, 'Overzealous Fan sends ' + att[k].c.name + ' to its base.', pi);
      att[k].loc = 'base'; await killUnit(G, fan); updateControl(G);
    },
    // Moonfall: choose a battlefield where you have units; you may move up to one enemy unit there; then enemy units there get -2 Might this turn.
    moonfall: async function (G, pi, e, tg, ctx) {
      var spots = G.bfs.map(function (b, i) { return i; }).filter(function (i) { return unitsAt(G, i, pi).length; });
      if (!spots.length) return;
      var loc = ctx.loc != null && spots.indexOf(ctx.loc) >= 0 ? ctx.loc : G.showdownAt != null && spots.indexOf(G.showdownAt) >= 0 ? G.showdownAt : null;
      if (loc == null) {
        var best = spots.slice().sort(function (a, b) { return (moonPull(G, pi, b) ? 10 : 0) + unitsAt(G, b, opp(pi)).length - (moonPull(G, pi, a) ? 10 : 0) - unitsAt(G, a, opp(pi)).length; })[0];
        var k = await choose(G, pi, ctx.srcName || 'Moonfall', 'Choose a battlefield where you have units:', spots.map(function (i) { return bfName(G, i); }), false, spots.indexOf(best));
        loc = spots[k == null ? 0 : k];
      }
      // You may move up to one enemy unit (from anywhere, its base included) to that battlefield.
      var foes = G.units.filter(function (u) { return u.ctrl !== pi && u.loc !== loc && !u.dead && u.c.P.untargetable !== 'always'; });
      if (foes.length) {
        var pick = moonPull(G, pi, loc);
        G.cardsHint = foes;
        var pk = await choose(G, pi, ctx.srcName || 'Moonfall', 'Move an enemy unit to ' + bfName(G, loc) + '?', foes.map(function (u) { return u.c.name + ' (' + locName(G, u.loc) + ')'; }), true, pick ? foes.indexOf(pick) : null);
        if (pk != null && foes[pk]) {
          var f = foes[pk]; leaveBonus(G, f); f.movedFrom = f.loc; f.loc = loc; updateControl(G);
          log(G, (ctx.srcName || 'Moonfall') + ' moves ' + f.c.name + ' to ' + bfName(G, loc) + '.', pi);
          await fireUnit(G, f, 'move'); await fireUnit(G, f, 'moveBf');
        }
      }
      var en = unitsAt(G, loc, opp(pi));
      en.forEach(function (u) { u.temp -= 2; });
      log(G, (ctx.srcName || 'Moonfall') + ': enemy units at ' + bfName(G, loc) + ' get -2 Might this turn (' + en.length + ').', pi);
      // On your own turn (not in a showdown), units of both players at the battlefield fight.
      if (G.active === pi && G.showdownAt == null && G.winner == null) {
        var mineH = unitsAt(G, loc, pi), foesH = unitsAt(G, loc, opp(pi));
        if (mineH.length && foesH.length) await combat(G, pi, loc, mineH, foesH);
      }
    },
    seatDraw: async function (G, pi, e, tg, ctx) {
      var n = G.bfs.filter(function (b, i) { return b.ctrl === pi && i !== ctx.loc; }).length;
      for (var i = 0; i < n; i++) drawOne(G, pi);
      log(G, 'Seat of Power: draw ' + n + '.', pi);
    },
    dais: async function (G, pi, e, tg, ctx) {
      var p = G.players[pi], here = unitsAt(G, ctx.loc, pi);
      if (!here.length || !energyAvail(p) > 0) return;
      var wk = here.slice().sort(function (a, b) { return unitValue(a) - unitValue(b); })[0];
      var auto = here.length > 1 && might(wk) <= 2 ? wk.uid : null;
      var pick = await ask(G, pi, { type: 'target', title: "Emperor's Dais", text: 'Pay 1 energy to return a unit here to hand and play a 2 Might Sand Soldier here?', cands: here.map(function (x) { return x.uid; }), optional: true, auto: auto });
      var u = here.filter(function (x) { return x.uid === pick; })[0];
      if (!u) return;
      pay(G, pi, 1, 0, []);
      removeUnit(G, u); if (!u.token) p.hand.push({ iid: u.iid, c: u.c }); u.dead = true;
      var dais = makeUnit(G, pi, tokenCard({ name: 'Sand Soldier', might: 2, kw: {} }), UID++, ctx.loc, false, true);
      await unitEntered(G, pi, dais, 'token');
      log(G, "Emperor's Dais: " + u.c.name + ' returns to hand; a 2 Might Sand Soldier takes its place.', pi);
    },
    sunken: async function (G, pi, e, tg, ctx) {
      var p = G.players[pi];
      if (!unitsAt(G, ctx.loc, pi).some(function (u) { return might(u) >= 5; }) || !energyAvail(p) > 0) return;
      if (!(await confirm(G, pi, 'Sunken Temple', 'You conquered with a Mighty unit. Pay 1 energy to draw 1?', true))) return;
      pay(G, pi, 1, 0, []); drawOne(G, pi); log(G, 'Sunken Temple: draw 1.', pi);
    },
    targon: async function (G, pi) { G.players[pi].readyRunesEOT += 2; log(G, "Targon's Peak: 2 runes will ready at the end of this turn.", pi); },

    swapIt: async function (G, pi, e, tg, ctx) {
      var a = ctx.it, b = tg[0];
      if (!a || !b || a === b) return;
      var ma = might(a), mb = might(b);
      a.temp += mb - ma; b.temp += ma - mb;
      log(G, (ctx.srcName || 'Effect') + ' swaps the Might of ' + a.c.name + ' and ' + b.c.name + '.', pi);
    },
    dread: async function (G, pi, e, tg, ctx) {
      var u = tg[0];
      if (u.stun) { removeUnit(G, u); if (!u.token) G.players[u.owner].hand.push({ iid: u.iid, c: u.c }); u.dead = true; updateControl(G); log(G, u.c.name + ' was already stunned: returned to hand.', pi); }
      else { u.stun = 1; log(G, (ctx.srcName || 'Effect') + ' stuns ' + u.c.name + '.', pi); }
    },
    moveUnit: async function (G, pi, e, tg, ctx) { await moveChosen(G, pi, tg[0], ctx.srcName); if (e.ready && !tg[0].dead) { tg[0].ex = false; log(G, tg[0].c.name + ' readies.', pi); } },
    killGear: async function (G, pi, e, tg, ctx) {
      var all = [];
      G.players.forEach(function (pl) { pl.gear.forEach(function (g) { all.push({ g: g, pl: pl, host: null }); }); });
      G.units.forEach(function (u) { u.equips.forEach(function (g) { all.push({ g: g, pl: G.players[u.owner], host: u }); }); });
      if (!all.length) return;
      var auto = all.map(function (x) { return x.pl.pi !== pi; }).indexOf(true);
      G.cardsHint = all.map(function (q) { return q.g; }); var k = await choose(G, pi, ctx.srcName, 'Kill a gear?', all.map(function (x) { return x.g.c.name + (x.pl.pi === pi ? ' (yours)' : ' (AI)') + (x.host ? ' on ' + x.host.c.name : ''); }), true, auto < 0 ? null : auto);
      if (k == null) return;
      var x = all[k];
      if (x.host) x.host.equips.splice(x.host.equips.indexOf(x.g), 1); else x.pl.gear.splice(x.pl.gear.indexOf(x.g), 1);
      if (x.g.c.P.onLeave) await resolveEffects(G, x.pl.pi != null ? x.pl.pi : G.players.indexOf(x.pl), x.g.c.P.onLeave, { src: null, loc: null, srcName: x.g.c.name });
      await gearDied(G, x.pl.pi != null ? x.pl.pi : G.players.indexOf(x.pl), x.g);
      x.pl.trash.push(x.g);
      log(G, (ctx.srcName || 'Effect') + ' kills ' + x.g.c.name + '.', pi);
    },
    recur: async function (G, pi, e, tg, ctx) {
      var p = G.players[pi];
      for (var n = 0; n < e.n; n++) {
        var units = p.trash.filter(function (x) { return x.c.type === 'Unit'; });
        if (!units.length) return;
        var best = units.map(function (x) { return x.c.energy || 0; }); var auto = best.indexOf(Math.max.apply(null, best));
        G.cardsHint = units; var k = await choose(G, pi, ctx.srcName, 'Return a unit from your trash to your hand (' + (n + 1) + ' of ' + e.n + ')', units.map(function (x) { return x.c.name; }), true, auto);
        if (k == null) return;
        p.trash.splice(p.trash.indexOf(units[k]), 1); p.hand.push(units[k]);
        log(G, (ctx.srcName || 'Effect') + ' returns ' + units[k].c.name + ' to hand.', pi);
      }
    },
    reanimate: async function (G, pi, e, tg, ctx) {
      var p = G.players[pi];
      var units = p.trash.filter(function (x) {
        if (x.c.type !== 'Unit') return false;
        if (e.free) return (x.c.energy || 0) <= e.maxEnergy && (x.c.power || 0) <= e.maxPower;
        if (e.full) { p.payingUnitOrGear = true; var ok = canPay(p, x.c.energy || 0, x.c.power || 0, cardDomains(x.c)); p.payingUnitOrGear = false; return ok; }
        return canPay(p, 0, x.c.power || 0, cardDomains(x.c));
      });
      if (!units.length) { log(G, (ctx.srcName || 'Effect') + ': no unit in your trash you can pay for.', pi); return; }
      var v = units.map(function (x) { return (x.c.energy || 0) + (x.c.might || 0); }); var auto = v.indexOf(Math.max.apply(null, v));
      G.cardsHint = units; var k = await choose(G, pi, ctx.srcName, e.free ? 'Play a unit from your trash to your base for free?' : e.full ? 'Play a unit from your trash? (you pay its full cost)' : 'Play a unit from your trash (you still pay its power):', units.map(function (x) { return x.c.name + ' (' + (x.c.might || 0) + ' Might)'; }), !!e.optional, auto);
      if (k == null) return;
      var card = units[k];
      if (e.full) { p.payingUnitOrGear = true; pay(G, pi, card.c.energy || 0, card.c.power || 0, cardDomains(card.c)); p.payingUnitOrGear = false; }
      else if (!e.free) pay(G, pi, 0, card.c.power || 0, cardDomains(card.c));
      p.trash.splice(p.trash.indexOf(card), 1);
      await playFree(G, pi, card, 'base', ctx.srcName);
    },
    mightOfKilled: async function (G, pi, e, tg, ctx) {
      var n = ctx.killedMight || 0;
      tg.forEach(function (u) { u.temp += n; });
      log(G, (ctx.srcName || 'Effect') + ' gives ' + tg[0].c.name + ' +' + n + ' Might this turn.', pi);
    },
    ctrlDraw: async function (G, pi, e, tg, ctx) {
      if (ctx.killedCtrl == null) return;
      for (var i = 0; i < e.n; i++) drawOne(G, ctx.killedCtrl);
      log(G, G.players[ctx.killedCtrl].name + ' draw' + (ctx.killedCtrl === 0 ? '' : 's') + ' ' + e.n + '.', ctx.killedCtrl);
    },
    reflect: async function (G, pi, e, tg, ctx) {
      var r = reflectionOf(G, pi, tg[0], 'base');
      log(G, (ctx.srcName || 'Effect') + ': a ready Reflection of ' + tg[0].c.name + ' appears in base (Temporary).', pi);
      return r;
    },
    sabotage: async function (G, pi, e, tg, ctx) {
      var o = G.players[opp(pi)];
      log(G, o.name + ' reveal' + (opp(pi) === 0 ? '' : 's') + ' their hand: ' + (o.hand.map(function (x) { return x.c.name; }).join(', ') || 'empty') + '.', pi);
      var non = o.hand.filter(function (x) { return x.c.type !== 'Unit'; });
      if (!non.length) return;
      var v = non.map(function (x) { return x.c.energy || 0; }); var auto = v.indexOf(Math.max.apply(null, v));
      G.cardsHint = non; var k = await choose(G, pi, ctx.srcName, 'Recycle a non-unit card from their hand:', non.map(function (x) { return x.c.name; }), false, auto);
      if (k == null) return;
      o.hand.splice(o.hand.indexOf(non[k]), 1); o.deck.push(non[k]);
      log(G, (ctx.srcName || 'Effect') + ' recycles ' + non[k].c.name + ' from ' + o.name + "'s hand.", pi);
    },
    thrill: async function (G, pi, e, tg, ctx) {
      var u = tg[0];
      var okB = G.bfs.map(function (b, i) { return i; }).filter(function (i) { return bfNorm(G, i) !== 'rockfallpath'; });   // units can't be played to Rockfall Path
      if (!okB.length) return;
      G.cardsHint = okB.map(function (i) { return G.bfs[i]; });
      var kk = await choose(G, pi, ctx.srcName, 'Play ' + u.c.name + ' to which battlefield?', okB.map(function (i) { return G.bfs[i].c.name; }), false,
        Math.max(0, okB.indexOf(okB.filter(function (i) { return G.bfs[i].ctrl !== pi; })[0])));
      if (kk == null) return;
      var k = okB[kk];
      removeUnit(G, u); u.dead = true; updateControl(G);
      log(G, u.c.name + ' is banished and played again.', pi);
      if (u.token) return;
      await playFree(G, pi, { iid: u.iid, c: u.c }, k, ctx.srcName);
    },
    payBonus: async function (G, pi, e, tg, ctx) {
      var p = G.players[pi], u = ctx.it;
      var free = hasEzreal(G, pi);
      if (!u || u.dead || (!free && !canPay(p, 0, 1, [e.domain]))) return;
      if (!(await confirm(G, pi, ctx.srcName, (free ? 'Ezreal makes the extra cost free: give ' : 'Pay 1 ' + e.domain + ' power to give ') + u.c.name + ' +' + e.n + ' Might this turn?', true))) return;
      if (!free) pay(G, pi, 0, 1, [e.domain]); u.temp += e.n;
      log(G, (ctx.srcName || 'Effect') + ': paid extra, ' + u.c.name + ' gets +' + e.n + ' Might.', pi);
    },
    fight: async function (G, pi, e, tg, ctx) {
      var a = ctx.it, b = tg[0];
      if (!a || a.dead || !b) return;
      var ma = might(a) + voidBonus(G, b), mb = might(b) + voidBonus(G, a);
      b.damage += ma; a.damage += mb;
      log(G, a.c.name + ' and ' + b.c.name + ' deal ' + ma + ' and ' + mb + ' damage to each other' + (voidBonus(G, a) || voidBonus(G, b) ? ' (Void Gate +1)' : '') + '.', pi);
    },
    engarde: async function (G, pi, e, tg, ctx) {
      var u = tg[0], extra = unitsAt(G, u.loc, pi).length === 1 ? 1 : 0;
      u.temp += 1 + extra;
      log(G, (ctx.srcName || 'Effect') + ' gives ' + u.c.name + ' +' + (1 + extra) + ' Might this turn' + (extra ? ' (alone there)' : '') + '.', pi);
    },
    shroud: async function (G, pi, e, tg, ctx) {
      tg[0].temp += 1; tg[0].shrouded = true;
      log(G, (ctx.srcName || 'Effect') + ' gives ' + tg[0].c.name + ' +1 Might; enemies can\'t choose it this turn.', pi);
    },
    lookDraw: async function (G, pi, e, tg, ctx) {
      var p = G.players[pi], top = p.deck.splice(0, e.n);
      if (!top.length) return;
      var v = top.map(function (x) { return (x.c.energy || 0) + (x.c.might || 0); }); var auto = v.indexOf(Math.max.apply(null, v));
      G.cardsHint = top; var k = await choose(G, pi, ctx.srcName, 'Choose a card to draw; the rest go to your trash.', top.map(function (x) { return x.c.name + ' (' + x.c.type + ')'; }), true, auto);
      if (k != null) { p.hand.push(top[k]); top.splice(k, 1); }
      top.forEach(function (x) { p.trash.push(x); });
      log(G, (ctx.srcName || 'Effect') + ': ' + p.name + ' draw' + (pi === 0 ? '' : 's') + ' 1 and trash' + (pi === 0 ? '' : 'es') + ' ' + top.length + '.', pi);
    },
    hook: async function (G, pi, e, tg, ctx) {
      var p = G.players[pi], top = p.deck.splice(0, 5), lim = (ctx.killedMight || 0) + 1;
      var ok = top.filter(function (x) { return x.c.type === 'Unit' && (x.c.might || 0) <= lim; });
      var k = null;
      if (ok.length) {
        var v = ok.map(function (x) { return x.c.might || 0; });
        G.cardsHint = ok; k = await choose(G, pi, ctx.srcName, 'Top 5: ' + top.map(function (x) { return x.c.name; }).join(', ') + '. Play a unit with Might ≤ ' + lim + ' for free?', ok.map(function (x) { return x.c.name + ' (' + (x.c.might || 0) + ' Might)'; }), true, v.indexOf(Math.max.apply(null, v)));
      }
      var chosen = k != null ? ok[k] : null;
      top.forEach(function (x) { if (x !== chosen) p.deck.push(x); });
      if (chosen) await playFree(G, pi, chosen, 'base', ctx.srcName);
      else log(G, (ctx.srcName || 'Effect') + ': nothing played; the cards are recycled.', pi);
    },
    empowerSelf: async function (G, pi, e, tg, ctx) { if (ctx.src) { ctx.src.empowered = true; log(G, '✦ ' + ctx.src.c.name + ' is empowered.', pi); } await melEmpowered(G, pi); },
    extraCost: async function (G, pi, e, tg, ctx) {
      var u = ctx.src, p = G.players[pi];
      var free = hasEzreal(G, pi);
      if (!u || u.dead || (!free && !canPay(p, 0, 1, [e.domain]))) return;
      if (!(await confirm(G, pi, u.c.name, (free ? 'Ezreal makes the extra cost free: ' : 'Pay 1 ' + e.domain + ' power as an extra cost to ') + 'ready ' + u.c.name + ' and give it +2 Might this turn?', true))) return;
      if (!free) pay(G, pi, 0, 1, [e.domain]); u.ex = false; u.temp += 2;
      log(G, u.c.name + ': extra cost paid, ready with +2 Might.', pi);
    },
    beginningDraw: async function (G, pi) { if (G.phase === 'beginning' && G.active === pi) { drawOne(G, pi); log(G, 'It is the Beginning Phase: draw 1 more.', pi); } },
    drawIf: async function (G, pi, e, tg, ctx) { if (ctx && ctx.fromHand === false) return; for (var i = 0; i < e.n; i++) drawOne(G, pi); log(G, G.players[pi].name + ' draw' + (pi === 0 ? '' : 's') + ' ' + e.n + '.', pi); }
  };
  // AI strength (4 = level 3 scored by the self-play model EVAL_MODEL instead of hand-set weights):
  // 0 = greedy card-by-card (frozen baseline), 1 = also scores gear/unit abilities and combo enablers,
  // 2 = also follows the deck guide's sequencing rules (guides.json ai.rules), 3 = also looks ahead: each step it tries
  // its best few plays (and "stop playing") on copies of the game, plays out the rest of the turn and the opponent's
  // reply with the level-2 AI, and picks the play whose line ends best.
  var AI_LEVEL = 8;
  var OFF = {}; ((typeof process !== 'undefined' && process.env && process.env.RT_OFF) || '').split(',').forEach(function (k) { if (k) OFF[k] = true; });   // experiment switches
  function aiLvl(G, pi) { return G.aiLevel ? G.aiLevel[pi] : AI_LEVEL; }
  var OPS_VALUE = {
    lookDraw: function () { return 1.8; },
    hwei: function () { return 1.5; },
    yasuoMove: function (G, pi) { var pl = yasuoPlan(G, pi); return pl ? pl.v : 0; },
    adaptKill: function () { return 0.5; },
    lastBreath: function (G, pi) { return G.units.some(function (v) { return v.ctrl !== pi && v.loc !== 'base' && !v.dead; }) ? 3 : 0.5; },
    windGhosts: function (G, pi) { var en = G.units.filter(function (v) { return v.ctrl !== pi && v.loc !== 'base' && !v.dead; }); return en.length ? Math.min(6, Math.max.apply(null, en.map(unitValue))) : -2; },
    gemJam: function () { return 0.8; },
    windrider: function () { return 0; },
    curtainCall: function (G, pi) { return 2.5; },
    loot: function (G, pi) { return G.players[pi].hand.length > 1 ? 1.6 : 0; },
    lostSands: function (G, pi) { return G.units.some(function (u) { return u.ctrl !== pi && !u.dead && u.loc !== 'base' && might(u) - u.damage <= 4; }) ? 4 : (G.players[opp(pi)].gear.length ? 2 : 0); },
    downwell: function (G, pi) { var mine = G.units.filter(function (u) { return u.ctrl === pi && !u.dead; }).reduce(function (s2, u) { return s2 + unitValue(u); }, 0), theirs = G.units.filter(function (u) { return u.ctrl !== pi && !u.dead; }).reduce(function (s2, u) { return s2 + unitValue(u); }, 0); return theirs - mine - 2; },
    mindsplit: function (G, pi) { return G.players[opp(pi)].hand.length ? 2 : 0; },
    verdict: function () { return 0; },
    burnAway: function (G, pi) { var b = 0; G.units.forEach(function (u) { if (u.ctrl !== pi && !u.dead && might(u) <= 3) b = Math.max(b, unitValue(u) + 1); }); return b || (G.players[opp(pi)].gear.length ? 1.5 : 0); },
    facebreaker: function (G, pi) { var at = G.showdownAt; return at != null && unitsAt(G, at, pi).length >= 2 && unitsAt(G, at, opp(pi)).length ? 3 : 0; },
    melBanish: function () { return 3; },
    empowerMel: function () { return 2; },
    qiyana: function () { return 1.5; },
    jarvanChannel: function () { return 0.5; },
    excessDraw: function () { return 0.5; },
    deathMark: function () { return -0.3; },
    conservatory: function () { return 0.5; },
    jhinAdd: function () { return 1.5; },
    kiBarrier: function (G, pi) { return G.showdownAt != null || G.active !== pi ? 2 : 0.2; },
    swimmer: function () { return 1; },
    undertitan: function (G, pi) { return unitsOf(G, pi).filter(function (u) { return u.loc !== 'base'; }).length * 1.2; },
    lacerate: function (G, pi) { return G.units.some(function (v) { return v.ctrl !== pi && !v.dead && might(v) <= 3; }) ? 3 : -1; },
    jarvanRally: function () { return 1.5; },
    vision: function () { return 0.4; },
    duneDrake: function () { return 1; },
    showStrength: function (G, pi) { return unitsOf(G, pi).filter(function (u) { return might(u) >= 5; }).length * 1.5 - 0.5; },
    accelGate: function (G, pi) { return Math.min(4, G.players[pi].runes.filter(function (r) { return r.ex; }).length) * 0.9; },
    zedSwap: function (G, pi) { return G.active === pi && unitsOf(G, pi).some(function (u) { return u.c.name === 'Shadow Clone' && u.loc !== 'base'; }) ? 2 : 0; },
    forgeAttach: function (G, pi) { return G.players[pi].gear.some(function (g) { return g.c.P.equip; }) ? 2.5 : 0; },
    ruination: function (G, pi) { return G.units.reduce(function (s2, v) { return v.dead ? s2 : s2 + (v.ctrl === pi ? -1 : 1) * unitValue(v); }, 0) - 2; },
    ahriShrink: function () { return 1; },
    chakram: function (G, pi) { return G.units.some(function (v) { return v.ctrl === pi && v.loc !== 'base'; }) ? 1 : 0; },
    teemoReveal: function () { return 1; },
    boneSkewer: function (G, pi) { return G.players[opp(pi)].hand.length ? 2.5 : -1; },
    guerilla: function (G, pi) { return Math.min(2, G.players[pi].trash.filter(function (x) { return x.c.P.kw.hidden; }).length) * 1.5 + 0.3; },
    teemoReturn: function (G, pi) { var p = G.players[pi]; return p.champion && /^Teemo/.test(p.champion.c.name) ? 2 : 0; },
    smokeMirrors: function () { return 0.3; },
    bloomDraw: function () { return 1.5; },
    akshanSteal: function (G, pi) { return G.players[opp(pi)].gear.length && canPay(G.players[pi], 0, 2, ['Body']) ? 2 : 0; },
    voidAssault: function (G, pi) { return G.bfs.some(function (b, i) { return b.ctrl !== pi && unitsAt(G, i, opp(pi)).length <= 1; }) && G.active === pi ? 3 : 0.5; },
    moonfall: function (G, pi) {
      var at = G.showdownAt, best = 0;
      if (at != null && unitsAt(G, at, pi).length) { var n = unitsAt(G, at, opp(pi)).length, pl = moonPull(G, pi, at); return (n ? 1.5 * n + (trickFlips(G, pi, at, 2 * n) ? 3 : 0) : 0) + (pl ? unitValue(pl) : 0); }
      G.bfs.forEach(function (b, i) { if (!unitsAt(G, i, pi).length) return; var pl = moonPull(G, pi, i); var v = pl ? unitValue(pl) + 1 : unitsAt(G, i, opp(pi)).length ? 1 : 0; if (v > best) best = v; });
      return best;
    },
    recur: function (G, pi, e) { return Math.min(e.n, G.players[pi].trash.filter(function (x) { return x.c.type === 'Unit'; }).length) * 1.6; },
    reanimate: function (G, pi) { var u = G.players[pi].trash.filter(function (x) { return x.c.type === 'Unit'; }); return u.length ? Math.max.apply(null, u.map(function (x) { return (x.c.energy || 0) + (x.c.might || 0); })) : -5; },
    sabotage: function (G, pi) { return G.players[opp(pi)].hand.some(function (x) { return x.c.type !== 'Unit'; }) ? 1.5 : 0; },
    killGear: function (G, pi) { return G.players[opp(pi)].gear.length || G.units.some(function (u) { return u.ctrl !== pi && u.equips.length; }) ? 1.5 : 0; },
    drawIf: function (G, pi, e) { return 1.6 * e.n; },
    ctrlDraw: function (G, pi, e) { return -1.2 * e.n; },
    empowerSelf: function () { return 2; },
    kayleEmpower: function () { return 2.2; },
    spendBuffMight: function () { return 0; },   // keep the buff (Sett's legend saves buffed units); the AI spends it only as a last resort
    bounceOwn: function (G, pi) { var b = packTarget(G, pi); return b ? b.value : 0; },
    forgeRecycle: function () { return 0.3; },
    listShrink: function (G, pi) { return G.units.some(function (u) { return u.ctrl !== pi && u.loc !== 'base'; }) ? 1.2 : 0; },
    // custom effects of the Nov 2026 cards (without these the AI scored their spells at 0 and never cast them)
    offer: function (G, pi) { return G.players[opp(pi)].gear.some(function (g) { return g.c.supertype !== 'Token'; }) || G.units.some(function (u) { return u.ctrl !== pi && u.equips.length; }) ? 2 : 0; },
    playerDiscard: function (G, pi) { var n = G.players[opp(pi)].hand.length; return n ? (n <= 3 ? 2 : 1.6) : 0; },   // card advantage; worth more when their hand is small
    nameTag: function () { return 0.5; },
    blink: function () { return 0.6; },
    empyrean: function () { return 3.2; },
    drawPerMighty: function (G, pi) { return 1.6 * unitsOf(G, pi).filter(function (u) { return might(u) >= 5; }).length; },
    splitDamage: function (G, pi, e) { return e.n / 2; },
    poppy: function (G, pi) { return G.players[opp(pi)].points >= WIN - 3 ? 2 : 0; },
    payStun: function (G, pi) { return energyAvail(G.players[pi]) >= 2 && G.units.some(function (u) { return u.ctrl !== pi; }) ? 1 : 0; },
    returnGearCost: function () { return -0.5; },
    payReadyHere: function () { return 0.4; },
    channelBoth: function () { return 0.5; },
    blastMight: function () { return 1; },
    shrinkOne: function (G) { return G.showdownAt != null ? 2 : 0.2; },
    spendBuffCost: function () { return 0; },
    spendBuffDraw: function () { return 0.8; },
    stormbringer: function (G, pi) {   // the best battlefield: enemy Might it would kill there
      var base = unitsAt(G, 'base', pi); if (!base.length) return 0;
      var n = Math.max.apply(null, base.map(function (u) { return might(u); }));
      return Math.max.apply(null, G.bfs.map(function (b, i) { return unitsAt(G, i, opp(pi)).reduce(function (s2, u) { return s2 + (might(u, 'def') - u.damage <= n ? unitValue(u) + 1 : 0); }, 0); })) + 1;
    },
    avalanche: function (G, pi, e) {
      var v = 0; unitsAt(G, 'base').forEach(function (u) { if (might(u, 'def') - u.damage <= e.n) v += (u.ctrl === pi ? -1 : 1) * (unitValue(u) + 1); });
      return v;
    }
  };
  function T(sel, where, extra) { var t = { sel: sel, where: where || null }; if (extra) Object.keys(extra).forEach(function (k) { t[k] = extra[k]; }); return t; }
  // Hand-written effects for cards whose text the generic parser can't read. sim: indexes of rules lines now simulated.
  var CARD_SCRIPTS = {
    lightningrush: { sim: [0], effs: [{ op: 'lookDraw', n: 3 }] },
    sealofdiscord: { sim: [0], addPower: 'Chaos', gearActs: [{ label: 'Exhaust: add 1 Chaos power now (it is also used automatically when you pay)', timing: 'reaction', run: function (G, pi) { var p = G.players[pi]; p.poolDom = p.poolDom || {}; p.poolDom.Chaos = (p.poolDom.Chaos || 0) + 1; log(G, 'Seal of Discord adds 1 Chaos power (until end of turn).', pi); } }] },
    starcrossed: { sim: [1], effs: [{ op: 'tohand', t: T('friendly') }, { op: 'tohand', t: T('enemy') }] },
    switcheroo: { sim: [2], effs: [{ op: 'switcheroo' }] },
    existentialdread: { sim: [2], effs: [{ op: 'dread', t: T('enemy', 'bf', { attacking: true }) }] },
    flash: { sim: [1], effs: [{ op: 'tobase', t: T('friendly', 'bf'), opt: true }, { op: 'tobase', t: T('friendly', 'bf'), opt: true }] },
    ridethewind: { sim: [1], effs: [{ op: 'moveUnit', t: T('friendly'), ready: true }] },
    salvage: { sim: [1], effs: [{ op: 'killGear' }, { op: 'draw', n: 1 }] },
    shadowsofthepast: { sim: [0], effs: [{ op: 'recur', n: 2 }] },
    theharrowing: { sim: [0], effs: [{ op: 'reanimate' }] },
    sacrifice: { sim: [1], requires: function (G, pi) { return unitsOf(G, pi).some(function (u) { return might(u) >= 5; }) ? null : 'Needs a friendly Mighty unit (5+ Might) to kill as the extra cost.'; },
      effs: [{ op: 'kill', t: T('friendly', null, { minMight: 5 }), selfOk: true }, { op: 'draw', n: 2 }, { op: 'channel', n: 1 }] },
    deathgrip: { sim: [1], requires: function (G, pi) { return unitsOf(G, pi).length >= 2 ? null : 'Needs two friendly units.'; },
      effs: [{ op: 'kill', t: T('friendly'), selfOk: true }, { op: 'mightOfKilled', t: T('friendly') }, { op: 'draw', n: 1 }] },
    hiddenblade: { sim: [2], effs: [{ op: 'kill', t: T('any', 'bf') }, { op: 'ctrlDraw', n: 2 }] },
    mirrorimage: { sim: [0], effs: [{ op: 'reflect', t: T('any') }] },
    sabotage: { sim: [0], effs: [{ op: 'sabotage' }] },
    thrillofthehunt: { sim: [1], effs: [{ op: 'thrill', t: T('friendly') }] },
    rampage: { sim: [0, 1], effs: [{ op: 'rampage' }] },
    zhonyashourglass: { sim: [1], saveUnit: true },
    charm: { sim: [0], effs: [{ op: 'moveUnit', t: T('enemy') }] },
    defiantdance: { sim: [1], effs: [{ op: 'might', n: 2, t: T('any') }, { op: 'might', n: -2, t: T('any', null, { notIt: true }) }] },
    engarde: { sim: [1], effs: [{ op: 'engarde', t: T('friendly') }] },
    twilightshroud: { sim: [0], effs: [{ op: 'shroud', t: T('friendly') }] },
    shurikenflip: { sim: [0], effs: [{ op: 'deal', n: 2, t: T('enemy', 'bf'), opt: true }, { op: 'moveUnit', t: T('friendly') }] },
    maskofforesight: { sim: [0], aloneBonus: 1 },
    backoff: { sim: [3], effs: null, extra: [{ op: 'drawIf', n: 1 }] },
    tailcloakedmatriarch: { sim: [0, 1], unitAct: { label: 'Empower (2 energy + 1 Chaos power)', energy: 2, power: 1, domain: 'Chaos', exhaust: false,
      req: function (G, u) { return u.empowered ? 'Already empowered.' : null; },
      effs: [{ op: 'empowerSelf' }, { op: 'reanimate', maxEnergy: 3, maxPower: 1, free: true, optional: true }] } },
    mournfulwitness: { sim: [0, 1], combatEnd: 'empower', empoweredMight: 2 },
    pykedocksidebutcher: { sim: [2, 3], play: [{ op: 'extraCost', domain: 'Fury' }] },
    baitedhook: { sim: [0], gearAct: { label: '1 energy + 1 Order power, exhaust: kill a friendly unit, then maybe play a unit from your top 5', energy: 1, power: 1, domain: 'Order',
      effs: [{ op: 'kill', t: T('friendly'), selfOk: true }, { op: 'hook' }] } },
    // ---- units ----
    kennenstormofshuriken: { sim: [0, 1], conquerFx: [{ op: 'grantFlow' }] },
    rhasathesunderer: { sim: [0], costMod: function (G, pi) { return -G.players[pi].trash.length; } },
    noxushopeful: { sim: [0], costMod: function (G, pi) { return G.playedBy[pi] > 0 ? -2 : 0; } },
    fizztrickster: { sim: [0], play: [{ op: 'fizz' }] },
    tornadowarrior: { sim: [1], hiddenFx: [{ op: 'empowerTemp', t: T('friendly', 'here'), opt: true }] },
    baronnashor: { sim: 'all', untargetable: 'always', auraOthers: 2, baronPit: true },
    tideturner: { sim: [1], play: [{ op: 'swapLoc', t: T('friendly', null, { other: true }), opt: true }] },
    treasurehunter: { sim: [0] },
    leblancfragmented: { sim: [1], deathknell: [{ op: 'draw', n: 1 }, { op: 'beginningDraw' }] },
    honestbroker: { sim: [0] },
    karthuseternal: { sim: [0], doubleDeathknell: true },
    guardianangel: { sim: [1], hostSave: true },
    // Diana
    dianalunari: { sim: 'all', dianaPredict: true },
    // Yasuo
    yasuoremorseful: { sim: 'all', attackFx: [{ op: 'mightStrike', here: true }] },
    adaptatron: { sim: 'all', conquerFx: [{ op: 'adaptKill' }] },
    mysticreversal: { sim: [0], counter: {} },   // "gain control of a spell": simulated as a counter (the stolen spell's effect is not replayed)
    lastbreath: { sim: 'all', effs: [{ op: 'lastBreath' }] },
    windandghosts: { sim: 'all', effs: [{ op: 'windGhosts' }] },
    // Budapest/Manila lists (Dec 2026 recheck)
    jhinmurderousartist: { sim: 'all', moveFx: [{ op: 'jhinAdd' }] },
    yasuowindrider: { sim: 'all', moveFx: [{ op: 'windrider' }] },
    kaynunleashed: { sim: 'all', kaynShield: true },
    seamonkey: { sim: 'all', play: [{ op: 'seaMonkey' }] },
    // ---- Manila top-100 decks (Dec 2026)
    jhinmeticulouskiller: { sim: 'all', play: [{ op: 'vision' }], jhinCheap: true },
    curtaincall: { sim: 'all', effs: [{ op: 'curtainCall' }] },
    forecaster: { sim: 'all' },   // "Your Mechs have Vision": not simulated (minor)
    orbofregret: { sim: 'all', gearActs: [{ label: 'Exhaust: give a unit -1 Might this turn (minimum 1)', timing: 'reaction', effs: [{ op: 'mightMin1', n: 1, t: T('enemy') }] }] },
    // Lucian, Merciless: Weaponmaster (parsed); the first time I conquer each turn, ready me.
    lucianmerciless: { sim: 'all', kw: { weaponmaster: true }, conquerFx: [{ op: 'readyOncePerTurn' }] },
    // Jax, Unmatched: Deflect (parsed); while I'm on the board, Equipment in your hand has Quick-Draw (see qdOf).
    jaxunmatched: { sim: 'all', flags: { jaxQD: true } },
    // Counter Strike: the next time a unit would be dealt damage this turn, prevent it (simplified: prevent all of it this turn). Draw 1.
    counterstrike: { sim: 'all', effs: [{ op: 'counterStrike' }, { op: 'draw', n: 1 }] },
    // Blighted Battleaxe: +4 Might; at the end of your turn, if the unit didn't conquer this turn, unattach and deal 4 to it.
    blightedbattleaxe: { sim: 'all', flags: { battleaxe: true } },
    zedfromtheshadows: { sim: 'all', play: [{ op: 'zedFts' }] },
    deathmark: { sim: 'all', effs: [{ op: 'deathMark' }, { op: 'token', count: 1, ready: false, might: 0, name: 'Shadow Clone', kw: {}, here: false }] },
    katarinareckless: { sim: 'all', katarina: true },
    mischievousmarai: { sim: 'all', maraiDeal: true },
    // Renata Glasc, Mastermind: the score ability (4 energy + 4 Mind power, exhaust, only at a battlefield). Her draw ability is not simulated.
    renataglascmastermind: { sim: [1, 2], unitAct: { label: 'Score 1 point (4 energy + 4 Mind power)', energy: 4, power: 4, domain: 'Mind', exhaust: true,
      req: function (G, u) { return u.loc === 'base' ? 'Only while she is at a battlefield.' : null; }, effs: [{ op: 'scorePoint' }] } },
    meldefiantsoul: { sim: 'all', unitAct: { label: 'Empower: discard a spell', energy: 0, power: 0, domain: 'Chaos', exhaust: false, discardSpell: true,
      req: function (G, u) { return u.empowered ? 'Already empowered.' : G.players[u.ctrl].hand.some(function (x) { return x.c.type === 'Spell'; }) ? null : 'No spell to discard.'; }, effs: [{ op: 'melBanish' }] } },
    appliedresearchers: { sim: 'all', researcherDiscount: true, unitAct: { label: 'Empower (3 energy)', energy: 3, power: 0, domain: 'Mind', exhaust: false, req: function (G, u) { return u.empowered ? 'Already empowered.' : null; }, effs: [{ op: 'empowerMel' }] } },
    rebuttal: { sim: 'all', counter: { maxEnergy: 4 } },   // the "pay 1 power to take control of it" option is not simulated: it counters
    shockblast: { sim: 'all', shockBlast: true },
    hextechgauntlets: { sim: 'all', hostTrig: { conquer: [{ effs: [{ op: 'excessDraw' }] }] } },
    losttothesands: { sim: 'all', effs: [{ op: 'lostSands' }] },
    rengarpouncing: { sim: 'all', ambushAnywhere: true },
    sealofrage: { sim: [0], addPower: 'Fury', gearActs: [{ label: 'Exhaust: add 1 Fury power now (it is also used automatically when you pay)', timing: 'reaction', run: function (G, pi) { var p = G.players[pi]; p.poolDom = p.poolDom || {}; p.poolDom.Fury = (p.poolDom.Fury || 0) + 1; log(G, 'Seal of Rage adds 1 Fury power (until end of turn).', pi); } }] },
    sealofstrength: { sim: [0], addPower: 'Body', gearActs: [{ label: 'Exhaust: add 1 Body power now (it is also used automatically when you pay)', timing: 'reaction', run: function (G, pi) { var p = G.players[pi]; p.poolDom = p.poolDom || {}; p.poolDom.Body = (p.poolDom.Body || 0) + 1; log(G, 'Seal of Strength adds 1 Body power (until end of turn).', pi); } }] },
    amateurdemolitionist: { sim: 'all' },   // its Bomb gear token is not simulated (no Bomb card text in the data)
    downwell: { sim: 'all', effs: [{ op: 'downwell' }] },
    lingeringanimus: { sim: 'all', animus: true },
    mindsplitter: { sim: 'all', play: [{ op: 'mindsplit' }] },
    enthrallingprotector: { sim: 'all', unitAct: { label: 'Spend 2 XP: buff me', energy: 0, power: 0, domain: 'Order', exhaust: false,
      req: function (G, u) { return u.buff ? 'Already buffed.' : G.players[u.ctrl].xp >= 2 ? null : 'Needs 2 XP.'; }, payXp: 2, effs: [{ op: 'buff', t: { sel: 'self' } }] } },
    gemhandhunter: { sim: 'all', bonusMight: function (G, u) { return G.players[u.ctrl].xp >= 6 ? 1 : 0; } },
    keepersverdict: { sim: 'all', effs: [{ op: 'verdict', t: T('enemy', 'bf') }] },
    jarvanivmartialparagon: { sim: 'all', conquerFx: [{ op: 'jarvanChannel' }] },   // "Deploy gear have Action" not simulated
    demacianstandard: { sim: 'all', standardBonus: true },   // "may return to hand when you hold" not used
    qiyanavictorious: { sim: 'all', conquerFx: [{ op: 'qiyana' }] },
    unsunghero: { sim: 'all', unsungHero: true },
    viktorleader: { sim: 'all', viktorLeader: true },
    burnaway: { sim: 'all', effs: [{ op: 'burnAway' }] },
    facebreaker: { sim: 'all', effs: [{ op: 'facebreaker' }] },
    ravenbloomconservatory: { sim: 'all', defendFx: [{ op: 'conservatory' }] },
    pakaaprotector: { sim: 'all', moveFx: [{ op: 'pakaa' }] },
    faeporter: { sim: 'all', moveBfFx: [{ op: 'faePorter' }] },
    thesyren: { sim: 'all', gearActs: [{ label: '1 energy, exhaust: move a friendly unit at a battlefield to your base', energy: 1, effs: [{ op: 'syren' }],
      aiValue: function (G, pi) { var t = syrenTarget(G, pi); return t ? t.v : -5; } }] },
    vilemaw: { sim: 'all', vilemaw: true },
    gemjammer: { sim: 'all', play: [{ op: 'gemJam' }] },
    sandswepttomb: { sim: 'all' },   // in cardCost (approximate: any spell that can choose a friendly unit, while you have a unit there)
    forgeofthefluft: { sim: 'all' },   // in legendActs
    kibarrier: { sim: 'all', effs: [{ op: 'kiBarrier', t: T('friendly') }] },
    shimmeringswimmer: { sim: 'all', play: [{ op: 'swimmer' }] },
    undertitan: { sim: 'all', play: [{ op: 'undertitan' }], revealEnergy: 2 },
    lacerate: { sim: [0], effs: [{ op: 'lacerate' }] },
    meticulousrestorationist: { sim: 'all', restorer: true },
    undyinglegion: { sim: 'all', trashCost: { energy: 3, power: 1, legion: true } },
    jarvanivroyalheir: { sim: 'all', attackFx: [{ op: 'jarvanRally' }] },
    forbiddentechnique: { sim: 'all', forbiddenTech: true },
    diviningshells: { sim: 'all', gearPlayFx: [{ op: 'vision' }], gearActs: [{ label: 'Kill this, exhaust: give a unit +2 Might this turn', killSelf: true, effs: [{ op: 'might', n: 2, t: T('friendly', 'bf') }],
      req: function (G, pi) { return G.units.some(function (u) { return u.ctrl === pi && !u.dead && u.loc !== 'base'; }) ? null : 'Needs a friendly unit at a battlefield.'; } }] },
    shadyspectacles: { sim: 'all', copyBest: true },
    heraldofscales: { sim: 'all', dragonDiscount: true },
    dunedrake: { sim: 'all', attackFx: [{ op: 'duneDrake' }] },
    gentlegemdragon: { sim: 'all', gemDragon: true },
    showofstrength: { sim: 'all', effs: [{ op: 'showStrength' }] },
    accelerationgate: { sim: 'all', effs: [{ op: 'accelGate' }] },
    energyconduit: { sim: 'all', addEnergy: true },
    zedwithoutasound: { sim: 'all', unitAct: { label: '1 energy + 1 Chaos power: swap with a Shadow Clone', energy: 1, power: 1, domain: 'Chaos', exhaust: false, effs: [{ op: 'zedSwap' }],
      req: function (G, u) { return G.units.some(function (v) { return v.ctrl === u.ctrl && v.c.name === 'Shadow Clone' && v.loc !== u.loc; }) ? null : 'Needs a Shadow Clone elsewhere.'; } } },
    // Lux
    luxcrownguard: { sim: 'all', spellEnergy: true },
    dragunder: { sim: 'all' },   // the "2 less from anywhere other than hand" discount is not used (it is only ever played from hand here)
    theruination: { sim: 'all', effs: [{ op: 'ruination' }] },
    vanguardarmory: { sim: 'all', gearActs: [{ label: 'Exhaust: play three 1 Might Recruit unit tokens', effs: [{ op: 'token', count: 3, ready: false, might: 1, name: 'Recruit', kw: {}, here: false }] }] },
    vilemawslair: { sim: 'all' },   // in canMove
    // Ahri
    ahriinquisitive: { sim: 'all', attackFx: [{ op: 'ahriShrink', n: 2 }], defendFx: [{ op: 'ahriShrink', n: 2 }] },
    chakramdancer: { sim: 'all', play: [{ op: 'chakram' }] },
    heartofdarkice: { sim: 'all', gearActs: [{ label: 'Exhaust: give a unit +3 Might this turn', effs: [{ op: 'might', n: 3, t: T('friendly', 'bf') }],
      req: function (G, pi) { return G.units.some(function (u) { return u.ctrl === pi && !u.dead && u.loc !== 'base'; }) ? null : 'Needs a friendly unit at a battlefield.'; } }] },
    // Teemo
    teemostrategist: { sim: 'all', defendFx: [{ op: 'teemoReveal' }], hiddenFx: [{ op: 'teemoReveal' }] },
    windsinger: { sim: 'all', kw: { hidden: true } },
    boneskewer: { sim: 'all', effs: [{ op: 'boneSkewer' }] },
    guerillawarfare: { sim: 'all', effs: [{ op: 'guerilla' }] },
    // Jinx
    jinxrebel: { sim: 'all', onDiscard: true },
    piercinglight: { sim: 'all', effs: [{ op: 'deal', n: 2, t: T('enemy', 'bf') }, { op: 'deal', n: 2, t: T('enemy'), opt: true }] },
    supermegadeathrocket: { sim: 'all', rocket: true },
    // Lillia
    lilliafaefawn: { sim: 'all', moveFx: [{ op: 'faeSprite' }] },
    smokeandmirrors: { sim: 'all', effs: [{ op: 'smokeMirrors' }, { op: 'draw', n: 1 }] },
    invigoratingbloom: { sim: 'all', gearActs: [{ label: 'Exhaust a friendly Mighty unit, exhaust: draw 1', effs: [{ op: 'bloomDraw' }],
      req: function (G, pi) { return G.units.some(function (u) { return u.ctrl === pi && !u.dead && !u.ex && might(u) >= 5; }) ? null : 'Needs a ready friendly Mighty unit (5+ Might).'; } }] },
    // Kha'Zix
    akshanmischievous: { sim: 'all', kw: { weaponmaster: true }, play: [{ op: 'akshanSteal' }] },
    voidassault: { sim: 'all', effs: [{ op: 'voidAssault' }] },
    // Illaoi: a Tentacle when played or when she scores; +1 Might per friendly token unit
    illaoiprophetofthegreatkraken: { sim: 'all', play: [{ op: 'token', count: 1, ready: false, might: 1, name: 'Tentacle', kw: {}, here: false }], conquerFx: [{ op: 'token', count: 1, ready: false, might: 1, name: 'Tentacle', kw: {}, here: false }], holdFx: [{ op: 'token', count: 1, ready: false, might: 1, name: 'Tentacle', kw: {}, here: false }],
      bonusMight: function (G, u) { return G.units.filter(function (v) { return v.ctrl === u.ctrl && v.token && !v.dead; }).length; } },
    // Soulgorger: play a unit from your trash ignoring its energy cost (power still paid)
    soulgorger: { sim: 'all', play: [{ op: 'reanimate', optional: true }] },
    upfromthedeep: { sim: [0], effs: [{ op: 'token', count: 2, ready: false, might: 1, name: 'Tentacle', kw: {}, here: false }] },
    // Draven
    dravenshowboat: { sim: 'all', bonusMight: function (G, u) { return G.players[u.ctrl].points; } },
    overzealousfan: { sim: 'all', defendFx: [{ op: 'fanBounce' }] },
    hweibroodingpainter: { sim: 'all', moveFx: [{ op: 'hwei' }] },
    moonfall: { sim: 'all', effs: [{ op: 'moonfall' }] },
    brutalizer: { sim: [1], freshBonus: 2 },
    soulsword: { sim: [1], levelBonus: { level: 3, n: 1 } },
    handhammer: { sim: [1], pairBonus: 2 },
    lastrites: { sim: [1], hostTrig: { conquer: [{ effs: [{ op: 'reanimate', full: true, optional: true }] }], hold: [{ effs: [{ op: 'reanimate', full: true, optional: true }] }] } },
    glascmixologist: { sim: [0], deathknell: [{ op: 'reanimate', maxEnergy: 3, maxPower: 1, free: true, optional: true }] },
    thousandtailedwatcher: { sim: [1], play: [{ op: 'shrinkAll', n: 3 }] },
    riftherald: { sim: [0, 1], moveBfFx: [{ op: 'lookUnit', n: 3 }], deathknell: [{ op: 'fromHand' }] },
    irresistiblefaefolk: { sim: [0], moveBfFx: [{ op: 'pull', t: T('enemy', null, { notHere: true }), opt: true }] },
    kinkouinitiate: { sim: [0], play: [{ op: 'drawIfMight', n: 5 }] },
    dariustrifarian: { sim: [0], onSecondCard: true },
    ireliafervent: { sim: [1], onChosenOrReady: true },
    scuttlecrab: { sim: [1], deathknell: [{ op: 'revealHand' }, { op: 'xp', n: 1 }] },
    pykereturned: { sim: [2], goldOnEnemyDeath: true },
    ezrealprodigy: { sim: [1], cheaperExtras: true },
    akalisilent: { sim: [0], untargetable: 'outOfCombat' },
    vexapathetic: { sim: [1], stunNewUnits: true },
    lonelyporo: { sim: [0], deathknell: [{ op: 'drawIfAlone' }] },
    rengartrophyhunter: { sim: [1], ambushAnywhere: true },
    // ---- battlefields ----
    seatofpower: { sim: [0], bfconquer: [{ op: 'seatDraw' }] },
    emperorsdais: { sim: [0], bfconquer: [{ op: 'dais' }] },
    sunkentemple: { sim: [0], bfconquer: [{ op: 'sunken' }] },
    targonspeak: { sim: [0], bfconquer: [{ op: 'targon' }] },
    minefield: { sim: [0], bfconquer: [{ op: 'burn', n: 2 }] },
    ruinedmonastery: { sim: 'all', bfconquer: [{ op: 'discard', n: 1, opt: true, gate: true }, { op: 'channel', n: 1, exhausted: true }] },
    duskroselab: { sim: [0] }, starspring: { sim: [0] }, windswepthillock: { sim: [0] }, backalleybar: { sim: [0] }, voidgate: { sim: [0] }, abandonedhall: { sim: [0] },
    // Counters: offered as reactions when the opponent casts a spell.
    defy: { sim: [1], counter: { maxEnergy: 4, maxPower: 1 } },
    abandon: { sim: [1, 2], counter: { toHand: true, predict: true } },
    notsofast: { sim: [1], counter: { targetsFriendly: true } }
  };
  function applyCardScript(c) {
    // [Flow] N energy (+ rainbow runes): cast again from your trash, then banish. [Repeat] N energy: pay again to repeat.
    c.P.lines.forEach(function (l) {
      var m = l.text.match(/^\[Flow\] (\d+) energy((?: (?:rainbow|fury|calm|mind|body|chaos|order) rune)*)$/);
      if (m && c.type === 'Spell') { var fd = (m[2].match(/\w+(?= rune)/g) || []); c.P.flow = { energy: +m[1], power: fd.length, doms: fd.filter(function (d) { return d !== 'rainbow'; }).map(function (d) { return d[0].toUpperCase() + d.slice(1); }) }; l.sim = true; }
      var r = l.text.match(/^\[Repeat\] (\d+) energy(?: (\w+) rune)?$/);
      if (r && c.type === 'Spell') { c.P.repeat = { energy: +r[1], power: r[2] ? 1 : 0, domain: r[2] ? r[2][0].toUpperCase() + r[2].slice(1) : null }; l.sim = true; }
    });
    var sc = CARD_SCRIPTS[norm(c.name)];
    if (!sc || c.type === 'Legend') return;
    if (sc.sim === 'all') sc.sim = c.P.lines.map(function (l, i) { return i; });
    (sc.sim || []).forEach(function (i) { if (c.P.lines[i]) c.P.lines[i].sim = true; });
    if (sc.effs) c.P.spell = sc.effs;
    if (sc.extra) c.P.spell = c.P.spell.concat(sc.extra);
    if (sc.requires) c.P.requires = sc.requires;
    if (sc.counter) c.P.counter = sc.counter;
    if (sc.addPower) c.P.addPower = sc.addPower;
    if (sc.saveUnit) c.P.saveUnit = true;
    if (sc.aloneBonus) c.P.aloneBonus = sc.aloneBonus;
    if (sc.gearAct) c.P.gearActs = [sc.gearAct];
    if (sc.gearActs) c.P.gearActs = sc.gearActs;
    if (sc.unitAct) c.P.unitAct = sc.unitAct;
    if (sc.empoweredMight) c.P.empoweredMight = sc.empoweredMight;
    if (sc.combatEnd) c.P.combatEnd = sc.combatEnd;
    if (sc.play) (c.P.trig.play = c.P.trig.play || []).push({ effs: sc.play });
    ['onExhausted', 'grantKw', 'equipAltExhaust', 'needsGearHere', 'secondDrawBonus', 'shieldHere', 'onGearMove', 'gearPlayFx', 'gearConquerFx', 'onGearExhaust', 'drawOnTripleExhaust', 'entersReadyIf', 'playToBf', 'costMod', 'cheaperExtras', 'lethalDamage', 'endOfTurn', 'entersExhausted', 'addEnergy', 'gutterWin', 'levelKw', 'heronDiscount', 'attachFromHidden', 'grantAccelerate', 'empoweredDeathknell', 'readyOnGear', 'untargetable', 'auraOthers', 'doubleDeathknell', 'onSecondCard', 'onChosenOrReady', 'goldOnEnemyDeath', 'stunNewUnits', 'ambushAnywhere', 'hostSave', 'freshBonus', 'levelBonus', 'pairBonus', 'hostTrig', 'mightyKw', 'empKw', 'empoweredKw', 'beginFx', 'bonusMight', 'noCombatDamage', 'gankHere', 'readyMighty', 'extraChannel', 'noMoveToBase', 'onBecomeReady', 'friendExhaustMight', 'onLeave', 'readyOnGearPlay', 'hiddenPlayMight', 'gearDeathknell', 'spellMight', 'banishSelf', 'channelOnEnemyDeathHere', 'holdReturn', 'playOpen', 'baronPit', 'jhinCheap', 'researcherDiscount', 'shockBlast', 'animus', 'viktorLeader', 'standardBonus', 'unsungHero', 'katarina', 'excessDraw', 'maraiDeal', 'powerMod', 'boarReady', 'dreamroot', 'lockUp', 'svell', 'apprentice'].forEach(function (k) { if (sc[k]) c.P[k] = sc[k]; });
    if (sc.defendFx) (c.P.trig.defend = c.P.trig.defend || []).push({ effs: sc.defendFx });
    if (sc.bfhold) (c.P.trig.bfhold = c.P.trig.bfhold || []).push({ effs: sc.bfhold });
    if (sc.deathknell) c.P.trig.deathknell = [{ effs: sc.deathknell }];
    if (sc.conquerFx) (c.P.trig.conquer = c.P.trig.conquer || []).push({ effs: sc.conquerFx });
    if (sc.moveBfFx) (c.P.trig.moveBf = c.P.trig.moveBf || []).push({ effs: sc.moveBfFx });
    if (sc.moveFx) (c.P.trig.move = c.P.trig.move || []).push({ effs: sc.moveFx });
    if (sc.dianaPredict) c.P.dianaPredict = true;
    if (sc.spellEnergy) c.P.spellEnergy = true;
    ['vilemaw', 'revealEnergy', 'restorer', 'trashCost', 'forbiddenTech', 'copyBest', 'dragonDiscount', 'gemDragon', 'addEnergy'].forEach(function (k) { if (sc[k] != null) c.P[k] = sc[k]; });
    if (sc.onDiscard) c.P.onDiscard = true;
    if (sc.kaynShield) c.P.kaynShield = true;
    if (sc.rocket) c.P.rocket = true;
    if (sc.flags) Object.assign(c.P, sc.flags);
    if (sc.kw) Object.assign(c.P.kw, sc.kw);
    if (sc.clearKw) sc.clearKw.forEach(function (k) { delete c.P.kw[k]; });
    if (sc.hiddenFx) c.P.trig.playHidden = [{ effs: sc.hiddenFx }];
    if (sc.attackFx) (c.P.trig.attack = c.P.trig.attack || []).push({ effs: sc.attackFx });
    if (sc.holdFx) (c.P.trig.hold = c.P.trig.hold || []).push({ effs: sc.holdFx });
    if (sc.bfconquer) (c.P.trig.bfconquer = c.P.trig.bfconquer || []).push({ effs: sc.bfconquer });
  }

  // Reaction window: may the opponent (pi) counter this spell or targeting? Returns true if countered.
  async function reactTo(G, pi, ctx, pickedUnit) {
    if (G.winner != null || ctx.reacted) return false;
    var p = G.players[pi], spell = ctx.spell, caster = opp(pi);
    var options = p.hand.filter(function (card) {
      var k = card.c.P.counter;
      if (!k) return false;
      var cost = cardCost(card.c, false);
      if (!canPay(p, cost.energy, cost.power, cost.domains)) return false;
      if (pickedUnit) return !!k.targetsFriendly && pickedUnit.ctrl === pi;
      if (!spell || k.targetsFriendly) return false;
      if (k.maxEnergy != null && ((spell.c.energy || 0) > k.maxEnergy || (spell.c.power || 0) > k.maxPower)) return false;
      if (k.minPower != null && (spell.c.power || 0) < k.minPower) return false;
      if (k.needPrior && !(G.players[caster].spellTurnNo === G.turnNo && G.players[caster].spellN >= 2)) return false;
      return true;
    });
    for (var i = 0; i < options.length; i++) {
      var card = options[i], what = spell ? spell.c.name : (ctx.srcName || 'that ability');
      var aiWants = pickedUnit ? unitValue(pickedUnit) >= 4 : ((spell.c.energy || 0) + (spell.c.power || 0) >= 3 ||
        ((spell.c.energy || 0) + (spell.c.power || 0) >= 2 && (spell.c.P.spell || []).some(function (e) { return isHarmful(e) && e.t && e.t.sel !== 'friendly'; })));
      // Level 8: judge the spell by what it does, as a human would. Counter it when it is worth more to the caster than
      // the counter costs us (removal on our unit, the trick that wins their fight, card draw...).
      if (!pickedUnit && spell && aiLvl(G, pi) >= 8) {
        var sv = evalEffects(G, caster, spell.c.P.spell || [], { src: null, loc: ctx.loc != null ? ctx.loc : G.showdownAt });
        var cc = (card.c.energy || 0) + (card.c.power || 0);
        aiWants = aiWants || (sv.good && sv.value >= 1.5 + 0.5 * cc) || (G.showdownAt != null && sv.good && sv.value >= 1);
      }
      var text = G.players[caster].name + (caster === 0 ? ' are' : ' is') + ' ' + (pickedUnit ? 'targeting your ' + pickedUnit.c.name + ' with ' + what : 'casting ' + what) + '. Counter it with ' + card.c.name + '?';
      if (!(await confirm(G, pi, 'Reaction', text, aiWants))) continue;
      var cost = cardCost(card.c, false);
      pay(G, pi, cost.energy, cost.power, cost.domains);
      p.hand.splice(p.hand.indexOf(card), 1); p.trash.push(card);
      ctx.reacted = true;
      log(G, p.name + ' counter' + (pi === 0 ? '' : 's') + ' ' + what + ' with ' + card.c.name + '.', pi);
      var tax = card.c.P.counter.tax, cp = G.players[caster];
      if (tax && energyAvail(cp) >= tax && (await confirm(G, caster, card.c.name, 'Pay ' + tax + ' energy so ' + what + ' is not countered?', true))) {
        pay(G, caster, tax, 0, []); log(G, cp.name + ' pay' + (caster === 0 ? '' : 's') + ' ' + tax + ' energy: ' + what + ' resolves.', caster); return false;
      }
      if (card.c.P.counter.toHand && spell) { ctx.countered = 'hand'; log(G, spell.c.name + ' returns to its owner\'s hand.', pi); }
      if (card.c.P.counter.predict) await OPS.predict(G, pi, {}, [], { srcName: card.c.name });
      if (card.c.P.counter.mightToFriendly && spell && unitsOf(G, pi).length) {
        var mine2 = unitsOf(G, pi), best2 = mine2.slice().sort(function (a, b) { return might(b) - might(a); })[0];
        var rid = await ask(G, pi, { type: 'target', title: card.c.name, text: 'Give a friendly unit +' + (spell.c.energy || 0) + ' Might this turn', cands: mine2.map(function (x) { return x.uid; }), optional: false, auto: best2.uid });
        var ru = mine2.filter(function (x) { return x.uid === rid; })[0] || best2; ru.temp += spell.c.energy || 0; log(G, card.c.name + ' gives ' + ru.c.name + ' +' + (spell.c.energy || 0) + ' Might this turn.', pi);
      }
      return true;
    }
    return false;
  }
  function canUseGear(G, pi, iid, idx) {
    var p = G.players[pi], g = p.gear.filter(function (x) { return x.iid === iid; })[0];
    if (!g || !g.c.P.gearActs) return { ok: false, why: 'This gear has no activated ability.' };
    if (idx == null) { for (var i = 0; i < g.c.P.gearActs.length; i++) if (canUseGear(G, pi, iid, i).ok) return { ok: true }; return { ok: false, why: 'No ability is usable right now.' }; }
    var a = g.c.P.gearActs[idx];
    if (G.winner != null || (G.active !== pi && a.timing !== 'reaction')) return { ok: false, why: "It's not your turn." };
    if (a.exhaust !== false && g.ex) return { ok: false, why: 'It is exhausted.' };
    if (a.req) { var w = a.req(G, pi, g); if (w) return { ok: false, why: w }; }
    p.payingGear = true; var okPay = canPay(p, a.energy || 0, a.power || 0, a.domain ? [a.domain] : []); p.payingGear = false;
    if (!okPay) return { ok: false, why: 'Needs ' + (a.energy || 0) + ' energy' + (a.power ? ' and ' + a.power + ' ' + a.domain + ' power' : '') + '.' };
    if ((a.effs || []).some(function (e) { return e.selfOk; }) && !unitsOf(G, pi).length) return { ok: false, why: 'You need a friendly unit to kill.' };
    if (a.discard && !p.hand.length) return { ok: false, why: 'You need a card in hand to discard.' };
    if (a.recycleTrash && p.trash.length < a.recycleTrash) return { ok: false, why: 'Needs ' + a.recycleTrash + ' cards in your trash.' };
    return { ok: true };
  }
  async function useGear(G, pi, iid, idx) {
    if (idx == null) idx = 0;
    var chk = canUseGear(G, pi, iid, idx);
    if (!chk.ok) return chk;
    if (G.probe) probeHit(G, actDesc(G, 'gear', pi, [iid, idx]));
    var p = G.players[pi], g = p.gear.filter(function (x) { return x.iid === iid; })[0], a = g.c.P.gearActs[idx];
    p.payingGear = true; pay(G, pi, a.energy || 0, a.power || 0, a.domain ? [a.domain] : []); p.payingGear = false;
    if (a.exhaust !== false) { g.ex = true; if (g.c.P.onGearExhaust) await resolveEffects(G, pi, g.c.P.onGearExhaust, { src: null, loc: g.loc, srcName: g.c.name }); }
    if (a.recycleTrash) for (var r = 0; r < a.recycleTrash; r++) p.deck.push(p.trash.shift());
    if (a.discard) await applyEffect(G, pi, { op: 'discard', n: a.discard }, [], { srcName: g.c.name });
    if (a.killSelf) { p.gear.splice(p.gear.indexOf(g), 1); p.trash.push(g); }
    log(G, p.name + ' use' + (pi === 0 ? '' : 's') + ' ' + g.c.name + ': ' + a.label + '.', pi);
    if (a.run) a.run(G, pi, g);
    await resolveEffects(G, pi, a.effs || [], { src: null, loc: null, srcName: g.c.name, gear: g });
    return { ok: true };
  }


  /* ---------------- keywords: Burn, Hidden, Equip, showdowns ---------------- */
  // [Burn N]: put the top N cards of your Main Deck into your trash (an empty deck burns out as usual).
  function burn(G, pi, n) {
    var p = G.players[pi], done = 0;
    for (var i = 0; i < n && G.winner == null; i++) {
      if (!p.deck.length) {
        p.deck = shuffle(p.trash.splice(0), G.rnd);
        log(G, p.name + ' burned out: trash shuffled into a new deck, ' + G.players[opp(pi)].name + ' scores 1.', pi);
        addPoints(G, opp(pi), 1, p.name + ' burned out');
      }
      if (p.deck.length) { p.trash.push(p.deck.shift()); done++; }
    }
    return done;
  }
  function equipCostText(c) {
    var ec = c.P.equipCost || { energy: 0, power: [], recycleTrash: 0 }, parts = [];
    if (ec.energy) parts.push(ec.energy + ' energy');
    ec.power.forEach(function (d) { parts.push('1 ' + (d === 'any' ? 'any' : d) + ' power'); });
    if (ec.recycleTrash) parts.push('recycle ' + ec.recycleTrash + ' cards from your trash');
    return parts.join(' + ') || 'free';
  }
  function canEquip(G, pi, g) {
    var p = G.players[pi], ec = g.c.P.equipCost || { energy: 0, power: [], recycleTrash: 0 };
    if (!g.c.P.equip) return { ok: false, why: 'Not equipment.' };
    if (G.winner != null || G.active !== pi) return { ok: false, why: "It's not your turn." };
    if (!unitsOf(G, pi).length) return { ok: false, why: 'You have no unit to attach it to.' };
    if (energyAvail(p) < ec.energy) return { ok: false, why: 'Equip needs ' + equipCostText(g.c) + '.' };
    var needAny = ec.power.filter(function (d) { return d === 'any'; }).length, doms = ec.power.filter(function (d) { return d !== 'any'; });
    p.payingGear = true; var okD = !doms.length || canPay(p, ec.energy, doms.length, doms), okA = !needAny || anyPowerAvail(p) >= needAny + doms.length; p.payingGear = false;
    if (!okD) return { ok: false, why: 'Equip needs ' + equipCostText(g.c) + '.' };
    if (!okA && !canEquipAlt(G, pi, g)) return { ok: false, why: 'Equip needs ' + equipCostText(g.c) + (g.c.P.equipAltExhaust ? ' or another ready unit to exhaust' : '') + '.' };
    if (p.trash.length < ec.recycleTrash) return { ok: false, why: 'Equip needs ' + ec.recycleTrash + ' cards in your trash.' };
    if (ec.xp && (p.xp || 0) < ec.xp) return { ok: false, why: 'Equip needs ' + ec.xp + ' XP.' };
    if (ec.killFriendly && unitsOf(G, pi).length < 2) return { ok: false, why: 'Equip needs another friendly unit to kill.' };
    return { ok: true };
  }
  function canEquipAlt(G, pi, g) { return g.c.P.equipAltExhaust && unitsOf(G, pi).filter(function (u) { return !u.ex; }).length >= 2;
  }
  async function equipGear(G, pi, g, hostUid) {
    var chk = canEquip(G, pi, g);
    if (!chk.ok) return chk;
    if (G.probe) probeHit(G, actDesc(G, 'equip', pi, [g, hostUid]));
    var p = G.players[pi], ec = g.c.P.equipCost || { energy: 0, power: [], recycleTrash: 0 };
    if (ec.killFriendly) {   // Blade of the Ruined King: kill a friendly unit as part of the cost (not the one it attaches to)
      var kc = unitsOf(G, pi).slice().sort(function (a, b) { return unitValue(a) - unitValue(b); }), keep = kc[kc.length - 1];
      var kpool = kc.filter(function (u) { return u !== keep; });
      var kid = await ask(G, pi, { type: 'target', title: g.c.name, text: 'Equip cost: kill a friendly unit', cands: kpool.map(function (u) { return u.uid; }), optional: false, auto: kpool[0].uid });
      var kv = kpool.filter(function (u) { return u.uid === kid; })[0] || kpool[0];
      log(G, g.c.name + ': ' + kv.c.name + ' is killed to pay the Equip cost.', pi); await killUnit(G, kv, 'cost'); await checkDeaths(G);
    }
    if (ec.xp) { p.xp -= ec.xp; log(G, g.c.name + ': spend ' + ec.xp + ' XP.', pi); }
    var units = unitsOf(G, pi), best = units.slice().sort(function (a, b) { return a.equips.length - b.equips.length || might(b) - might(a); })[0];
    if (g.c.P.svell) {   // Svellsongur: copy the unit whose triggers are worth the most (Ivern - Friend to All's point)
      var svv = function (u) { var t = u.c.P.trig || {}; return (u.c.P.trig && /ivernScore/.test(JSON.stringify(t)) ? 10 : 0) + ['conquer', 'hold', 'attack'].reduce(function (n, k) { return n + (t[k] || []).length; }, 0) - (u.token ? 5 : 0); };
      best = units.slice().sort(function (a, b) { return svv(b) - svv(a) || might(b) - might(a); })[0];
    }
    if (!units.length) return { ok: false, why: 'No unit left to attach it to.' };
    var hid = hostUid != null ? hostUid : await ask(G, pi, { type: 'target', title: g.c.name, text: 'Attach to which unit? (+' + g.c.P.equipBonus + ' Might)', cands: units.map(function (u) { return u.uid; }), optional: false, auto: best.uid });
    var host = units.filter(function (u) { return u.uid === hid; })[0] || best;
    var doms = ec.power.filter(function (d) { return d !== 'any'; });
    var useAlt = false;
    if (canEquipAlt(G, pi, g)) {
      var anyOk = anyPowerAvail(p) >= ec.power.length;
      useAlt = !anyOk || (await confirm(G, pi, g.c.name, 'Exhaust a friendly unit instead of paying 1 power to equip?', false));
    }
    if (useAlt) {
      var ex = unitsOf(G, pi).filter(function (u) { return !u.ex && u !== host; });
      var eid = await ask(G, pi, { type: 'target', title: g.c.name, text: 'Exhaust a friendly unit to pay the Equip cost', cands: ex.map(function (u) { return u.uid; }), optional: false, auto: ex[0].uid });
      await exhaustUnits(G, pi, [ex.filter(function (u) { return u.uid === eid; })[0] || ex[0]]);
    } else {
      p.payingGear = true;
      pay(G, pi, ec.energy, doms.length, doms);
      payAnyPower(G, pi, ec.power.filter(function (d) { return d === 'any'; }).length, 'Equip');
      p.payingGear = false;
    }
    for (var i = 0; i < ec.recycleTrash; i++) p.deck.push(p.trash.shift());
    p.gear.splice(p.gear.indexOf(g), 1);
    host.equips.push(g); g.attachTurn = G.turnNo;
    log(G, g.c.name + ' is equipped to ' + host.c.name + ' (+' + g.c.P.equipBonus + ' Might).', pi);
    return { ok: true };
  }
  // [Hidden]: pay 1 power of any domain to put the card face down at a battlefield you control. Play it from a later turn for 0 energy, even as a reaction.
  function hideSpots(G, pi, iid) {
    var p = G.players[pi], card = p.hand.filter(function (x) { return x.iid === iid; })[0];
    if (!card || !card.c.P.kw.hidden || G.active !== pi || G.winner != null) return [];
    if (!anyPowerAvail(p) && p.freeHide !== G.turnNo && !(p.legend.c && p.legend.c.P.hideEnergy && energyAvail(p) >= 1)) return [];
    return G.bfs.map(function (b, i) { return i; }).filter(function (i) { return G.bfs[i].ctrl === pi && p.hidden.filter(function (h) { return h.loc === i; }).length < (bfNorm(G, i) === 'bandletree' ? 2 : 1); });
  }
  function hideCard(G, pi, iid, bi) {
    if (hideSpots(G, pi, iid).indexOf(bi) < 0) return { ok: false, why: "You can't hide that card there." };
    if (G.probe) probeHit(G, actDesc(G, 'hide', pi, [iid, bi]));
    var p = G.players[pi], card = p.hand.filter(function (x) { return x.iid === iid; })[0];
    if (p.freeHide === G.turnNo) { /* Guerilla Warfare: ignore costs */ } else if (!anyPowerAvail(p) || (p.legend.c && p.legend.c.P.hideEnergy && energyAvail(p) >= 3)) pay(G, pi, 1, 0, []); else payAnyPower(G, pi, 1, 'Hide');
    p.hand.splice(p.hand.indexOf(card), 1);
    p.hidden.push({ card: card, loc: bi, turn: G.turnNo });
    G.units.filter(function (u) { return u.ctrl === pi && !u.dead && u.c.P.katarina && u.ex; }).forEach(function (u) { u.ex = false; log(G, u.c.name + ' readies (you hid a card).', pi); });
    if (bfNorm(G, bi) === 'bandlescoutsacademy') addGold(G, pi, 1, "Bandle Scouts' Academy");
    log(G, p.name + ' hide' + (pi === 0 ? '' : 's') + ' a card face down at ' + bfName(G, bi) + (pi === 0 ? ' (' + card.c.name + ')' : '') + '.', pi);
    return { ok: true };
  }
  // Hidden cards at a battlefield you no longer control go to the trash.
  function checkHidden(G) {
    G.players.forEach(function (p) {
      p.hidden.slice().forEach(function (h) {
        if (G.bfs[h.loc].ctrl !== p.pi) { p.hidden.splice(p.hidden.indexOf(h), 1); p.trash.push(h.card); log(G, p.name + ' lost control of ' + bfName(G, h.loc) + ': the hidden ' + h.card.c.name + ' is trashed.', p.pi); }
      });
    });
  }
  // What a player could play right now in a showdown at battlefield bi (or as a reaction).
  function showdownOptions(G, pi, bi) {
    var p = G.players[pi], out = [];
    p.hand.forEach(function (card) {
      var c = card.c;
      if (c.P.counter) return;
      // Ambush: only to a battlefield where you have units (Rengar's units also where enemies are) (rule 822)
      if (c.type === 'Unit') {
        var ambOk = unitsAt(G, bi, pi).length > 0 || (c.P.ambushAnywhere && unitsAt(G, bi, opp(pi)).length > 0);
        if (c.P.kw.ambush && ambOk && bfNorm(G, bi) !== 'rockfallpath' && canPlay(G, pi, card.iid, false, { reaction: true }).ok) out.push({ card: card, kind: 'ambush' });
        // Reaction units can be played in Closed States on any turn (813.1.c.1)
        else if (!c.P.kw.ambush && (c.P.kw.reaction || c.P.kw.action) && canPlay(G, pi, card.iid, false, { reaction: true }).ok) out.push({ card: card, kind: 'unit' });
        return;
      }
      // Quick-Draw / Reaction gear (819.1.b)
      if (c.type === 'Gear') { if ((c.P.kw.reaction || qdOf(G, pi, c) || c.P.kw.action) && canPlay(G, pi, card.iid, false, { reaction: true }).ok) out.push({ card: card, kind: 'gear' }); return; }
      if ((c.P.kw.reaction || c.P.kw.action) && c.P.spell.length && canPlay(G, pi, card.iid, false, { reaction: true }).ok) out.push({ card: card, kind: 'spell' });
    });
    p.hidden.forEach(function (h) {
      if (h.loc === bi && !h.card.c.P.counter && canPlay(G, pi, h.card.iid, false, { reaction: true }).ok) out.push({ card: h.card, kind: 'hidden' });
    });
    legendActs(G, pi).forEach(function (a, idx) {
      if (canUseLegend(G, pi, idx, { showdown: bi }).ok) out.push({ card: { c: p.legend.c }, kind: 'legend', idx: idx, label: a.label });
    });
    return out;
  }
  function aiShowdownPick(G, pi, bi, opts, winning) {
    var best = null;
    opts.forEach(function (o, i) {
      var c = o.card.c, v = 0;
      if (o.kind === 'legend') {
        var la = legendActs(G, pi)[o.idx], le = actEffects(G, pi, la);
        if (le.some(function (e) { return e.op === 'assault'; })) v = !winning && pi === G.active ? 3 : 0;
        else if (le.some(function (e) { return e.op === 'tobase'; })) v = !winning ? 2.5 : 0;
        if (v >= 1.5 && (!best || v > best.v)) best = { v: v, i: i };
        return;
      }
      if (o.kind === 'ambush' || (o.kind === 'hidden' && c.type === 'Unit')) v = winning ? 0 : (c.might || 0) + 1;
      else if (o.kind === 'gear' && qdOf(G, pi, c) && unitsAt(G, bi, pi).length) v = winning ? 0 : (c.P.equipBonus || 1) + 0.5;
      else {
        var ev = evalEffects(G, pi, c.type === 'Spell' ? c.P.spell : playEffects(c), { src: null, loc: bi });
        v = ev.good ? ev.value : 0;
        var tn = trickN(c);
        if (winning && c.P.spell.some(function (e) { return (e.op === 'tohand' || e.op === 'tobase' || e.op === 'kill') && e.t && e.t.sel !== 'enemy'; })) v = 0;
        if (tn > 0) v = !winning && trickFlips(G, pi, bi, trickBonus(G, pi)) ? Math.max(v, 1.5) + tn : 0;
        else if (!winning && c.P.spell.some(function (e) { return e.op === 'stun'; })) v += 2;
      }
      if (v >= 1.5 && (!best || v > best.v)) best = { v: v, i: i };
    });
    return best ? best.i : null;
  }
  // Would adding n Might to our strongest unit here win the fight (attacker) or hold it (defender)?
  function trickFlips(G, pi, bi, n) {
    var mine = unitsAt(G, bi, pi);
    if (!mine.length || n <= 0) return false;
    var host = mine.slice().sort(function (a, b) { return might(b) - might(a); })[0], atk = G.active === pi;
    host.temp += n;
    var out = fightOutcome(G, G.active, bi);
    host.temp -= n;
    return atk ? out.attackerWins : !out.attackerWins;
  }
  function fightOutcome(G, pi, bi) {
    var att = unitsAt(G, bi, pi), def = unitsAt(G, bi, opp(pi));
    var aD = att.reduce(function (s, u) { return s + (dealsDamage(u) ? might(u, 'att') : 0); }, 0), dD = def.reduce(function (s, u) { return s + (dealsDamage(u) ? might(u, 'def') : 0); }, 0);
    var aT = att.reduce(function (s, u) { return s + Math.max(1, might(u, 'att')); }, 0), dT = def.reduce(function (s, u) { return s + Math.max(1, might(u, 'def')); }, 0);
    return { attackerWins: aD >= dT && dD < aT, defenderHolds: aD < dT };
  }
  // Showdown: the player who contested the battlefield acts first, then players alternate until both pass in a row (rules 345-348).
  // Each may play Reaction or Action spells, Ambush units, face-down cards or legend abilities here.
  // nonCombat: units moved to (or played at) a battlefield with no enemy units; the opponent may still respond before it is conquered.
  async function showdown(G, attacker, bi, nonCombat, resume) {
    G.showdownAt = bi; G.players.forEach(function (pl) { pl.inShowdown = true; });
    // Diana, Lunari: when a showdown begins here, you may pay 1 energy to Predict, then reveal the top card; draw it if it's a spell.
    if (!resume) {
      var lun = G.units.filter(function (u) { return u.loc === bi && u.c.P.dianaPredict && !u.dead; });
      for (var li = 0; li < lun.length && G.winner == null; li++) {
        var lp = G.players[lun[li].ctrl], lpi = lun[li].ctrl;
        if (!lp.deck.length || !canPay(lp, 1, 0, [])) continue;
        if (!(await confirm(G, lpi, lun[li].c.name, 'Pay 1 energy to Predict, then reveal the top card (draw it if it is a spell)?', true))) continue;
        pay(G, lpi, 1, 0, []);
        await applyEffect(G, lpi, { op: 'predict' }, [], { srcName: lun[li].c.name });
        var topC = lp.deck[0];
        if (topC) {
          log(G, lun[li].c.name + ' reveals ' + topC.c.name + '.', lpi);
          if (topC.c.type === 'Spell') { drawOne(G, lpi); log(G, lun[li].c.name + ': it is a spell, draw it.', lpi); }
        }
      }
    }
    var passes = resume ? resume.passes : 0, side = resume ? resume.side : attacker;
    for (var round = 0; round < 50 && passes < 2 && G.winner == null; round++) {
      // a combat showdown runs until both players pass (347.2.a), even if one side has lost its units
      if (!unitsAt(G, bi, attacker).length && (nonCombat || !unitsAt(G, bi, opp(attacker)).length)) break;
      if (nonCombat && unitsAt(G, bi, opp(attacker)).length) break;
      var opts = showdownOptions(G, side, bi), pick = null;
      if (opts.length) {
        var out = nonCombat ? { attackerWins: true, defenderHolds: false } : fightOutcome(G, attacker, bi), winning = side === attacker ? out.attackerWins : out.defenderHolds;
        var labels = opts.map(function (o) { return o.kind === 'legend' ? 'Legend: ' + o.label : (o.kind === 'hidden' ? 'Hidden: ' : o.kind === 'ambush' ? 'Ambush: ' : '') + o.card.c.name + ' (' + cardCost(o.card.c, false, G, side, o.kind === 'hidden' ? 'hidden' : 'hand').energy + ' energy)'; });
        G.cardsHint = opts.map(function (o) { return o.card; });
        var aiPick = nonCombat && side === attacker ? null : aiShowdownPick(G, side, bi, opts, winning);
        if ((aiLvl(G, side) >= 5 || (G.recordHuman && G.human === side)) && !G.isClone && (G.human !== side || G.recordHuman) && !(nonCombat && side === attacker)) {
          var lsSave = G.lookSeed;
          aiPick = await aiShowdownLookahead(G, side, attacker, bi, nonCombat, opts, passes, aiPick);
          if (G.human === side) G.lookSeed = lsSave;   // a suggestion for the human must not change how the AI plays later
        }
        pick = await choose(G, side, 'Showdown at ' + bfName(G, bi), nonCombat ? (side === attacker ? 'You moved in here. Play something before you take it?' : 'The opponent moved onto ' + bfName(G, bi) + '. Respond before they take it?')
          : (side === attacker ? 'You are attacking' : 'You are defending') + ' — play something before damage?', labels, true, aiPick);
      }
      if (pick == null) passes++;
      else {
        passes = 0;
        var o = opts[pick];
        log(G, G.players[side].name + ' respond' + (side === 0 ? '' : 's') + ' in the showdown at ' + bfName(G, bi) + '.', side);
        if (G.combatReport) G.combatReport.played[side].push(o.kind === 'legend' ? o.card.c.name + ' (legend)' : o.card.c.name);
        if (o.kind === 'legend') await useLegend(G, side, o.idx, null, { showdown: bi });
        else await playCard(G, side, o.card.iid, { reaction: true, showdown: bi, loc: o.kind === 'ambush' ? bi : undefined });
      }
      side = opp(side);
    }
    G.showdownAt = null; G.players.forEach(function (pl) { pl.inShowdown = false; });
    if (G.combatAt == null) updateControl(G);
  }
  // When a player plays their second card in a turn (Darius).
  async function secondCardTriggers(G, pi) {
    if (G.playedBy[pi] !== 2 || G.active !== pi) return;
    var ds = unitsOf(G, pi).filter(function (u) { return u.c.P.onSecondCard; });
    for (var i = 0; i < ds.length; i++) { ds[i].temp += 2; ds[i].ex = false; log(G, ds[i].c.name + ': second card this turn, +2 Might and ready.', pi); }
  }
  // A unit was just played: Vex stuns it, Star Spring may send another unit home.
  async function unitEntered(G, pi, u, from) {
    var pp = G.players[pi], dm = cardDomains(u.c);
    // Ivern block: "when you play a unit" effects
    if (pp.rallyTurn === G.turnNo && !u.buff) { u.buff = 1; log(G, 'Rally the Troops buffs ' + u.c.name + '.', pi); await buffed(G, u); }
    if (u.token && G.units.some(function (v) { return v.ctrl === pi && !v.dead && v.c.P.readyTokens; }) && u.ex) { u.ex = false; log(G, u.c.name + ' enters ready (Renata Glasc).', pi); }
    G.units.forEach(function (v) {
      if (v === u || v.ctrl !== pi || v.dead) return;
      if (v.c.P.leaderPump) { v.temp += 2; log(G, v.c.name + ' gets +2 Might this turn.', pi); }
      if (u.token && v.c.P.lilliaTokens) { v.temp += 1; log(G, v.c.name + ' gets +1 Might this turn.', pi); }
    });
    if (pp.namiTurn === G.turnNo) { pp.namiTurn = null; u.ex = false; if (!u.buff) u.buff = 1; log(G, 'Nami: ' + u.c.name + ' is readied and buffed.', pi); }
    if (!u.token) pp.gear.filter(function (g) { return g.c.P.wardAura; }).forEach(function (g) { pp.gear.splice(pp.gear.indexOf(g), 1); pp.trash.push(g); log(G, g.c.name + ' dies (a unit was played).', pi); });
    if ((u.c.tags || []).indexOf('Dragon') >= 0) G.units.filter(function (v) { return v.ctrl === pi && !v.dead && v.c.P.gemDragon; }).forEach(function (v) {   // Gentle Gemdragon
      var rr = pp.runes.filter(function (r) { return r.ex; }).slice(0, 2); rr.forEach(function (r) { r.ex = false; }); if (rr.length) log(G, v.c.name + ': ready ' + rr.length + ' rune' + (rr.length > 1 ? 's' : '') + '.', pi);
    });
    // Rek'Sai, Breacher: friendly units played from anywhere other than a hand have Accelerate.
    if (from !== 'hand' && u.ex && !u.token && G.units.some(function (b) { return b.ctrl === pi && b.c.P.grantAccelerate; }) && canPay(pp, 1, 1, dm) &&
        (await confirm(G, pi, "Rek'Sai, Breacher", u.c.name + ' has Accelerate: pay 1 energy + 1 ' + dm.join('/') + ' power to have it enter ready?', true))) {
      pay(G, pi, 1, 1, dm); u.ex = false; log(G, u.c.name + ' accelerates and enters ready.', pi);
    }
    // Firelights' Hideout: after you conquer there, the next unit you play this turn has Accelerate.
    if (from === 'hand' && !u.token && pp.hideoutTurn === G.turnNo) {
      pp.hideoutTurn = null;
      if (u.ex && canPay(pp, 1, 1, dm) && (await confirm(G, pi, "Firelights' Hideout", u.c.name + ' has Accelerate: pay 1 energy + 1 ' + dm.join('/') + ' power to have it enter ready?', true))) {
        pay(G, pi, 1, 1, dm); u.ex = false; log(G, u.c.name + " accelerates (Firelights' Hideout) and enters ready.", pi);
      }
    }
    // Entrenched Boar: may enter ready, but then it can't move this turn.
    if (u.c.P.boarReady && u.ex && u.loc !== 'base') { u.ex = false; u.noMove = true; log(G, u.c.name + " enters ready; it can't move this turn.", pi); }
    // Weaponmaster (Azir's Sand Soldiers): may equip one of your Equipment to it for 1 power less.
    if ((u.c.P.kw.weaponmaster || (u.c.name === 'Sand Soldier' && pp.legend.c && pp.legend.c.P.sandWeaponmaster)) && !u.dead) await weaponmaster(G, pi, u);
    G.units.filter(function (v) { return v.ctrl !== pi && v.loc !== 'base' && v.c.P.stunNewUnits; }).forEach(function (v) {
      u.stun = 1; u.noMove = true;
      log(G, v.c.name + ' stuns ' + u.c.name + '; it can\'t move this turn.', v.ctrl);
    });
    // Volibear: when you play a Mighty unit, you may exhaust the legend to channel 1 rune exhausted
    var VL = pp.legend;
    if (!u.token && VL.c && VL.c.P.legendPlayMighty && !VL.exhausted && might(u) >= 5 && pp.runeDeck.length &&
        (await confirm(G, pi, VL.c.name, u.c.name + ' is Mighty: exhaust ' + shortLegend(VL.c) + ' to channel 1 rune exhausted?', true))) {
      VL.exhausted = true; channel(G, pi, 1, true); log(G, VL.c.name + ': channel 1 rune exhausted.', pi);
    }
    if (u.loc !== 'base' && bfNorm(G, u.loc) === 'valleyofidols' && !u.buff && energyAvail(pp) >= 1 &&
        (await confirm(G, pi, 'Valley of Idols', 'Pay 1 energy to buff ' + u.c.name + '?', true))) { pay(G, pi, 1, 0, []); u.buff = 1; log(G, 'Valley of Idols: ' + u.c.name + ' is buffed.', pi); }
    // Only the first non-token unit a player plays here each turn triggers it, even if nothing else is here to move.
    if (u.loc !== 'base' && bfNorm(G, u.loc) === 'starspring' && !u.token && !(G.starSpringUsed || {})[pi]) {
      G.starSpringUsed = G.starSpringUsed || {}; G.starSpringUsed[pi] = true;
      var others = unitsAt(G, u.loc, pi).filter(function (x) { return x !== u; });
      if (others.length) {
        var pick = await ask(G, pi, { type: 'target', title: 'Star Spring (battlefield)', text: 'The first time each turn you play a unit here, you may move another of your units here back to your base. Pick one, or skip.', cands: others.map(function (x) { return x.uid; }), optional: true, auto: null });
        var mv = others.filter(function (x) { return x.uid === pick; })[0];
        if (mv) { mv.loc = 'base'; updateControl(G); log(G, 'Star Spring: ' + mv.c.name + ' returns to base.', pi); }
      }
    }
  }
  // Abandoned Hall: after a player plays a spell, they may give a unit they control there +1 Might this turn.
  async function spellPlayedHooks(G, pi) {
    unitsOf(G, pi).forEach(function (u) { if (u.c.P.spellMight && !u.dead) { u.temp += u.c.P.spellMight; log(G, u.c.name + ' gets +' + u.c.P.spellMight + ' Might this turn (spell played).', pi); } });
    for (var bi = 0; bi < G.bfs.length; bi++) {
      if (bfNorm(G, bi) !== 'abandonedhall') continue;
      var mine = unitsAt(G, bi, pi);
      if (!mine.length) continue;
      var pick = await ask(G, pi, { type: 'target', title: 'Abandoned Hall', text: 'Give a unit here +1 Might this turn?', cands: mine.map(function (x) { return x.uid; }), optional: true, auto: mine[0].uid });
      var u = mine.filter(function (x) { return x.uid === pick; })[0];
      if (u) { u.temp += 1; log(G, 'Abandoned Hall gives ' + u.c.name + ' +1 Might this turn.', pi); }
    }
  }
  function voidBonus(G, u) { return u.loc !== 'base' && bfNorm(G, u.loc) === 'voidgate' ? 1 : 0; }
  function aiGateOk(G, pi, e) { return e.op === 'burn' ? G.players[pi].deck.length > 8 : e.op === 'discard' ? G.players[pi].hand.length >= 2 : true; }
  function addGold(G, pi, n, src) {
    for (var i = 0; i < n; i++) G.players[pi].gear.push({ iid: UID++, c: GOLD, ex: true, token: true });
    log(G, (src ? src + ': ' : '') + G.players[pi].name + ' get' + (pi === 0 ? '' : 's') + ' ' + n + ' Gold token' + (n > 1 ? 's' : '') + ' (exhausted).', pi);
  }
  function hasEzreal(G, pi) { return G.units.some(function (u) { return u.ctrl === pi && u.c.P.cheaperExtras; }); }
  function bfNorm(G, bi) { return norm(G.bfs[bi].c.name); }
  // The Grand Plaza ("when you hold here, if you have 7+ units here, you win"): the battlefield index if pi controls it.
  function plazaOf(G, pi) { for (var i = 0; i < G.bfs.length; i++) if (bfNorm(G, i) === 'thegrandplaza' && (pi == null || G.bfs[i].ctrl === pi)) return i; return null; }
  // A token whose text names no location ("Play a 2 Might Sand Soldier unit token.") may be played to your base or to a
  // battlefield you control (Recruit the Vanguard's reminder text); text that says "to/in/into/at your base" keeps it there.
  // The AI plays such tokens onto a Grand Plaza it controls.
  async function plazaTokenSpot(G, pi, ctx) {
    var bi = plazaOf(G, pi); if (bi == null) return null;
    var fc = ctx && ctx.srcName ? findCard(ctx.srcName).c : null;
    if (!fc || /(to|in|into|at) your base/i.test(fc.plain || '')) return null;
    if (/temporary/i.test(fc.plain || '')) return null;
    if (G.ask && G.human === pi && !(await confirm(G, pi, ctx.srcName, 'Play the token(s) to The Grand Plaza instead of your base?', true))) return null;
    return bi;
  }
  // Weaponmaster reduces the Equip cost by [A] only; a cost with no [A] is paid in full (821.1.c.3)
  function wmRest(power) { var i = power.indexOf('any'); return i < 0 ? power.slice() : power.slice(0, i).concat(power.slice(i + 1)); }
  async function weaponmaster(G, pi, u) {
    var p = G.players[pi], all = [];
    p.gear.forEach(function (g) { if (g.c.P.equip) all.push({ g: g, host: null }); });
    G.units.forEach(function (h) { if (h.ctrl === pi && h !== u) h.equips.forEach(function (g) { if (g.c.P.equip) all.push({ g: g, host: h }); }); });
    var ok = all.filter(function (x) {
      var ec = x.g.c.P.equipCost || { energy: 0, power: [] };
      var rst = wmRest(ec.power), doms = rst.filter(function (d) { return d !== 'any'; });
      return energyAvail(p) >= ec.energy && canPay(p, ec.energy, doms.length, doms) && anyPowerAvail(p) >= rst.length;
    });
    if (!ok.length) return;
    // AI: the best unattached Equipment; only take one off another unit if that unit carries 2+ (spread them out).
    var score = function (x) { return (x.g.c.P.equipBonus || 0) + (x.g.c.P.hostTrig ? 1 : 0) + (x.g.c.P.equipCost ? 0.1 * x.g.c.P.equipCost.power.length : 0); };
    var free = ok.filter(function (x) { return !x.host; }), spare = ok.filter(function (x) { return x.host && x.host.equips.length >= 2; });
    var pickX = (free.length ? free : spare).slice().sort(function (a, b) { return score(b) - score(a); })[0];
    G.cardsHint = ok.map(function (q) { return q.g; }); var k = await choose(G, pi, 'Weaponmaster', 'Equip one of your Equipment to ' + u.c.name + ' for 1 power less?', ok.map(function (x) { return x.g.c.name + (x.host ? ' (from ' + x.host.c.name + ')' : ''); }), true, pickX ? ok.indexOf(pickX) : null);
    if (k == null) return;
    var x = ok[k], ec2 = x.g.c.P.equipCost || { energy: 0, power: [] }, rest = wmRest(ec2.power);
    var d2 = rest.filter(function (d) { return d !== 'any'; });
    pay(G, pi, ec2.energy, d2.length, d2);
    payAnyPower(G, pi, rest.filter(function (d) { return d === 'any'; }).length, 'Weaponmaster');
    if (x.host) x.host.equips.splice(x.host.equips.indexOf(x.g), 1); else p.gear.splice(p.gear.indexOf(x.g), 1);
    u.equips.push(x.g); x.g.attachTurn = G.turnNo;
    log(G, 'Weaponmaster: ' + x.g.c.name + ' is equipped to ' + u.c.name + '.', pi);
  }
  // Back-Alley Bar: a unit moving from here gets +1 Might this turn.
  function leaveBonus(G, u) {
    if (u.loc !== 'base' && bfNorm(G, u.loc) === 'backalleybar') { u.temp += 1; log(G, 'Back-Alley Bar: ' + u.c.name + ' gets +1 Might this turn.', u.ctrl); }
  }

  /* ---------------- second batch of meta decks: Jayce, Master Yi, Azir, Vex, Rek'Sai ---------------- */
  // Play a card from somewhere other than your hand (deck, trash, revealed cards), paying the given costs.
  async function castFrom(G, pi, card, energyCost, payPower, title) {
    var p = G.players[pi], c = card.c;
    if (payPower && !canPay(p, energyCost, c.power || 0, cardDomains(c))) return false;
    pay(G, pi, energyCost, payPower ? (c.power || 0) : 0, cardDomains(c));
    G.playedThisTurn++; G.playedBy[pi]++;
    var lsc = p.legend.c && p.legend.c.P.script;
    if (lsc && lsc.onPlayCard) lsc.onPlayCard(G, pi, 'elsewhere');
    if (c.type === 'Unit') { G.playedThisTurn--; G.playedBy[pi]--; await playFree(G, pi, card, 'base', title, energyCost > 0 || (payPower && c.power > 0)); return true; }
    log(G, title + ': ' + p.name + ' play' + (pi === 0 ? '' : 's') + ' ' + c.name + '.', pi);
    if (c.type === 'Spell') {
      var sctx = { src: null, loc: null, srcName: c.name, spell: card, caster: pi };
      if (!(await reactTo(G, opp(pi), sctx, null))) { await resolveEffects(G, pi, c.P.spell, sctx); await fireLegend(G, pi, 'playSpell', { spellCard: c }); await spellPlayedHooks(G, pi); }
      if (sctx.countered === 'hand') p.hand.push(card); else if (c.P.banishSelf && !sctx.countered) { log(G, c.name + ' is banished.', pi); zedBanish(G, pi); } else p.trash.push(card);
    } else if (c.type === 'Gear') {
      var g = { iid: card.iid, c: c, ex: !!c.P.entersExhausted };
      p.gear.push(g);
      if (c.P.equip && canEquip(G, pi, g).ok && (await confirm(G, pi, c.name, 'Pay the Equip cost (' + equipCostText(c) + ') to attach ' + c.name + ' now?', true))) await equipGear(G, pi, g);
      await resolveEffects(G, pi, playEffects(c), { src: null, loc: 'base', srcName: c.name });
    }
    await checkDeaths(G);
    return true;
  }
  // Reveal the top n cards; you may play one (energy reduced by `reduce`); the rest are recycled or drawn.
  async function revealAndPlay(G, pi, n, reduce, title, rest) {
    var p = G.players[pi], top = p.deck.splice(0, n);
    if (!top.length) return;
    log(G, title + ': revealed ' + top.map(function (x) { return x.c.name; }).join(', ') + '.', pi);
    top.forEach(function (x) { if (x.c.P.revealEnergy) { p.pool = (p.pool || 0) + x.c.P.revealEnergy; log(G, x.c.name + ' is revealed: add ' + x.c.P.revealEnergy + ' energy.', pi); } });
    var playable = top.filter(function (x) {
      var c = x.c; if (c.type === 'Battlefield' || c.type === 'Legend' || c.P.counter) return false;
      return canPay(p, Math.max(0, (c.energy || 0) - reduce), c.power || 0, cardDomains(c));
    });
    // Show every revealed card; ones you can't pay for are greyed out with the reason.
    var v = top.map(function (x) { return playable.indexOf(x) < 0 ? -1 : (x.c.energy || 0) + (x.c.might || 0) + (x.c.type === 'Spell' ? evalEffects(G, pi, x.c.P.spell, { src: null, loc: null }).value : 0); });
    var best = playable.length ? v.indexOf(Math.max.apply(null, v)) : null, rec = rest === 'draw' ? 'draw' : 'recycle';
    var k = await ask(G, pi, { type: 'choice', title: title, optional: true, auto: best,
      text: (playable.length ? 'Play one of them' + (reduce ? ' for ' + reduce + ' energy less' : '') + ' (you pay its cost)? The rest are ' + (rec === 'draw' ? 'drawn' : 'recycled to the bottom of your deck') + '.'
        : "You can't pay for either card right now (" + energyAvail(p) + ' energy ready), so they are ' + (rec === 'draw' ? 'drawn' : 'recycled to the bottom of your deck') + '.'),
      options: top.map(function (x) { var e = Math.max(0, (x.c.energy || 0) - reduce); return x.c.name + ' (' + e + ' energy' + (x.c.power ? ' + ' + x.c.power + ' power' : '') + ')'; }),
      cards: top.map(function (x) { return x.c.name; }),
      disabled: top.map(function (x) { return playable.indexOf(x) < 0 ? (x.c.type === 'Battlefield' || x.c.type === 'Legend' || x.c.P.counter ? "Can't be played this way" : "Can't afford") : null; }),
      skipLabel: playable.length ? (rec === 'draw' ? 'Play nothing, draw them' : 'Play nothing') : (rec === 'draw' ? 'Draw them' : 'Recycle both') });
    var chosen = k != null && playable.indexOf(top[k]) >= 0 ? top[k] : null;
    top.forEach(function (x) { if (x === chosen) return; if (rest === 'draw') p.hand.push(x); else p.deck.push(x); });
    if (rest === 'draw' && top.length > (chosen ? 1 : 0)) log(G, title + ': ' + p.name + ' draw' + (pi === 0 ? '' : 's') + ' the rest.', pi);
    if (chosen) await castFrom(G, pi, chosen, Math.max(0, (chosen.c.energy || 0) - reduce), true, title);
  }
  async function pickUnits(G, pi, title, text, cands, max, auto) {
    var picked = [];
    for (var i = 0; i < max; i++) {
      var left = cands.filter(function (u) { return picked.indexOf(u) < 0 && !u.dead; });
      if (!left.length) break;
      var a = auto(left, picked);
      var uid = await ask(G, pi, { type: 'target', title: title, text: text + ' (' + (i + 1) + ' of up to ' + max + ')', cands: left.map(function (u) { return u.uid; }), optional: true, auto: a ? a.uid : null });
      var u = left.filter(function (x) { return x.uid === uid; })[0];
      if (!u) break;
      picked.push(u);
    }
    return picked;
  }
  Object.assign(OPS, {
    readyGear: async function (G, pi, e, tg, ctx) {
      var p = G.players[pi];
      for (var i = 0; i < e.n; i++) {
        var ex = p.gear.filter(function (g) { return g.ex && !g.token; });
        if (!ex.length) return;
        G.cardsHint = ex; var k = await choose(G, pi, ctx.srcName, 'Ready a gear', ex.map(function (g) { return g.c.name; }), true, 0);
        if (k == null) return;
        ex[k].ex = false; log(G, (ctx.srcName || 'Effect') + ' readies ' + ex[k].c.name + '.', pi);
      }
    },
    multiDeal: async function (G, pi, e, tg, ctx) {
      var locs = ['base'].concat(G.bfs.map(function (b, i) { return i; })).filter(function (l) { return G.units.some(function (u) { return u.loc === l && (u.ctrl === pi || !u.shrouded); }); });
      if (!locs.length) return;
      var score = function (l) { return G.units.filter(function (u) { return u.loc === l && u.ctrl !== pi && might(u) - u.damage <= e.n; }).length * 3 + G.units.filter(function (u) { return u.loc === l && u.ctrl !== pi; }).length; };
      var sc = locs.map(score), li = await choose(G, pi, ctx.srcName, 'Deal ' + e.n + ' to up to ' + e.count + ' units at the same location. Choose the location:', locs.map(function (l) { return locName(G, l) === 'base' ? 'Bases' : locName(G, l); }), true, sc.indexOf(Math.max.apply(null, sc)));
      if (li == null) return;
      var cands = G.units.filter(function (u) { return u.loc === locs[li] && (u.ctrl === pi || (!u.shrouded && u.c.P.untargetable !== 'always')); });
      var picked = await pickUnits(G, pi, ctx.srcName, 'Deal ' + e.n, cands, e.count, function (left) { return left.filter(function (u) { return u.ctrl !== pi; }).sort(function (a, b) { return (might(a) - a.damage) - (might(b) - b.damage); })[0]; });
      picked.forEach(function (u) { var b = voidBonus(G, u); u.damage += e.n + b; if (u.ctrl !== pi && hasLethal(G, pi)) u.lethal = true; });
      if (picked.some(function (u) { return u.ctrl !== pi; }) && (ctx.spell || (ctx.src && ctx.src.c && ctx.src.c.type === 'Unit'))) markEnemyChoice(G, pi);   // Ezreal's legend counts this
      if (picked.length) log(G, (ctx.srcName || 'Effect') + ' deals ' + e.n + ' to ' + picked.map(function (u) { return u.c.name; }).join(', ') + '.', pi);
    },
    channelOrDraw: async function (G, pi, e, tg, ctx) {
      var got = channel(G, pi, e.n, true);
      log(G, (ctx.srcName || 'Effect') + ': channel ' + got + ' rune' + (got === 1 ? '' : 's') + ' exhausted.', pi);
      if (got < e.n) { drawOne(G, pi); log(G, (ctx.srcName || 'Effect') + ": couldn't channel " + e.n + ', draw 1.', pi); }
    },
    predictN: async function (G, pi, e, tg, ctx) {
      var p = G.players[pi], top = p.deck.slice(0, e.n);
      if (!top.length) return;
      var keep = [], rec = [];
      for (var i = 0; i < top.length; i++) {
        // Clocktower Guardian about to die (Ekko): its Deathknell plays the top card free, so keep expensive cards and put the best on top
        var doomTop = ctx.src && ctx.src.ekkoDoom === G.turnNo && ctx.src.c.P.trig.deathknell;
        var yes = await confirm(G, pi, ctx.srcName || 'Predict', 'Top ' + top.length + ': ' + top.map(function (x) { return x.c.name; }).join(', ') + '. Recycle ' + top[i].c.name + ' (put it on the bottom)?', doomTop ? (top[i].c.energy || 0) < 3 : (top[i].c.energy || 0) >= 6);
        (yes ? rec : keep).push(top[i]);
      }
      if (doomTop) keep.sort(function (a, b) { return ((b.c.energy || 0) + (b.c.type === 'Unit' ? 0.5 : 0)) - ((a.c.energy || 0) + (a.c.type === 'Unit' ? 0.5 : 0)); });
      p.deck.splice(0, top.length);
      p.deck = keep.concat(p.deck, rec);
      log(G, (ctx.srcName || 'Predict') + ': ' + p.name + ' recycle' + (pi === 0 ? '' : 's') + ' ' + rec.length + ' of the top ' + top.length + '.', pi);
    },
    dealAllBf: async function (G, pi, e, tg, ctx) {
      var hit = G.units.filter(function (u) { return u.loc !== 'base'; });
      hit.forEach(function (u) { u.damage += e.n + voidBonus(G, u); if (u.ctrl !== pi && hasLethal(G, pi)) u.lethal = true; });
      log(G, (ctx.srcName || 'Effect') + ' deals ' + e.n + ' to all ' + hit.length + ' units at battlefields.', pi);
    },
    markFlourish: async function (G, pi, e, tg) { tg.forEach(function (u) { if (!u.dead) u.flourish = { pi: pi, turn: G.turnNo }; }); },
    modal: async function (G, pi, e, tg, ctx) {
      var vals = e.options.map(function (o) { var ev = evalEffects(G, pi, o.effs, { src: null, loc: null }); return ev.good ? ev.value : -1; });
      var k = await choose(G, pi, ctx.srcName, 'Choose one:', e.options.map(function (o) { return o.label; }), false, vals.indexOf(Math.max.apply(null, vals)));
      if (k == null) return;
      await resolveEffects(G, pi, e.options[k].effs, { src: ctx.src, loc: ctx.loc, srcName: ctx.srcName, noReact: ctx.noReact });
    },
    alphaStrike: async function (G, pi, e, tg, ctx) {
      var src = tg[0]; if (!src) return;
      var left = might(src), kills = 0;
      log(G, src.c.name + ' strikes for ' + left + ' damage split among enemy units at battlefields.', pi);
      while (left > 0) {
        var cands = G.units.filter(function (u) { return u.ctrl !== pi && u.loc !== 'base' && !u.dead && !u.shrouded && u.c.P.untargetable !== 'always'; });
        if (!cands.length) break;
        var killable = cands.filter(function (u) { return might(u) - u.damage <= left; }).sort(function (a, b) { return unitValue(b) - unitValue(a); });
        var a = killable[0] || cands.sort(function (x, y) { return (might(x) - x.damage) - (might(y) - y.damage); })[0];
        var uid = await ask(G, pi, { type: 'target', title: ctx.srcName, text: left + ' damage left: choose an enemy unit at a battlefield', cands: cands.map(function (u) { return u.uid; }), optional: true, auto: a.uid });
        var u = cands.filter(function (x) { return x.uid === uid; })[0];
        if (!u) break;
        var need = Math.max(1, might(u) - u.damage), d = Math.min(left, need);
        u.damage += d + voidBonus(G, u); left -= d;
        log(G, src.c.name + ' deals ' + d + ' to ' + u.c.name + '.', pi);
        if (u.damage >= might(u)) { kills++; }
      }
      await checkDeaths(G);
      if (kills) gainXp(G, pi, kills, ctx.srcName || 'Effect');
    },
    arise: async function (G, pi, e, tg, ctx) {
      var p = G.players[pi];
      var n = p.gear.filter(function (g) { return g.c.P.equip; }).length + G.units.reduce(function (s2, u) { return s2 + (u.ctrl === pi ? u.equips.filter(function (g) { return g.c.P.equip; }).length : 0); }, 0);
      var made = [];
      for (var i = 0; i < n; i++) made.push(makeUnit(G, pi, tokenCard({ name: 'Sand Soldier', might: 2, kw: {} }), UID++, 'base', false, true));
      made.slice(0, 2).forEach(function (u) { u.ex = false; });
      log(G, (ctx.srcName || 'Effect') + ': ' + n + ' Sand Soldier' + (n === 1 ? '' : 's') + ' (one per Equipment you control), ' + Math.min(2, n) + ' ready.', pi);
      for (var j = 0; j < made.length; j++) await unitEntered(G, pi, made[j], 'token');
    },
    guards: async function (G, pi, e, tg, ctx) {
      var p = G.players[pi], loc = ctx.loc != null ? ctx.loc : 'base';
      if (loc === 'base') { var pzG = await plazaTokenSpot(G, pi, ctx); if (pzG != null) loc = pzG; }
      if (noUnitsPlayedAt(G, loc)) { log(G, (ctx.srcName || 'Effect') + ": units can't be played to Rockfall Path.", pi); return; }
      var u = makeUnit(G, pi, tokenCard({ name: 'Sand Soldier', might: 2, kw: {} }), UID++, loc, false, true);
      log(G, (ctx.srcName || 'Effect') + ': a 2 Might Sand Soldier at ' + locName(G, loc) + '.', pi);
      if (canPay(p, 0, 1, ['Order']) && (await confirm(G, pi, ctx.srcName, 'Pay 1 Order power to ready the Sand Soldier?', loc !== 'base' || G.active === pi))) { pay(G, pi, 0, 1, ['Order']); u.ex = false; log(G, 'The Sand Soldier readies.', pi); }
      await unitEntered(G, pi, u, 'token');
    },
    lookPick: async function (G, pi, e, tg, ctx) {
      var p = G.players[pi], top = p.deck.splice(0, e.n);
      if (!top.length) return;
      var v = top.map(function (x) { return (x.c.energy || 0) + (x.c.might || 0); });
      G.cardsHint = top; var k = await choose(G, pi, ctx.srcName, 'Put one into your hand; the rest are recycled.', top.map(function (x) { return x.c.name + ' (' + x.c.type + ')'; }), false, v.indexOf(Math.max.apply(null, v)));
      if (k == null) k = 0;
      p.hand.push(top[k]); top.splice(k, 1); top.forEach(function (x) { p.deck.push(x); });
      log(G, (ctx.srcName || 'Effect') + ': ' + p.name + ' take' + (pi === 0 ? '' : 's') + ' 1 and recycle' + (pi === 0 ? '' : 's') + ' ' + top.length + '.', pi);
    },
    gustMonk: async function (G, pi, e, tg, ctx) {
      var p = G.players[pi], trashes = G.players.filter(function (pl) { return pl.trash.length; });
      if (!trashes.length || energyAvail(p) < 1) return;
      if (!(await confirm(G, pi, ctx.srcName, 'Pay 1 energy extra to banish a card from a trash and give a unit [Assault 2] this turn?', true))) return;
      pay(G, pi, 1, 0, []);
      var all = []; G.players.forEach(function (pl) { pl.trash.forEach(function (x) { all.push({ pl: pl, x: x }); }); });
      G.cardsHint = all.map(function (q) { return q.x; }); var k = await choose(G, pi, ctx.srcName, 'Banish a card from any trash', all.map(function (a) { return a.x.c.name + (a.pl.pi === pi ? ' (yours)' : ' (AI)'); }), false, Math.max(0, all.map(function (a) { return a.pl.pi !== pi; }).indexOf(true)));
      var b = all[k || 0]; b.pl.trash.splice(b.pl.trash.indexOf(b.x), 1);
      log(G, ctx.srcName + ' banishes ' + b.x.c.name + '.', pi);
      await resolveEffects(G, pi, [{ op: 'assault', n: 2, t: { sel: 'friendly', where: null } }], { src: ctx.src, loc: ctx.loc, srcName: ctx.srcName });
    },
    cull: async function (G, pi, e, tg, ctx) {
      var order = [pi, opp(pi)];
      for (var i = 0; i < 2; i++) {
        var q = order[i], mine = unitsOf(G, q);
        if (!mine.length) continue;
        var worst = mine.slice().sort(function (a, b) { return unitValue(a) - unitValue(b); })[0];
        var uid = await ask(G, q, { type: 'target', title: ctx.srcName, text: 'Kill one of your units', cands: mine.map(function (u) { return u.uid; }), optional: false, auto: worst.uid });
        var u = mine.filter(function (x) { return x.uid === uid; })[0] || worst;
        log(G, G.players[q].name + ' kill' + (q === 0 ? '' : 's') + ' ' + u.c.name + '.', q);
        await killUnit(G, u);
      }
    },
    decree: async function (G, pi, e, tg, ctx) { G.decreeTurn = G.turnNo; G.decreeDmg = {}; G.units.forEach(function (u) { G.decreeDmg[u.uid] = u.damage || 0; }); log(G, (ctx.srcName || 'Effect') + ': this turn, any unit that takes damage dies.', pi); },
    voidRush: async function (G, pi, e, tg, ctx) { await revealAndPlay(G, pi, 2, 2, ctx.srcName, 'draw'); },
    promisingFuture: async function (G, pi, e, tg, ctx) {
      var picks = [];
      for (var i = 0; i < 2; i++) {
        var q = i === 0 ? opp(pi) : pi, pl = G.players[q], top = pl.deck.splice(0, 5);
        if (!top.length) continue;
        var v = top.map(function (x) {
          var pc = cardCost(x.c, false, G, q, 'deck'), afford = !pc.power || anyPowerAvail(pl) >= pc.power;
          return (x.c.energy || 0) + (x.c.might || 0) + 2 * keyBonus(aiOf(G, q), x.c.name) - (afford ? 0 : 20) - (x.c.type === 'Battlefield' || x.c.type === 'Legend' || x.c.P.counter ? 50 : 0);
        });
        G.cardsHint = top; var k = await choose(G, q, ctx.srcName, 'Choose one of your top 5 to play for free (energy ignored); the rest are recycled.', top.map(function (x) { return x.c.name; }), false, v.indexOf(Math.max.apply(null, v)));
        var ch = top[k || 0]; top.forEach(function (x) { if (x !== ch) pl.deck.push(x); });
        picks.push([q, ch]);
      }
      for (var j = 0; j < picks.length; j++) {
        var q2 = picks[j][0], card = picks[j][1];
        if (card.c.type === 'Battlefield' || card.c.type === 'Legend' || card.c.P.counter || !(await castFrom(G, q2, card, 0, true, ctx.srcName))) { G.players[q2].deck.push(card); log(G, card.c.name + " can't be played; it's recycled.", q2); }
      }
    },
    dragonPing: async function (G, pi, e, tg, ctx) {
      var locs = ['base', 0, 1];
      for (var i = 0; i < locs.length; i++) {
        var cands = G.units.filter(function (u) { return u.ctrl !== pi && u.loc === locs[i] && !u.shrouded && u.c.P.untargetable !== 'always'; });
        if (!cands.length) continue;
        var best = cands.slice().sort(function (a, b) { return unitValue(b) - unitValue(a); })[0];
        var uid = await ask(G, pi, { type: 'target', title: ctx.srcName, text: 'Deal 1 to up to one enemy unit at ' + (locs[i] === 'base' ? 'their base' : bfName(G, locs[i])), cands: cands.map(function (u) { return u.uid; }), optional: true, auto: best.uid });
        var u = cands.filter(function (x) { return x.uid === uid; })[0];
        if (u) { u.damage += 1 + voidBonus(G, u); if (hasLethal(G, pi)) u.lethal = true; log(G, ctx.srcName + ' deals 1 to ' + u.c.name + '.', pi); }
      }
    },
    moveTokensHere: async function (G, pi, e, tg, ctx) {
      var me = ctx.src; if (!me) return;
      var toks = G.units.filter(function (u) { return u.ctrl === pi && u.token && u.loc !== me.loc; });
      // AI: bring tokens from base, and from battlefields only where something else stays to hold them
      if (!(G.ask && G.human === pi)) toks = toks.filter(function (u) { return u.loc === 'base' || unitsAt(G, u.loc, pi).filter(function (x) { return toks.indexOf(x) < 0 || !x.token; }).length > 0; });
      if (!toks.length) return;
      if (!(await confirm(G, pi, me.c.name, 'Move your ' + toks.length + ' token unit' + (toks.length > 1 ? 's' : '') + ' to ' + bfName(G, me.loc) + ' to join the attack?', true))) return;
      toks.forEach(function (u) { u.loc = me.loc; });
      updateControl(G);
      log(G, me.c.name + ' calls ' + toks.length + ' token unit' + (toks.length > 1 ? 's' : '') + ' to ' + bfName(G, me.loc) + '.', pi);
    },
    forgeRecycle: async function (G, pi, e, tg, ctx) {
      for (var i = 0; i < 4; i++) {
        var all = []; G.players.forEach(function (pl) { pl.trash.forEach(function (x) { all.push({ pl: pl, x: x }); }); });
        if (!all.length) return;
        var auto = all.map(function (a) { return a.pl.pi !== pi; }).indexOf(true);
        G.cardsHint = all.map(function (q) { return q.x; }); var k = await choose(G, pi, ctx.srcName, 'Recycle a card from a trash (' + (i + 1) + ' of up to 4)', all.map(function (a) { return a.x.c.name + (a.pl.pi === pi ? ' (yours)' : ' (AI)'); }), true, auto < 0 ? null : auto);
        if (k == null) return;
        var a = all[k]; a.pl.trash.splice(a.pl.trash.indexOf(a.x), 1); a.pl.deck.push(a.x);
        log(G, ctx.srcName + ' recycles ' + a.x.c.name + '.', pi);
      }
    },
    aurora: async function (G, pi, e, tg, ctx) {
      var p = G.players[pi], seen = [];
      while (p.deck.length) { var x = p.deck.shift(); if (x.c.type === 'Unit') { log(G, (ctx.srcName || 'Effect') + ': revealed ' + seen.length + ' card' + (seen.length === 1 ? '' : 's') + ' before ' + x.c.name + '.', pi); seen.forEach(function (y) { p.deck.push(y); }); await playFree(G, pi, x, 'base', ctx.srcName); return; } seen.push(x); }
      seen.forEach(function (y) { p.deck.push(y); });
    },
    sigil: async function (G, pi, e, tg, ctx) {
      var p = G.players[pi]; if (!p.runes.length) return;
      var rs = p.runes.slice().sort(function (a, b) { return b.ex - a.ex; });
      var k = await choose(G, pi, 'Sigil of the Storm', 'Recycle one of your runes', rs.map(function (r) { return r.d + ' rune' + (r.ex ? ' (exhausted)' : ''); }), false, 0);
      recycleRune(p, rs[k || 0]); log(G, 'Sigil of the Storm: ' + p.name + ' recycle' + (pi === 0 ? '' : 's') + ' a rune.', pi);
    },
    hallReady: async function (G, pi) {
      var p = G.players[pi];
      if (!p.legend.exhausted || energyAvail(p) < 1) return;
      if (!(await confirm(G, pi, 'Hall of Legends', 'Pay 1 energy to ready your legend?', true))) return;
      pay(G, pi, 1, 0, []); p.legend.exhausted = false; p.legend.used = {}; log(G, 'Hall of Legends: ' + p.legend.c.name + ' readies.', pi);
    },
    readySomething: async function (G, pi, e, tg, ctx) { if (ctx.src) await readySomething(G, pi, ctx.src); },
    pullOwnTurn: async function (G, pi, e, tg, ctx) { if (G.active === pi) await OPS.pull(G, pi, e, tg, ctx); }
  });
  Object.assign(OPS_VALUE, {
    multiDeal: function () { return 2; }, channelOrDraw: function (G, pi, e) { return 1.5 * e.n; }, dealAllBf: function () { return 1; },
    modal: function () { return 2.5; }, arise: function (G, pi) { return 3; }, guards: function () { return 3; }, lookPick: function () { return 1.8; },
    cull: function (G, pi) { return unitsOf(G, opp(pi)).length && unitsOf(G, pi).length <= unitsOf(G, opp(pi)).length ? 2 : -2; }, decree: function () { return 0; },
    voidRush: function () { return 3; }, promisingFuture: function () { return 3; }, alphaStrike: function () { return 0; }
  });
  function T2(sel, where, extra) { return T(sel, where, extra); }
  var EMP = function (label, energy, power, domain, extra) { return Object.assign({ label: label, energy: energy, power: power, domain: domain, exhaust: false, empower: true, req: function (G, u) { return u.empowered ? 'Already empowered.' : null; }, effs: [{ op: 'empowerSelf' }] }, extra || {}); };
  Object.assign(CARD_SCRIPTS, {
    // Jayce
    jaycebrilliantinventor: { sim: [0], play: [{ op: 'readySomething' }], readyOnGear: true },
    bellowsbreath: { sim: [2], effs: [{ op: 'multiDeal', n: 1, count: 3 }] },
    catalystofaeons: { sim: [0], effs: [{ op: 'channelOrDraw', n: 2 }] },
    mobilize: { sim: [0], effs: [{ op: 'channelOrDraw', n: 1 }] },
    clairvoyance: { sim: [1], effs: [{ op: 'predictN', n: 5 }, { op: 'draw', n: 2 }] },
    dazzlingaurora: { sim: [0], endOfTurn: [{ op: 'aurora' }] },
    elderdragon: { sim: [0, 1], lethalDamage: true, play: [{ op: 'dragonPing' }] },
    platewyrmegg: { sim: [0, 1, 2], entersExhausted: true, addEnergy: true, gearActs: [{ label: 'Empower (1 energy, exhaust)', energy: 1, req: function (G, pi, g) { return g.empowered ? 'Already empowered.' : null; }, run: function (G, pi, g) { g.empowered = true; log(G, '✦ Platewyrm Egg is empowered: it now adds 2 energy.', pi); } }] },
    promisingfuture: { sim: [0], effs: [{ op: 'promisingFuture' }] },
    flurryofblades: { sim: [1], effs: [{ op: 'dealAllBf', n: 1 }] },
    garbagegrabber: { sim: [0], gearActs: [{ label: 'Recycle 3 from your trash, 1 energy, exhaust: draw 1', energy: 1, recycleTrash: 3, effs: [{ op: 'draw', n: 1 }] }] },
    deadlyflourish: { sim: [0], effs: [{ op: 'deal', n: 3, t: T('enemy'), flourish: true }] },   // marked before the damage, so the Gold comes even when the 3 damage kills it
    gutterpalace: { sim: [0, 1], gutterWin: true, gearActs: [{ label: 'Discard 1, exhaust: play a 1 Might Bird token with [Deflect]', discard: 1, effs: [{ op: 'token', count: 1, ready: false, might: 1, name: 'Bird', kw: { deflect: true }, here: false }] }] },
    rocketbarrage: { sim: [1, 2, 3], effs: [{ op: 'modal', options: [{ label: 'Deal 4 to a unit in a base', effs: [{ op: 'deal', n: 4, t: T('enemy', 'inbase') }] }, { label: 'Kill a gear', effs: [{ op: 'killGear' }] }] }] },
    sigilofthestorm: { sim: [0], bfconquer: [{ op: 'sigil' }] },
    forgottenmonument: { sim: [0] }, dragonroost: { sim: [0] },
    // Master Yi
    masteryitempered: { sim: [1], levelKw: { level: 6, kw: { deflect: true, ganking: true } } },
    ruinrunner: { sim: [0], untargetable: 'always' },
    alphastrike: { sim: [1], effs: [{ op: 'alphaStrike', t: T('friendly') }] },
    // Azir
    trifarianwarcamp: { sim: [0] }, ornnsforge: { sim: [0] },
    halloflegends: { sim: [0], bfconquer: [{ op: 'hallReady' }] },
    azirsovereign: { sim: [1], attackFx: [{ op: 'moveTokensHere' }] },
    arise: { sim: [0], effs: [{ op: 'arise' }] },
    guards: { sim: [1], effs: [{ op: 'guards' }] },
    // Vex
    fortifiedposition: { sim: [0] }, thresholdofthegray: { sim: [0] },
    astralheron: { sim: [0], heronDiscount: true },
    stackeddeck: { sim: [1], effs: [{ op: 'lookPick', n: 3 }] },
    // Vegas RC 2026 cards
    vexcheerless: { sim: 'all' },
    shadowfiend: { sim: 'all', unitAct: EMP('Empower (2 energy + 1 Fury power)', 2, 1, 'Fury'), empoweredKw: { assault: 3 } },
    legionmarauder: { sim: 'all', unitAct: EMP('Empower (1 energy)', 1, 0, 'Colorless'), empoweredMight: 1 },
    spritequeen: { sim: 'all', play: [{ op: 'token', count: 1, ready: true, might: 3, name: 'Sprite', kw: { temporary: true }, here: false }],
      beginFx: [{ op: 'token', count: 1, ready: true, might: 3, name: 'Sprite', kw: { temporary: true }, here: false }] },
    dunebreaker: { sim: [0], entersReadyIf: function (G, pi) { return G.players[pi].hand.length <= 2; } },
    arenabar: { sim: 'all', gearActs: [{ label: 'Exhaust: buff an exhausted friendly unit', run: function (G, pi) {
      var c = unitsOf(G, pi).filter(function (u) { return u.ex && !u.buff; }).sort(function (a, b) { return unitValue(b) - unitValue(a); })[0];
      if (c) { c.buff = 1; log(G, 'Arena Bar buffs ' + c.c.name + '.', pi); } },
      req: function (G, pi) { return unitsOf(G, pi).some(function (u) { return u.ex && !u.buff; }) ? null : 'No exhausted unbuffed friendly unit.'; } }] },
    steelpaws: { sim: [1, 2], unitAct: EMP('Empower (7 energy)', 7, 0, 'Colorless'), empoweredMight: 7 },
    evelynnentrancing: { sim: [2], hiddenFx: [{ op: 'pullOwnTurn', t: T('enemy', null, { notHere: true }), opt: true }] },
    edgeofnight: { sim: [1], attachFromHidden: true },
    gustmonk: { sim: [0, 1], play: [{ op: 'gustMonk' }] },
    // Rek'Sai
    thecandlelitsanctum: { sim: [0], bfconquer: [{ op: 'predictN', n: 2 }] },
    forbiddingwaste: { sim: [0] }, mysticvortex: { sim: [0] },
    reksaibreacher: { sim: [2], grantAccelerate: true },
    bloodrush: { sim: [2], effs: [{ op: 'assault', n: 2, t: T('any') }] },
    culltheweak: { sim: [0], effs: [{ op: 'cull' }] },
    imperialdecree: { sim: [1], effs: [{ op: 'decree' }] },
    cleave: { sim: [1], effs: [{ op: 'assault', n: 3, t: T('any') }] },
    escapedgrayback: { sim: [0, 1], unitAct: EMP('Empower (kill another friendly unit)', 0, 0, 'Colorless', { killFriendly: true }), empoweredMight: 2 },
    noxianemissary: { sim: [0, 1], unitAct: EMP('Empower (1 energy + 1 Order power)', 1, 1, 'Order'), empoweredDeathknell: [{ op: 'token', count: 2, ready: false, might: 1, name: 'Recruit', kw: {}, here: false }] },
    voidrush: { sim: [0], effs: [{ op: 'voidRush' }] },
    forgeofthefuture: { sim: [0, 1], play: [{ op: 'token', count: 1, ready: false, might: 1, name: 'Recruit', kw: {}, here: false }], gearActs: [{ label: 'Kill this: recycle up to 4 cards from trashes', exhaust: false, killSelf: true, effs: [{ op: 'forgeRecycle' }] }] }
  });

  /* ---------------- Radiance: Riven, Evelynn, Mordekaiser, Orianna, Seraphine ---------------- */
  // Exhaust units as a group, then run "when I become exhausted" triggers (and Seraphine, Inspiring's draw for 3+).
  async function exhaustUnits(G, pi, units) {
    units.forEach(function (u) { u.ex = true; });
    for (var i = 0; i < units.length; i++) if (!units[i].dead && units[i].c.P.onExhausted) await units[i].c.P.onExhausted(G, units[i].ctrl, units[i]);
    // Riven, Deserter: when another friendly unit becomes exhausted, +1 Might this turn
    G.units.filter(function (v) { return v.c.P.friendExhaustMight && !v.dead; }).forEach(function (v) {
      var n = units.filter(function (x) { return x !== v && x.ctrl === v.ctrl; }).length;
      if (n) { v.temp += n; log(G, v.c.name + ' gets +' + n + ' Might this turn.', v.ctrl); }
    });
    if (units.length >= 3) {
      var ins = G.units.filter(function (u) { return u.ctrl === pi && u.c.P.drawOnTripleExhaust && u.inspTurn !== G.turnNo; })[0];
      if (ins && (await confirm(G, pi, ins.c.name, 'You exhausted ' + units.length + ' units at once. Draw 1?', true))) { ins.inspTurn = G.turnNo; drawOne(G, pi); log(G, ins.c.name + ': draw 1.', pi); }
    }
  }
  function deploySpots(G, pi) { return G.bfs.map(function (b, i) { return i; }); }
  function seraphineReady(G, pi) {
    var L = G.players[pi].legend;
    return L.c && L.c.P.seraphineDiscount && !L.exhausted && unitsOf(G, pi).filter(function (u) { return !u.ex; }).length >= 3;
  }
  // Rakelstake: the first time each player plays a unit or gear here each turn, they Predict.
  async function rakelstake(G, pi, loc) {
    if (loc === 'base' || bfNorm(G, loc) !== 'rakelstake') return;
    G.rakel = G.rakel || {};
    if (G.rakel[pi] === G.turnNo) return;
    G.rakel[pi] = G.turnNo;
    await OPS.predict(G, pi, {}, [], { srcName: 'Rakelstake' });
  }
  // Orianna: a friendly gear becomes a unit with Might equal to its Energy cost until another gear is chosen.
  async function animateGear(G, pi) {
    var p = G.players[pi];
    var old = G.units.filter(function (u) { return u.ctrl === pi && u.animatedGear; })[0];
    var cands = p.gear.filter(function (g) { return !g.token && (g.c.energy || 0) > 0; });
    if (!cands.length || energyAvail(p) < 1) return;
    var v = cands.map(function (g) { return g.c.energy || 0; });
    G.cardsHint = cands; var k = await choose(G, pi, p.legend.c.name, 'Pay 1 energy to turn a friendly gear into a unit (Might = its Energy cost)?', cands.map(function (g) { return g.c.name + ' (' + (g.c.energy || 0) + ' Might)'; }), true, (old && Math.max.apply(null, v) <= old.mightOverride) ? null : v.indexOf(Math.max.apply(null, v)));
    if (k == null) return;
    pay(G, pi, 1, 0, []);
    if (old) { removeUnit(G, old); old.dead = true; p.gear.push(old.animatedGear); old.animatedGear.loc = old.loc === 'base' || !old.animatedGear.c.P.kw.deploy ? (old.animatedGear.c.P.kw.deploy ? old.loc : 'base') : old.loc; log(G, old.c.name + ' turns back into gear.', pi); }
    var g = cands[k];
    p.gear.splice(p.gear.indexOf(g), 1);
    var u = makeUnit(G, pi, g.c, g.iid, g.loc || 'base', !g.ex, false);
    u.animatedGear = g; u.mightOverride = g.c.energy || 0;
    log(G, p.legend.c.name + ': ' + g.c.name + ' becomes a ' + u.mightOverride + ' Might unit.', pi);
  }
  Object.assign(OPS, {
    showOff: async function (G, pi, e, tg, ctx) {
      var p = G.players[pi], can = e.what === 'hidden'
        ? p.hand.some(function (x) { return x.c.P.kw.hidden && x !== ctx.card; }) || p.hidden.length
        : p.hand.some(function (x) { return x.c.type === 'Gear'; }) || p.gear.length || G.units.some(function (u) { return u.ctrl === pi && u.equips.length; });
      ctx.showedOff = !!can && (await confirm(G, pi, ctx.srcName, 'Show Off ' + (e.what === 'hidden' ? 'a card with [Hidden]' : 'a gear') + ' for the bonus?', true));
      if (ctx.showedOff) log(G, (ctx.srcName || 'Effect') + ': ' + p.name + ' show' + (pi === 0 ? '' : 's') + ' off ' + (e.what === 'hidden' ? 'a Hidden card' : 'a gear') + '.', pi);
    },
    readyRunesIfShow: async function (G, pi, e, tg, ctx) {
      if (!ctx.showedOff) return;
      var rs = G.players[pi].runes.filter(function (r) { return r.ex; }).slice(0, e.n);
      rs.forEach(function (r) { r.ex = false; }); log(G, (ctx.srcName || 'Effect') + ': ready ' + rs.length + ' rune' + (rs.length === 1 ? '' : 's') + '.', pi);
    },
    addPowerIfShow: async function (G, pi, e, tg, ctx) { if (ctx.showedOff) { G.players[pi].poolPower = (G.players[pi].poolPower || 0) + 1; log(G, (ctx.srcName || 'Effect') + ': add 1 power of any domain.', pi); } },
    stranger: async function (G, pi, e, tg, ctx) {
      var bfs = G.bfs.map(function (b, i) { return i; }).filter(function (i) { return unitsAt(G, i).length >= 4 && unitsAt(G, i, opp(pi)).length; });
      if (!bfs.length) { log(G, (ctx.srcName || 'Effect') + ': no battlefield has 4 or more units.', pi); return; }
      var foes = G.units.filter(function (u) { return u.ctrl !== pi && bfs.indexOf(u.loc) >= 0 && !u.shrouded && u.c.P.untargetable !== 'always'; });
      if (!foes.length) return;
      var bst = foes.slice().sort(function (a, b) { return unitValue(b) - unitValue(a); })[0];
      var uid = await ask(G, pi, { type: 'target', title: ctx.srcName, text: 'Return an enemy unit at a battlefield with 4+ units to its owner\'s hand', cands: foes.map(function (u) { return u.uid; }), optional: true, auto: bst.uid });
      var u = foes.filter(function (x) { return x.uid === uid; })[0];
      if (u) await applyEffect(G, pi, { op: 'tohand' }, [u], ctx);
    },
    selfToHand: async function (G, pi, e, tg, ctx) { if (ctx.src && !ctx.src.dead) await applyEffect(G, pi, { op: 'tohand' }, [ctx.src], ctx); },
    pullToGear: async function (G, pi, e, tg, ctx) {
      var loc = ctx.gearLoc; if (loc == null || loc === 'base') return;
      var foes = G.units.filter(function (u) { return u.ctrl !== pi && u.loc !== loc && !u.shrouded && u.c.P.untargetable !== 'always'; });
      if (!foes.length) return;
      var w = foes.slice().sort(function (a, b) { return might(a) - might(b); })[0];
      var uid = await ask(G, pi, { type: 'target', title: ctx.srcName, text: 'Move an enemy unit to ' + bfName(G, loc) + '?', cands: foes.map(function (u) { return u.uid; }), optional: true, auto: w.uid });
      var u = foes.filter(function (x) { return x.uid === uid; })[0];
      if (u) { u.loc = loc; updateControl(G); log(G, (ctx.srcName || 'Effect') + ' moves ' + u.c.name + ' to ' + bfName(G, loc) + '.', pi); }
    },
    mordDiscardKill: async function (G, pi, e, tg, ctx) {
      var p = G.players[pi]; if (!p.hand.length) return;
      var targets = G.units.filter(function (u) { return u !== ctx.src && !u.shrouded && (u.ctrl === pi || u.c.P.untargetable !== 'always'); });
      var gearT = []; G.players.forEach(function (pl) { pl.gear.forEach(function (g) { gearT.push({ g: g, pl: pl }); }); });
      if (!targets.length && !gearT.length) return;
      var foes = targets.filter(function (u) { return u.ctrl !== pi; }).sort(function (a, b) { return unitValue(b) - unitValue(a); });
      var labels = targets.map(function (u) { return u.c.name + (u.ctrl === pi ? ' (yours)' : ' (AI)') + ' — unit'; }).concat(gearT.map(function (x) { return x.g.c.name + (x.pl.pi === pi ? ' (yours)' : ' (AI)') + ' — gear'; }));
      var k = await choose(G, pi, ctx.srcName, 'Discard 1 to kill a unit or gear?', labels, true, foes.length && unitValue(foes[0]) >= 3 ? targets.indexOf(foes[0]) : null);
      if (k == null) return;
      await applyEffect(G, pi, { op: 'discard', n: 1 }, [], ctx);
      if (k < targets.length) { log(G, (ctx.srcName || 'Effect') + ' kills ' + targets[k].c.name + '.', pi); await killUnit(G, targets[k]); }
      else { var x = gearT[k - targets.length]; x.pl.gear.splice(x.pl.gear.indexOf(x.g), 1); x.pl.trash.push(x.g); log(G, (ctx.srcName || 'Effect') + ' kills ' + x.g.c.name + '.', pi); await gearDied(G, x.pl.pi, x.g); }
    },
    realm: async function (G, pi, e, tg, ctx) {
      var a = ctx.it, b = tg[0]; if (!a || !b || a.dead) return;
      a.temp -= 2; b.temp += 2;
      var ma = might(a) + voidBonus(G, b), mb = might(b) + voidBonus(G, a);
      b.damage += ma; a.damage += mb;
      log(G, (ctx.srcName || 'Effect') + ': ' + a.c.name + ' gets -2, ' + b.c.name + ' +2, and they deal ' + ma + ' and ' + mb + ' to each other.', pi);
    },
    tutorTop: async function (G, pi, e, tg, ctx) {
      var p = G.players[pi], top = p.deck.splice(0, e.n);
      var ok = top.filter(function (x) { return e.types.indexOf(x.c.type) >= 0 && (x.c.energy || 0) <= e.maxE && (x.c.power || 0) <= e.maxP; });
      var v = ok.map(function (x) { return (x.c.energy || 0) + (x.c.might || 0); });
      G.cardsHint = ok; var k = ok.length ? await choose(G, pi, ctx.srcName, 'Top ' + top.length + ': ' + top.map(function (x) { return x.c.name; }).join(', ') + '. Reveal one and draw it?', ok.map(function (x) { return x.c.name; }), true, v.indexOf(Math.max.apply(null, v))) : null;
      var got = k != null ? ok[k] : null;
      if (got) { p.hand.push(got); log(G, (ctx.srcName || 'Effect') + ': draw ' + got.c.name + '.', pi); }
      top.forEach(function (x) { if (x !== got) p.deck.push(x); });
    },
    pingUpTo: async function (G, pi, e, tg, ctx) {
      var cands = G.units.filter(function (u) { return u !== ctx.src && (u.ctrl === pi || (!u.shrouded && u.c.P.untargetable !== 'always')); });
      var picked = await pickUnits(G, pi, ctx.srcName, 'Deal ' + e.n + ' to a unit', cands, e.count, function (left) { return left.filter(function (u) { return u.ctrl !== pi; }).sort(function (a, b) { return (might(a) - a.damage) - (might(b) - b.damage); })[0]; });
      picked.forEach(function (u) { u.damage += e.n + voidBonus(G, u); if (u.ctrl !== pi && hasLethal(G, pi)) u.lethal = true; });
      if (picked.length) log(G, (ctx.srcName || 'Effect') + ' deals ' + e.n + ' to ' + picked.map(function (u) { return u.c.name; }).join(', ') + '.', pi);
    },
    payThenDeal: async function (G, pi, e, tg, ctx) {
      var p = G.players[pi], free = hasEzreal(G, pi);
      if (!free && !canPay(p, e.energy, 1, [e.domain])) return;
      var foes = G.units.filter(function (u) { return u.loc !== 'base' && (u.ctrl === pi || (!u.shrouded && u.c.P.untargetable !== 'always')); });
      if (!foes.length) return;
      if (!(await confirm(G, pi, ctx.srcName, 'Pay ' + (free ? '(free with Ezreal) ' : e.energy + ' energy + 1 ' + e.domain + ' power ') + 'to deal ' + e.n + ' to a unit at a battlefield?', foes.some(function (u) { return u.ctrl !== pi; })))) return;
      if (!free) pay(G, pi, e.energy, 1, [e.domain]);
      await resolveEffects(G, pi, [{ op: 'deal', n: e.n, t: { sel: 'any', where: 'bf' } }], { src: ctx.src, loc: ctx.loc, srcName: ctx.srcName });
    },
    kharox: async function (G, pi, e, tg, ctx) {
      var o = G.players[opp(pi)], n = burn(G, opp(pi), 3);
      log(G, (ctx.srcName || 'Effect') + ': ' + o.name + ' burn' + (opp(pi) === 0 ? '' : 's') + ' ' + n + '.', pi);
      var units = o.trash.filter(function (x) { return x.c.type === 'Unit'; });
      if (!units.length) return;
      var v = units.map(function (x) { return (x.c.energy || 0) + (x.c.might || 0); });
      G.cardsHint = units; var k = await choose(G, pi, ctx.srcName, "Play a unit from the opponent's trash, ignoring its cost?", units.map(function (x) { return x.c.name; }), true, v.indexOf(Math.max.apply(null, v)));
      if (k == null) return;
      o.trash.splice(o.trash.indexOf(units[k]), 1);
      var u = await playFree(G, pi, units[k], 'base', ctx.srcName);
      if (u) u.owner = opp(pi);
    },
    raucous: async function (G, pi, e, tg, ctx) { unitsOf(G, pi).forEach(function (u) { u.ex = false; u.temp += 3; }); log(G, (ctx.srcName || 'Effect') + ': ready your units and give them +3 Might this turn.', pi); },
    shadowsCall: async function (G, pi, e, tg, ctx) { var u = tg[0]; u.kwx = Object.assign({}, u.kwx || {}, { temporary: true }); log(G, u.c.name + ' gains Temporary.', pi); },
    mightMin1: async function (G, pi, e, tg, ctx) { tg.forEach(function (u) { var d = Math.min(e.n, Math.max(0, might(u) - 1)); u.temp -= d; }); log(G, (ctx.srcName || 'Effect') + ' gives ' + tg[0].c.name + ' -' + e.n + ' Might this turn (minimum 1).', pi); },
    drawIfGear: async function (G, pi, e) { var n = G.players[pi].gear.length + G.units.reduce(function (s2, u) { return s2 + (u.ctrl === pi ? u.equips.length : 0); }, 0); if (n >= e.n) { drawOne(G, pi); log(G, 'You control ' + n + ' gear: draw 1.', pi); } },
    payRecruit: async function (G, pi, e, tg, ctx) {
      var p = G.players[pi]; if (energyAvail(p) < 1) return;
      if (!(await confirm(G, pi, ctx.srcName, 'Pay 1 energy to play a 1 Might Recruit token to your base?', true))) return;
      pay(G, pi, 1, 0, []); makeUnit(G, pi, tokenCard({ name: 'Recruit', might: 1, kw: {} }), UID++, 'base', false, true); log(G, (ctx.srcName || 'Effect') + ': a 1 Might Recruit in base.', pi);
    },
    ballFx: async function (G, pi, e, tg, ctx) {
      var loc = ctx.gearLoc;
      var foes = loc != null && loc !== 'base' ? unitsAt(G, loc, opp(pi)) : [];
      var k = await choose(G, pi, ctx.srcName, 'Choose one:', ['Draw 1', 'Deal 2 to enemy units here' + (foes.length ? ' (' + foes.length + ')' : ' (none here)')], false, foes.length ? 1 : 0);
      if (k === 1) { foes.forEach(function (u) { u.damage += 2 + voidBonus(G, u); }); log(G, (ctx.srcName || 'Effect') + ' deals 2 to ' + foes.length + ' enemy unit' + (foes.length === 1 ? '' : 's') + ' here.', pi); }
      else { drawOne(G, pi); log(G, (ctx.srcName || 'Effect') + ': draw 1.', pi); }
    },
    moveDeploy: async function (G, pi, e, tg, ctx) {
      var p = G.players[pi], gs = p.gear.filter(function (g) { return g.c.P.kw.deploy; });
      if (!gs.length) { log(G, (ctx.srcName || 'Effect') + ': no Deploy gear to move.', pi); return; }
      G.cardsHint = gs; var k = await choose(G, pi, ctx.srcName, 'Move which Deploy gear?', gs.map(function (g) { return g.c.name + ' (at ' + locName(G, g.loc) + ')'; }), false, 0);
      var g = gs[k || 0], ds = G.bfs.map(function (b, i) { return i; }).filter(function (i) { return i !== g.loc; });
      var d = await choose(G, pi, ctx.srcName, 'Move ' + g.c.name + ' to:', ds.map(function (i) { return bfName(G, i); }), false, 0);
      g.loc = ds[d || 0]; log(G, g.c.name + ' moves to ' + bfName(G, g.loc) + '.', pi);
      if (g.c.P.onGearMove) await resolveEffects(G, pi, g.c.P.onGearMove, { src: null, loc: g.loc, gearLoc: g.loc, srcName: g.c.name });
    },
    encore: async function (G, pi, e, tg, ctx) {
      var modes = [
        { label: 'Deal 2 to a unit', effs: [{ op: 'deal', n: 2, t: { sel: 'any', where: null } }] },
        { label: 'Play two 1 Might Recruit unit tokens', effs: [{ op: 'token', count: 2, ready: false, might: 1, name: 'Recruit', kw: {}, here: false }] },
        { label: 'Give up to two units each +1 Might this turn', effs: [{ op: 'might', n: 1, t: { sel: 'friendly', where: null }, opt: true }, { op: 'might', n: 1, t: { sel: 'friendly', where: null, notIt: true }, opt: true }] },
        { label: 'Look at the top 2: draw 1, recycle the other', effs: [{ op: 'lookPick', n: 2 }] }
      ];
      var vals = modes.map(function (m) { var ev = evalEffects(G, pi, m.effs, { src: null, loc: null }); return ev.good ? ev.value : -1; });
      for (var r = 0; r < 2 && modes.length; r++) {
        var k = await choose(G, pi, ctx.srcName, 'Choose two (' + (r + 1) + ' of 2):', modes.map(function (m) { return m.label; }), false, vals.indexOf(Math.max.apply(null, vals)));
        if (k == null) k = 0;
        var m = modes.splice(k, 1)[0]; vals.splice(k, 1);
        await resolveEffects(G, pi, m.effs, { src: null, loc: null, srcName: ctx.srcName, noReact: ctx.noReact });
      }
    },
    veiled: async function (G, pi, e, tg, ctx) {
      var p = G.players[pi], opts = [];
      p.gear.forEach(function (g) { if (g.ex) opts.push({ label: 'Ready ' + g.c.name, fn: function () { g.ex = false; } }); });
      G.units.forEach(function (u) { if (u.ctrl === pi) u.equips.forEach(function (g) { opts.push({ label: 'Detach ' + g.c.name + ' from ' + u.c.name + ' (to your base)', fn: function () { u.equips.splice(u.equips.indexOf(g), 1); g.ex = false; g.loc = 'base'; p.gear.push(g); } }); }); });
      if (!opts.length) return;
      var k = await choose(G, pi, 'Veiled Temple', 'Ready a friendly gear (Equipment may be detached)?', opts.map(function (o) { return o.label; }), true, 0);
      if (k == null) return;
      opts[k].fn(); log(G, 'Veiled Temple: ' + opts[k].label + '.', pi);
    },
    legionGate: async function (G, pi, e, tg, ctx) { if (G.playedBy[pi] < 2) { ctx.stop = true; log(G, (ctx.srcName || 'Effect') + ': no Legion (you haven\'t played another card this turn).', pi); } },
    silence: async function (G, pi, e, tg, ctx) { G.silence = { pi: opp(pi), turn: G.turnNo }; log(G, (ctx.srcName || 'Effect') + ": the opponent can't play cards this turn.", pi); },
    rostrum: async function (G, pi, e, tg, ctx) { drawOne(G, pi); channel(G, pi, 1, true); log(G, (ctx.srcName || 'Effect') + ': draw 1 and channel 1 rune exhausted.', pi); }
  });
  Object.assign(OPS_VALUE, { stranger: function () { return 0.5; }, realm: function () { return 2; }, tutorTop: function () { return 1.6; }, pingUpTo: function () { return 1.5; },
    raucous: function (G, pi) { return unitsOf(G, pi).length * 2; }, encore: function () { return 3.5; }, moveDeploy: function () { return 0.5; }, showOff: function () { return 0; } });
  // Riven, Broken Blade: when exhausted, choose a mode not chosen this turn.
  async function rivenExhausted(G, pi, u) {
    if (u.rivenTurn !== G.turnNo) { u.rivenTurn = G.turnNo; u.rivenModes = {}; }
    var modes = [
      { k: 'buff', label: 'Buff me', ok: !u.buff, fn: async function () { u.buff = 1; log(G, u.c.name + ' buffs itself.', pi); } },
      { k: 'stun', label: 'Spend my buff to stun an enemy unit', ok: !!u.buff && G.units.some(function (v) { return v.ctrl !== pi; }), fn: async function () { u.buff = 0; await resolveEffects(G, pi, [{ op: 'stun', t: { sel: 'enemy', where: null } }], { src: u, loc: u.loc, srcName: u.c.name }); } },
      { k: 'ready', label: 'Spend my buff to ready me', ok: !!u.buff, fn: async function () { u.buff = 0; u.ex = false; log(G, u.c.name + ' spends its buff to ready.', pi); } }
    ].filter(function (m) { return m.ok && !u.rivenModes[m.k]; });
    if (!modes.length) return;
    var auto = modes.map(function (m) { return m.k; }).indexOf(u.loc === 'base' ? 'ready' : 'stun');
    var k = await choose(G, pi, u.c.name, 'I became exhausted — choose one:', modes.map(function (m) { return m.label; }), true, auto < 0 ? 0 : auto);
    if (k == null) return;
    u.rivenModes[modes[k].k] = true;
    await modes[k].fn();
  }
  async function innovatorExhausted(G, pi, u) {
    var p = G.players[pi], opts = ['Play a Gold gear token exhausted'];
    if (canPay(p, 0, 1, ['Chaos'])) opts.push('Pay 1 Chaos power to draw 1');
    var k = await choose(G, pi, u.c.name, 'I became exhausted — choose one:', opts, false, 0);
    if (k === 1) { pay(G, pi, 0, 1, ['Chaos']); drawOne(G, pi); log(G, u.c.name + ': draw 1.', pi); } else addGold(G, pi, 1, u.c.name);
  }
  var MORDEKAISER = {
    acts: [{
      label: 'Banish a unit or gear from your trash, exhaust: add 1 power (any domain) for units or gear', energy: 0, exhaust: true, timing: 'reaction',
      req: function (G, pi) { return G.players[pi].trash.some(function (x) { return x.c.type === 'Unit' || x.c.type === 'Gear'; }) ? null : 'You need a unit or gear in your trash.'; },
      effs: [], pay: async function (G, pi) {
        var p = G.players[pi], opts = p.trash.filter(function (x) { return x.c.type === 'Unit' || x.c.type === 'Gear'; });
        var t = opts.slice().sort(function (a, b) { return (a.c.energy || 0) - (b.c.energy || 0); })[0];   // AI: cheapest
        G.cardsHint = opts; var k = await choose(G, pi, 'Mordekaiser', 'Choose a unit or gear in your trash to banish', opts.map(function (x) { return x.c.name; }), false, opts.indexOf(t));
        if (k != null && opts[k]) t = opts[k];
        p.trash.splice(p.trash.indexOf(t), 1); p.poolPowerUG = (p.poolPowerUG || 0) + 1;
        log(G, 'Mordekaiser banishes ' + t.c.name + ' from the trash: +1 power for units or gear this turn.', pi);
      }
    }]
  };
  var ORIANNA = { mainStart: animateGear };
  Object.assign(LEGEND_SCRIPTS, {
    riventheexile: { flags: { readyAtControlled: true } },
    evelynnagonysembrace: { flags: { faceDownDraw: true } },
    mordekaiserironrevenant: MORDEKAISER,
    oriannaladyofclockwork: ORIANNA,
    seraphinestarryeyedsongstress: { flags: { seraphineDiscount: true } }
  });
  Object.assign(CARD_SCRIPTS, {
    // battlefields
    rakelstake: { sim: [0] }, bandlescoutsacademy: { sim: [0] }, rockfallpath: { sim: [0] }, blackrosesanctum: { sim: [0] },
    veiledtemple: { sim: [0], bfconquer: [{ op: 'veiled' }] },
    // Riven
    rivenbrokenblade: { sim: [0, 1, 2, 3], onExhausted: rivenExhausted },
    bladeoftheexile: { sim: [0, 1], grantKw: { ganking: true }, equipAltExhaust: true },
    battlepreparations: { sim: [1, 2], effs: [{ op: 'showOff', what: 'gear' }, { op: 'might', n: 2, t: T('any') }, { op: 'readyRunesIfShow', n: 2 }] },
    bedevilingstranger: { sim: [1], play: [{ op: 'stranger' }] },
    blitzcrankimpassive: { sim: [1, 2], playToBf: [{ op: 'pull', t: T('enemy', null, { notHere: true }), opt: true }], holdFx: [{ op: 'selfToHand' }] },
    recklessinnovator: { sim: [1, 2, 3], onExhausted: innovatorExhausted },
    // Evelynn
    gutterguardian: { sim: [1, 2], play: [{ op: 'showOff', what: 'hidden' }, { op: 'addPowerIfShow' }] },
    holdem: { sim: [1], costMod: function (G, pi) { return G.players[pi].toBfTurn === G.turnNo ? -2 : 0; } },
    ksantecourageous: { sim: [2] },
    kharox: { sim: [0, 1], unitAct: EMP('Empower (6 energy + 2 Chaos power)', 6, 2, 'Chaos', { effs: [{ op: 'empowerSelf' }, { op: 'kharox' }] }) },
    // Mordekaiser
    mordekaiserdominating: { sim: [0], play: [{ op: 'mordDiscardKill' }], attackFx: [{ op: 'mordDiscardKill' }] },
    realmofdeath: { sim: [0], effs: [{ op: 'realmDuel' }] },
    trifariancaptain: { sim: [0], play: [{ op: 'tutorTop', n: 4, types: ['Unit', 'Gear'], maxE: 3, maxP: 1 }] },
    bilgewatertracker: { sim: [0], play: [{ op: 'pingUpTo', n: 1, count: 2 }] },
    blastcorpscadet: { sim: [0, 1], play: [{ op: 'payThenDeal', energy: 1, domain: 'Fury', n: 2 }] },
    longsword: { sim: [0] }, clotharmor: { sim: [0] },
    sealofunity: { sim: [0], addPower: 'Order', gearActs: [{ label: 'Exhaust: add 1 Order power now (it is also used automatically when you pay)', timing: 'reaction', run: function (G, pi) { var p = G.players[pi]; p.poolDom = p.poolDom || {}; p.poolDom.Order = (p.poolDom.Order || 0) + 1; log(G, 'Seal of Unity adds 1 Order power (until end of turn).', pi); } }] },
    spectralmatron: { sim: [0], play: [{ op: 'reanimate', maxEnergy: 3, maxPower: 1, free: true, optional: true }] },
    xinzhaovigilant: { sim: [1], entersReadyIf: function (G, pi) { return unitsAt(G, 'base', pi).length >= 2; } },
    brynhirthundersong: { sim: [0], play: [{ op: 'silence' }] },
    vanguardcaptain: { sim: [0], play: [{ op: 'legionGate' }, { op: 'token', count: 2, ready: false, might: 1, name: 'Recruit', kw: {}, here: true }] },
    // Orianna
    oriannaexquisite: { sim: [1], needsGearHere: true },
    frigidjewel: { sim: [0], secondDrawBonus: true },
    stupefy: { sim: [1], effs: [{ op: 'mightMin1', n: 1, t: T('any') }, { op: 'draw', n: 1 }] },
    theball: { sim: [0, 2, 3, 4], gearPlayFx: [{ op: 'ballFx' }], onGearMove: [{ op: 'ballFx' }] },
    commandattack: { sim: [0, 1, 2], effs: [{ op: 'modal', options: [{ label: 'Move a friendly Deploy gear to a battlefield', effs: [{ op: 'moveDeploy' }] }, { label: 'Look at the top 5: reveal a gear and draw it', effs: [{ op: 'tutorTop', n: 5, types: ['Gear'], maxE: 99, maxP: 99 }] }] }] },
    huntingblind: { sim: [0, 1, 2], gearPlayFx: [{ op: 'pullToGear' }], shieldHere: 2 },
    patchedporobot: { sim: [0], play: [{ op: 'drawIfGear', n: 3 }] },
    resplendentrostrum: { sim: [0, 1], gearActs: [{ label: 'Exhaust: draw 1 and channel 1 rune exhausted', effs: [{ op: 'rostrum' }] }], onGearExhaust: [{ op: 'might', n: 3, t: T('friendly') }] },
    // Seraphine
    seraphineinspiring: { sim: [0, 1], drawOnTripleExhaust: true },
    concertposter: { sim: [0, 1], gearPlayFx: [{ op: 'payRecruit' }], gearConquerFx: [{ op: 'payRecruit' }] },
    encore: { sim: [0, 1, 2, 3, 4], effs: [{ op: 'encore' }] },
    eclipse: { sim: [2], effs: [{ op: 'might', n: -4, t: T('any') }, { op: 'predict' }] },
    raucousanthem: { sim: [0], effs: [{ op: 'raucous' }] },
    shadowscall: { sim: [0], effs: [{ op: 'shadowsCall', t: T('friendly', null, { noTemporary: true }) }, { op: 'draw', n: 2 }] }
  });

  /* ---------------- manual abilities: units and Flow ---------------- */
  function canUseUnit(G, pi, uid) {
    var u = G.units.filter(function (x) { return x.uid === uid; })[0], p = G.players[pi];
    if (!u || u.ctrl !== pi || !u.c.P.unitAct) return { ok: false, why: 'No activated ability.' };
    var a = u.c.P.unitAct;
    if (G.winner != null || G.active !== pi) return { ok: false, why: "It's not your turn." };
    if (a.exhaust && u.ex) return { ok: false, why: 'It is exhausted.' };
    if (a.req) { var w = a.req(G, u); if (w) return { ok: false, why: w }; }
    var aE = unitActEnergy(G, u, a);
    if (!canPay(p, aE, a.power, [a.domain])) return { ok: false, why: 'Needs ' + aE + ' energy' + (a.power ? ' and ' + a.power + ' ' + a.domain + ' power' : '') + '.' };
    if (a.killFriendly && unitsOf(G, pi).length < 2) return { ok: false, why: 'Needs another friendly unit to kill.' };
    return { ok: true };
  }
  function unitActEnergy(G, u, a) { if (a.energyFn) return a.energyFn(G, u); return Math.max(0, a.energy - (a.empower && u.loc !== 'base' && bfNorm(G, u.loc) === 'risenaltar' ? 1 : 0)); }
  async function useUnit(G, pi, uid) {
    var chk = canUseUnit(G, pi, uid);
    if (!chk.ok) return chk;
    if (G.probe) probeHit(G, actDesc(G, 'unit', pi, [uid]));
    var u = G.units.filter(function (x) { return x.uid === uid; })[0], a = u.c.P.unitAct;
    pay(G, pi, unitActEnergy(G, u, a), a.power, [a.domain]); if (a.exhaust) await exhaustUnits(G, pi, [u]);
    if (a.exhaustFriendly) {   // Riven, Deserter: exhaust a friendly unit as the cost
      var rdy = unitsOf(G, pi).filter(function (x) { return !x.ex; }), cheap = rdy.slice().sort(function (x, y) { return unitValue(x) - unitValue(y); })[0];
      var eid = await ask(G, pi, { type: 'target', title: u.c.name, text: 'Exhaust a friendly unit to pay the cost', cands: rdy.map(function (x) { return x.uid; }), optional: false, auto: cheap.uid });
      await exhaustUnits(G, pi, [rdy.filter(function (x) { return x.uid === eid; })[0] || cheap]); u.actTurn = G.turnNo;
    }
    if (a.payXp) { G.players[pi].xp -= a.payXp; }
    if (a.discardSpell) {
      var sp = G.players[pi].hand.filter(function (x) { return x.c.type === 'Spell'; }).sort(function (x, y) { return (x.c.energy || 0) - (y.c.energy || 0); });
      var di = sp[0]; G.players[pi].hand.splice(G.players[pi].hand.indexOf(di), 1); G.players[pi].trash.push(di);
      log(G, u.c.name + ': discard ' + di.c.name + '.', pi);
    }
    if (a.killFriendly) {
      var others = unitsOf(G, pi).filter(function (x) { return x !== u; });
      var w = others.slice().sort(function (x, y) { return unitValue(x) - unitValue(y); })[0];
      var kid = await ask(G, pi, { type: 'target', title: u.c.name, text: 'Kill a friendly unit to pay the Empower cost', cands: others.map(function (x) { return x.uid; }), optional: false, auto: w.uid });
      var kv = others.filter(function (x) { return x.uid === kid; })[0] || w;
      log(G, u.c.name + ': ' + kv.c.name + ' is killed to pay the cost.', pi);
      await killUnit(G, kv);
    }
    log(G, G.players[pi].name + ' use' + (pi === 0 ? '' : 's') + ' ' + u.c.name + ': ' + a.label + '.', pi);
    await resolveEffects(G, pi, a.effs, { src: u, loc: u.loc, srcName: u.c.name });
    return { ok: true };
  }
  function canFlow(G, pi, iid) {
    var p = G.players[pi], card = p.trash.filter(function (x) { return x.iid === iid; })[0];
    if (!card || !(card.c.P.flow || card.tempFlow)) return { ok: false, why: 'This card has no Flow.' };
    if (G.winner != null || G.active !== pi) return { ok: false, why: "It's not your turn." };
    var f = card.tempFlow || card.c.P.flow;
    var fdm = f.doms || [];
    if (energyAvail(p) < f.energy || anyPowerAvail(p) < f.power || (fdm.length && !canPay(p, f.energy, fdm.length, fdm))) return { ok: false, why: 'Flow costs ' + f.energy + ' energy' + (f.power ? ' + ' + f.power + ' power' : '') + '.' };
    return { ok: true };
  }
  async function playFlow(G, pi, iid) {
    var chk = canFlow(G, pi, iid);
    if (!chk.ok) return chk;
    if (G.probe) probeHit(G, actDesc(G, 'flow', pi, [iid]));
    var p = G.players[pi], card = p.trash.filter(function (x) { return x.iid === iid; })[0], c = card.c, f = card.tempFlow || c.P.flow;
    card.tempFlow = null;
    var fdp = f.doms || [];
    pay(G, pi, f.energy, fdp.length, fdp);
    payAnyPower(G, pi, f.power - fdp.length, 'Flow');
    p.trash.splice(p.trash.indexOf(card), 1);
    G.playedThisTurn++; G.playedBy[pi]++;
    log(G, p.name + ' cast' + (pi === 0 ? '' : 's') + ' ' + c.name + ' from the trash (Flow); it will be banished.', pi); zedBanish(G, pi);
    var sc = p.legend.c && p.legend.c.P.script;
    if (sc && sc.onPlayCard) sc.onPlayCard(G, pi, 'trash');
    var sctx = { src: null, loc: null, srcName: c.name, spell: card, caster: pi };
    if (!(await reactTo(G, opp(pi), sctx, null))) { await resolveEffects(G, pi, c.P.spell, sctx); await fireLegend(G, pi, 'playSpell', { spellCard: c }); }
    if (sctx.countered === 'hand') p.hand.push(card);
    await checkDeaths(G);
    return { ok: true };
  }

  /* ---------------- turn structure ---------------- */
  async function startTurn(G) {
    var pi = G.active, p = G.players[pi];
    p.turns++; G.turnNo++;
    G.players.forEach(function (pl) { pl.scored = {}; pl.drawsTurn = 0; });
    G.playedThisTurn = 0; G.playedBy = [0, 0];
    log(G, '— Turn ' + G.turnNo + ': ' + p.name + ' —', pi);
    var readied = G.units.filter(function (u) { return u.ctrl === pi && u.ex; });
    G.units.forEach(function (u) { if (u.ctrl === pi) u.ex = false; });
    p.runes.forEach(function (r) { r.ex = false; });
    p.gear.forEach(function (g) { g.ex = false; });
    p.legend.exhausted = false; p.legend.used = {};
    G.phase = 'beginning'; G.starSpringUsed = {};
    if (p.gear.some(function (g) { return g.c.P.gutterWin; }) && p.hand.length === 4 && G.units.filter(function (u) { return u.ctrl === pi && u.loc !== 'base'; }).length === 4) {
      G.winner = pi; log(G, '★ Gutter Palace: exactly 4 cards in hand and 4 units at battlefields — ' + p.name + (pi === 0 ? ' win' : ' wins') + '!', pi); return;
    }
    for (var dl = 0; dl < G.bfs.length; dl++) {
      if (bfNorm(G, dl) !== 'duskroselab') continue;
      var mineHere = unitsAt(G, dl, pi);
      if (!mineHere.length) continue;
      var wk = mineHere.slice().sort(function (a, b) { return unitValue(a) - unitValue(b); })[0];
      var kp = await ask(G, pi, { type: 'target', title: 'Dusk Rose Lab', text: 'Kill a unit you control here to draw 1?', cands: mineHere.map(function (x) { return x.uid; }), optional: true, auto: wk.token || wk.reflection ? wk.uid : null });
      var kv = mineHere.filter(function (x) { return x.uid === kp; })[0];
      if (kv) { log(G, 'Dusk Rose Lab: ' + p.name + ' kill' + (pi === 0 ? '' : 's') + ' ' + kv.c.name + ' to draw 1.', pi); await killUnit(G, kv); drawOne(G, pi); }
    }
    if (p.legend.c && p.legend.c.P.jinxDraw && p.hand.length <= 1) { drawOne(G, pi); log(G, p.legend.c.name + ': one or fewer cards in hand, draw 1.', pi); }
    // Frozen Fortress: at the start of each player's Beginning Phase, deal 1 to each unit here
    for (var ff = 0; ff < G.bfs.length; ff++) {
      if (bfNorm(G, ff) !== 'frozenfortress') continue;
      var here = unitsAt(G, ff);
      if (here.length) { here.forEach(function (u) { u.damage += 1; }); log(G, 'Frozen Fortress deals 1 to each unit there.', pi); await checkDeaths(G); }
    }
    for (var rd = 0; rd < readied.length; rd++) await becameReady(G, readied[rd]);
    // Temporary units and gear die together; units made by a dying gear's Deathknell (Sprite Fountain) are new and survive.
    var temps = unitsOf(G, pi).filter(function (u) { return kwOf(u).temporary; });
    var tgr = p.gear.filter(function (g) { return g.c.P.kw && g.c.P.kw.temporary && g.turn !== G.turnNo; });
    for (var tgi = 0; tgi < tgr.length && G.winner == null; tgi++) {
      p.gear.splice(p.gear.indexOf(tgr[tgi]), 1); p.trash.push({ iid: tgr[tgi].iid, c: tgr[tgi].c }); log(G, tgr[tgi].c.name + ' (Temporary) dies.', pi);
      if (tgr[tgi].c.P.gearDeathknell) await resolveEffects(G, pi, tgr[tgi].c.P.gearDeathknell, { src: null, loc: 'base', srcName: tgr[tgi].c.name });
    }
    temps = temps.filter(function (u) { return !u.dead; });
    for (var t = 0; t < temps.length; t++) { log(G, temps[t].c.name + ' (Temporary) dies.', pi); await killUnit(G, temps[t], 'temporary'); }
    var bgs = G.units.filter(function (u) { return u.ctrl === pi && u.c.P.beginFx && !u.dead; });
    for (var bg = 0; bg < bgs.length && G.winner == null; bg++) await resolveEffects(G, pi, bgs[bg].c.P.beginFx, { src: bgs[bg], srcName: bgs[bg].c.name });
    await checkDeaths(G);
    for (var bi = 0; bi < G.bfs.length && G.winner == null; bi++) {
      if (G.bfs[bi].ctrl !== pi) continue;
      var op = G.players[opp(pi)];
      op.gear.filter(function (g) { return g.loc === bi; }).forEach(function (g) { op.gear.splice(op.gear.indexOf(g), 1); op.trash.push(g); log(G, g.c.name + ' (Deploy) is killed: ' + p.name + ' holds ' + bfName(G, bi) + '.', opp(pi)); });
      scoreBf(G, pi, bi, 'hold');
      if (G.pendingBrush) { var pbh = G.pendingBrush; G.pendingBrush = null; await brushScored(G, pbh.pi, pbh.bi); }
      await lockUpHold(G, pi, bi);
      p.gear.filter(function (g) { return g.loc === bi && g.c.P.holdReturn; }).forEach(function (g) { p.gear.splice(p.gear.indexOf(g), 1); p.hand.push({ iid: g.iid, c: g.c }); log(G, g.c.name + ' returns to ' + p.name + "'s hand (hold).", pi); });
      var here = unitsAt(G, bi, pi);
      for (var i = 0; i < here.length; i++) {
        var u = here[i];
        if (kwOf(u).hunt) gainXp(G, pi, kwOf(u).hunt, u.c.name + ' (Hunt, hold)');
        await fireUnit(G, u, 'hold');
      }
      await fireLegend(G, pi, 'hold', { loc: bi });
      await fireLegend(G, pi, 'conquerOrHold', { loc: bi });
      await fireBf(G, pi, bi, 'bfhold');
    }
    if (G.winner != null) return;
    var n = (pi !== G.first && p.turns === 1) ? 3 : 2;
    var got = channel(G, pi, n, false);
    log(G, p.name + ' channel' + (pi === 0 ? '' : 's') + ' ' + got + ' rune' + (got === 1 ? '' : 's') + '.', pi);
    draw(G, pi, 1);
    G.phase = 'main';
    var ls = p.legend.c && p.legend.c.P.script;
    if (ls && ls.mainStart) await ls.mainStart(G, pi);
    await flushPending(G);
  }
  async function endTurn(G) {
    if (G.winner != null) return;
    var pi = G.active;
    if (G.stats) {
      var st = G.stats[pi], pl = G.players[pi];
      st.turns++;
      if (energyAvail(pl) >= 2 && pl.hand.some(function (x) { return canPlay(G, pi, x.iid, false).ok; })) st.unspent++;
      if (G.units.some(function (u) { return u.ctrl === pi && u.loc === 'base' && !u.ex && !u.stun; })) st.idle++;
      if (G.bfs.some(function (b, i) { return b.ctrl !== pi && !unitsAt(G, i, pi).length; }) && !G.units.some(function (u) { return u.ctrl === pi && u.loc !== 'base'; })) st.emptyBfTurns++;
      event(G, { t: 'end', pi: pi, unused: energyAvail(pl),
        playable: pl.hand.filter(function (x) { return canPlay(G, pi, x.iid, false).ok; }).sort(function (a, b) { return (b.c.energy || 0) - (a.c.energy || 0); }).map(function (x) { return x.c.name; }),
        idle: G.units.filter(function (u) { return u.ctrl === pi && u.loc === 'base' && !u.ex && !u.stun; }).map(function (u) { return u.c.name + ' (' + might(u) + ')'; }),
        oppHolds: G.bfs.map(function (b, i) { return b.ctrl === opp(pi) ? bfName(G, i) : null; }).filter(Boolean),
        oppDefenders: G.bfs.map(function (b, i) { return unitsAt(G, i, opp(pi)).reduce(function (s2, u) { return s2 + might(u, 'def'); }, 0); }) });
    }
    var ap = G.players[pi];
    // Level 9: at the end of the opponent's turn, spend mana you held for tricks on Reaction spells that draw or ramp
    // (Discipline, Stupefy, Life from Stone...) instead of wasting it, as a human would.
    var q = opp(pi);
    if (!(G.ask && G.human === q)) await aiPlazaReact(G, q);
    if (aiLvl(G, q) >= 9 && !G.isClone && !(G.ask && G.human === q)) await aiEndOfOppTurn(G, q);
    if (G.winner != null) return;
    var sonas = G.units.filter(function (u) { return u.ctrl === pi && !u.dead && u.loc !== 'base' && u.c.P.sonaRunes; });
    for (var so = 0; so < sonas.length; so++) await resolveEffects(G, pi, [{ op: 'readyRunes', n: 4 }], { src: sonas[so], srcName: sonas[so].c.name });
    var eot = ap.gear.filter(function (g) { return g.c.P.endOfTurn; });
    for (var gi = 0; gi < eot.length && G.winner == null; gi++) await resolveEffects(G, pi, eot[gi].c.P.endOfTurn, { src: null, loc: 'base', srcName: eot[gi].c.name });
    // Blighted Battleaxe: unattach and deal 4 to a unit that didn't conquer this turn.
    var axed = G.units.filter(function (u) { return u.ctrl === pi && !u.dead && u.equips.some(function (g) { return g.c.P.battleaxe; }) && u.conqTurn !== G.turnNo; });
    for (var ai2 = 0; ai2 < axed.length; ai2++) { var au = axed[ai2]; au.equips.filter(function (g) { return g.c.P.battleaxe; }).forEach(function (g) { au.equips.splice(au.equips.indexOf(g), 1); ap.gear.push(g); au.damage += 4; log(G, g.c.name + ' unattaches from ' + au.c.name + ' and deals 4 to it (no conquer this turn).', pi); }); }
    if (axed.length) await checkDeaths(G);
    if (G.winner != null) return;
    var doomed = G.units.filter(function (u) { return !u.dead && u.ekkoDoom === G.turnNo; });
    for (var dmi = 0; dmi < doomed.length && G.winner == null; dmi++) { if (G.units.indexOf(doomed[dmi]) < 0) continue; log(G, '⏳ ' + doomed[dmi].c.name + ' dies at end of turn (Ekko).', doomed[dmi].ctrl); await killUnit(G, doomed[dmi]); }
    if (doomed.length) await checkDeaths(G);
    if (G.winner != null) return;
    G.units.forEach(function (u) {
      u.damage = 0; u.temp = 0; u.tempAssault = 0; u.shrouded = false; u.noMove = false; u.stun = 0;
      if (u.tempEmpowered) { u.empowered = false; u.tempEmpowered = false; }
    });
    G.players.forEach(function (pl) { pl.pool = 0; pl.poolPower = 0; pl.poolPowerUG = 0; pl.poolPowerSpell = 0; pl.poolPowerGear = 0; pl.poolDom = {}; });
    G.units.forEach(function (u) { u.lethal = false; u.damage = 0; });
    if (ap.readyRunesEOT) {
      var rr = ap.runes.filter(function (r) { return r.ex; }).slice(0, ap.readyRunesEOT);
      rr.forEach(function (r) { r.ex = false; });
      log(G, "Targon's Peak: " + ap.name + ' ready' + (pi === 0 ? '' : 'ies') + ' ' + rr.length + ' rune' + (rr.length === 1 ? '' : 's') + '.', pi);
      ap.readyRunesEOT = 0;
    }
    G.players.forEach(function (pl) { pl.trash.forEach(function (x) { x.tempFlow = null; }); });
    if (G.extraTurns && G.extraTurns.indexOf(pi) >= 0) { G.extraTurns.splice(G.extraTurns.indexOf(pi), 1); log(G, G.players[pi].name + ' take' + (pi === 0 ? '' : 's') + ' an extra turn.', pi); }
    else G.active = opp(pi);
    if (G.maxTurns && G.turnNo >= G.maxTurns) { G.winner = -1; log(G, 'Turn limit reached.'); return; }
    await startTurn(G);
  }

  /* ---------------- units ---------------- */
  function unitsOf(G, pi) { return G.units.filter(function (u) { return u.ctrl === pi; }); }
  function makeUnit(G, pi, card, iid, loc, ready, token) {
    var u = { G: G, uid: UID++, iid: iid, c: card, owner: pi, ctrl: pi, loc: loc, ex: !ready, damage: 0, buff: 0, temp: 0, tempAssault: 0, stun: 0, equips: [], token: !!token };
    G.units.push(u);
    return u;
  }
  function tokenCard(e) {
    var kw = {};
    Object.keys(e.kw || {}).forEach(function (k) { kw[k] = e.kw[k]; });
    var text = Object.keys(kw).map(function (k) { return '[' + k[0].toUpperCase() + k.slice(1) + (kw[k] === true ? '' : ' ' + kw[k]) + ']'; }).join(' ');
    return { name: e.name, type: 'Unit', supertype: 'Token', domain: ['Colorless'], energy: 0, might: e.might, power: 0, rich: text, plain: text, tags: PET_TAGS.indexOf(e.name) >= 0 ? [e.name] : [], P: { lines: text ? [{ text: text, sim: true }] : [], kw: kw, trig: {}, spell: [], legendActs: [], legendTrig: {} } };
  }
  function removeUnit(G, u) {
    var i = G.units.indexOf(u);
    if (i >= 0) G.units.splice(i, 1);
    var owner = G.players[u.owner];
    u.equips.forEach(function (g) { g.loc = 'base'; owner.gear.push(g); });
    if (u.equips.length && !G.quietRecall) log(G, u.equips.map(function (g) { return g.c.name; }).join(', ') + ' detach' + (u.equips.length > 1 ? '' : 'es') + ' and return' + (u.equips.length > 1 ? '' : 's') + ' to base.', u.owner);
    u.equips = [];
  }
  async function killUnit(G, u, reason) {
    if (G.units.indexOf(u) < 0) return;
    var owner = G.players[u.ctrl], SL = owner.legend;
    if (!u.token && u.buff && SL.c && SL.c.P.settSave && !SL.exhausted && anyPowerAvail(owner) &&
        (await confirm(G, u.ctrl, SL.c.name, u.c.name + ' would die: pay 1 power and exhaust ' + shortLegend(SL.c) + ' to spend its buff and recall it exhausted instead?', true))) {
      payAnyPower(G, u.ctrl, 1, SL.c.name); SL.exhausted = true; u.buff = 0;
      leaveBonus(G, u); u.loc = 'base'; u.ex = true; u.damage = 0; u.lethal = false;
      log(G, SL.c.name + ': ' + u.c.name + ' spends its buff and is recalled exhausted instead of dying.', u.ctrl);
      updateControl(G);
      return;
    }
    var ga = (u.equips || []).filter(function (g) { return g.c.P.hostSave; })[0];
    if (ga) {
      u.equips.splice(u.equips.indexOf(ga), 1); G.players[ga.owner != null ? ga.owner : u.owner].trash.push({ iid: ga.iid, c: ga.c });
      leaveBonus(G, u); u.loc = 'base'; u.ex = true; u.damage = 0; u.lethal = false;
      log(G, ga.c.name + ' is killed instead: ' + u.c.name + ' is healed, exhausted and recalled to base.', u.ctrl);
      updateControl(G);
      return;
    }
    if (u.retreatTurn === G.turnNo && reason !== 'temporary') {
      u.retreatTurn = null; leaveBonus(G, u); u.loc = 'base'; u.ex = true; u.damage = 0; u.lethal = false;
      log(G, 'Tactical Retreat: ' + u.c.name + ' is healed, exhausted and recalled instead of dying.', u.ctrl); updateControl(G); return;
    }
    var zh = reason !== 'temporary' && !u.token && owner.gear.filter(function (g) { return g.c.P.saveUnit; })[0];
    if (zh) {
      owner.gear.splice(owner.gear.indexOf(zh), 1); owner.trash.push(zh);
      u.loc = 'base'; u.ex = true; u.damage = 0;
      log(G, zh.c.name + ' breaks instead: ' + u.c.name + ' is recalled to base.', u.ctrl);
      updateControl(G);
      return;
    }
    var loc = u.loc, eqDK = (u.equips || []).filter(function (g) { return g.c.P.hostTrig && g.c.P.hostTrig.deathknell; });   // Sacred Shears
    var wasMighty = might(u) >= 5;
    owner.diedTurn = G.turnNo;
    removeUnit(G, u);
    if (!u.token) G.players[u.owner].trash.push({ iid: u.iid, c: u.c });
    u.dead = true;
    if (G.stats) G.stats[u.ctrl].unitsLost++;
    if (!u.token && loc !== 'base' && bfNorm(G, loc) === 'blackrosesanctum' && (G.sanctum || {})[u.ctrl] !== G.turnNo) {
      G.sanctum = G.sanctum || {}; G.sanctum[u.ctrl] = G.turnNo;
      makeUnit(G, u.ctrl, tokenCard({ name: 'Recruit', might: 1, kw: {} }), UID++, 'base', false, true);
      log(G, 'Black Rose Sanctum: ' + G.players[u.ctrl].name + ' get' + (u.ctrl === 0 ? '' : 's') + ' a 1 Might Recruit in base.', u.ctrl);
    }
    if (!u.token) event(G, { t: 'died', pi: u.ctrl, name: u.c.name, cost: (u.c.energy || 0) + (u.c.power || 0), inCombat: !!G.combatReport });
    if (u.c.P.unsungHero && wasMighty && reason !== 'temporary') { drawOne(G, u.ctrl); drawOne(G, u.ctrl); log(G, u.c.name + ' was Mighty: draw 2.', u.ctrl); }
    if (!u.token || u.c.name !== 'Recruit') G.units.filter(function (v) { return v !== u && v.ctrl === u.ctrl && !v.dead && v.c.P.viktorLeader; }).forEach(function (v) {
      makeUnit(G, u.ctrl, tokenCard({ name: 'Recruit', might: 1, kw: {} }), UID++, 'base', false, true);
      log(G, v.c.name + ': a 1 Might Recruit enters your base.', u.ctrl);
    });
    updateControl(G);
    var aloneDeath = loc === 'base' ? !unitsAt(G, 'base', u.ctrl).length : !unitsAt(G, loc, u.ctrl).length;
    // Karthus: your Deathknell effects trigger an additional time.
    var times = 1 + G.units.filter(function (v) { return v.ctrl === u.ctrl && v.c.P.doubleDeathknell; }).length;
    if (u.empowered && u.c.P.empoweredDeathknell) for (var t2 = 0; t2 < times; t2++) await resolveEffects(G, u.ctrl, u.c.P.empoweredDeathknell, { src: null, loc: loc, srcName: u.c.name });
    for (var t = 0; t < times && u.c.P.trig.deathknell; t++) {
      if (t) log(G, 'Karthus: ' + u.c.name + "'s Deathknell triggers again.", u.ctrl);
      await fireTrig(G, u.ctrl, u.c, 'deathknell', { src: null, loc: loc, srcName: u.c.name, diedAlone: aloneDeath });
    }
    for (var q = 0; q < eqDK.length; q++) for (var t3 = 0; t3 < times; t3++) {
      var dk = eqDK[q].c.P.hostTrig.deathknell;
      for (var r = 0; r < dk.length; r++) await resolveEffects(G, u.ctrl, dk[r].effs, { src: null, loc: loc, srcName: eqDK[q].c.name + ' (' + u.c.name + ')' });
    }
    if (u.flourish && u.flourish.turn === G.turnNo) addGold(G, u.flourish.pi, 1, 'Deadly Flourish');
    await onUnitDied(G, u, loc);
    // Nasus, Guardian of Knowledge: once each turn, when an enemy unit dies here, channel 1 rune exhausted.
    G.units.forEach(function (v) {
      if (v.ctrl !== u.ctrl && v.loc === loc && v.c.P.channelOnEnemyDeathHere && v.nasusTurn !== G.turnNo && G.players[v.ctrl].runeDeck.length) {
        v.nasusTurn = G.turnNo; channel(G, v.ctrl, 1, true); log(G, v.c.name + ': an enemy died here, channel 1 rune exhausted.', v.ctrl);
      }
    });
    // Pyke, Returned: once each turn, when an enemy unit dies while Pyke is at a battlefield, play a Gold token.
    G.units.forEach(function (v) {
      if (v.ctrl !== u.ctrl && v.loc !== 'base' && v.c.P.goldOnEnemyDeath && v.goldTurn !== G.turnNo) {
        v.goldTurn = G.turnNo; addGold(G, v.ctrl, 1, v.c.name);
      }
    });
  }
  // Deferred triggers that were noticed inside synchronous code (draw-based ones like Frigid Jewel).
  async function flushPending(G) {
    for (var q = 0; q < 2; q++) {
      var p = G.players[q];
      while (p.jewelPending > 0) {
        p.jewelPending--;
        var mine = unitsOf(G, q);
        if (!mine.length) continue;
        var bst = mine.slice().sort(function (a, b) { return might(b) - might(a); })[0];
        var uid = await ask(G, q, { type: 'target', title: 'Frigid Jewel', text: 'Second card drawn this turn: give a friendly unit +2 Might this turn', cands: mine.map(function (u) { return u.uid; }), optional: false, auto: bst.uid });
        var u = mine.filter(function (x) { return x.uid === uid; })[0] || bst;
        u.temp += 2; log(G, 'Frigid Jewel gives ' + u.c.name + ' +2 Might this turn.', q);
      }
    }
  }
  async function checkDeaths(G) {
    await flushPending(G);
    G.units.forEach(function (u) { if (u.damage && u.c.P.kaynShield && u.moveTurn === G.turnNo && u.moveN >= 2) { u.damage = 0; log(G, u.c.name + ' moved twice this turn: no damage taken.', u.ctrl); } });
    for (var guard = 0; guard < 50; guard++) {
      var dying = G.units.filter(function (u) { var dm = u.damage - (u.prevent && u.prevent.turn === G.turnNo ? u.prevent.n : 0), role = G.combatAt != null && u.loc === G.combatAt ? (G.combatAtt && G.combatAtt.indexOf(u) >= 0 ? 'att' : 'def') : undefined; return dm > 0 && (dm >= might(u, role) || u.lethal || decreeKills(G, u)); });
      if (!dying.length) break;
      for (var i = 0; i < dying.length; i++) { if (dying[i].dead || G.units.indexOf(dying[i]) < 0) continue; log(G, dying[i].c.name + ' dies.', dying[i].ctrl); await killUnit(G, dying[i]); }
    }
  }
  function updateControl(G) {
    G.bfs.forEach(function (b, i) {
      if (i === G.showdownAt || i === G.combatAt) return;   // control can't change mid-showdown/combat (181, 323.5)
      if (b.ctrl != null && !unitsAt(G, i, b.ctrl).length) b.ctrl = null;
    });
    checkHidden(G);
  }

  /* ---------------- triggers & effects ---------------- */
  async function fireTrig(G, pi, card, ev, ctx) {
    var list = card.P && card.P.trig[ev];
    if (!list) return;
    for (var i = 0; i < list.length && G.winner == null; i++) await resolveEffects(G, pi, list[i].effs, Object.assign({ srcName: card.name }, ctx));
  }
  async function fireUnit(G, u, ev) {
    if (u.dead) return;
    if (ev === 'move') { if (u.moveTurn !== G.turnNo) { u.moveTurn = G.turnNo; u.moveN = 0; } u.moveN++; }   // moves this turn (Windrider, Kayn)
    await fireTrig(G, u.ctrl, u.c, ev, { src: u, loc: u.loc, srcName: u.c.name });
    // Svellsongur: each attached copy has the host's text, so the host's triggered abilities fire again for each one
    var sv = (u.equips || []).filter(function (g) { return g.c.P.svell; });
    for (var si = 0; si < sv.length && !u.dead && G.winner == null; si++) await fireTrig(G, u.ctrl, u.c, ev, { src: u, loc: u.loc, srcName: 'Svellsongur (copy of ' + u.c.name + ')' });
    // abilities granted by attached Equipment ("When I conquer, ..." on the gear means the equipped unit)
    var eq = (u.equips || []).filter(function (g) { return g.c.P.hostTrig && g.c.P.hostTrig[ev]; });
    for (var i = 0; i < eq.length && !u.dead && G.winner == null; i++) {
      var list = eq[i].c.P.hostTrig[ev];
      for (var j = 0; j < list.length && G.winner == null; j++) await resolveEffects(G, u.ctrl, list[j].effs, { src: u, loc: u.loc, srcName: eq[i].c.name + ' (' + u.c.name + ')' });
    }
  }
  async function fireLegend(G, pi, ev, ctx) {
    var L = G.players[pi].legend;
    if (!L.c || G.winner != null) return;
    var list = L.c.P.legendTrig[ev] || [];
    for (var i = 0; i < list.length && G.winner == null; i++) {
      var t = list[i];
      if (t.once) {
        if (L.exhausted) continue;
        if (!(await confirm(G, pi, L.c.name, 'Exhaust ' + L.c.name + ' to: ' + describeEffects(t.effs) + '?', true))) continue;
        L.exhausted = true;
      }
      await resolveEffects(G, pi, t.effs, Object.assign({ srcName: L.c.name }, ctx || {}));
    }
    var sc = L.c.P.script;
    if (sc && sc.on && sc.on[ev]) await sc.on[ev](G, pi, ctx || {});
  }
  async function fireBf(G, pi, bi, ev) { await fireTrig(G, pi, G.bfs[bi].c, ev, { src: null, loc: bi, srcName: bfName(G, bi) }); }

  var HARMFUL = { deal: 1, kill: 1, stun: 1, tohand: 1, tobase: 1, mightMin1: 1, shrinkOne: 1 };   // -N Might "to a minimum of 1" is still harmful (Stupefy, Smoke Screen)
  function isHarmful(e) { return !!HARMFUL[e.op] || (e.op === 'might' && e.n < 0); }
  function needsChoice(e) { return e.t && (e.t.sel === 'enemy' || e.t.sel === 'friendly' || e.t.sel === 'any'); }

  // Units a single-target effect may choose. ctx: {src, loc}
  function candidates(G, pi, e, ctx) {
    var t = e.t, p = G.players[pi];
    return G.units.filter(function (u) {
      if (u.dead) return false;
      if (t.sel === 'enemy' && u.ctrl === pi) return false;
      if (t.sel === 'friendly' && u.ctrl !== pi) return false;
      if (t.other && ctx.src && u === ctx.src) return false;
      if (t.other && ctx.excludeUid && u.uid === ctx.excludeUid) return false;
      if (t.where === 'bf' && u.loc === 'base') return false;
      if (ctx.fromHidden && ctx.loc != null && u.loc !== ctx.loc) return false;
      if (t.where === 'inbase' && u.loc !== 'base') return false;
      if (t.where === 'here' && (ctx.loc == null || u.loc !== ctx.loc)) return false;
      if (t.maxMight != null && might(u) > t.maxMight) return false;
      if (t.minMight != null && might(u) < t.minMight) return false;
      if (t.where === 'itloc' && (!ctx.it || u.loc !== ctx.it.loc)) return false;
      if (t.notHere && ctx.src && u.loc === ctx.src.loc) return false;
      if (t.noTemporary && kwOf(u).temporary) return false;
      if (t.notIt && ctx.it && u === ctx.it) return false;
      if (t.attacking && !isAttacking(G, u)) return false;
      if (t.domain && cardDomains(u.c).indexOf(t.domain) < 0) return false;
      if (t.vsFury && u.loc !== vsFury(G, pi)) return false;
      if (u.ctrl !== pi && u.c.P.untargetLevel && G.players[u.ctrl].xp >= u.c.P.untargetLevel) return false;
      if (u.ctrl !== pi && G.units.some(function (v) { return v !== u && v.ctrl === u.ctrl && !v.dead && v.loc === u.loc && v.c.P.wildclaw && might(u) < might(v); })) return false;   // Alpha Wildclaw
      if (u.ctrl !== pi && u.shrouded) return false;
      if (u.ctrl !== pi && u.c.P.untargetable === 'always') return false;
      if (u.ctrl !== pi && u.c.P.untargetable === 'outOfCombat' && G.showdownAt !== u.loc) return false;
      if (u.ctrl !== pi && deflectN(u) && anyPowerAvail(p) - (ctx.reserveRunes || 0) < deflectN(u)) return false;
      return true;
    });
  }
  // Heuristic target choice used by the AI and as the suggested default.
  // Temporal Breach: an enemy at Rockfall Path is gone for good; otherwise reset a damaged friendly unit in a fight, or
  // replay one with a strong "when you play me" effect.
  function blinkValue(G, pi, u) {
    if (u.loc !== 'base' && bfNorm(G, u.loc) === 'rockfallpath') return u.ctrl !== pi ? unitValue(u) + 1 : -unitValue(u) - 1;
    if (u.ctrl !== pi) return (u.buff ? 1 : 0) + (u.equips ? u.equips.length * 1.5 : 0) + Math.max(0, u.temp) * 0.3;   // strips buffs, Equipment, pumps
    var v = u.damage > 0 && G.showdownAt != null && u.loc === G.showdownAt ? unitValue(u) * 0.6 : 0;
    if (u.ekkoDoom === G.turnNo && !u.c.P.trig.deathknell && !u.token) v += unitValue(u);   // Ekko's "kill me at end of turn" goes away: it comes back as a new object
    var ev = evalEffects(G, pi, playEffects(u.c), { src: null, loc: u.loc });
    return v + (ev.good ? Math.max(0, ev.value) * 0.8 : 0) - (u.equips ? u.equips.length * 1.5 : 0) - (u.buff ? 1 : 0);
  }
  function autoChoose(G, pi, e, cands) {
    if (!cands.length) return null;
    if (G.windHint && (e.op === 'moveUnit' || e.op === 'swapLoc') && cands.indexOf(G.windHint.u) >= 0) return G.windHint.u;
    if (e.op === 'blink') { var bb = cands.slice().sort(function (a, b) { return blinkValue(G, pi, b) - blinkValue(G, pi, a); })[0]; return blinkValue(G, pi, bb) > 0.5 ? bb : null; }
    var enemies = cands.filter(function (u) { return u.ctrl !== pi; });
    var friends = cands.filter(function (u) { return u.ctrl === pi; });
    var best = function (arr, f) { return arr.slice().sort(function (a, b) { return f(b) - f(a); })[0] || null; };
    if (e.selfOk) return friends.slice().sort(function (a, b) { return unitValue(a) - unitValue(b); })[0] || null;
    if (e.op === 'pull') return enemies.slice().sort(function (a, b) { return might(a) - might(b); })[0] || null;
    // Friendly-only bounce (Akali's legend, Flash): save the most valuable unit in the current showdown, else anywhere.
    if (isHarmful(e) && e.t && e.t.sel === 'friendly') {
      var inSd = friends.filter(function (u) { return G.showdownAt != null && u.loc === G.showdownAt; });
      return best(inSd.length ? inSd : friends, unitValue);
    }
    if (isHarmful(e)) {
      if (!enemies.length) return null;
      if (e.op === 'deal') {
        var killable = enemies.filter(function (u) { return might(u) - u.damage <= e.n; });
        return killable.length ? best(killable, unitValue) : best(enemies, function (u) { return might(u); });
      }
      if (e.op === 'tohand' || e.op === 'tobase') {
        var atHeld = enemies.filter(function (u) { return u.loc !== 'base' && G.bfs[u.loc].ctrl === u.ctrl; });
        return best(atHeld.length ? atHeld : enemies, unitValue);
      }
      if (e.op === 'stun') return best(enemies, function (u) { return might(u) + (u.loc !== 'base' ? 3 : 0); });
      return best(enemies, unitValue);
    }
    if (!friends.length) return null;
    if (e.op === 'moveUnit') { var wn = friends.filter(function (u) { return windNext(G, u) && destinations(G, u).length; }); if (wn.length) return wn[0]; }
    if (e.op === 'buff') { var nb = friends.filter(function (u) { return !u.buff; }); return best(nb.length ? nb : friends, function (u) { return might(u); }); }
    if (e.op === 'ready') { var exd = friends.filter(function (u) { return u.ex; }); return best(exd.length ? exd : friends, function (u) { return might(u); }); }
    if (e.op === 'assault') { var rd = friends.filter(function (u) { return !u.ex && u.loc === 'base'; }); return best(rd.length ? rd : friends, function (u) { return might(u); }); }
    return best(friends, function (u) { return might(u) + (u.loc !== 'base' ? 2 : 0) + (u.ex ? 0 : 1); });
  }

  function describeTarget(t) {
    if (!t) return '';
    var s = { self: 'this', it: 'it', allEnemyHere: 'all enemy units here', otherFriendlyHere: 'your other units here' }[t.sel];
    if (!s) s = (t.other ? 'another ' : (t.sel === 'enemy' ? 'an ' : 'a ')) + (t.sel === 'any' ? 'unit' : t.sel + ' unit') + (t.where === 'bf' ? ' at a battlefield' : t.where === 'here' ? ' here' : '');
    if (t.maxMight != null) s += ' (Might ≤ ' + t.maxMight + ')';
    return s;
  }
  function describeEffect(e) {
    var T = describeTarget(e.t);
    switch (e.op) {
      case 'draw': return 'Draw ' + e.n;
      case 'deal': return 'Deal ' + e.n + ' to ' + T;
      case 'kill': return 'Kill ' + T;
      case 'stun': return 'Stun ' + T;
      case 'buff': return 'Buff ' + T;
      case 'might': return 'Give ' + T + ' ' + (e.n > 0 ? '+' : '') + e.n + ' Might';
      case 'assault': return 'Give ' + T + ' [Assault ' + e.n + '] this turn';
      case 'ready': return 'Ready ' + T;
      case 'tobase': return 'Return ' + T + ' to base';
      case 'tohand': return 'Return ' + T + ' to hand';
      case 'channel': return 'Channel ' + e.n + ' rune' + (e.n > 1 ? 's' : '');
      case 'xp': return 'Gain ' + e.n + ' XP';
      case 'token': return 'Play ' + e.count + '× ' + e.might + ' Might ' + e.name;
      case 'discard': return 'Discard ' + e.n;
      case 'score': return 'Score ' + e.n;
    }
    return e.op;
  }
  function describeEffects(effs) { return effs.map(describeEffect).join(', then '); }

  // Resolve a list of effects. ctx.targets is an optional queue of pre-chosen uids (null = skip) for single-target effects.
  async function resolveEffects(G, pi, effs, ctx) {
    await resolveEffectsInner(G, pi, effs, ctx);
    await checkMighty(G);
  }
  async function resolveEffectsInner(G, pi, effs, ctx) {
    ctx = ctx || {};
    var p = G.players[pi], it = null, queue = ctx.targets ? ctx.targets.slice() : null, src = ctx.srcName || 'Effect';
    for (var i = 0; i < effs.length && G.winner == null && !ctx.countered && !ctx.stop; i++) {
      var e = effs[i], tg = [];
      ctx.it = it;
      var pre = needsChoice(e) && queue && queue.length;
      if (e.opt && !needsChoice(e) && !(await confirm(G, pi, src, (e.gate ? describeEffect(e) + ' to: ' + describeEffects(effs.slice(i + 1)) : describeEffect(e)) + '?', (e.gate ? aiGateOk(G, pi, e) : e.op !== 'discard')))) { log(G, src + ': declined.', pi); if (e.gate) break; continue; }
      if (e.t) {
        if (e.t.sel === 'self') { if (ctx.src && !ctx.src.dead) tg = [ctx.src]; }
        else if (e.t.sel === 'it') { if (it && !it.dead) tg = [it]; }
        else if (e.t.sel === 'allEnemyHere') tg = ctx.loc == null ? [] : unitsAt(G, ctx.loc, opp(pi));
        else if (e.t.sel === 'otherFriendlyHere') tg = ctx.loc == null ? [] : unitsAt(G, ctx.loc, pi).filter(function (u) { return u !== ctx.src; });
        else {
          var cands = candidates(G, pi, e, ctx), pick = null;
          if (pre) {
            var want = queue.shift();
            pick = cands.filter(function (u) { return u.uid === want; })[0] || null;
          } else if (cands.length) {
            var sug = autoChoose(G, pi, e, cands);
            var uid = await ask(G, pi, { type: 'target', title: src, text: describeEffect(e), cands: cands.map(function (u) { return u.uid; }), optional: !!e.opt || !sug, auto: sug ? sug.uid : null });
            pick = cands.filter(function (u) { return u.uid === uid && !u.dead; })[0] || null;
          }
          if (pick && pick.ctrl !== pi && (ctx.spell || (ctx.src && ctx.src.c && ctx.src.c.type === 'Unit'))) markEnemyChoice(G, pi);
          if (pick && pick.ctrl !== pi && deflectN(pick)) {
            var dfn = deflectN(pick);
            if (anyPowerAvail(p) < dfn) pick = null;
            else { payAnyPower(G, pi, dfn, 'Deflect'); log(G, p.name + ' pay' + (pi === 0 ? '' : 's') + ' ' + dfn + ' power to target ' + pick.c.name + ' (Deflect ' + dfn + ').', pi); }
          }
          if (pick) {
            tg = [pick];
            var sc = p.legend.c && p.legend.c.P.script;
            if (pick.ctrl === pi && sc && sc.onChoose) await sc.onChoose(G, pi, pick);
            if (pick.ctrl === pi && pick.c.P.onChosenOrReady) { pick.temp += 1; log(G, pick.c.name + ' is chosen: +1 Might this turn.', pi); }
            if (pick.ctrl !== pi && !ctx.noReact && await reactTo(G, opp(pi), ctx, pick)) { ctx.countered = true; break; }
          }
        }
        if (tg.length) it = tg[tg.length - 1];
        if (!tg.length) { log(G, src + ': ' + describeEffect(e) + ' — no target.', pi); event(G, { t: 'fizzle', pi: pi, src: src, what: describeEffect(e), spell: !!ctx.spell }); continue; }
      }
      await applyEffect(G, pi, e, tg, ctx);
      if (tg.length) it = tg[tg.length - 1];
      await checkDeaths(G);
    }
  }
  async function applyEffect(G, pi, e, tg, ctx) {
    var p = G.players[pi], src = ctx.srcName || 'Effect', names = tg.map(function (u) { return u.c.name; }).join(', ');
    switch (e.op) {
      case 'draw': log(G, src + ': draw ' + e.n + '.', pi); for (var i = 0; i < e.n; i++) drawOne(G, pi); break;
      case 'deal': tg = tg.filter(function (u) { var h = u.c.P.hierophant && u.ctrl !== pi && G.players[u.ctrl].runes.length >= 7; if (h) log(G, u.c.name + ' prevents the damage (7+ runes).', u.ctrl); return !h; }); tg.forEach(function (u) { if (e.flourish) u.flourish = { pi: pi, turn: G.turnNo }; var b = voidBonus(G, u); u.damage += e.n + b; if (u.ctrl !== pi && hasLethal(G, pi)) u.lethal = true; log(G, src + ' deals ' + (e.n + b) + ' to ' + u.c.name + (b ? ' (Void Gate +1)' : '') + '.', pi); }); break;
      case 'kill':
        log(G, src + ' kills ' + names + '.', pi);
        ctx.killedMight = tg.length ? might(tg[0]) : 0; ctx.killedCtrl = tg.length ? tg[0].ctrl : null;
        for (var k0 = 0; k0 < tg.length; k0++) await killUnit(G, tg[k0]);
        break;
      case 'stun': tg.forEach(function (u) { u.stun = 1; }); log(G, src + ' stuns ' + names + '.', pi); await onStunned(G, pi, tg); break;
      case 'buff': tg.forEach(function (u) { if (!u.buff) u.buff = 1; }); log(G, src + ' buffs ' + names + '.', pi); for (var bq = 0; bq < tg.length; bq++) await buffed(G, tg[bq]); break;
      case 'might': tg.forEach(function (u) { u.temp += e.n; }); log(G, src + ' gives ' + names + ' ' + (e.n > 0 ? '+' : '') + e.n + ' Might this turn.', pi); break;
      case 'assault': tg.forEach(function (u) { u.tempAssault = (u.tempAssault || 0) + e.n; }); log(G, src + ' gives ' + names + ' Assault ' + e.n + ' this turn.', pi); break;
      case 'ready':
        var wasEx = tg.filter(function (u) { return u.ex; });
        tg.forEach(function (u) { u.ex = false; if (u.c.P.onChosenOrReady) { u.temp += 1; log(G, u.c.name + ' gets +1 Might this turn.', u.ctrl); } }); log(G, src + ' readies ' + names + '.', pi);
        for (var wr = 0; wr < wasEx.length; wr++) await becameReady(G, wasEx[wr]);
        break;
      case 'tobase': tg.forEach(function (u) { u.loc = 'base'; }); updateControl(G); log(G, src + ' sends ' + names + ' to base.', pi); break;
      case 'tohand':
        var bayHits = tg.filter(function (u) { return u.loc !== 'base' && bfNorm(G, u.loc) === 'rippersbay'; });
        tg.forEach(function (u) { removeUnit(G, u); if (!u.token) G.players[u.owner].hand.push({ iid: u.iid, c: u.c }); u.dead = true; });
        updateControl(G); log(G, src + ' returns ' + names + ' to hand.', pi);
        // Ripper's Bay: when a unit here is returned to a player's hand, that player may pay 1 energy to channel 1 rune exhausted.
        for (var bh = 0; bh < bayHits.length; bh++) {
          var bq = bayHits[bh].owner, bp = G.players[bq];
          if (energyAvail(bp) >= 1 && bp.runeDeck.length && (await confirm(G, bq, "Ripper's Bay", 'Pay 1 energy to channel 1 rune exhausted?', true))) {
            pay(G, bq, 1, 0, []); var bg = channel(G, bq, 1, true); log(G, "Ripper's Bay: " + bp.name + ' channel' + (bq === 0 ? '' : 's') + ' ' + bg + ' rune exhausted.', bq);
          }
        }
        break;
      case 'channel': var got = channel(G, pi, e.n, !e.ready); log(G, src + ': channel ' + got + ' rune' + (got === 1 ? '' : 's') + ' exhausted.', pi); break;
      case 'xp': gainXp(G, pi, e.n, src); break;
      case 'token':
        var loc = e.here && ctx.loc != null ? ctx.loc : 'base';
        if (!e.here && loc === 'base') { var pzT = await plazaTokenSpot(G, pi, ctx); if (pzT != null) loc = pzT; }
        if (noUnitsPlayedAt(G, loc)) { log(G, src + ": units can't be played to Rockfall Path.", pi); break; }
        var madeT = [];
        for (var k = 0; k < e.count; k++) madeT.push(makeUnit(G, pi, tokenCard(e), UID++, loc, e.ready, true));
        log(G, src + ': ' + e.count + '× ' + e.might + ' Might ' + e.name + ' token' + (e.count > 1 ? 's' : '') + ' at ' + locName(G, loc) + '.', pi);
        // Tokens are played too: "when you play a unit" effects apply (Azir's Sand Soldiers get Weaponmaster, Vex stuns them...).
        for (var mt = 0; mt < madeT.length; mt++) await unitEntered(G, pi, madeT[mt], 'token');
        break;
      case 'discard':
        for (var d = 0; d < e.n && p.hand.length; d++) {
          var worst = reanimDiscard(G, pi, p.hand.slice().sort(function (a, b) { return (a.c.energy || 0) - (b.c.energy || 0); })[0]);
          G.cardsHint = p.hand; var di = await choose(G, pi, src, 'Choose a card to discard', p.hand.map(function (x) { return x.c.name; }), false, p.hand.indexOf(worst));
          if (di != null && p.hand[di]) worst = p.hand[di];
          p.hand.splice(p.hand.indexOf(worst), 1); p.trash.push(worst);
          log(G, p.name + ' discard' + (pi === 0 ? '' : 's') + ' ' + worst.c.name + '.', pi);
        }
        if (d > 0) await discarded(G, pi);
        break;
      case 'score': addPoints(G, pi, e.n, src); break;
      default: if (OPS[e.op]) await OPS[e.op](G, pi, e, tg, ctx);
    }
  }

  // AI discard choice for reanimator decks: if you still have a card that plays a unit from the trash at full size
  // (The Harrowing, Soulgorger, Last Rites), discard the biggest unit in hand that you can't hard-cast soon
  // (e.g. Baron Nashor) instead of the cheapest card.
  var REANIM_FULL = { theharrowing: 1, soulgorger: 1, lastrites: 1 };
  function reanimDiscard(G, pi, base) {
    var p = G.players[pi];
    if (!p.hand.concat(p.deck).some(function (x) { return REANIM_FULL[norm(x.c.name)]; })) return base;
    var big = p.hand.filter(function (x) { return x.c.type === 'Unit' && (x.c.energy || 0) >= 7 && (x.c.energy || 0) > p.runes.length + 1; });
    if (!big.length) return base;
    return big.sort(function (a, b) { return ((b.c.energy || 0) + (b.c.might || 0)) - ((a.c.energy || 0) + (a.c.might || 0)); })[0];
  }

  /* ---------------- playing cards ---------------- */
  function findInHand(p, iid) {
    for (var i = 0; i < p.hand.length; i++) if (p.hand[i].iid === iid) return { card: p.hand[i], from: 'hand', idx: i };
    if (p.champion && p.champion.iid === iid) return { card: p.champion, from: 'champion' };
    for (var j = 0; j < p.hidden.length; j++) if (p.hidden[j].card.iid === iid) return { card: p.hidden[j].card, from: 'hidden', loc: p.hidden[j].loc, h: p.hidden[j] };
    for (var t = 0; t < p.trash.length; t++) if (p.trash[t].iid === iid && p.trash[t].c.P.trashCost) return { card: p.trash[t], from: 'trash' };   // [Legion]: play from the trash
    return null;
  }
  function playEffects(c) {
    if (c.type === 'Spell') return c.P.spell;
    return (c.P.trig.play || []).reduce(function (a, t) { return a.concat(t.effs); }, []);
  }
  // opts.reaction: playing during the opponent's turn or a showdown (needs [Reaction], [Action] in a showdown, or a hidden card).
  function canPlay(G, pi, iid, accel, opts) {
    var r = canPlayCheck(G, pi, iid, accel, opts); G.players[pi].payingUnitOrGear = false; G.players[pi].payingSpell = false; G.players[pi].payingGear = false; return r;
  }
  // Quick-Draw, including Equipment in hand while Jax, Unmatched is on your board.
  function qdOf(G, pi, c) { return !!(c.P.kw.quickdraw || (c.type === 'Gear' && c.P.equip && G.units.some(function (u) { return u.ctrl === pi && !u.dead && u.c.P.jaxQD; }))); }
  function canPlayCheck(G, pi, iid, accel, opts) {
    opts = opts || {};
    if (G.winner != null) return { ok: false, why: 'The game is over.' };
    var p = G.players[pi], f = findInHand(p, iid);
    if (!f) return { ok: false, why: 'Card not found.' };
    var c = f.card.c;
    if (f.from === 'trash' && c.P.trashCost && c.P.trashCost.legion && !(G.playedBy[pi] > 0)) return { ok: false, why: "[Legion]: play another card this turn first." };
    if (f.from === 'hidden' && f.h.turn === G.turnNo) return { ok: false, why: 'You hid this card this turn; you can play it from a later turn on.' };
    if (G.active !== pi || opts.reaction) {
      var timing = f.from === 'hidden' || c.P.kw.reaction || qdOf(G, pi, c) || (opts.reaction && (c.P.kw.action || c.P.kw.ambush));
      if (!opts.reaction || !timing) return { ok: false, why: "It's not your turn." };
    }
    if (c.type === 'Battlefield' || c.type === 'Legend') return { ok: false, why: "This card can't be played." };
    if (accel && !(c.P.kw.accelerate && c.type === 'Unit')) return { ok: false, why: "This card doesn't have Accelerate." };
    if (c.type === 'Spell' && G.units.some(function (v) { return v.ctrl !== pi && !v.dead && v.loc !== 'base' && v.namedSpell === c.name; })) return { ok: false, why: 'Fallen Feline: opponents can\'t play ' + c.name + '.' };
    if (c.P.counter && !c.P.counter.also) return { ok: false, why: 'Counters are reactions: when the opponent casts a spell you can counter, you\'ll be asked whether to use this.' };
    if (c.P.requires) { var rw = c.P.requires(G, pi); if (rw) return { ok: false, why: rw }; }
    if (G.silence && G.silence.pi === pi && G.silence.turn === G.turnNo) return { ok: false, why: "Brynhir Thundersong: you can't play cards this turn." };
    var tloc = opts.loc != null ? opts.loc : opts.roost != null ? opts.roost : f.from === 'hidden' ? f.loc : opts.showdown;
    if (c.type === 'Unit' && tloc != null && tloc !== 'base' && bfNorm(G, tloc) === 'rockfallpath') return { ok: false, why: "Units can't be played to Rockfall Path." };
    if (c.type === 'Unit' && opts.loc != null && opts.loc !== 'base' && !opts.reaction && opts.roost == null && f.from !== 'hidden' && G.bfs[opts.loc].ctrl !== pi &&
        !(c.P.playOpen && !unitsAt(G, opts.loc).length))
      return { ok: false, why: 'Units are played to your base or to a battlefield you control.' };
    if (c.P.kw.deploy && !deploySpots(G, pi).length) return { ok: false, why: 'Deploy: play this only to a battlefield (you need one to play it to).' };
    if (opts.seraphine && !seraphineReady(G, pi)) return { ok: false, why: 'Seraphine needs to be ready and you need three ready friendly units.' };
    p.payingUnitOrGear = c.type === 'Unit' || c.type === 'Gear'; p.payingSpell = c.type === 'Spell'; p.payingGear = c.type === 'Gear';
    var cost = cardCost(c, accel, G, pi, f.from);
    if (opts.seraphine) cost.energy = Math.max(0, cost.energy - 2);
    var ready = energyAvail(p);
    if (ready < cost.energy) return { ok: false, why: 'Needs ' + cost.energy + ' energy; you have ' + ready + ' ready rune' + (ready === 1 ? '' : 's') + '.' };
    if (!canPay(p, cost.energy, cost.power, cost.domains)) return { ok: false, why: 'Needs ' + cost.power + ' ' + cost.domains.join('/') + ' power.' };
    var xa = extraAnyPower(G, pi, c, opts);
    if (xa && anyPowerAvail(p) - cost.power < xa) return { ok: false, why: 'Needs ' + xa + ' more power of any domain' + (opts.roost != null ? ' for Dragon Roost' : ' (Mystic Vortex)') + '.' };
    return { ok: true };
  }
  // Extra "rainbow" power some plays need: Mystic Vortex reactions in a showdown there, or a Dragon played to Dragon Roost.
  function extraAnyPower(G, pi, c, opts) {
    var n = 0;
    if (opts.showdown != null && norm(G.bfs[opts.showdown].c.name) === 'mysticvortex' && (c.P.kw.reaction || c.P.kw.hidden)) n += 1;
    if (opts.roost != null) n += 2;
    return n;
  }
  function roostSpots(G, pi, c) {
    if (c.type !== 'Unit' || (c.tags || []).indexOf('Dragon') < 0) return [];
    return G.bfs.map(function (b, i) { return i; }).filter(function (i) { return norm(G.bfs[i].c.name) === 'dragonroost'; });
  }
  function hasLethal(G, pi) { return G.units.some(function (u) { return u.ctrl === pi && u.c.P.lethalDamage; }); }
  // "Ready something besides me that's exhausted": a unit, gear, your legend or a rune.
  async function readySomething(G, pi, src) {
    var p = G.players[pi], opts2 = [];
    G.units.forEach(function (u) { if (u.ctrl === pi && u.ex && u !== src) opts2.push({ label: u.c.name + ' (unit)', fn: function () { u.ex = false; } }); });
    p.gear.forEach(function (g) { if (g.ex && !g.token) opts2.push({ label: g.c.name + ' (gear)', fn: function () { g.ex = false; } }); });
    if (p.legend.exhausted) opts2.push({ label: p.legend.c.name + ' (legend)', fn: function () { p.legend.exhausted = false; p.legend.used = {}; } });
    var exr = p.runes.filter(function (r) { return r.ex; })[0];
    if (exr) opts2.push({ label: 'A ' + exr.d + ' rune', fn: function () { exr.ex = false; } });
    if (!opts2.length) return;
    var k = await choose(G, pi, src.c.name, 'Ready something besides me that\'s exhausted?', opts2.map(function (o) { return o.label; }), true, exr ? opts2.length - 1 : 0);
    if (k == null) return;
    opts2[k].fn(); log(G, src.c.name + ' readies ' + opts2[k].label + '.', pi);
  }
  var FORGE_ACT = { label: 'Forge of the Fluft: exhaust, attach an Equipment you control to a unit you control', energy: 0, exhaust: true, timing: null, effs: [{ op: 'forgeAttach' }],
    req: function (G, pi) { return G.players[pi].gear.some(function (g) { return g.c.P.equip; }) && unitsOf(G, pi).length ? null : 'Needs an unattached Equipment and a unit.'; } };
  function legendActs(G, pi) {
    var L = G.players[pi].legend, a = (L.c && L.c.P.legendActs) || [];
    if (G.bfs.some(function (b, i) { return b.ctrl === pi && bfNorm(G, i) === 'forgeofthefluft'; })) a = a.concat([FORGE_ACT]);
    if (G.units.some(function (u) { return u.ctrl === pi && !u.dead && u.c.P.trig.play && norm(u.c.name) === 'hearteningsoul'; })) a = a.concat([SOUL_ACT]);
    return a;
  }
  // Yasuo's legend: best unit at base to move onto a battlefield it takes or wins (only on your own turn, outside a showdown).
  function windNext(G, u) { return norm(u.c.name) === 'yasuowindrider' && u.moveTurn === G.turnNo && u.moveN === 2; }
  // After attacking: bring Windrider home if the opponent's units can beat him where he stands next turn.
  function windSave(G, pi) {
    if (G.active !== pi || G.showdownAt != null || G.aiPreAttack) return null;
    var W = G.units.filter(function (u) { return u.ctrl === pi && !u.dead && !u.noMove && u.loc !== 'base' && norm(u.c.name) === 'yasuowindrider'; })[0];
    if (!W) return null;
    var threat = G.units.filter(function (u) { return u.ctrl === opp(pi) && !u.dead; }).reduce(function (s2, u) { return s2 + might(u, 'att'); }, 0);
    var def = unitsAt(G, W.loc, pi).reduce(function (s2, u) { return s2 + might(u, 'def'); }, 0);
    return threat >= def ? { u: W, loc: 'base', v: 3 } : null;
  }
  function yasuoPlan(G, pi) {
    if (G.windHint && G.windHint.u.ctrl === pi && G.units.indexOf(G.windHint.u) >= 0) return { u: G.windHint.u, loc: G.windHint.dest, v: 9 };
    var sv = aiOf(G, pi).windSave && windSave(G, pi); if (sv) return sv;
    if (G.active !== pi || G.showdownAt != null) return null;
    var home = G.units.filter(function (u) { return u.ctrl === pi && !u.dead && u.loc === 'base' && !u.noMove; }).sort(function (a, b) { return might(b) - might(a); });
    var best = null;
    home.forEach(function (u) {
      G.bfs.forEach(function (b, i) {
        if (noUnitsPlayedAt(G, i) && false) return;
        var en = unitsAt(G, i, opp(pi)), em = en.reduce(function (s, v) { return s + might(v, 'def'); }, 0), mm = unitsAt(G, i, pi).reduce(function (s, v) { return s + might(v); }, 0) + might(u);
        var v = en.length ? (mm > em ? 3 + (b.ctrl === opp(pi) ? 1 : 0) : -9) : (b.ctrl === pi ? 0 : 2 + (b.ctrl === opp(pi) ? 1 : 0));
        if (u.ex) v += 0.5;   // moving an exhausted unit is extra tempo
        if (windNext(G, u)) v += 4;   // Windrider's third move scores a point
        if (!best || v > best.v) best = { u: u, loc: i, v: v };
      });
    });
    // Yasuo, Windrider on a battlefield after two moves: sending him home is a point
    G.units.forEach(function (u) {
      if (u.ctrl === pi && !u.dead && u.loc !== 'base' && !u.noMove && windNext(G, u) && (!best || 4 > best.v)) best = { u: u, loc: 'base', v: 4 };
    });
    return best && best.v > 0 ? best : null;
  }
  function actEnergy(G, pi, act) { return act.energyFn ? act.energyFn(G, pi) : (act.energy || 0); }
  function actEffects(G, pi, act) { return act.getEffs ? act.getEffs(G, pi, G.players[pi].legend) : act.effs; }
  // Single-target choices a play will ask for, in order. Returns [{e, cands}]
  function targetSlots(G, pi, c, opts) {
    opts = opts || {};
    var effs = opts.act != null ? actEffects(G, pi, legendActs(G, pi)[opts.act]) : playEffects(c);
    var ctx = { src: null, loc: opts.loc != null ? opts.loc : (c && c.type === 'Unit' ? 'base' : null), reserveRunes: (c && c.power) || 0 };
    return effs.filter(needsChoice).map(function (e) { return { e: e, cands: candidates(G, pi, e, ctx) }; });
  }
  function ambushSpots(G, pi, c) {
    if (c.type !== 'Unit' || !c.P.kw.ambush) return [];
    return G.bfs.map(function (b, i) { return i; }).filter(function (i) {
      if (bfNorm(G, i) === 'rockfallpath') return false;
      if (c.P.ambushAnywhere && unitsAt(G, i, opp(pi)).length) return true; // Rengar: may be played where there are enemy units
      return unitsAt(G, i, pi).length > 0 && !unitsAt(G, i, opp(pi)).length;
    });
  }
  // opts: {accel, targets:[uid|null], loc:'base'|bfIndex}
  async function playCard(G, pi, iid, opts) {
    opts = opts || {};
    var chk = canPlay(G, pi, iid, opts.accel, opts);
    if (!chk.ok) return chk;
    if (G.probe) probeHit(G, actDesc(G, 'play', pi, [iid, opts]));
    var p = G.players[pi], f = findInHand(p, iid), card = f.card, c = card.c;
    var cost = cardCost(c, opts.accel, G, pi, f.from);
    if (opts.seraphine) {
      cost.energy = Math.max(0, cost.energy - 2);
      p.legend.exhausted = true;
      var three = await pickUnits(G, pi, 'Seraphine', 'Exhaust a ready friendly unit', unitsOf(G, pi).filter(function (u) { return !u.ex; }), 3, function (left) { return left.slice().sort(function (a, b) { return unitValue(a) - unitValue(b); })[0]; });
      log(G, 'Seraphine: exhaust the legend and ' + three.map(function (u) { return u.c.name; }).join(', ') + ' to make ' + c.name + ' cost 2 less.', pi);
      await exhaustUnits(G, pi, three);
    }
    p.payingUnitOrGear = c.type === 'Unit' || c.type === 'Gear'; p.payingSpell = c.type === 'Spell'; p.payingGear = c.type === 'Gear';
    pay(G, pi, cost.energy, cost.power, cost.domains);
    if (c.type === 'Spell') { p.lastSpellEnergy = cost.energy; if (cost.energy >= 4) p.bigSpellTurn = G.turnNo; if (p.spellTurnNo !== G.turnNo) { p.spellTurnNo = G.turnNo; p.spellN = 0; } p.spellN++; }
    if (c.P.fodder) card.fodderPaid = c.P.costMod(G, pi) < 0;
    if (c.P.xpCost) card.xpPaid = p.xp >= 3;
    if ((c.energy || 0) >= 7) unitsOf(G, pi).forEach(function (v) { if (v.c.P.readyOnBig && v.ex && !v.dead) { v.ex = false; log(G, v.c.name + ' readies (a 7+ cost card was played).', pi); } });
    p.payingUnitOrGear = false; p.payingGear = false;
    var NL = p.legend;
    if (NL.c && NL.c.P.nasusReady && !NL.exhausted && (c.type === 'Unit' || c.type === 'Gear') && (c.energy || 0) >= 7 && p.runes.some(function (r) { return r.ex; }) &&
        (await confirm(G, pi, NL.c.name, c.name + ' costs 7+ energy: exhaust ' + shortLegend(NL.c) + ' to ready up to 2 runes?', true))) {
      NL.exhausted = true; var nr = p.runes.filter(function (r) { return r.ex; }).slice(0, 2); nr.forEach(function (r) { r.ex = false; });
      log(G, NL.c.name + ': ready ' + nr.length + ' rune' + (nr.length === 1 ? '' : 's') + '.', pi);
    }
    var extraAny = extraAnyPower(G, pi, c, opts);
    payAnyPower(G, pi, extraAny, 'extra cost'); p.payingSpell = false;
    if (p.discountNext && p.discountNext.turn === G.turnNo) { p.discountNext = null; log(G, 'Astral Heron discount used on ' + c.name + '.', pi); }
    var ekDoom = false;
    if (c.type === 'Unit' && p.ekkoNext && p.ekkoNext.turn === G.turnNo) { p.ekkoNext = null; ekDoom = true; log(G, '⏳ Ekko discount used on ' + c.name + ': it dies at end of turn.', pi); }
    await bigCardHooks(G, pi, c);
    if (f.from === 'hand') p.hand.splice(p.hand.indexOf(card), 1);
    else if (f.from === 'trash') { p.trash.splice(p.trash.indexOf(card), 1); log(G, c.name + ' is played from the trash (Legion).', pi); }
    else if (f.from === 'hidden') {
      p.hidden.splice(p.hidden.indexOf(f.h), 1); log(G, p.name + ' reveal' + (pi === 0 ? '' : 's') + ' a hidden card at ' + bfName(G, f.loc) + ': ' + c.name + '.', pi);
      unitsOf(G, pi).filter(function (u) { return u.c.P.hiddenPlayMight; }).forEach(function (u) { u.temp += 2; log(G, u.c.name + ' gets +2 Might this turn.', pi); });
      p.katTurn = G.turnNo; p.katN = (p.katN || 0) + 1; G.pendingKat = (G.pendingKat || 0) + unitsOf(G, pi).filter(function (u) { return u.c.P.katarina; }).length;
      if (p.legend.c && p.legend.c.P.faceDownDraw && p.legend.fdTurn !== G.turnNo) {
        p.legend.fdTurn = G.turnNo; drawOne(G, pi); log(G, p.legend.c.name + ': draw 1 for playing from face down.', pi);
        if (G.active !== pi) await applyEffect(G, pi, { op: 'discard', n: 1 }, [], { srcName: p.legend.c.name });
      }
    }
    else p.champion = null;
    G.playedThisTurn++; G.playedBy[pi]++;
    if (G.stats) G.stats[pi].played++;
    event(G, { t: 'play', pi: pi, name: c.name, type: c.type, energy: cost.energy, from: f.from, showdown: G.showdownAt != null || opts.showdown != null, own: G.active === pi });
    if (G.playedBy[pi] === 1 && G.active === pi && G.units.some(function (u) { return u.ctrl === pi && u.loc !== 'base' && u.c.P.heronDiscount; })) {
      p.discountNext = { turn: G.turnNo, energy: 2, power: 2 };
      log(G, 'Astral Heron: your next card this turn costs 2 energy and 2 power less.', pi);
    }
    var firstGear = false;
    if (c.type === 'Gear' && c.supertype !== 'Token') { firstGear = p.gearTurn !== G.turnNo; p.gearTurn = G.turnNo; }
    if (c.type === 'Gear' && c.P.equip) p.equipTurn = G.turnNo;
    var sc = p.legend.c && p.legend.c.P.script;
    var hereLoc = f.from === 'hidden' ? f.loc : opts.showdown != null ? opts.showdown : null;
    await secondCardTriggers(G, pi);
    if (c.type === 'Unit') {
      var loc = opts.roost != null ? opts.roost : opts.loc != null ? opts.loc : hereLoc != null ? hereLoc : 'base';
      // Baron Nashor: as you play him, add the Baron Pit battlefield if it isn't there; if you do, he enters there (and contests it).
      var pitNew = false;
      if (c.P.baronPit && !G.bfs.some(function (b) { return norm(b.c.name) === 'baronpit'; })) {
        G.bfs.push({ c: BARON_PIT, ctrl: null }); loc = G.bfs.length - 1; pitNew = true;
        log(G, 'Baron Nashor adds the Baron Pit battlefield.', pi);
      }
      if (opts.roost != null) log(G, 'Dragon Roost: ' + c.name + ' is played to ' + bfName(G, loc) + '.', pi);
      var readyNow = !!opts.accel || !!c.P.kw.entersready || (c.P.entersReadyIf && c.P.entersReadyIf(G, pi)) || (c.P.animus && p.diedTurn === G.turnNo) ||
        (loc !== 'base' && G.bfs[loc].ctrl === pi && p.legend.c && p.legend.c.P.readyAtControlled);
      var u = makeUnit(G, pi, c, card.iid, loc, readyNow, false);
      if (ekDoom) u.ekkoDoom = G.turnNo;
      if (loc !== 'base') { p.toBfTurn = G.turnNo; await rakelstake(G, pi, loc); }
      log(G, p.name + ' play' + (pi === 0 ? '' : 's') + ' ' + c.name + (loc !== 'base' ? ' to ' + bfName(G, loc) : '') + (u.ex ? '' : ' (ready)') + '.', pi);
      await unitEntered(G, pi, u, f.from);
      if (sc && sc.onPlayCard) sc.onPlayCard(G, pi, f.from);
      await fireLegend(G, pi, 'playUnit', { loc: loc });
      await resolveEffects(G, pi, playEffects(c), { src: u, loc: loc, targets: opts.targets, srcName: c.name, card: card });
      if (f.from === 'hidden') await fireTrig(G, pi, c, 'playHidden', { src: u, loc: loc, srcName: c.name });
      if (loc !== 'base' && c.P.maraiDeal) await resolveEffects(G, pi, [{ op: 'deal', n: 2, t: T('enemy', 'here') }], { src: u, loc: loc, srcName: c.name });
      if (loc !== 'base' && c.P.playToBf && !u.dead) await resolveEffects(G, pi, c.P.playToBf, { src: u, loc: loc, srcName: c.name });
      // Played onto a battlefield with enemies outside a showdown (Rengar, Trophy Hunter): it attacks.
      if (loc !== 'base' && opts.showdown == null && !u.dead && G.winner == null && unitsAt(G, loc, opp(pi)).length) await combat(G, pi, loc, [u], unitsAt(G, loc, opp(pi)));
      else if (pitNew && !u.dead && G.winner == null) await contest(G, pi, loc);
      // Played onto an open battlefield: it's Contested, a non-combat showdown follows, then control is established (a conquer) (323.10.a, 344.2).
      // Inside a showdown the surrounding contest resolves control once the showdown ends.
      else if (loc !== 'base' && opts.showdown == null && !u.dead && G.winner == null && G.bfs[loc].ctrl !== pi && !unitsAt(G, loc, opp(pi)).length) await contest(G, pi, loc);
    } else if (c.type === 'Spell') {
      log(G, p.name + ' cast' + (pi === 0 ? '' : 's') + ' ' + c.name + '.', pi);
      if (sc && sc.onPlayCard) sc.onPlayCard(G, pi, f.from);
      var sctx = { src: null, loc: hereLoc, targets: opts.targets, srcName: c.name, spell: card, caster: pi, fromHand: f.from === 'hand', fromHidden: f.from === 'hidden' };
      if (await reactTo(G, opp(pi), sctx, null)) sctx.countered = true;
      else {
        await resolveEffects(G, pi, c.P.spell, sctx);
        if (!sctx.countered) await offerRepeat(G, pi, c);
      }
      if (sctx.countered === 'hand') p.hand.push(card); else if (c.P.banishSelf && !sctx.countered) { log(G, c.name + ' is banished.', pi); zedBanish(G, pi); } else p.trash.push(card);
      if (!sctx.countered) { await fireLegend(G, pi, 'playSpell', { spellCard: c }); await spellPlayedHooks(G, pi); }
    } else if (c.type === 'Gear') {
      log(G, p.name + ' play' + (pi === 0 ? '' : 's') + ' ' + c.name + '.', pi);
      if (sc && sc.onPlayCard) sc.onPlayCard(G, pi, f.from);
      var gobj = { iid: card.iid, c: c, ex: !!c.P.entersExhausted, loc: 'base' };
      if (c.P.kw.deploy) {
        var ds = deploySpots(G, pi);
        // AI: a battlefield we hold (the gear survives, and The Good Stuff comes back on the hold), else one nobody holds
        var dsRank = function (i) { return (G.bfs[i].ctrl === pi ? 0 : G.bfs[i].ctrl == null ? 1 : 2) + (unitsAt(G, i, opp(pi)).length ? 0.5 : 0); };
        if (c.P.lockUp) dsRank = function (i) { var e = unitsAt(G, i, opp(pi)).map(unitValue); return -(e.length ? Math.max.apply(null, e) : -1); };
        var dBest = ds.slice().sort(function (a2, b2) { return dsRank(a2) - dsRank(b2); })[0];
        var dk = await choose(G, pi, c.name, 'Deploy to which battlefield?', ds.map(function (i) { return bfName(G, i); }), false, Math.max(0, ds.indexOf(dBest)));
        gobj.loc = ds[dk || 0]; log(G, c.name + ' is deployed to ' + bfName(G, gobj.loc) + '.', pi);
        p.toBfTurn = G.turnNo; await rakelstake(G, pi, gobj.loc);
        G.deployedAt = gobj.loc;
        if (c.P.lockUp) {   // Dockside Lock-Up: banish a unit here; when you hold here, kill this to play the banished card for free
          var lk = G.units.filter(function (v) { return !v.dead && v.loc === gobj.loc && (v.ctrl === pi || (!v.shrouded && v.c.P.untargetable !== 'always')); });
          var lke = lk.filter(function (v) { return v.ctrl !== pi; }).sort(function (a, b) { return unitValue(b) - unitValue(a); });
          if (lk.length) {
            var lid = await ask(G, pi, { type: 'target', title: c.name, text: 'Banish a unit here', cands: lk.map(function (v) { return v.uid; }), optional: false, auto: (lke[0] || lk[0]).uid });
            var lu = lk.filter(function (v) { return v.uid === lid; })[0] || lke[0] || lk[0];
            removeUnit(G, lu); lu.dead = true; if (!lu.token) gobj.locked = { iid: lu.iid, c: lu.c, owner: lu.owner };
            log(G, c.name + ' banishes ' + lu.c.name + '.', pi); updateControl(G);
          }
        }
      }
      p.gear.push(gobj);
      if (c.P.kw.deploy && G.deployedAt != null) { var dl = G.deployedAt; G.deployedAt = null; await fireLegend(G, pi, 'deployGear', { loc: dl }); }
      if (qdOf(G, pi, c) && unitsOf(G, pi).length) {
        var qh = unitsOf(G, pi).sort(function (a, b) { var sa = G.showdownAt != null && a.loc === G.showdownAt ? 1 : 0, sb = G.showdownAt != null && b.loc === G.showdownAt ? 1 : 0; return sb - sa || might(b) - might(a); });
        var qid = await ask(G, pi, { type: 'target', title: c.name, text: 'Quick-Draw: attach to which unit? (+' + c.P.equipBonus + ' Might)', cands: qh.map(function (u) { return u.uid; }), optional: false, auto: qh[0].uid });
        var qu = qh.filter(function (u) { return u.uid === qid; })[0] || qh[0];
        p.gear.splice(p.gear.indexOf(gobj), 1); qu.equips.push(gobj); gobj.attachTurn = G.turnNo; log(G, c.name + ' attaches to ' + qu.c.name + ' (Quick-Draw).', pi);
      }
      if (firstGear) { var invs = unitsOf(G, pi).filter(function (u) { return u.c.P.readyOnGear; }); for (var ivi = 0; ivi < invs.length; ivi++) await readySomething(G, pi, invs[ivi]); }
      unitsOf(G, pi).filter(function (u) { return u.c.P.readyOnGearPlay && u.ex; }).forEach(function (u) { u.ex = false; log(G, u.c.name + ' readies (a gear was played).', pi); });
      if (f.from === 'hidden' && c.P.attachFromHidden) {
        var hostHere = unitsAt(G, f.loc, pi);
        if (hostHere.length) {
          var ahid = await ask(G, pi, { type: 'target', title: c.name, text: 'Attach to a unit you control here', cands: hostHere.map(function (u) { return u.uid; }), optional: false, auto: hostHere[0].uid });
          var ah = hostHere.filter(function (u) { return u.uid === ahid; })[0] || hostHere[0];
          p.gear.splice(p.gear.indexOf(gobj), 1); ah.equips.push(gobj); gobj.attachTurn = G.turnNo; log(G, c.name + ' attaches to ' + ah.c.name + ' from face down.', pi);
        }
      }
      if (c.P.equip && p.gear.indexOf(gobj) >= 0 && canEquip(G, pi, gobj).ok && (await confirm(G, pi, c.name, 'Pay the Equip cost (' + equipCostText(c) + ') to attach ' + c.name + ' now?', true))) await equipGear(G, pi, gobj);
      await resolveEffects(G, pi, playEffects(c), { src: null, loc: 'base', targets: opts.targets, srcName: c.name });
      if (c.P.gearPlayFx) await resolveEffects(G, pi, c.P.gearPlayFx, { src: null, loc: gobj.loc, gearLoc: gobj.loc, srcName: c.name, card: card });
    }
    await checkDeaths(G);
    return { ok: true };
  }
  // opts.showdown: during a showdown (either player's turn) only [Action]/[Reaction] abilities can be used.
  function canUseLegend(G, pi, idx, opts) {
    opts = opts || {};
    var p = G.players[pi], L = p.legend, acts = legendActs(G, pi);
    if (G.winner != null) return { ok: false, why: 'The game is over.' };
    if (idx == null) {
      for (var i = 0; i < acts.length; i++) if (canUseLegend(G, pi, i, opts).ok) return { ok: true };
      return { ok: false, why: acts.length ? 'No ability is usable right now.' : 'This legend has no activated ability.' };
    }
    var a = acts[idx];
    if (!a) return { ok: false, why: 'No such ability.' };
    if ((G.active !== pi || opts.showdown != null) && !a.timing) return { ok: false, why: G.active !== pi ? "It's not your turn (this ability isn't an Action or Reaction)." : 'Only [Action] or [Reaction] abilities can be used in a showdown.' };
    if (G.active !== pi && a.timing === 'action' && opts.showdown == null) return { ok: false, why: '[Action] abilities can be used on your turn or in a showdown.' };
    if (a.exhaust && L.exhausted) return { ok: false, why: 'Your legend is exhausted.' };
    if (L.used[idx]) return { ok: false, why: 'Already used this turn.' };
    if (a.req) { var why = a.req(G, pi, L); if (why) return { ok: false, why: why }; }
    var ready = energyAvail(p), aE = actEnergy(G, pi, a);
    if (ready < aE) return { ok: false, why: 'Needs ' + aE + ' energy.' };
    if (a.power && anyPowerAvail(p) < a.power) return { ok: false, why: 'Needs ' + a.power + ' power.' };
    return { ok: true };
  }
  async function useLegend(G, pi, idx, targets, opts) {
    opts = opts || {};
    var chk = canUseLegend(G, pi, idx, opts);
    if (chk.ok && G.probe) probeHit(G, actDesc(G, 'legend', pi, [idx]));
    if (!chk.ok) return chk;
    var p = G.players[pi], L = p.legend, a = legendActs(G, pi)[idx];
    var effs = actEffects(G, pi, a);
    pay(G, pi, actEnergy(G, pi, a), 0, []);
    payAnyPower(G, pi, a.power || 0, L.c.name);
    if (a.exhaust) { L.exhausted = true; L.used[idx] = true; }
    log(G, p.name + ' use' + (pi === 0 ? '' : 's') + ' ' + L.c.name + ': ' + a.label + '.', pi);
    if (a.pay) await a.pay(G, pi, L);
    await resolveEffects(G, pi, effs, { src: null, loc: opts.showdown != null ? opts.showdown : null, targets: targets, srcName: L.c.name, showdown: opts.showdown });
    return { ok: true };
  }

  /* ---------------- movement & combat ---------------- */
  function canMove(G, u, dest) {
    if (G.winner != null || u.ctrl !== G.active || u.ex || u.dead || dest === u.loc || u.noMove) return false;
    if (dest === 'base' && G.units.some(function (v) { return v.c.P.noMoveToBase && !v.dead; })) return false;   // Minotaur Reckoner
    if (dest === 'base' && u.loc !== 'base' && bfNorm(G, u.loc) === 'vilemawslair') return false;   // Vilemaw's Lair: units can't move from here to base
    if (u.loc === 'base' || dest === 'base') return true;
    if (G.bfs[dest] && bfNorm(G, dest) === 'baronpit') return true;   // Baron Pit: units can move here from anywhere
    return !!kwOf(u).ganking || bfNorm(G, u.loc) === 'windswepthillock';
  }
  async function moveUnits(G, pi, uids, dest) {
    var movers = G.units.filter(function (u) { return uids.indexOf(u.uid) >= 0 && u.ctrl === pi && canMove(G, u, dest); });
    if (!movers.length) return { ok: false, why: 'No unit can move there.' };
    if (G.probe) probeHit(G, actDesc(G, 'move', pi, [movers.map(function (u) { return u.uid; }), dest]));
    movers.forEach(function (u) { leaveBonus(G, u); u.movedFrom = u.loc; u.loc = dest; });
    await exhaustUnits(G, pi, movers);
    log(G, G.players[pi].name + ' move' + (pi === 0 ? '' : 's') + ' ' + movers.map(function (u) { return u.c.name; }).join(', ') + ' to ' + locName(G, dest) + '.', pi);
    updateControl(G);
    for (var i = 0; i < movers.length; i++) { await fireUnit(G, movers[i], 'move'); if (dest !== 'base') await fireUnit(G, movers[i], 'moveBf'); }
    if (dest !== 'base' && G.winner == null) {
      var here = G.units.filter(function (u) { return !u.dead && u.loc === dest && u.ctrl === pi && (movers.indexOf(u) >= 0 || u.porterJoin === G.turnNo); });
      here.forEach(function (u) { u.porterJoin = null; });
      var enemies = unitsAt(G, dest, opp(pi));
      if (here.length && enemies.length) await combat(G, pi, dest, here, enemies);
      else if (here.length && G.bfs[dest].ctrl !== pi) await contest(G, pi, dest);
    }
    return { ok: true };
  }
  // Moving into a battlefield with no enemy units: a non-combat showdown, then the conquer if you still have units there
  // (or combat, if the opponent brought units in with Ambush).
  async function contest(G, pi, bi) {
    await showdown(G, pi, bi, true);
    if (G.winner != null) return;
    var mine = unitsAt(G, bi, pi), foes = unitsAt(G, bi, opp(pi));
    if (mine.length && foes.length) await combat(G, pi, bi, mine, foes);
    else if (mine.length && G.bfs[bi].ctrl !== pi) await conquer(G, pi, bi, mine);
  }
  // Damage that counts toward lethal: Prevent this turn and Kayn's "can't take damage" reduce it (438.5, 467.2.c.5)
  function prevented(u) { var G = u.G; if (!G) return 0; if (u.c.P.kaynShield && u.moveTurn === G.turnNo && u.moveN >= 2) return Infinity; return u.prevent && u.prevent.turn === G.turnNo ? u.prevent.n : 0; }
  function effDamage(u) { return Math.max(0, u.damage - prevented(u)); }
  function assignDamage(total, units, role) {
    var rank = function (u) { var k = kwOf(u); return k.tank ? 0 : k.backline ? 2 : 1; };
    var order = units.slice().sort(function (a, b) { return rank(a) - rank(b) || (might(a, role) - a.damage) - (might(b, role) - b.damage); });
    for (var i = 0; i < order.length && total > 0; i++) {
      var pv = prevented(order[i]); if (pv === Infinity && i < order.length - 1) continue; // can't take damage: assign nothing to it
      var need = Math.max(1, might(order[i], role) + (pv === Infinity ? 0 : pv) - order[i].damage);
      var d = i === order.length - 1 ? total : Math.min(need, total);
      order[i].damage += d; total -= d;
    }
  }
  async function combat(G, pi, bi, attackers, defenders) {
    var A = G.players[pi], D = G.players[opp(pi)], i;
    var rep0 = { bf: bfName(G, bi), attacker: pi, ptsBefore: [G.players[0].points, G.players[1].points], played: [[], []],
      couldPlay: [0, 1].map(function (q) { return showdownOptions(G, q, bi).filter(function (o) { return combatRelevant(o.card.c); }).map(function (o) { return o.card.c.name; }); }) };
    // Might snapshot at the start, used if the fight ends before damage (e.g. all defenders removed in the showdown).
    rep0.pre = [[attackers, pi, 'att'], [defenders, opp(pi), 'def']].map(function (sd) {
      var us = sd[0].map(function (u) { return { u: u, name: u.c.name, might: dealsDamage(u) ? might(u, sd[2]) : 0, stunned: !dealsDamage(u), taken: 0 }; });
      return { pi: sd[1], role: sd[2], total: us.reduce(function (s2, x) { return s2 + x.might; }, 0), units: us };
    });
    G.combatAt = bi;
    try { await combatInner(G, pi, bi, attackers, defenders, rep0); }
    finally {
      G.combatAt = null;
      G.combatReport = null;
      if (rep0.result) {
        if (!rep0.sides) rep0.sides = rep0.pre;
        rep0.ptsAfter = [G.players[0].points, G.players[1].points];
        rep0.sides.forEach(function (sd) { sd.units.forEach(function (x) { x.died = !!x.u.dead; x.cost = (x.u.c.energy || 0) + (x.u.c.power || 0); delete x.u; }); });
        event(G, Object.assign({ t: 'combat' }, rep0));
        if (G.ask && G.human >= 0) await ask(G, G.human, { type: 'combat', report: rep0, auto: true });
      }
    }
  }
  // Cards worth mentioning as a missed showdown play: units (Ambush/hidden) or spells that change a fight.
  var FIGHT_OPS = { kiBarrier: 1, might: 1, assault: 1, stun: 1, deal: 1, kill: 1, tobase: 1, tohand: 1, dread: 1, swapIt: 1, fight: 1, engarde: 1, shroud: 1, buff: 1, multiDeal: 1, dealAllBf: 1 };
  function combatRelevant(c) {
    if (c.type === 'Unit') return true;
    return (c.P.spell || []).some(function (e) { return FIGHT_OPS[e.op] && !(e.op === 'might' && e.n < 0 && e.t && e.t.sel === 'friendly'); });
  }
  // Structured record of key moments, used for the post-game review.
  function event(G, e) { if (!G.events) G.events = []; e.turn = G.turnNo; e.active = G.active; G.events.push(e); }
  async function combatInner(G, pi, bi, attackers, defenders, report) {
    G.combatReport = report;
    var A = G.players[pi], D = G.players[opp(pi)], i;
    log(G, '⚔ Combat at ' + bfName(G, bi) + ': ' + attackers.map(function (u) { return u.c.name; }).join(', ') + ' vs ' + defenders.map(function (u) { return u.c.name; }).join(', ') + '.', pi);
    var bn = norm(G.bfs[bi].c.name);
    if (bn === 'durandmemorial' && defenders.length) {   // Durand Memorial: when you defend here, give a unit you control here Tank this combat
      var dm0 = defenders.slice().sort(function (a, b) { return might(b) - might(a); })[0];
      dm0.turnKw = { turn: G.turnNo, kw: Object.assign({}, dm0.turnKw && dm0.turnKw.turn === G.turnNo ? dm0.turnKw.kw : {}, { tank: true }) };
      log(G, 'Durand Memorial gives ' + dm0.c.name + ' Tank this combat.', opp(pi));
    }
    if (bn === 'thresholdofthegray') { A.pool = (A.pool || 0) + 1; D.pool = (D.pool || 0) + 1; log(G, 'Threshold of the Gray: both players add 1 energy.', pi); }
    G.combatAtt = attackers;
    // defender's triggers go on the chain last, so they resolve first (383.3.d.1, 466.2.d.1)
    for (i = 0; i < defenders.length; i++) await fireUnit(G, defenders[i], 'defend');
    if (defenders.length && G.bfs[bi].c.P.trig && G.bfs[bi].c.P.trig.defend) await fireBf(G, opp(pi), bi, 'defend');   // battlefield "when you defend here" (Ravenbloom Conservatory)
    for (i = 0; i < attackers.length; i++) {
      await fireUnit(G, attackers[i], 'attack');
      var dz = kwOf(attackers[i]).disarm;
      if (dz && !attackers[i].dead) {
        var foes = unitsAt(G, bi, opp(pi));
        if (foes.length) {
          var bestF = foes.slice().sort(function (a, b) { return might(b, 'def') - might(a, 'def'); })[0];
          var fid = await ask(G, pi, { type: 'target', title: attackers[i].c.name, text: 'Disarm: give an enemy unit here -' + dz + ' Might this turn', cands: foes.map(function (x) { return x.uid; }), optional: false, auto: bestF.uid });
          var fu = foes.filter(function (x) { return x.uid === fid; })[0] || bestF;
          fu.temp -= dz; log(G, attackers[i].c.name + ' disarms ' + fu.c.name + ': -' + dz + ' Might this turn.', pi);
        }
      }
    }
    if (G.bfs[bi].ctrl === opp(pi) && D.legend.c && D.legend.c.P.ahriShrink) attackers.forEach(function (u) {
      var d = Math.min(1, might(u, 'att') - 1); if (d > 0 && !u.dead) { u.temp -= d; log(G, D.legend.c.name + ': ' + u.c.name + ' gets -1 Might this turn.', opp(pi)); }
    });
    if (bn === 'fortifiedposition') {
      var dfs = unitsAt(G, bi, opp(pi));
      if (dfs.length) {
        var fp = await ask(G, opp(pi), { type: 'target', title: 'Fortified Position', text: 'Choose a defending unit to gain [Shield 2] this combat', cands: dfs.map(function (x) { return x.uid; }), optional: false, auto: dfs.slice().sort(function (a, b) { return might(b) - might(a); })[0].uid });
        var fu = dfs.filter(function (x) { return x.uid === fp; })[0] || dfs[0];
        fu.combatShield = 2; log(G, 'Fortified Position: ' + fu.c.name + ' gains Shield 2 this combat.', opp(pi));
      }
    }
    G.players[pi].gear.filter(function (g) { return g.c.P.standardBonus && g.loc === bi; }).forEach(function (g) {
      var best = attackers.filter(function (u) { return !u.dead; }).sort(function (a, b) { return might(b) - might(a); })[0];
      if (best) { best.temp += 2; log(G, g.c.name + ': ' + best.c.name + ' +2 Might this turn.', pi); }
    });
    [[attackers, pi], [defenders, opp(pi)]].forEach(function (side) {
      var alone = side[0].filter(function (u) { return !u.dead; });
      if (alone.length !== 1) return;
      G.players[side[1]].gear.forEach(function (g) {
        if (g.c.P.aloneBonus) { alone[0].temp += g.c.P.aloneBonus; log(G, g.c.name + ': ' + alone[0].c.name + ' fights alone, +' + g.c.P.aloneBonus + ' Might.', side[1]); }
      });
    });
    if (G.winner != null) return;
    await showdown(G, pi, bi);
    await combatResolve(G, pi, bi, report);
  }
  // Damage, deaths and the conquer after a combat's showdown (split out so the showdown lookahead can resume a copied fight).
  async function combatResolve(G, pi, bi, report) {
    var A = G.players[pi], D = G.players[opp(pi)], i;
    var att = unitsAt(G, bi, pi), def = unitsAt(G, bi, opp(pi));
    if (G.winner != null) return;
    if (att.length && def.length) {
      var aD = att.reduce(function (s, u) { return s + (dealsDamage(u) ? might(u, 'att') : 0); }, 0);
      var dD = def.reduce(function (s, u) { return s + (dealsDamage(u) ? might(u, 'def') : 0); }, 0);
      log(G, A.name + ' deal' + (pi === 0 ? '' : 's') + ' ' + aD + ', ' + D.name + ' deal' + (pi === 0 ? 's' : '') + ' ' + dD + '.', pi);
      report.sides = [[att, pi, 'att', aD], [def, opp(pi), 'def', dD]].map(function (sd) {
        return { pi: sd[1], role: sd[2], total: sd[3], units: sd[0].map(function (u) { return { u: u, name: u.c.name, might: dealsDamage(u) ? might(u, sd[2]) : 0, stunned: !dealsDamage(u), before: u.damage }; }) };
      });
      var defHp = def.reduce(function (s2, u) { return s2 + Math.max(0, might(u, 'def') - u.damage); }, 0);
      G.excess = { turn: G.turnNo, bi: bi, pi: pi, n: Math.max(0, aD - defHp) };
      assignDamage(aD, def, 'def'); assignDamage(dD, att, 'att');
      [[def, pi], [att, opp(pi)]].forEach(function (sd) { if (hasLethal(G, sd[1])) sd[0].forEach(function (u) { if (u.damage > 0) u.lethal = true; }); });
      report.sides.forEach(function (sd) { sd.units.forEach(function (x) { x.taken = x.u.damage - x.before; }); });
      var dead = def.filter(function (u) { return effDamage(u) > 0 && (effDamage(u) >= might(u, 'def') || u.lethal || decreeKills(G, u)); })
        .concat(att.filter(function (u) { return effDamage(u) > 0 && (effDamage(u) >= might(u, 'att') || u.lethal || decreeKills(G, u)); }));
      // Combat cleanup heals all units, not only the ones in this fight (468.1.a.1)
      G.units.forEach(function (u) { if (dead.indexOf(u) < 0) { u.damage = 0; u.lethal = false; } });
      for (i = 0; i < dead.length; i++) {
        if (dead[i].dead || G.units.indexOf(dead[i]) < 0) continue;   // already killed by an earlier death trigger
        var SLd = G.players[dead[i].ctrl].legend;
        var saved = !dead[i].token && ((dead[i].equips || []).some(function (g) { return g.c.P.hostSave; }) || G.players[dead[i].ctrl].gear.some(function (g) { return g.c.P.saveUnit; }) ||
          (dead[i].buff && SLd.c && SLd.c.P.settSave && !SLd.exhausted));
        if (!saved) log(G, dead[i].c.name + ' dies.', dead[i].ctrl);
        await killUnit(G, dead[i]);
      }
      await checkDeaths(G);
    }
    if (G.winner != null) return;
    G.units.forEach(function (u) { u.combatShield = 0; });
    att = unitsAt(G, bi, pi); def = unitsAt(G, bi, opp(pi));
    att.concat(def).forEach(function (u) { if (u.c.P.combatEnd === 'empower' && !u.empowered) { u.empowered = true; log(G, '✦ ' + u.c.name + ' is empowered (+' + (u.c.P.empoweredMight || 0) + ' Might).', u.ctrl); } });
    for (var ap2 = 0; ap2 < (report.sides || []).length; ap2++) report.sides[ap2].units.forEach(function (x) { if (!x.u.dead && x.u.c.P.combatEndDraw && !x.taken && x.u.dmgTurn !== G.turnNo) { drawOne(G, x.u.ctrl); log(G, x.u.c.name + ': no damage this turn, draw 1.', x.u.ctrl); } });
    var winners = att.length && !def.length ? att : !att.length && def.length ? def : [];
    for (i = 0; i < winners.length; i++) await fireUnit(G, winners[i], 'winCombat');
    att = unitsAt(G, bi, pi); def = unitsAt(G, bi, opp(pi));
    if (G.stats) { var cs = G.stats[pi]; cs.attacks++; if (att.length && !def.length) cs.attacksWon++; else if (att.length) cs.attacksBounced++; else cs.attacksLost++; }
    G.combatReport = null;
    if (att.length && !def.length) { report.result = A.name + (pi === 0 ? ' win' : ' wins') + ' and conquer' + (pi === 0 ? '' : 's') + ' ' + bfName(G, bi) + '.'; report.winner = pi; await fireLegend(G, pi, 'winCombat', { loc: bi }); await dreamroot(G, pi, bi); await conquer(G, pi, bi, att); }
    else if (att.length && def.length) {
      att.forEach(function (u) { u.loc = 'base'; });
      report.result = 'Both sides survive: the attackers go back to base and ' + D.name + ' keep' + (pi === 0 ? 's' : '') + ' ' + bfName(G, bi) + '.'; report.winner = -1;
      log(G, 'Both sides survive: attackers return to base.', pi);
    } else if (!att.length && def.length) { report.result = D.name + ' defend' + (pi === 0 ? 's' : '') + ' ' + bfName(G, bi) + ': every attacker died.'; report.winner = opp(pi); await fireLegend(G, opp(pi), 'winCombat', { loc: bi }); await dreamroot(G, opp(pi), bi); if (G.bfs[bi].ctrl !== opp(pi)) await conquer(G, opp(pi), bi, unitsAt(G, bi, opp(pi))); log(G, D.name + ' hold' + (pi === 0 ? 's' : '') + ' ' + bfName(G, bi) + '.', opp(pi)); }
    else { report.result = 'Everyone died. ' + bfName(G, bi) + ' is now open.'; report.winner = -1; }
    G.combatAt = null; updateControl(G);
  }
  async function conquer(G, pi, bi, units) {
    var p = G.players[pi];
    G.bfs[bi].ctrl = pi;
    checkHidden(G);
    if (p.scored[bi]) { log(G, p.name + ' take' + (pi === 0 ? '' : 's') + ' ' + bfName(G, bi) + ' back (already scored this turn: no conquer).', pi); return; }
    log(G, p.name + ' conquer' + (pi === 0 ? '' : 's') + ' ' + bfName(G, bi) + '.', pi);
    scoreBf(G, pi, bi, 'conquer');
    for (var i = 0; i < units.length; i++) {
      var u = units[i];
      if (u.dead || G.winner != null) continue;
      u.conqTurn = G.turnNo;
      if (kwOf(u).hunt) gainXp(G, pi, kwOf(u).hunt, u.c.name + ' (Hunt, conquer)');
      await fireUnit(G, u, 'conquer');
    }
    if (G.pendingBrush) { var pb = G.pendingBrush; G.pendingBrush = null; await brushScored(G, pb.pi, pb.bi); }
    await fireLegend(G, pi, 'conquer', { loc: bi });
    await rocketReturn(G, pi);
    await fireLegend(G, pi, 'conquerOrHold', { loc: bi });
    await fireBf(G, pi, bi, 'bfconquer');
    var cps = p.gear.filter(function (g) { return g.loc === bi && g.c.P.gearConquerFx; });
    for (var ci = 0; ci < cps.length; ci++) await resolveEffects(G, pi, cps[ci].c.P.gearConquerFx, { src: null, loc: bi, gearLoc: bi, srcName: cps[ci].c.name });
    await checkDeaths(G);
  }

  /* ---------------- deck game plans (guide text + AI behaviour) ---------------- */
  /* ---------------- Nov 2026 decks: Sett, Fiora, Volibear, Kai'Sa ---------------- */
  function shortLegend(c) { return c.name.split(/ - |, /)[0]; }
  // A unit "becomes Mighty" when it reaches 5+ Might (entering play with 5+ counts). Fiora's legend and Fiora, Worthy react.
  async function checkMighty(G) {
    if (G.mightyBusy || G.winner != null) return;
    G.mightyBusy = true;
    try {
      var fresh = G.units.filter(function (u) { var m = !u.dead && might(u) >= 5, was = u.wasMighty; u.wasMighty = m; return m && !was; });
      for (var i = 0; i < fresh.length && G.winner == null; i++) {
        var u = fresh[i], pi = u.ctrl, p = G.players[pi], L = p.legend;
        if (L.c && L.c.P.legendMighty && !L.exhausted && p.runeDeck.length &&
            (await confirm(G, pi, L.c.name, u.c.name + ' became Mighty: exhaust ' + shortLegend(L.c) + ' to channel 1 rune exhausted?', true))) {
          L.exhausted = true; channel(G, pi, 1, true); log(G, L.c.name + ': ' + u.c.name + ' became Mighty, channel 1 rune exhausted.', pi);
        }
        var worthy = G.units.filter(function (v) { return v.ctrl === pi && v.c.P.readyMighty && !v.dead; })[0];
        if (worthy && u.ex && !u.dead && canPay(p, 0, 1, ['Order']) && (await confirm(G, pi, worthy.c.name, u.c.name + ' became Mighty: pay 1 Order power to ready it?', true))) {
          pay(G, pi, 0, 1, ['Order']); u.ex = false; log(G, worthy.c.name + ': ' + u.c.name + ' readies.', pi);
        }
      }
    } finally { G.mightyBusy = false; }
  }
  // Jayce, Hammer in Hand: when I become ready, choose Assault 2, Deflect 2 or Ganking this turn.
  async function becameReady(G, u) {
    if (u.dead || !u.c.P.onBecomeReady) return;
    var modes = [['Assault 2', { assault: 2 }], ['Deflect 2', { deflect: 2 }], ['Ganking', { ganking: true }]];
    var auto = u.loc === 'base' ? 0 : 2;
    var k = await choose(G, u.ctrl, u.c.name, 'I became ready: choose one for this turn', modes.map(function (m) { return m[0]; }), false, auto);
    var m = modes[k == null ? auto : k];
    u.turnKw = { turn: G.turnNo, kw: m[1] }; log(G, u.c.name + ' gets ' + m[0] + ' this turn.', u.ctrl);
  }
  Object.assign(OPS, {
    spendBuffMight: async function (G, pi, e, tg, ctx) { var u = ctx.src; if (!u || !u.buff) return; u.buff = 0; u.temp += e.n; log(G, u.c.name + ' spends its buff: +' + e.n + ' Might this turn.', pi); },
    spendBuffCost: async function (G, pi, e, tg, ctx) {   // Call to Glory: its cost was waived by spending a buff
      var b = unitsOf(G, pi).filter(function (u) { return u.buff; }).sort(function (a, b2) { return might(a) - might(b2); });
      if (!b.length) return;
      var id = await ask(G, pi, { type: 'target', title: ctx.srcName, text: 'Spend a buff to play this for free', cands: b.map(function (u) { return u.uid; }), optional: false, auto: b[0].uid });
      var u = b.filter(function (x) { return x.uid === id; })[0] || b[0]; u.buff = 0; log(G, ctx.srcName + ': ' + u.c.name + "'s buff is spent instead of the cost.", pi);
    },
    blastMight: async function (G, pi, e, tg, ctx) {   // Graves: deal my Might to all enemy units here
      var u = ctx.src; if (!u || u.dead || u.loc === 'base') return;
      var n = might(u), foes = unitsAt(G, u.loc, opp(pi)); if (!foes.length) return;
      foes.forEach(function (f) { f.damage += n; }); log(G, u.c.name + ' deals ' + n + ' to all enemy units here.', pi); await checkDeaths(G);
    },
    payStun: async function (G, pi, e, tg, ctx) {   // Kennen, Keeper of Balance: may pay 2 energy to stun a unit
      var p = G.players[pi], foes = G.units.filter(function (u) { return u.ctrl !== pi && !u.dead; });
      if (!foes.length || energyAvail(p) < 2) return;
      var best = foes.slice().sort(function (a, b) { return might(b) - might(a); })[0];
      var id = await ask(G, pi, { type: 'target', title: ctx.srcName, text: 'Pay 2 energy to stun a unit?', cands: G.units.filter(function (u) { return !u.dead; }).map(function (u) { return u.uid; }), optional: true, auto: might(best) >= 3 ? best.uid : null });
      var t = G.units.filter(function (u) { return u.uid === id; })[0]; if (!t) return;
      pay(G, pi, 2, 0, []); t.stun = 1; log(G, ctx.srcName + ' stuns ' + t.c.name + '.', pi);
    },
    spendBuffDraw: async function (G, pi, e, tg, ctx) {   // Monastery of Hirana
      var b = unitsOf(G, pi).filter(function (u) { return u.buff; }); if (!b.length) return;
      if (!(await confirm(G, pi, ctx.srcName, 'Spend a buff to draw 1?', true))) return;
      var w = b.sort(function (a, b2) { return might(a) - might(b2); })[0]; w.buff = 0; drawOne(G, pi); log(G, ctx.srcName + ': ' + w.c.name + ' spends its buff, draw 1.', pi);
    },
    returnGearCost: async function (G, pi, e, tg, ctx) {   // Skystrike Squadron: the gear returned for its discount
      var p = G.players[pi], gs = p.gear.filter(function (g) { return g.c.supertype !== 'Token'; }); if (!gs.length) return;
      G.cardsHint = gs; var k = await choose(G, pi, ctx.srcName, 'Return a friendly gear to your hand (Skystrike Squadron cost 2 less)', gs.map(function (g) { return g.c.name; }), false, 0);
      var g = gs[k || 0]; p.gear.splice(p.gear.indexOf(g), 1); p.hand.push({ iid: g.iid, c: g.c }); log(G, g.c.name + ' returns to ' + p.name + "'s hand.", pi);
    },
    payReadyHere: async function (G, pi, e, tg, ctx) {   // Portable Portal
      var p = G.players[pi], loc = ctx.gearLoc != null ? ctx.gearLoc : ctx.loc; if (loc == null || loc === 'base') return;
      var ex = unitsAt(G, loc, pi).filter(function (u) { return u.ex; }); if (!ex.length || !canPay(p, 0, 1, [e.domain])) return;
      var id = await ask(G, pi, { type: 'target', title: ctx.srcName, text: 'Pay 1 ' + e.domain + ' power to ready a unit here?', cands: ex.map(function (u) { return u.uid; }), optional: true, auto: ex[0].uid });
      var u = ex.filter(function (x) { return x.uid === id; })[0]; if (!u) return;
      pay(G, pi, 0, 1, [e.domain]); u.ex = false; log(G, ctx.srcName + ' readies ' + u.c.name + '.', pi); await becameReady(G, u);
    },
    poppy: async function (G, pi, e, tg, ctx) {   // Poppy, Paragon
      var u = ctx.src; if (!u || u.dead) return;
      if (G.players[opp(pi)].points >= WIN - 3) { u.ex = false; gainXp(G, pi, 3, u.c.name); log(G, u.c.name + ' readies (opponent within 3 points of winning).', pi); }
    },
    kayleEmpower: async function (G, pi, e, tg, ctx) { var u = ctx.src; u.empCount = Math.min(3, (u.empCount || 0) + 1); u.empowered = true; log(G, '✦ ' + u.c.name + ' is empowered (' + u.empCount + '/3): +' + 2 * u.empCount + ' Might' + (u.empCount === 3 ? ', Deflect and Ganking' : '') + '.', pi); },
    drawPerMighty: async function (G, pi, e, tg, ctx) { var n = unitsOf(G, pi).filter(function (u) { return might(u) >= 5; }).length; for (var i = 0; i < n; i++) drawOne(G, pi); if (n) log(G, ctx.srcName + ': draw ' + n + ' (Mighty units).', pi); },
    splitDamage: async function (G, pi, e, tg, ctx) {   // Volibear, Furious: deal N split among enemy units here
      var u = ctx.src; if (!u || u.loc === 'base') return;
      for (var left = e.n; left > 0;) {
        var foes = unitsAt(G, u.loc, opp(pi)).filter(function (f) { return !f.dead && f.damage < might(f, 'def'); }); if (!foes.length) break;
        var kill = foes.filter(function (f) { return might(f, 'def') - f.damage <= left; }).sort(function (a, b) { return unitValue(b) - unitValue(a); })[0] || foes.sort(function (a, b) { return might(b) - might(a); })[0];
        var id = await ask(G, pi, { type: 'target', title: ctx.srcName, text: left + ' damage left to split: choose an enemy unit here', cands: foes.map(function (f) { return f.uid; }), optional: false, auto: kill.uid });
        var t = foes.filter(function (f) { return f.uid === id; })[0] || kill, need = Math.max(1, might(t, 'def') - t.damage);
        var amt = Math.min(left, need); t.damage += amt; left -= amt; log(G, ctx.srcName + ' deals ' + amt + ' to ' + t.c.name + '.', pi);
      }
      await checkDeaths(G);
    },
    stormbringer: async function (G, pi, e, tg, ctx) {
      var mine = unitsAt(G, 'base', pi); if (!mine.length) return;
      var big = mine.slice().sort(function (a, b) { return might(b) - might(a); })[0];
      var id = await ask(G, pi, { type: 'target', title: ctx.srcName, text: 'Choose a friendly unit in your base', cands: mine.map(function (u) { return u.uid; }), optional: false, auto: big.uid });
      var u = mine.filter(function (x) { return x.uid === id; })[0] || big, n = might(u);
      var bfs = G.bfs.map(function (b, i) { return i; }), score = bfs.map(function (i) { return unitsAt(G, i, opp(pi)).length; });
      var k = await choose(G, pi, ctx.srcName, 'Deal ' + n + ' to all enemy units at which battlefield (then ' + u.c.name + ' moves there)?', bfs.map(function (i) { return bfName(G, i) + ' (' + score[i] + ' enemy)'; }), false, score.indexOf(Math.max.apply(null, score)));
      var bi = bfs[k || 0]; unitsAt(G, bi, opp(pi)).forEach(function (f) { f.damage += n; });
      log(G, ctx.srcName + ' deals ' + n + ' to all enemy units at ' + bfName(G, bi) + '.', pi); await checkDeaths(G);
      if (!u.dead && G.winner == null) await effectMove(G, u, bi);
    },
    avalanche: async function (G, pi, e, tg, ctx) { var hit = unitsAt(G, 'base'); hit.forEach(function (u) { u.damage += e.n; }); log(G, ctx.srcName + ' deals ' + e.n + ' to every unit in a base.', pi); await checkDeaths(G); },
    channelBoth: async function (G, pi, e, tg, ctx) { [pi, opp(pi)].forEach(function (q) { channel(G, q, 1, true); }); log(G, ctx.srcName + ': each player channels 1 rune exhausted.', pi); },
    shrinkOne: async function (G, pi, e, tg, ctx) { tg.forEach(function (u) { var m = might(u), d = Math.min(e.n, Math.max(0, m - 1)); u.temp -= d; log(G, ctx.srcName + ' gives ' + u.c.name + ' -' + d + ' Might this turn (minimum 1).', pi); }); },
    empyrean: async function (G, pi, e, tg, ctx) {   // The Empyrean: show off a card, predict, draw 2
      var p = G.players[pi]; if (!p.hand.length) return;
      var hi = p.hand.slice().sort(function (a, b) { return (b.c.power || 0) - (a.c.power || 0); })[0];
      log(G, ctx.srcName + ': ' + p.name + ' show' + (pi === 0 ? '' : 's') + ' off ' + hi.c.name + '.', pi);
      if ((hi.c.power || 0) > 0) await OPS.predict(G, pi, {}, [], ctx);
      drawOne(G, pi); drawOne(G, pi); log(G, ctx.srcName + ': draw 2.', pi);
    },
    blink: async function (G, pi, e, tg, ctx) {   // Temporal Breach: banish a unit, its owner plays it again there for free
      var u = tg[0]; if (!u) return;
      var loc = u.loc, owner = u.owner; removeUnit(G, u); u.dead = true; updateControl(G);
      log(G, ctx.srcName + ' banishes ' + u.c.name + '.', pi); if (owner === pi) zedBanish(G, pi);
      if (u.token) return;
      // Units can't be played to Rockfall Path: a unit banished there can't come back and stays banished.
      if (loc !== 'base' && bfNorm(G, loc) === 'rockfallpath') { log(G, u.c.name + " can't be played to Rockfall Path, so it stays banished.", pi); return; }
      await playFree(G, owner, { iid: u.iid, c: u.c }, loc, ctx.srcName);
    }
  });
  function markEnemyChoice(G, pi) {
    G.enemyChosen = G.enemyChosen || {};
    var e = G.enemyChosen[pi];
    if (!e || e.turn !== G.turnNo) e = G.enemyChosen[pi] = { turn: G.turnNo, n: 0 };
    e.n++;
  }
  Object.assign(OPS, {
    bounceOwn: async function (G, pi, e, tg, ctx) {   // Pack of Wonders: return another friendly gear, unit or hidden card to hand
      var bestB = packTarget(G, pi, ctx.gear);
      var p = G.players[pi], opts = [];
      unitsOf(G, pi).forEach(function (u) { if (!u.token) opts.push({ k: 'u', x: u, name: u.c.name + ' (unit)' }); });
      p.gear.forEach(function (g) { if (g !== ctx.gear && !g.token && g.c.supertype !== 'Token') opts.push({ k: 'g', x: g, name: g.c.name + ' (gear)' }); });
      p.hidden.forEach(function (h) { opts.push({ k: 'h', x: h, name: h.card.c.name + ' (hidden)' }); });
      if (!opts.length) return;
      var auto = bestB ? opts.map(function (o) { return o.x; }).indexOf(bestB.x) : -1;
      var k = await choose(G, pi, ctx.srcName, 'Return one of these to your hand?', opts.map(function (o) { return o.name; }), true, auto >= 0 ? auto : null);
      if (k == null) return;
      var o = opts[k];
      if (o.k === 'u') { removeUnit(G, o.x); o.x.dead = true; p.hand.push({ iid: o.x.iid, c: o.x.c }); updateControl(G); }
      else if (o.k === 'g') { p.gear.splice(p.gear.indexOf(o.x), 1); p.hand.push({ iid: o.x.iid, c: o.x.c }); if (o.x.c.P.onLeave) await resolveEffects(G, pi, o.x.c.P.onLeave, { src: null, loc: null, srcName: o.x.c.name }); }
      else { p.hidden.splice(p.hidden.indexOf(o.x), 1); p.hand.push(o.x.card); }
      log(G, ctx.srcName + ' returns ' + o.name.replace(/ \(.*\)$/, '') + ' to ' + p.name + "'s hand.", pi);
    },
    offer: async function (G, pi, e, tg, ctx) {   // An Offer You Can't Refuse: kill a gear, its controller gets a Gold
      var all = [];
      G.players.forEach(function (pl, q) { pl.gear.forEach(function (g) { all.push({ g: g, q: q, host: null }); }); });
      G.units.forEach(function (u) { u.equips.forEach(function (g) { all.push({ g: g, q: u.ctrl, host: u }); }); });
      if (!all.length) return;
      var auto = all.map(function (x) { return x.q !== pi && x.g.c.supertype !== 'Token'; }).indexOf(true);
      G.cardsHint = all.map(function (x) { return x.g; });
      var k = await choose(G, pi, ctx.srcName, 'Kill a gear (its controller gets a Gold token)', all.map(function (x) { return x.g.c.name + (x.q === pi ? ' (yours)' : ' (opponent)') + (x.host ? ' on ' + x.host.c.name : ''); }), false, auto < 0 ? 0 : auto);
      var x = all[k || 0];
      if (x.q !== pi) markEnemyChoice(G, pi);
      if (x.host) x.host.equips.splice(x.host.equips.indexOf(x.g), 1); else G.players[x.q].gear.splice(G.players[x.q].gear.indexOf(x.g), 1);
      if (!x.g.token && x.g.c.supertype !== 'Token') G.players[x.q].trash.push({ iid: x.g.iid, c: x.g.c });
      await gearDied(G, x.q, x.g);
      log(G, ctx.srcName + ' kills ' + x.g.c.name + '.', pi);
      if (x.g.c.P.onLeave) await resolveEffects(G, x.q, x.g.c.P.onLeave, { src: null, loc: null, srcName: x.g.c.name });
      addGold(G, x.q, 1, ctx.srcName);
    },
    playerDiscard: async function (G, pi, e, tg, ctx) {   // Bewitching Spirit: choose a player, they discard 1
      var k = await choose(G, pi, ctx.srcName, 'Choose a player to discard 1', ['Opponent', 'You'], false, 0);
      var q = k === 1 ? pi : opp(pi);
      if (G.players[q].hand.length) await applyEffect(G, q, { op: 'discard', n: 1 }, [], { srcName: ctx.srcName });
    },
    nameTag: async function (G, pi, e, tg, ctx) {   // The List: name a tag as you play it
      var p = G.players[pi], o = G.players[opp(pi)], g = p.gear.filter(function (x) { return ctx.card && x.iid === ctx.card.iid; })[0];
      if (!g) return;
      var count = {};
      G.units.filter(function (u) { return u.ctrl !== pi; }).concat(o.deckDef && o.deckDef.cards ? o.deckDef.cards.map(function (c) { return { c: c }; }) : []).forEach(function (u) { (u.c.tags || []).forEach(function (t) { count[t] = (count[t] || 0) + 1; }); });
      var tags = Object.keys(count).sort(function (a, b) { return count[b] - count[a]; }).slice(0, 8);
      if (!tags.length) return;
      var k = await choose(G, pi, ctx.srcName, 'Name a tag', tags, false, 0);
      g.namedTag = tags[k || 0]; log(G, ctx.srcName + ' names ' + g.namedTag + '.', pi);
    },
    listShrink: async function (G, pi, e, tg, ctx) {
      var t = ctx.gear && ctx.gear.namedTag, cands = G.units.filter(function (u) { return !u.dead && u.ctrl !== pi && (u.c.tags || []).indexOf(t) >= 0; });
      if (!cands.length) return;
      var best = cands.filter(function (u) { return u.ctrl !== pi; }).sort(function (a, b) { return might(b) - might(a); })[0] || cands[0];
      var id = await ask(G, pi, { type: 'target', title: ctx.srcName, text: 'Give a ' + t + ' unit -2 Might this turn', cands: cands.map(function (u) { return u.uid; }), optional: false, auto: best.uid });
      var u = cands.filter(function (x) { return x.uid === id; })[0] || best; u.temp -= 2; log(G, ctx.srcName + ' gives ' + u.c.name + ' -2 Might this turn.', pi);
    }
  });
  Object.assign(OPS, {
    payDraw: async function (G, pi, e, tg, ctx) {   // Clockwork Keeper: may pay 1 power as an extra cost to draw 1
      var p = G.players[pi]; if (!canPay(p, 0, 1, [e.domain])) return;
      if (!(await confirm(G, pi, ctx.srcName, 'Pay 1 ' + e.domain + ' power to draw 1?', p.runes.length >= 4))) return;
      pay(G, pi, 0, 1, [e.domain]); drawOne(G, pi); log(G, ctx.srcName + ': draw 1.', pi);
    },
    lookGear: async function (G, pi, e, tg, ctx) {   // Ornn, Blacksmith: look at the top N, may reveal a gear and draw it
      var p = G.players[pi], top = p.deck.splice(0, e.n), gs = top.filter(function (x) { return x.c.type === 'Gear'; }), k = null;
      if (gs.length) { G.cardsHint = gs; k = await choose(G, pi, ctx.srcName, 'Top ' + e.n + ': ' + top.map(function (x) { return x.c.name; }).join(', ') + '. Reveal a gear and draw it?', gs.map(function (x) { return x.c.name; }), true, 0); }
      var got = k != null ? gs[k] : null;
      if (got) { p.hand.push(got); log(G, ctx.srcName + ': ' + p.name + ' draw' + (pi === 0 ? '' : 's') + ' ' + got.c.name + '.', pi); }
      top.forEach(function (x) { if (x !== got) p.deck.push(x); });
    },
    recurGear: async function (G, pi, e, tg, ctx) {   // Aspiring Engineer: return a gear from your trash to your hand
      var p = G.players[pi], gs = p.trash.filter(function (x) { return x.c.type === 'Gear'; }); if (!gs.length) return;
      var v = gs.map(function (x) { return (x.c.energy || 0) + (x.c.power || 0); });
      G.cardsHint = gs; var k = await choose(G, pi, ctx.srcName, 'Return a gear from your trash to your hand', gs.map(function (x) { return x.c.name; }), false, v.indexOf(Math.max.apply(null, v)));
      var g = gs[k || 0]; p.trash.splice(p.trash.indexOf(g), 1); p.hand.push(g); log(G, ctx.srcName + ': ' + g.c.name + ' returns to ' + p.name + "'s hand.", pi);
    },
    exhaustCost: async function (G, pi, e, tg, ctx) {   // Life from Stone: exhaust a friendly unit as an additional cost
      var rdy = unitsOf(G, pi).filter(function (u) { return !u.ex; }); if (!rdy.length) return;
      var w = rdy.slice().sort(function (a, b) { return (a.loc === 'base' ? 0 : 1) - (b.loc === 'base' ? 0 : 1) || unitValue(a) - unitValue(b); })[0];
      var id = await ask(G, pi, { type: 'target', title: ctx.srcName, text: 'Exhaust a friendly unit to pay the cost', cands: rdy.map(function (u) { return u.uid; }), optional: false, auto: w.uid });
      await exhaustUnits(G, pi, [rdy.filter(function (u) { return u.uid === id; })[0] || w]);
    },
    khazix: async function (G, pi, e, tg, ctx) {   // Kha'Zix, Mutating Horror: an isolated enemy here -> +2 Might this turn, 2 XP
      var u = ctx.src; if (!u || u.loc === 'base') return;
      if (unitsAt(G, u.loc, opp(pi)).length === 1) { u.temp += 2; gainXp(G, pi, 2, u.c.name); log(G, u.c.name + ': an enemy is alone here, +2 Might this turn.', pi); }
    }
  });
  Object.assign(OPS_VALUE, {
    payDraw: function (G, pi) { return canPay(G.players[pi], 0, 1, ['Calm']) ? 1.2 : 0; },
    lookGear: function () { return 1.2; },
    recurGear: function (G, pi) { return G.players[pi].trash.some(function (x) { return x.c.type === 'Gear'; }) ? 1.5 : 0; },
    exhaustCost: function () { return -0.5; },
    khazix: function () { return 1; }
  });
  Object.assign(OPS, {
    extraTurn: async function (G, pi, e, tg, ctx) { (G.extraTurns = G.extraTurns || []).push(pi); log(G, (ctx.srcName || 'Effect') + ': ' + G.players[pi].name + ' will take another turn after this one.', pi); },
    exhaustAllFriendly: async function (G, pi) { unitsOf(G, pi).forEach(function (u) { u.ex = true; }); },
    barbara: async function (G, pi, e, tg, ctx) {   // Tomb-Raider Barbara: with 7+ runes, disempower an Empowered enemy gear or kill one
      if (G.players[pi].runes.length < 7) return;
      var o = G.players[opp(pi)], all = o.gear.filter(function (g) { return !g.token; }).map(function (g) { return { g: g, host: null }; });
      G.units.forEach(function (u) { if (u.ctrl !== pi) u.equips.forEach(function (g) { all.push({ g: g, host: u }); }); });
      if (!all.length) return;
      var v = all.map(function (x) { return (x.g.c.energy || 0) + (x.g.c.power || 0) + (x.host ? 2 : 0); });
      G.cardsHint = all.map(function (x) { return x.g; });
      var k = await choose(G, pi, ctx.srcName, 'Choose an enemy gear: an Empowered one is disempowered, otherwise it is killed', all.map(function (x) { return x.g.c.name + (x.g.empowered ? ' (Empowered)' : '') + (x.host ? ' on ' + x.host.c.name : ''); }), false, v.indexOf(Math.max.apply(null, v)));
      var x = all[k || 0];
      if (x.g.empowered) { x.g.empowered = false; log(G, ctx.srcName + ' disempowers ' + x.g.c.name + '.', pi); return; }
      if (x.host) x.host.equips.splice(x.host.equips.indexOf(x.g), 1); else o.gear.splice(o.gear.indexOf(x.g), 1);
      if (x.g.c.P.onLeave) await resolveEffects(G, opp(pi), x.g.c.P.onLeave, { src: null, loc: null, srcName: x.g.c.name });
      await gearDied(G, opp(pi), x.g);
      o.trash.push({ iid: x.g.iid, c: x.g.c }); log(G, ctx.srcName + ' kills ' + x.g.c.name + '.', pi);
    }
  });
  Object.assign(OPS_VALUE, {
    extraTurn: function () { return 9; },
    exhaustAllFriendly: function (G, pi) { return -0.3 * unitsOf(G, pi).filter(function (u) { return !u.ex; }).length; },
    barbara: function (G, pi) { return G.players[pi].runes.length >= 7 && (G.players[opp(pi)].gear.some(function (g) { return !g.token; }) || G.units.some(function (u) { return u.ctrl !== pi && u.equips.length; })) ? 2 : 0; }
  });
  // Unchecked Power: 12 to every unit at a battlefield. Worth it when the enemy loses more there than we do.
  OPS_VALUE.dealAllBf = function (G, pi, e) {
    if (!e || e.n < 6) return 1;
    var v = 0; G.units.forEach(function (u) { if (u.loc !== 'base' && !u.dead && might(u) <= e.n) v += (u.ctrl === pi ? -1 : 1) * unitValue(u); });
    return v;
  };
  // Rampage: the best (friendly, enemy) pair to fight, with the optional Body power for +2. Returns { f, e, bonus, value }.
  function rampagePick(G, pi) {
    var p = G.players[pi], bonus = hasEzreal(G, pi) || canPay(p, 0, 1, ['Body']) ? 2 : 0, best = null;
    var fs = candidates(G, pi, { op: 'might', n: 1, t: T('friendly') }, {}), es = candidates(G, pi, { op: 'deal', n: 1, t: T('enemy') }, {});
    fs.forEach(function (f) {
      es.forEach(function (e) {
        var ma = might(f) + bonus + voidBonus(G, e), mb = might(e) + voidBonus(G, f);
        var eDies = e.damage + ma >= might(e), fDies = f.damage + mb >= might(f) + bonus;
        var v = (eDies ? unitValue(e) + 1 : 0) - (fDies ? unitValue(f) : 0) - (bonus ? 0.3 : 0);
        if (!best || v > best.value) best = { f: f, e: e, bonus: bonus, value: v };
      });
    });
    return best;
  }
  // Switcheroo: in a showdown, swap the Might of our weakest and their strongest unit there when that flips the fight.
  function switcherooPick(G, pi, bi) {
    if (bi == null) return null;
    var mine = unitsAt(G, bi, pi), theirs = unitsAt(G, bi, opp(pi)), best = null;
    if (!mine.length || !theirs.length) return null;
    var atk = G.active === pi, before = fightOutcome(G, G.active, bi), wonBefore = atk ? before.attackerWins : before.defenderHolds;
    mine.forEach(function (f) {
      theirs.forEach(function (e) {
        if (e.shrouded || e.c.P.untargetable) return;
        var mf = might(f), me = might(e); if (me <= mf) return;
        f.temp += me - mf; e.temp += mf - me;
        var o = fightOutcome(G, G.active, bi), won = atk ? o.attackerWins : o.defenderHolds;
        f.temp -= me - mf; e.temp -= mf - me;
        var v = (won && !wonBefore ? 3 + unitValue(e) * 0.5 : 0) + 0.2 * (me - mf);
        if (!best || v > best.value) best = { f: f, e: e, value: v };
      });
    });
    return best;
  }
  Object.assign(OPS, {
    rampage: async function (G, pi, e, tg, ctx) {   // Rampage: a friendly and an enemy unit deal their Might to each other (+2 if Body paid)
      var b = rampagePick(G, pi), p = G.players[pi];
      var fs = candidates(G, pi, { op: 'might', n: 1, t: T('friendly') }, {}), es = candidates(G, pi, { op: 'deal', n: 1, t: T('enemy') }, {});
      if (!fs.length || !es.length) return;
      var fid = await ask(G, pi, { type: 'target', title: ctx.srcName, text: 'Choose a friendly unit to fight', cands: fs.map(function (u) { return u.uid; }), optional: false, auto: b ? b.f.uid : fs[0].uid });
      var f = fs.filter(function (u) { return u.uid === fid; })[0] || fs[0];
      var eid = await ask(G, pi, { type: 'target', title: ctx.srcName, text: 'Choose an enemy unit for ' + f.c.name + ' to fight', cands: es.map(function (u) { return u.uid; }), optional: false, auto: b ? b.e.uid : es[0].uid });
      var en = es.filter(function (u) { return u.uid === eid; })[0] || es[0];
      var free = hasEzreal(G, pi);
      if ((free || canPay(p, 0, 1, ['Body'])) && (await confirm(G, pi, ctx.srcName, (free ? 'Ezreal makes the extra cost free: give ' : 'Pay 1 Body power to give ') + f.c.name + ' +2 Might this turn?', true))) {
        if (!free) pay(G, pi, 0, 1, ['Body']); f.temp += 2; log(G, ctx.srcName + ': paid extra, ' + f.c.name + ' gets +2 Might.', pi);
      }
      var ma = might(f) + voidBonus(G, en), mb = might(en) + voidBonus(G, f);
      en.damage += ma; f.damage += mb;
      log(G, f.c.name + ' and ' + en.c.name + ' deal ' + ma + ' and ' + mb + ' damage to each other.', pi);
      await checkDeaths(G);
    },
    switcheroo: async function (G, pi, e, tg, ctx) {   // Switcheroo: swap the Might of two units at the same battlefield this turn
      var bi = ctx.loc != null && ctx.loc !== 'base' ? ctx.loc : G.showdownAt, b = switcherooPick(G, pi, bi);
      var all = G.units.filter(function (u) { return u.loc !== 'base' && !u.dead && !(u.ctrl !== pi && (u.shrouded || u.c.P.untargetable)); });
      if (all.length < 2) return;
      var a1 = await ask(G, pi, { type: 'target', title: ctx.srcName, text: 'Choose the first unit (at a battlefield)', cands: all.map(function (u) { return u.uid; }), optional: false, auto: b ? b.f.uid : all[0].uid });
      var u1 = all.filter(function (u) { return u.uid === a1; })[0] || all[0], rest = all.filter(function (u) { return u !== u1 && u.loc === u1.loc; });
      if (!rest.length) return;
      var a2 = await ask(G, pi, { type: 'target', title: ctx.srcName, text: 'Swap Might with which unit there?', cands: rest.map(function (u) { return u.uid; }), optional: false, auto: b && rest.indexOf(b.e) >= 0 ? b.e.uid : rest[0].uid });
      var u2 = rest.filter(function (u) { return u.uid === a2; })[0] || rest[0];
      var m1 = might(u1), m2 = might(u2); u1.temp += m2 - m1; u2.temp += m1 - m2;
      log(G, ctx.srcName + ' swaps the Might of ' + u1.c.name + ' and ' + u2.c.name + ' (' + m1 + ' <-> ' + m2 + ').', pi);
    },
    hunker: async function (G, pi, e, tg, ctx) {   // Hunker Down: ready a friendly unit, it can't move this turn; draw 1
      var us = unitsOf(G, pi);
      if (us.length) {
        var w = us.filter(function (u) { return u.ex; }).sort(function (a, b) { return (a.loc === 'base') - (b.loc === 'base') || unitValue(b) - unitValue(a); })[0] || us[0];
        var id = await ask(G, pi, { type: 'target', title: ctx.srcName, text: 'Ready a friendly unit (it can\'t move this turn)', cands: us.map(function (u) { return u.uid; }), optional: false, auto: w.uid });
        var u = us.filter(function (x) { return x.uid === id; })[0] || w;
        var was = u.ex; u.ex = false; u.noMove = true; log(G, ctx.srcName + ' readies ' + u.c.name + '; it can\'t move this turn.', pi);
        if (was) await becameReady(G, u);
      }
      drawOne(G, pi); log(G, ctx.srcName + ': draw 1.', pi);
    }
  });
  Object.assign(OPS_VALUE, {
    rampage: function (G, pi) { var b = rampagePick(G, pi); return b ? b.value : -1; },
    switcheroo: function (G, pi) { var b = switcherooPick(G, pi, G.showdownAt); return b ? b.value : 0; },
    hunker: function (G, pi) { return 1.6 + (unitsOf(G, pi).some(function (u) { return u.ex; }) ? 0.4 : 0); },
    // Imperial Decree: in a fight where both sides deal damage, every damaged unit dies; worth it when they lose more there.
    decree: function (G, pi) {
      var bi = G.showdownAt; if (bi == null || OFF.decree) return 0;
      var mine = unitsAt(G, bi, pi), theirs = unitsAt(G, bi, opp(pi));
      var dmg = function (us, role) { return us.reduce(function (s2, u) { return s2 + (dealsDamage(u) ? might(u, role) : 0); }, 0); };
      var myRole = G.active === pi ? 'att' : 'def', thRole = myRole === 'att' ? 'def' : 'att';
      if (!dmg(mine, myRole) || !dmg(theirs, thRole)) return 0;
      return 0.8 * (theirs.reduce(function (s2, u) { return s2 + unitValue(u); }, 0) - mine.reduce(function (s2, u) { return s2 + unitValue(u); }, 0));
    }
  });
  Object.assign(OPS, {
    // Elnuk Herd: give another friendly unit +3 Might this turn (the one in the current fight, else the strongest)
    herd: async function (G, pi, e, tg, ctx) {
      var us = unitsOf(G, pi).filter(function (u) { return u !== ctx.src; }); if (!us.length) return;
      var inSd = us.filter(function (u) { return G.showdownAt != null && u.loc === G.showdownAt; });
      var w = (inSd.length ? inSd : us).slice().sort(function (a, b) { return might(b) - might(a); })[0];
      var id = await ask(G, pi, { type: 'target', title: ctx.srcName, text: 'Give another friendly unit +3 Might this turn', cands: us.map(function (u) { return u.uid; }), optional: false, auto: w.uid });
      var u = us.filter(function (x) { return x.uid === id; })[0] || w; u.temp += 3; log(G, ctx.srcName + ' gives ' + u.c.name + ' +3 Might this turn.', pi);
    },
    recycleSelf: async function (G, pi, e, tg, ctx) {   // ... then recycle me if I was played from face down
      var u = ctx.src; if (!u || u.dead) return;
      removeUnit(G, u); u.dead = true; updateControl(G); G.players[u.owner].deck.push({ iid: u.iid, c: u.c }); log(G, u.c.name + ' is recycled (played from face down).', pi);
    },
    nexus: async function (G, pi, e, tg, ctx) {   // Power Nexus: when you hold here, may pay 4 power to score 1
      var p = G.players[pi]; if (anyPowerAvail(p) < 4) return;
      if (!(await confirm(G, pi, ctx.srcName, 'Pay 4 power (any domain) to score 1 point?', p.points >= 5 || p.runes.length >= 9))) return;
      payAnyPower(G, pi, 4, ctx.srcName); addPoints(G, pi, 1, ctx.srcName);
    },
    scorePoint: async function (G, pi, e, tg, ctx) { addPoints(G, pi, 1, (ctx.src && ctx.src.c ? ctx.src.c.name : ctx.srcName) || 'ability'); },
    plazaWin: async function (G, pi, e, tg, ctx) {   // The Grand Plaza: when you hold here with 7+ units here, you win
      if (ctx.loc != null && unitsAt(G, ctx.loc, pi).length >= 7) { G.winner = pi; log(G, '\u2605 The Grand Plaza: ' + G.players[pi].name + ' hold' + (pi === 0 ? '' : 's') + ' with 7+ units and win' + (pi === 0 ? '' : 's') + '!', pi); }
    },
    scoreIfEmpowered: async function (G, pi, e, tg, ctx) { if (ctx.src && ctx.src.empowered) addPoints(G, pi, 1, ctx.src.c.name + ' (empowered, conquer)'); },
    getExcited: async function (G, pi, e, tg, ctx) {   // Get Excited!: discard 1, deal its Energy cost to a unit at a battlefield
      var p = G.players[pi]; if (!p.hand.length) return;
      var foes = G.units.filter(function (u) { return u.ctrl !== pi && u.loc !== 'base' && !u.shrouded && !u.c.P.untargetable; });
      var bestD = p.hand.slice().sort(function (a, b) { return (a.c.energy || 0) - (b.c.energy || 0); })[0], bestT = null;
      p.hand.forEach(function (x) { foes.forEach(function (u) { var n = x.c.energy || 0; if (n >= might(u) - u.damage && (!bestT || unitValue(u) - 0.3 * n > unitValue(bestT) - 0.3 * (bestD.c.energy || 0))) { bestT = u; bestD = x; } }); });
      G.cardsHint = p.hand; var di = await choose(G, pi, ctx.srcName, 'Discard a card (its Energy cost is dealt as damage)', p.hand.map(function (x) { return x.c.name + ' (' + (x.c.energy || 0) + ')'; }), false, p.hand.indexOf(bestD));
      var d = p.hand[di != null ? di : p.hand.indexOf(bestD)] || bestD; p.hand.splice(p.hand.indexOf(d), 1); p.trash.push(d);
      var n = d.c.energy || 0; log(G, p.name + ' discard' + (pi === 0 ? '' : 's') + ' ' + d.c.name + ' (' + n + ').', pi); await discarded(G, pi);
      var all = G.units.filter(function (u) { return u.loc !== 'base' && !(u.ctrl !== pi && (u.shrouded || u.c.P.untargetable)); }); if (!all.length || !n) return;
      var auto = bestT && all.indexOf(bestT) >= 0 ? bestT : all.filter(function (u) { return u.ctrl !== pi; }).sort(function (a, b) { return unitValue(b) - unitValue(a); })[0] || all[0];
      var id = await ask(G, pi, { type: 'target', title: ctx.srcName, text: 'Deal ' + n + ' to a unit at a battlefield', cands: all.map(function (u) { return u.uid; }), optional: false, auto: auto.uid });
      var t = all.filter(function (u) { return u.uid === id; })[0] || auto; t.damage += n + voidBonus(G, t); log(G, ctx.srcName + ' deals ' + n + ' to ' + t.c.name + '.', pi); await checkDeaths(G);
    },
    akaliPing: async function (G, pi, e, tg, ctx) {   // Akali, Deadly Weapon: when I move, may deal 1 (2 if empowered) to a unit at the battlefield I moved to
      var me = ctx.src; if (!me || me.loc === 'base') return;
      var n = me.empowered ? 2 : 1, foes = unitsAt(G, me.loc, opp(pi)).filter(function (u) { return !u.shrouded && !u.c.P.untargetable; }); if (!foes.length) return;
      var kill = foes.filter(function (u) { return might(u) - u.damage <= n; }), w = (kill.length ? kill : foes).slice().sort(function (a, b) { return unitValue(b) - unitValue(a); })[0];
      var id = await ask(G, pi, { type: 'target', title: me.c.name, text: 'Deal ' + n + ' to a unit here?', cands: foes.map(function (u) { return u.uid; }), optional: true, auto: w.uid });
      var t = foes.filter(function (u) { return u.uid === id; })[0]; if (!t) return;
      t.damage += n + voidBonus(G, t); log(G, me.c.name + ' deals ' + n + ' to ' + t.c.name + '.', pi); await checkDeaths(G);
    },
    tempIfNotTurn: async function (G, pi, e, tg, ctx) { if (ctx.src && G.active !== pi) { ctx.src.kwx = Object.assign({}, ctx.src.kwx || {}, { temporary: true }); log(G, ctx.src.c.name + ' has Temporary (played on the opponent\'s turn).', pi); } },
    banishPlayTop: async function (G, pi, e, tg, ctx) {   // Clocktower Guardian: banish the top card; you may play it ignoring its Energy cost
      var p = G.players[pi]; if (!p.deck.length) return;
      var top = p.deck.shift(); log(G, ctx.srcName + ' banishes ' + top.c.name + ' from the top of the deck.', pi); zedBanish(G, pi);
      if (top.c.type === 'Unit') { await playFree(G, pi, top, 'base', ctx.srcName); return; }
      if (top.c.type === 'Gear') { p.gear.push({ iid: top.iid, c: top.c, ex: !!top.c.P.entersExhausted, loc: 'base' }); log(G, ctx.srcName + ': ' + p.name + ' play' + (pi === 0 ? '' : 's') + ' ' + top.c.name + ' for free.', pi); return; }
      if (top.c.type === 'Spell') { var ev = evalEffects(G, pi, top.c.P.spell || [], { src: null, loc: null }); if (ev.good && ev.value > 0) { log(G, ctx.srcName + ': ' + p.name + ' cast' + (pi === 0 ? '' : 's') + ' ' + top.c.name + ' for free.', pi); await resolveEffects(G, pi, top.c.P.spell, { src: null, loc: null, targets: ev.targets, srcName: top.c.name }); } }
    }
  });
  Object.assign(OPS_VALUE, {
    herd: function (G, pi) { return unitsOf(G, pi).length > 1 ? (G.showdownAt != null ? 2.5 : 0.6) : 0; },
    recycleSelf: function () { return 0; },
    scoreIfEmpowered: function () { return 0; },
    getExcited: function (G, pi) {
      var p = G.players[pi], best = 0;
      G.units.forEach(function (u) { if (u.ctrl === pi || u.loc === 'base') return; p.hand.forEach(function (x) { var n = x.c.energy || 0; if (n >= might(u) - u.damage) best = Math.max(best, unitValue(u) + 1 - 0.3 * n); }); });
      return best - 0.8;
    },
    akaliPing: function () { return 0.8; }, tempIfNotTurn: function () { return 0; }, banishPlayTop: function () { return 2; }, nexus: function () { return 0; }, scorePoint: function () { return 14; }, plazaWin: function () { return 0; }
  });
  // Realm of Death: enemy -2, friendly +2, then they deal their Mights to each other. Best pair for the AI.
  function realmPick(G, pi) {
    var fs = candidates(G, pi, { op: 'might', n: 1, t: T('friendly') }, {}), es = candidates(G, pi, { op: 'deal', n: 1, t: T('enemy') }, {}), best = null;
    fs.forEach(function (f) { es.forEach(function (e) {
      var mf = might(f) + 2, me = Math.max(0, might(e) - 2), eDies = e.damage + mf >= me && mf > 0, fDies = f.damage + me >= mf && me > 0;
      var v = (eDies ? unitValue(e) + 1 : 0.3) - (fDies ? unitValue(f) : 0);
      if (!best || v > best.value) best = { f: f, e: e, value: v };
    }); });
    return best;
  }
  OPS.realmDuel = async function (G, pi, e, tg, ctx) {
    var b = realmPick(G, pi), p = G.players[pi];
    var fs = candidates(G, pi, { op: 'might', n: 1, t: T('friendly') }, {}), es = candidates(G, pi, { op: 'deal', n: 1, t: T('enemy') }, {});
    if (!fs.length || !es.length) { log(G, ctx.srcName + ': needs a friendly and an enemy unit.', pi); return; }
    var eid = await ask(G, pi, { type: 'target', title: ctx.srcName, text: 'Choose an enemy unit (-2 Might this turn)', cands: es.map(function (u) { return u.uid; }), optional: false, auto: b ? b.e.uid : es[0].uid });
    var en = es.filter(function (u) { return u.uid === eid; })[0] || es[0];
    if (deflectN(en)) { var dfe = deflectN(en); if (anyPowerAvail(p) < dfe) return; payAnyPower(G, pi, dfe, 'Deflect'); log(G, p.name + ' pay' + (pi === 0 ? '' : 's') + ' ' + dfe + ' power to target ' + en.c.name + ' (Deflect ' + dfe + ').', pi); }
    markEnemyChoice(G, pi);
    var fid = await ask(G, pi, { type: 'target', title: ctx.srcName, text: 'Choose a friendly unit (+2 Might this turn) to fight it', cands: fs.map(function (u) { return u.uid; }), optional: false, auto: b ? b.f.uid : fs[0].uid });
    var f = fs.filter(function (u) { return u.uid === fid; })[0] || fs[0];
    en.temp -= 2; f.temp += 2;
    var mf = might(f) + voidBonus(G, en), me = might(en) + voidBonus(G, f);
    en.damage += mf; f.damage += me;
    log(G, ctx.srcName + ': ' + en.c.name + ' gets -2, ' + f.c.name + ' +2, and they deal ' + me + ' and ' + mf + ' to each other.', pi);
    await checkDeaths(G);
  };
  OPS_VALUE.realmDuel = function (G, pi) { var b = realmPick(G, pi); return b ? b.value : -1; };
  Object.assign(CARD_SCRIPTS, {
    // Sett
    settbrawler: { sim: 'all', play: [{ op: 'buff', t: { sel: 'self' } }], conquerFx: [{ op: 'buff', t: { sel: 'self' } }],
      unitAct: { label: 'Spend my buff: +4 Might this turn', energy: 0, power: 0, domain: 'Body', exhaust: false, req: function (G, u) { return u.buff ? null : 'Needs a buff to spend.'; }, effs: [{ op: 'spendBuffMight', n: 4 }] } },
    calltoglory: { sim: 'all', costMod: function (G, pi) { return G.units.some(function (u) { return u.ctrl === pi && u.buff; }) ? -99 : 0; }, effs: [{ op: 'spendBuffCost' }, { op: 'might', n: 3, t: T('any') }] },
    fioravictorious: { sim: 'all', mightyKw: { deflect: true, ganking: true, shield: 1 } },
    showstopper: { sim: 'all', effs: [{ op: 'buff', t: T('friendly', 'inbase') }, { op: 'moveUnit', t: { sel: 'it' } }] },
    pillagedarmory: { sim: 'all', gearPlayFx: [{ op: 'buff', t: T('friendly') }], gearConquerFx: [{ op: 'buff', t: T('friendly') }] },
    gravesblastingthrough: { sim: 'all', noCombatDamage: true, attackFx: [{ op: 'blastMight' }], defendFx: [{ op: 'blastMight' }] },
    repulse: { sim: 'all', counter: { targetsFriendly: true } },
    kennenkeeperofbalance: { sim: 'all', play: [{ op: 'payStun' }], attackFx: [{ op: 'payStun' }],
      bonusMight: function (G, u) { return u.loc !== 'base' && unitsAt(G, u.loc, opp(u.ctrl)).some(function (v) { return v.stun; }) ? 2 : 0; } },
    monasteryofhirana: { sim: 'all', bfconquer: [{ op: 'spendBuffDraw' }] },
    // Ornn
    clockworkkeeper: { sim: 'all', play: [{ op: 'payDraw', domain: 'Calm' }] },
    sealoffocus: { sim: 'all', addPower: 'Calm', gearActs: [{ label: 'Exhaust: add 1 Calm power now (it is also used automatically when you pay)', timing: 'reaction', run: function (G, pi) { var p = G.players[pi]; p.poolDom = p.poolDom || {}; p.poolDom.Calm = (p.poolDom.Calm || 0) + 1; log(G, 'Seal of Focus adds 1 Calm power (until end of turn).', pi); } }] },
    pitcrew: { sim: 'all', readyOnGearPlay: true },
    porosnax: { sim: 'all', gearActs: [{ label: '1 energy + 1 Calm power, exhaust, kill this: draw 1', energy: 1, power: 1, domain: 'Calm', killSelf: true, effs: [{ op: 'draw', n: 1 }],
      aiValue: function (G, pi) { var p = G.players[pi]; if (OFF.porosnax) return -1; return p.hand.length <= 1 ? 2.6 : p.hand.length <= 2 && !G.aiPreAttack ? 2.2 : 0; } }] },   // crack it when low on cards (cost already counted)
    ornnblacksmith: { sim: 'all', play: [{ op: 'lookGear', n: 4 }], holdFx: [{ op: 'lookGear', n: 4 }] },
    aspiringengineer: { sim: 'all', play: [{ op: 'recurGear' }] },
    spritefountain: { sim: 'all',   // its play effect is parsed from the card text
      gearDeathknell: [{ op: 'token', count: 1, ready: true, might: 3, name: 'Sprite', kw: { temporary: true }, here: false }] },
    plazaguardian: { sim: 'all', costMod: function (G, pi) { var p = G.players[pi]; return -(p.gear.length + unitsOf(G, pi).reduce(function (s2, u) { return s2 + u.equips.length; }, 0)); } },
    // Vex
    embermonk: { sim: 'all', hiddenPlayMight: true },
    lifefromstone: { sim: 'all', requires: function (G, pi) { return unitsOf(G, pi).some(function (u) { return !u.ex; }) ? null : 'You need a ready friendly unit to exhaust.'; }, effs: [{ op: 'exhaustCost' }, { op: 'draw', n: 1 }, { op: 'channel', n: 1 }] },
    khazixmutatinghorror: { sim: 'all', attackFx: [{ op: 'khazix' }], defendFx: [{ op: 'khazix' }] },
    bandletree: { sim: 'all' },
    bootsofswiftness: { sim: 'all', grantKw: { ganking: true } },   // the card text in our data is cut short: Boots also grant [Ganking]
    // Budapest / Manila 2026 lists
    thegoodstuff: { sim: 'all', holdReturn: true },   // "discard 1, then draw 3" is parsed from the card text
    elnukherd: { sim: 'all', play: [{ op: 'herd' }], hiddenFx: [{ op: 'recycleSelf' }] },
    powernexus: { sim: 'all', bfhold: [{ op: 'nexus' }] },
    thegrandplaza: { sim: 'all', bfhold: [{ op: 'plazaWin' }] },
    nasusascended: { sim: 'all', unitAct: { label: 'Empower (8 energy)', energy: 8, power: 0, domain: 'Calm', exhaust: false, req: function (G, u) { return u.empowered ? 'Already empowered.' : null; }, effs: [{ op: 'empowerSelf' }] },
      conquerFx: [{ op: 'scoreIfEmpowered' }] },
    retreat: { sim: 'all', effs: [{ op: 'tohand', t: T('friendly') }, { op: 'channel', n: 1 }] },
    strigianoracle: { sim: 'all', onExhausted: async function (G, pi, u) { await applyEffect(G, pi, { op: 'predict' }, [], { src: u, srcName: u.c.name }); } },
    rippersbay: { sim: 'all' },   // in the 'tohand' effect
    brittlesteel: { sim: [0], effs: [{ op: 'killGear' }] },
    getexcited: { sim: 'all', effs: [{ op: 'getExcited' }] },
    akalideadlyweapon: { sim: 'all', empoweredMight: 1, moveBfFx: [{ op: 'akaliPing' }],
      unitAct: { label: 'Empower (2 energy + 1 Fury power)', energy: 2, power: 1, domain: 'Fury', exhaust: false, req: function (G, u) { return u.empowered ? 'Already empowered.' : null; }, effs: [{ op: 'empowerSelf' }] } },
    momentarycompanion: { sim: 'all', play: [{ op: 'tempIfNotTurn' }] },
    stalwartgoatherd: { sim: 'all', play: [{ op: 'killGear' }] },
    sneakydeckhand: { sim: 'all', playOpen: true },
    hunterscircle: { sim: [] },   // cost discount for the first unit/gear played there: rarely matters (the AI plays units to base)
    clocktowerguardian: { sim: 'all', play: [{ op: 'predictN', n: 3 }], holdFx: [{ op: 'predictN', n: 3 }], deathknell: [{ op: 'banishPlayTop' }] },
    // Nasus
    findyourcenter: { sim: 'all', costMod: function (G, pi) { return G.players[opp(pi)].points >= 5 ? -2 : 0; }, effs: [{ op: 'draw', n: 1 }, { op: 'channel', n: 1 }] },
    ravenbloomstudent: { sim: 'all', spellMight: 1 },
    timewarp: { sim: 'all', effs: [{ op: 'extraTurn' }], banishSelf: true },
    uncheckedpower: { sim: 'all', effs: [{ op: 'exhaustAllFriendly' }, { op: 'dealAllBf', n: 12 }] },
    hush: { sim: 'all', counter: { minPower: 2 } },
    tombraiderbarbara: { sim: 'all', play: [{ op: 'barbara' }] },
    nasusguardianofknowledge: { sim: 'all', channelOnEnemyDeathHere: true },
    settkingpin: { sim: 'all', bonusMight: function (G, u) { return u.loc === 'base' ? 0 : unitsAt(G, u.loc, u.ctrl).filter(function (v) { return v.buff; }).length; } },
    valleyofidols: { sim: 'all' },
    // Ezreal
    packofwonders: { sim: 'all', gearActs: [{ label: 'Exhaust: return another friendly gear, unit or hidden card to your hand', effs: [{ op: 'bounceOwn' }] }] },
    treasuretrove: { sim: 'all', onLeave: [{ op: 'draw', n: 1 }, { op: 'channel', n: 1 }],
      gearActs: [{ label: '1 Chaos power, exhaust: kill this (draw 1 and channel 1 rune exhausted)', power: 1, domain: 'Chaos', killSelf: true, effs: [{ op: 'draw', n: 1 }, { op: 'channel', n: 1 }] }] },
    anofferyoucantrefuse: { sim: 'all', effs: [{ op: 'offer' }] },
    hardbargain: { sim: 'all', counter: { tax: 2 } },
    bewitchingspirit: { sim: 'all', play: [{ op: 'playerDiscard' }] },
    thelist: { sim: 'all', gearPlayFx: [{ op: 'nameTag' }],
      gearActs: [{ label: 'Exhaust: give a unit with the named tag -2 Might this turn', req: function (G, pi, g) { return !g.namedTag ? 'No tag named.' : !G.units.some(function (u) { return u.ctrl !== pi && (u.c.tags || []).indexOf(g.namedTag) >= 0; }) ? 'No enemy ' + g.namedTag + ' unit in play.' : null; }, effs: [{ op: 'listShrink' }] }] },
    // Fiora
    skystrikesquadron: { sim: 'all', costMod: function (G, pi) { return G.players[pi].gear.some(function (g) { return g.c.supertype !== 'Token'; }) ? -2 : 0; }, play: [{ op: 'returnGearCost' }] },
    portableportal: { sim: 'all', gearPlayFx: [{ op: 'payReadyHere', domain: 'Body' }], gankHere: true },
    fioraworthy: { sim: 'all', readyMighty: true },
    riposte: { sim: 'all', counter: { mightToFriendly: true } },
    hunkerdown: { sim: 'all', effs: [{ op: 'hunker' }] },
    rivendeserter: { sim: 'all', friendExhaustMight: true,
      unitAct: { label: 'Exhaust a friendly unit: ready a unit (once each turn)', energy: 0, power: 0, domain: 'Calm', exhaust: false, exhaustFriendly: true,
        req: function (G, u) { return u.actTurn === G.turnNo ? 'Already used this turn.' : !unitsOf(G, u.ctrl).some(function (x) { return !x.ex; }) ? 'No ready friendly unit to exhaust.' : !G.units.some(function (x) { return x.ex; }) ? 'No exhausted unit to ready.' : null; },
        effs: [{ op: 'ready', t: T('any') }] } },
    poppyparagon: { sim: 'all', play: [{ op: 'poppy' }] },
    kaylejustified: { sim: 'all', bonusMight: function (G, u) { return 2 * (u.empCount || 0); }, empKw: { deflect: 3, ganking: true },
      unitAct: { label: 'Empower (3 energy; up to three times)', energy: 3, power: 0, domain: 'Order', exhaust: false, empower: true,
        req: function (G, u) { return (u.empCount || 0) >= 3 ? 'Already empowered three times.' : null; }, effs: [{ op: 'kayleEmpower' }] } },
    packedamphitheater: { sim: 'all' },
    risenaltar: { sim: 'all' },
    // Volibear
    skysplitter: { sim: 'all', costMod: function (G, pi) { return -unitsOf(G, pi).reduce(function (m, u) { return Math.max(m, might(u)); }, 0); } },
    kadregrintheinfernal: { sim: 'all', play: [{ op: 'drawPerMighty' }] },
    volibearfurious: { sim: 'all', attackFx: [{ op: 'splitDamage', n: 5 }] },
    stormbringer: { sim: 'all', effs: [{ op: 'stormbringer' }] },
    avalanche: { sim: 'all', effs: [{ op: 'avalanche', n: 3 }] },
    seraphicwyvern: { sim: 'all', extraChannel: true },
    minotaurreckoner: { sim: 'all', noMoveToBase: true },
    jaycehammerinhand: { sim: 'all', onBecomeReady: true, clearKw: ['assault', 'deflect', 'ganking'] },
    thepapertree: { sim: 'all', bfhold: [{ op: 'channelBoth' }] },
    // Kai'Sa
    smokescreen: { sim: 'all', effs: [{ op: 'shrinkOne', n: 4, t: T('any') }] },
    singularity: { sim: 'all', effs: [{ op: 'deal', n: 6, t: T('any'), opt: true }, { op: 'deal', n: 6, t: T('any', null, { notIt: true }), opt: true }] },
    theempyrean: { sim: 'all', play: [{ op: 'empyrean' }] },
    perfectexecution: { sim: [0], effs: [{ op: 'ready', t: T('any') }, { op: 'assault', n: 3, t: { sel: 'it' } }] },
    temporalbreach: { sim: 'all', effs: [{ op: 'blink', t: T('any') }] },
    eagerapprentice: { sim: 'all', apprentice: true },
    foxfire: { sim: 'all', effs: [{ op: 'foxFire' }] },
    frozenfortress: { sim: 'all' }
  });
  Object.assign(LEGEND_SCRIPTS, {
    setttheboss: { flags: { settSave: true }, on: { conquer: async function (G, pi) { var L = G.players[pi].legend; if (L.exhausted) { L.exhausted = false; L.used = {}; log(G, L.c.name + ' readies (conquer).', pi); } } } },
    fioragrandduelist: { flags: { legendMighty: true } },
    ornnfirebelowthemountain: { flags: { autoPower: 'gear' }, acts: [{ label: 'Exhaust: add 1 power (any domain) for gear only (playing gear or gear abilities)', energy: 0, exhaust: true, timing: 'reaction', effs: [],
      pay: function (G, pi) { var p = G.players[pi]; p.poolPowerGear = (p.poolPowerGear || 0) + 1; log(G, 'Ornn adds 1 power for gear this turn.', pi); } }] },
    ezrealprodigalexplorer: { acts: [{ label: 'Exhaust: draw 1 (after choosing enemy units or gear twice this turn)', energy: 0, exhaust: true, timing: 'reaction', effs: [{ op: 'draw', n: 1 }],
      req: function (G, pi) { var e = G.enemyChosen && G.enemyChosen[pi]; return e && e.turn === G.turnNo && e.n >= 2 ? null : 'Choose enemy units or gear twice this turn with spells or unit abilities first.'; } }] },
    volibearrelentlessstorm: { flags: { legendPlayMighty: true } },
    nasuscuratorofthesands: { flags: { nasusReady: true } },
    dianascornofthemoon: { flags: { autoEnergy: 'showdown' } },
    // Lux: when you play a spell that costs 5 energy or more, draw 1.
    luxladyofluminosity: { on: { playSpell: async function (G, pi, ctx) { if (ctx.spellCard && (ctx.spellCard.energy || 0) >= 5) { drawOne(G, pi); log(G, G.players[pi].legend.c.name + ': a 5+ cost spell, draw 1.', pi); } } } },
    // Ahri: enemy attackers at a battlefield you control get -1 Might this turn (minimum 1) - in combatInner.
    ahrininetailedfox: { flags: { ahriShrink: true } },
    // Teemo: pay 1 energy to hide instead of a rune (in hideSpots / hideCard); 1 energy, exhaust: a Teemo unit to hand.
    teemoswiftscout: { flags: { hideEnergy: true }, acts: [{ label: '1 energy, exhaust: put a Teemo unit you own into your hand from your Champion Zone or the board', energy: 1, exhaust: true, timing: null, effs: [{ op: 'teemoReturn' }],
      req: function (G, pi) { var p = G.players[pi]; return (p.champion && /^Teemo/.test(p.champion.c.name)) || G.units.some(function (u) { return u.owner === pi && !u.dead && !u.token && /^Teemo/.test(u.c.name); }) ? null : 'No Teemo unit to return.'; } }] },
    // Jinx: at the start of your Beginning Phase, draw 1 if you have one or fewer cards in hand - in startTurn.
    jinxloosecannon: { flags: { jinxDraw: true } },
    // Yasuo: 2 energy, exhaust: move a friendly unit to or from its base (the unit may be exhausted).
    yasuounforgiven: { acts: [{ label: '2 energy, exhaust: move a friendly unit to or from its base', energy: 2, exhaust: true, timing: null, effs: [{ op: 'yasuoMove' }] }] },
    // Lillia: 4 energy, exhaust: play a ready 3 Might Sprite with Temporary; 1 energy less per friendly Temporary unit.
    lilliabashfulbloom: { acts: [{ label: 'Play a ready 3 Might Sprite (Temporary); 1 energy less per friendly Temporary unit', energy: 4, exhaust: true, timing: null,
      energyFn: function (G, pi) { return Math.max(0, 4 - G.units.filter(function (u) { return u.ctrl === pi && !u.dead && kwOf(u).temporary; }).length); },
      effs: [{ op: 'token', count: 1, ready: true, might: 3, name: 'Sprite', kw: { temporary: true }, here: false }] }] },
    // Kha'Zix: win a combat -> 1 XP (parsed); spend 1 XP: buff a unit; spend 2 XP: move an exhausted friendly unit from a battlefield to base.
    khazixvoidreaver: { acts: [
      { label: 'Spend 1 XP: buff a friendly unit', energy: 0, exhaust: true, timing: 'reaction', effs: [{ op: 'buff', t: T('friendly') }],
        req: function (G, pi) { return G.players[pi].xp >= 1 ? null : 'Needs 1 XP.'; }, pay: function (G, pi) { G.players[pi].xp -= 1; } },
      { label: 'Spend 2 XP: move an exhausted friendly unit from a battlefield to its base', energy: 0, exhaust: true, timing: 'reaction', effs: [{ op: 'tobase', t: T('friendly', 'bf') }],
        req: function (G, pi) { return G.players[pi].xp >= 2 ? null : 'Needs 2 XP.'; }, pay: function (G, pi) { G.players[pi].xp -= 2; } }] },
    // Jhin: when you play a spell after spending 4+ energy on it, banish it; at four banished, trash them, channel 4 runes and draw 1.
    jhinvirtuoso: { on: { playSpell: async function (G, pi, ctx) {
      var p = G.players[pi], c = ctx.spellCard; if (!c || !(p.lastSpellEnergy >= 4)) return; p.lastSpellEnergy = 0;
      var x = p.trash.filter(function (t) { return t.c === c; }).pop(); if (!x) return;
      p.trash.splice(p.trash.indexOf(x), 1); p.jhinBanished = (p.jhinBanished || []).concat([x]);
      log(G, 'Jhin banishes ' + c.name + ' (' + p.jhinBanished.length + '/4).', pi);
      if (p.jhinBanished.length >= 4) {
        p.jhinBanished.splice(0).forEach(function (t) { p.trash.push(t); });
        var got = channel(G, pi, 4); drawOne(G, pi); log(G, 'Jhin: four spells, so they go to the trash; channel ' + got + ' runes and draw 1.', pi);
      }
    } } },
    // Zed: banish a card you own -> empower me; [Action] disempower me, exhaust: discard 1, then draw 1.
    // Lucian, Purifier: your Equipment each give [Assault] (equipped units get Assault 1 per Equipment).
    lucianpurifier: { flags: { equipAssault: true } },
    // Jax, Grandmaster at Arms: 1 energy, exhaust: attach a detached Equipment you control to a unit you control.
    // (Second ability, moving an attached Equipment, is not simulated.)
    jaxgrandmasteratarms: { acts: [{ label: '1 energy: attach a detached Equipment you control to a unit you control', energy: 1, exhaust: true, timing: null, effs: [{ op: 'forgeAttach' }],
      req: function (G, pi) { return G.players[pi].gear.some(function (g) { return g.c.P.equip; }) ? (unitsOf(G, pi).length ? null : 'No unit to attach to.') : 'No detached Equipment.'; } }] },
    zedmasterofshadows: { flags: { zedLegend: true }, acts: [{ label: 'Disempower me: discard 1, then draw 1', energy: 0, exhaust: true, timing: 'action', effs: [{ op: 'loot' }],
      req: function (G, pi, L) { return L.empowered ? (G.players[pi].hand.length ? null : 'No card to discard.') : 'Zed is not empowered.'; }, pay: function (G, pi) { G.players[pi].legend.empowered = false; } }] },
    // Mel: when you empower something else, empower me; disempower me, exhaust: a unit at a battlefield gets -2 Might this turn.
    melsoulsreflection: { flags: { melLegend: true }, acts: [{ label: 'Disempower me: give a unit at a battlefield -2 Might this turn', energy: 0, exhaust: true, timing: 'reaction', effs: [{ op: 'might', n: -2, t: T('enemy', 'bf') }],
      req: function (G, pi, L) { return L.empowered ? null : 'Mel is not empowered.'; }, pay: function (G, pi) { G.players[pi].legend.empowered = false; } }] },
    // Vi: when you conquer with 3+ excess damage, you may exhaust me to ready a unit.
    vipiltoverenforcer: { on: { conquer: async function (G, pi, ctx) {
      var L = G.players[pi].legend, x = G.excess;
      if (L.exhausted || !x || x.turn !== G.turnNo || x.pi !== pi || x.bi !== ctx.loc || x.n < 3) return;
      var ex = unitsOf(G, pi).filter(function (u) { return u.ex; }).sort(function (a, b) { return might(b) - might(a); });
      if (!ex.length || !(await confirm(G, pi, L.c.name, '3+ excess damage: exhaust Vi to ready ' + ex[0].c.name + '?', true))) return;
      L.exhausted = true; ex[0].ex = false; log(G, 'Vi readies ' + ex[0].c.name + ' (3+ excess damage).', pi);
    } } },
    // Poppy: hold -> 1 XP (parsed); spend 3 XP, exhaust: draw 1.
    poppykeeperofthehammer: { acts: [{ label: 'Spend 3 XP: draw 1', energy: 0, exhaust: true, timing: null, effs: [{ op: 'draw', n: 1 }],
      req: function (G, pi) { return G.players[pi].xp >= 3 ? null : 'Needs 3 XP.'; }, pay: function (G, pi) { G.players[pi].xp -= 3; } }] },
    // Jarvan IV: when you play a Deploy gear, you may exhaust me and pay 1 power to move a friendly unit to that battlefield.
    jarvanivexemplarofdemacia: { on: { deployGear: async function (G, pi, ctx) {
      var L = G.players[pi].legend, p = G.players[pi], bi = ctx.loc; if (L.exhausted || bi == null || bi === 'base' || anyPowerAvail(p) < 1) return;
      var us = unitsOf(G, pi).filter(function (u) { return u.loc !== bi; }).sort(function (a, b) { return might(b) - might(a); });
      if (!us.length || !(await confirm(G, pi, L.c.name, 'Exhaust Jarvan IV and pay 1 power to move ' + us[0].c.name + ' to ' + locName(G, bi) + '?', G.active === pi && !us[0].ex))) return;
      L.exhausted = true; payAnyPower(G, pi, 1, L.c.name); log(G, 'Jarvan IV moves ' + us[0].c.name + ' to ' + locName(G, bi) + '.', pi);
      await effectMove(G, us[0], bi);
    } } },
    kaisadaughterofthevoid: { flags: { autoPower: 'spell' }, acts: [{ label: 'Exhaust: add 1 power (any domain) for spells only', energy: 0, exhaust: true, timing: 'reaction', effs: [],
      pay: function (G, pi) { var p = G.players[pi]; p.poolPowerSpell = (p.poolPowerSpell || 0) + 1; log(G, "Kai'Sa adds 1 power for spells this turn.", pi); } }] }
  });

  /* ---------------- Ivern (Unleashed) and the Calm/Order backlog ---------------- */
  // Bird, Cat, Dog and Poro ("pets"): Ivern's legend turns a battlefield into Brush, where pets and Ivern units get +1 Might.
  var PET_TAGS = ['Bird', 'Cat', 'Dog', 'Poro'];
  function tagsOf(u) { return (u.c.tags || []).concat(u.extraTags || []); }
  function isPet(u) { var t = tagsOf(u); return PET_TAGS.some(function (x) { return t.indexOf(x) >= 0; }); }
  function petCard(c) { return PET_TAGS.some(function (x) { return (c.tags || []).indexOf(x) >= 0; }); }
  function petTagCount(G, pi) {
    var seen = {};
    G.units.forEach(function (u) { if (u.ctrl === pi && !u.dead) tagsOf(u).forEach(function (t) { if (PET_TAGS.indexOf(t) >= 0) seen[t] = 1; }); });
    return Object.keys(seen).length;
  }
  function missingPetTags(G, pi) {
    var seen = {};
    G.units.forEach(function (u) { if (u.ctrl === pi && !u.dead) tagsOf(u).forEach(function (t) { seen[t] = 1; }); });
    return PET_TAGS.filter(function (t) { return !seen[t]; });
  }
  var BRUSH = { name: 'Brush', type: 'Battlefield', supertype: 'Token', domain: ['Colorless'], energy: 0, power: 0, rich: '', plain: 'Bird, Cat, Dog, Poro, and Ivern units have +1 Might here.', tags: [],
    P: { lines: [{ text: 'Bird, Cat, Dog, Poro, and Ivern units have +1 Might here.', sim: true }], kw: {}, trig: {}, spell: [], legendActs: [], legendTrig: {} } };
  function brushBonus(u) {
    var G0 = u.G; if (!G0 || u.loc === 'base' || !G0.bfs[u.loc] || G0.bfs[u.loc].c !== BRUSH) return 0;
    return isPet(u) || tagsOf(u).indexOf('Ivern') >= 0 ? 1 : 0;
  }
  // Brush synergy of a player's board: pets and Ivern units, minus the other side's.
  function brushEdge(G, pi) { return G.units.reduce(function (s, u) { return s + (u.dead ? 0 : (isPet(u) || tagsOf(u).indexOf('Ivern') >= 0 ? (u.ctrl === pi ? 1 : -1) : 0)); }, 0); }
  async function ivernBrush(G, pi, ctx) {
    var L = G.players[pi].legend, bi = ctx.loc;
    if (L.exhausted || bi == null || bi === 'base' || !G.bfs[bi] || G.bfs[bi].c === BRUSH) return;
    var own = bi === pi, hasText = (G.bfs[bi].c.P.lines || []).length > 0, edge = brushEdge(G, pi);
    var want = edge > 0 && !(own && hasText && edge <= 3);
    // Battlefields that pay off whoever holds them are worth more than +1 Might (Reckoner's Arena re-triggers conquer effects such as Ivern - Friend to All's point).
    if (['reckonersarena', 'groveofthegodwillow', 'powernexus', 'thegrandplaza'].indexOf(norm(G.bfs[bi].c.name)) >= 0) want = false;
    if (!(await confirm(G, pi, L.c.name, 'Exhaust Ivern to replace ' + bfName(G, bi) + ' with a Brush battlefield (pets and Ivern units +1 Might there)?', want))) return;
    L.exhausted = true; G.bfs[bi].orig = G.bfs[bi].c; G.bfs[bi].c = BRUSH;
    log(G, 'Ivern turns ' + G.bfs[bi].orig.name + ' into Brush.', pi);
  }
  // "It can be swapped back when scored": the scorer may restore the original battlefield (AI: when Brush helps the other side more).
  async function brushScored(G, pi, bi) {
    var b = G.bfs[bi]; if (!b || b.c !== BRUSH || !b.orig) return;
    if (!(await confirm(G, pi, 'Brush', 'Swap Brush back to ' + b.orig.name + '?', brushEdge(G, pi) < 0))) return;
    b.c = b.orig; b.orig = null; log(G, G.players[pi].name + ' swap' + (pi === 0 ? '' : 's') + ' Brush back to ' + b.c.name + '.', pi);
  }
  // Blossoming Dreamroot: when you win a combat at its battlefield, draw 1.
  async function dreamroot(G, pi, bi) {
    G.players[pi].gear.filter(function (g) { return g.loc === bi && g.c.P.dreamroot; }).forEach(function (g) { drawOne(G, pi); log(G, g.c.name + ': won a combat here, draw 1.', pi); });
  }
  // Dockside Lock-Up: when you hold its battlefield, kill it to play the banished card ignoring its cost.
  async function lockUpHold(G, pi, bi) {
    var p = G.players[pi], gs = p.gear.filter(function (g) { return g.loc === bi && g.c.P.lockUp && g.locked; });
    for (var i = 0; i < gs.length; i++) {
      var g = gs[i], lc = g.locked;
      if (!(await confirm(G, pi, g.c.name, 'Kill Dockside Lock-Up to play ' + lc.c.name + ' for free?', true))) continue;
      p.gear.splice(p.gear.indexOf(g), 1); p.trash.push(g); g.locked = null;
      log(G, g.c.name + ' is killed: ' + p.name + ' play' + (pi === 0 ? '' : 's') + ' ' + lc.c.name + ' for free.', pi);
      var u = makeUnit(G, pi, lc.c, lc.iid, bi, false, false); u.owner = lc.owner; updateControl(G); await unitEntered(G, pi, u, 'banish');
    }
  }
  // Radiance additions for Calm/Order decks
  Object.assign(OPS, {
    hideout: async function (G, pi) { G.players[pi].hideoutTurn = G.turnNo; log(G, "Firelights' Hideout: the next unit you play this turn has Accelerate.", pi); },
    ahriConf: async function (G, pi, e, tg, ctx) { var me = ctx.src; if (me && !me.dead && unitsAt(G, me.loc, opp(pi)).length) { me.temp += 1; log(G, me.c.name + ' reduced an enemy\'s Might: +1 Might this turn.', pi); } },
    cosmicVista: async function (G, pi, e, tg, ctx) { if (!G.players[pi].runeDeck.length) addPoints(G, pi, 1, 'Cosmic Vista'); }
  });
  Object.assign(OPS_VALUE, { hideout: function () { return 0.5; }, cosmicVista: function (G, pi) { return G.players[pi].runeDeck.length ? 0 : 14; } });
  Object.assign(CARD_SCRIPTS, {
    entrenchedboar: { sim: 'all', boarReady: true },
    durandmemorial: { sim: 'all' },
    firelightshideout: { sim: 'all', bfconquer: [{ op: 'hideout' }] },
    cosmicvista: { sim: 'all', bfhold: [{ op: 'cosmicVista' }] },
    blossomingdreamroot: { sim: 'all', dreamroot: true },
    svellsongur: { sim: 'all', svell: true },   // copies the host's triggered abilities (its static text is not copied)
    docksidelockup: { sim: 'all', lockUp: true },
    ahriconfident: { sim: 'all', attackFx: [{ op: 'ahriConf' }] }
  });
  Object.assign(LEGEND_SCRIPTS, {
    iverngreenfather: { on: { conquer: ivernBrush, hold: ivernBrush } }
  });

  // Effects with a value only known when they resolve: { op: 'might', n: <estimate>, dyn: fn(G, pi, ctx) }.
  function playUnitFrom(G, pi, card, title) { return playFree(G, pi, card, 'base', title); }
  async function payPowerOpt(G, pi, dom, title, text, want) {
    var p = G.players[pi]; if (!canPay(p, 0, 1, [dom])) return false;
    if (!(await confirm(G, pi, title, text, want))) return false;
    pay(G, pi, 0, 1, [dom]); return true;
  }
  // Fox-Fire: kill any number of units at one battlefield with total Might 4 or less (AI: best-value set of enemy units)
  function foxPick(G, pi) {
    var best = null;
    G.bfs.forEach(function (b, i) {
      var en = unitsAt(G, i, opp(pi)).filter(function (u) { return !u.dead; }).slice(0, 10), n = en.length;
      for (var m = 1; m < (1 << n); m++) {
        var tot = 0, val = 0, set = [];
        for (var j = 0; j < n; j++) if (m & (1 << j)) { tot += might(en[j]); val += unitValue(en[j]); set.push(en[j]); }
        if (tot <= 4 && (!best || val > best.val)) best = { i: i, set: set, val: val };
      }
    });
    return best;
  }
  Object.assign(OPS_VALUE, { foxFire: function (G, pi) { var b = foxPick(G, pi); return b ? b.val * 0.6 : 0; } });
  Object.assign(OPS, {
    foxFire: async function (G, pi, e, tg, ctx) {
      var b = foxPick(G, pi); if (!b) { log(G, (ctx.srcName || 'Fox-Fire') + ': no enemy units to kill.', pi); return; }
      log(G, (ctx.srcName || 'Fox-Fire') + ' kills ' + b.set.map(function (u) { return u.c.name; }).join(', ') + '.', pi);
      for (var k = 0; k < b.set.length; k++) await killUnit(G, b.set[k], ctx.srcName || 'Fox-Fire');
    },
  });
  Object.assign(OPS, {
    ivernTag: async function (G, pi, e, tg, ctx) {
      var u = ctx.src; if (!u || u.dead) return;
      var miss = missingPetTags(G, pi), opts = miss.length ? miss : PET_TAGS;
      var k = await choose(G, pi, ctx.srcName, 'Choose a tag for Ivern', opts, false, 0);
      u.extraTags = [opts[k || 0]]; log(G, u.c.name + ' gains the ' + opts[k || 0] + ' tag.', pi);
    },
    ivernScore: async function (G, pi, e, tg, ctx) {
      if (petTagCount(G, pi) >= 4) addPoints(G, pi, 1, (ctx.srcName || 'Ivern') + ' (Bird, Cat, Dog and Poro)');
    },
    ivernLook: async function (G, pi, e, tg, ctx) {
      var p = G.players[pi], top = p.deck.splice(0, 3), units = top.filter(function (x) { return x.c.type === 'Unit'; }), got = null;
      if (units.length) {
        var v = units.map(function (x) { return (x.c.energy || 0) + (x.c.might || 0) + (petCard(x.c) ? 3 : 0); });
        G.cardsHint = units; var k = await choose(G, pi, ctx.srcName, 'Top 3: ' + top.map(function (x) { return x.c.name; }).join(', ') + '. Reveal a unit and draw it?', units.map(function (x) { return x.c.name; }), true, v.indexOf(Math.max.apply(null, v)));
        got = k != null ? units[k] : null;
      }
      if (got) { p.hand.push(got); log(G, ctx.srcName + ': ' + p.name + ' reveal' + (pi === 0 ? '' : 's') + ' and draw' + (pi === 0 ? '' : 's') + ' ' + got.c.name + '.', pi); }
      top.forEach(function (x) { if (x !== got) p.deck.push(x); });
      if (got && petCard(got.c)) await resolveEffects(G, pi, [{ op: 'buff', t: T('friendly') }], { src: ctx.src, loc: ctx.loc, srcName: ctx.srcName });
    },
    daisyStun: async function (G, pi, e, tg, ctx) {
      if (petTagCount(G, pi) < 4) return;
      await resolveEffects(G, pi, [{ op: 'stun', t: T('enemy', 'here') }], { src: ctx.src, loc: ctx.loc, srcName: ctx.srcName });
    },
    stalkingWolf: async function (G, pi, e, tg, ctx) {
      var me = ctx.src, pets = unitsOf(G, pi).filter(function (u) { return u !== me && !u.dead && isPet(u); });
      if (!pets.length) return;
      var w = pets.slice().sort(function (a, b) { return unitValue(a) - unitValue(b); })[0];
      var id = await ask(G, pi, { type: 'target', title: ctx.srcName, text: 'Kill a Bird, Cat, Dog or Poro you control (additional cost)', cands: pets.map(function (u) { return u.uid; }), optional: false, auto: w.uid });
      var k = pets.filter(function (u) { return u.uid === id; })[0] || w, at = k.loc;
      log(G, ctx.srcName + ': ' + k.c.name + ' is killed as the additional cost.', pi);
      await killUnit(G, k);
      if (me && !me.dead && at !== 'base' && at !== me.loc && !unitsAt(G, at, opp(pi)).length) { me.loc = at; log(G, me.c.name + ' is played to ' + bfName(G, at) + '.', pi); if (G.bfs[at].ctrl !== pi) await contest(G, pi, at); }
    },
    recurPet: async function (G, pi, e, tg, ctx) {
      var p = G.players[pi], c = p.trash.filter(function (x) { return x.c.type === 'Unit' && petCard(x.c); });
      if (!c.length) return;
      var v = c.map(function (x) { return (x.c.energy || 0) + (x.c.might || 0); }), x = c[v.indexOf(Math.max.apply(null, v))];
      p.trash.splice(p.trash.indexOf(x), 1); p.hand.push(x); log(G, ctx.srcName + ' returns ' + x.c.name + ' from the trash to hand.', pi);
    },
    poroHerder: async function (G, pi, e, tg, ctx) {
      if (!unitsOf(G, pi).some(function (u) { return u !== ctx.src && tagsOf(u).indexOf('Poro') >= 0; })) return;
      if (ctx.src && !ctx.src.dead && !ctx.src.buff) ctx.src.buff = 1;
      drawOne(G, pi); log(G, ctx.srcName + ': you control a Poro, so it is buffed and you draw 1.', pi);
    },
    reanimPet: async function (G, pi, e, tg, ctx) {   // Undying Loyalty: play a 2-energy, 1-power unit from your trash (pets first)
      var p = G.players[pi], c = p.trash.filter(function (x) { return x.c.type === 'Unit' && (x.c.energy || 0) <= 2 && (x.c.power || 0) <= 1; });
      if (!c.length) return;
      var v = c.map(function (x) { return (x.c.might || 0) + (petCard(x.c) ? 3 : 0); }), x = c[v.indexOf(Math.max.apply(null, v))];
      p.trash.splice(p.trash.indexOf(x), 1); await playUnitFrom(G, pi, x, ctx.srcName);
    },
    affectionate: async function (G, pi, e, tg, ctx) { drawOne(G, pi); log(G, ctx.srcName + ': no damage this turn, draw 1.', pi); },
    turnKw: async function (G, pi, e, tg, ctx) { tg.forEach(function (u) { u.turnKw = { turn: G.turnNo, kw: Object.assign({}, u.turnKw && u.turnKw.turn === G.turnNo ? u.turnKw.kw : {}, e.kw) }; }); log(G, (ctx.srcName || 'Effect') + ' gives ' + tg.map(function (u) { return u.c.name; }).join(', ') + ' ' + Object.keys(e.kw).join(', ') + ' this turn.', pi); },
    avian: async function (G, pi, e, tg, ctx) { var u = tg[0]; if (u.buff) { u.temp += 2; log(G, ctx.srcName + ' gives ' + u.c.name + ' +2 Might this turn.', pi); } else { u.buff = 1; await buffed(G, u); log(G, ctx.srcName + ' buffs ' + u.c.name + '.', pi); } },
    yuumi: async function (G, pi, e, tg, ctx) {
      var me = ctx.src; if (!me || me.dead) return;
      var o = unitsAt(G, me.loc, pi).filter(function (u) { return u !== me; }).sort(function (a, b) { return might(b) - might(a); })[0];
      if (!o) return; o.temp += 3; o.turnKw = { turn: G.turnNo, kw: Object.assign({}, o.turnKw && o.turnKw.turn === G.turnNo ? o.turnKw.kw : {}, { tank: true }) };
      log(G, 'Yuumi gives ' + o.c.name + ' +3 Might and Tank this turn.', pi);
    },
    namePlay: async function (G, pi, e, tg, ctx) {   // Fallen Feline: name the opponent's most-played spell
      var me = ctx.src, o = G.players[opp(pi)], cnt = {};
      (o.deckDef && o.deckDef.cards || []).forEach(function (c) { if (c.type === 'Spell') cnt[c.name] = (cnt[c.name] || 0) + 1; });
      o.hand.forEach(function (x) { if (x.c.type === 'Spell') cnt[x.c.name] = (cnt[x.c.name] || 0) + 3; });
      var n = Object.keys(cnt).sort(function (a, b) { return cnt[b] - cnt[a]; })[0];
      if (me && n) { me.namedSpell = n; log(G, me.c.name + ' names ' + n + '.', pi); }
    },
    readySelfMight: async function (G, pi, e, tg, ctx) { var u = ctx.src; if (!u || u.dead) return; u.ex = false; u.temp += e.n || 0; u.actTurn = G.turnNo; log(G, u.c.name + ' readies' + (e.n ? ' with +' + e.n + ' Might this turn' : '') + '.', pi); },
    drawIfNotAlone: async function (G, pi, e, tg, ctx) { if (!ctx.diedAlone) { drawOne(G, pi); log(G, ctx.srcName + ': it did not die alone, draw 1.', pi); } },
    mightDyn: async function (G, pi, e, tg, ctx) { var n = e.dyn(G, pi, ctx); tg.forEach(function (u) { u.temp += n; }); log(G, (ctx.srcName || 'Effect') + ' gives ' + tg.map(function (u) { return u.c.name; }).join(', ') + ' +' + n + ' Might this turn.', pi); },
    dealDyn: async function (G, pi, e, tg, ctx) { var n = e.dyn(G, pi, ctx); tg.forEach(function (u) { u.damage += n; }); log(G, (ctx.srcName || 'Effect') + ' deals ' + n + ' to ' + tg.map(function (u) { return u.c.name; }).join(', ') + '.', pi); },
    albus: async function (G, pi, e, tg, ctx) {
      var p = G.players[pi], bs = unitsOf(G, pi).filter(function (u) { return u.buff && u !== ctx.src; }).sort(function (a, b) { return (a.loc === 'base' ? 0 : 1) - (b.loc === 'base' ? 0 : 1); });
      var n = 0; for (var i = 0; i < bs.length && p.runeDeck.length; i++) { bs[i].buff = 0; channel(G, pi, 1, true); n++; }
      if (n) log(G, ctx.srcName + ': spend ' + n + ' buff' + (n > 1 ? 's' : '') + ', channel ' + n + ' rune' + (n > 1 ? 's' : '') + ' exhausted.', pi);
    },
    ambessaKill: async function (G, pi, e, tg, ctx) {
      var me = ctx.src; if (!me || me.dead || !me.empowered) return;
      var en = unitsAt(G, me.loc, opp(pi)).filter(function (u) { return might(u, combatRole(G, u)) < might(me, 'att'); }).sort(function (a, b) { return unitValue(b) - unitValue(a); });
      if (en.length) { log(G, me.c.name + ' kills ' + en[0].c.name + '.', pi); await killUnit(G, en[0]); }
    },
    smith: async function (G, pi, e, tg, ctx) {
      var p = G.players[pi], x = p.deck.shift(); if (!x) return;
      if (x.c.type === 'Gear') { p.hand.push(x); log(G, ctx.srcName + ' reveals and draws ' + x.c.name + '.', pi); } else { p.deck.push(x); log(G, ctx.srcName + ' reveals ' + x.c.name + ' and recycles it.', pi); }
    },
    asheBanish: async function (G, pi, e, tg, ctx) {
      var o = G.players[opp(pi)]; if (!o.hand.length) return;
      var x = o.hand.slice().sort(function (a, b) { return ((b.c.energy || 0) + (b.c.power || 0)) - ((a.c.energy || 0) + (a.c.power || 0)); })[0];
      o.hand.splice(o.hand.indexOf(x), 1); o.asheHeld = (o.asheHeld || []).concat([x]);
      log(G, ctx.srcName + ': ' + o.name + ' reveal' + (opp(pi) === 0 ? '' : 's') + ' their hand; ' + x.c.name + ' is banished until they hold.', pi);
    },
    bloodGold: async function (G, pi, e, tg, ctx) { if (ctx.killedCtrl == null) return; addGold(G, pi, ctx.killedCtrl === pi ? 2 : 1, ctx.srcName); },
    legionReady: async function (G, pi, e, tg, ctx) { if (G.playedBy[pi] >= 2 && ctx.src && !ctx.src.dead) { ctx.src.ex = false; log(G, ctx.srcName + ' (Legion) readies.', pi); } },
    legionBuff: async function (G, pi, e, tg, ctx) { if (G.playedBy[pi] >= 2 && ctx.src && !ctx.src.dead && !ctx.src.buff) { ctx.src.buff = 1; log(G, ctx.srcName + ' (Legion) is buffed.', pi); } },
    killFodder: async function (G, pi, e, tg, ctx) {   // Dune Devourer: the optional "kill a friendly unit" that made it cheaper
      if (!ctx.card || !ctx.card.fodderPaid) return;
      var f = unitsOf(G, pi).filter(function (u) { return u !== ctx.src; }).sort(function (a, b) { return unitValue(a) - unitValue(b); })[0];
      if (f) { log(G, ctx.srcName + ': ' + f.c.name + ' is killed (additional cost).', pi); await killUnit(G, f); }
    },
    baseFive: async function (G, pi, e, tg, ctx) { tg.forEach(function (u) { var d = 5 - (u.c.might || 0); u.temp += d; log(G, (ctx.srcName || 'Effect') + ': ' + u.c.name + "'s base Might becomes 5 this turn.", pi); }); },
    buffAllHere: async function (G, pi, e, tg, ctx) { var us = ctx.loc == null ? [] : unitsAt(G, ctx.loc, pi); for (var i = 0; i < us.length; i++) if (!us[i].buff) { us[i].buff = 1; await buffed(G, us[i]); } if (us.length) log(G, ctx.srcName + ' buffs all your units here.', pi); },
    forDemacia: async function (G, pi, e, tg, ctx) {
      var bi = G.showdownAt != null && unitsAt(G, G.showdownAt, pi).length ? G.showdownAt : G.bfs.map(function (b, i) { return i; }).sort(function (a, b) { return unitsAt(G, b, pi).length - unitsAt(G, a, pi).length; })[0];
      if (bi == null) return; var us = unitsAt(G, bi, pi);
      us.forEach(function (u) { u.turnKw = { turn: G.turnNo, kw: Object.assign({}, u.turnKw && u.turnKw.turn === G.turnNo ? u.turnKw.kw : {}, { shield: ((u.turnKw && u.turnKw.turn === G.turnNo && u.turnKw.kw.shield) || 0) + 2 }) }; });
      log(G, ctx.srcName + ': your units at ' + bfName(G, bi) + ' get Shield 2 this turn.', pi);
    },
    mightAll: async function (G, pi, e, tg, ctx) { unitsOf(G, pi).forEach(function (u) { u.temp += e.n; }); log(G, ctx.srcName + ' gives your units +' + e.n + ' Might this turn.', pi); },
    recurAny: async function (G, pi, e, tg, ctx) {
      var p = G.players[pi], c = p.trash.filter(function (x) { return x.c.type === 'Unit' || x.c.type === 'Gear'; });
      if (!c.length) return; var v = c.map(function (x) { return (x.c.energy || 0) + (x.c.might || 0); }), x = c[v.indexOf(Math.max.apply(null, v))];
      p.trash.splice(p.trash.indexOf(x), 1); p.hand.push(x); log(G, ctx.srcName + ' returns ' + x.c.name + ' from the trash to hand.', pi);
    },
    readyLegend: async function (G, pi, e, tg, ctx) { var L = G.players[pi].legend; if (L.exhausted) { L.exhausted = false; L.used = {}; log(G, ctx.srcName + ' readies ' + L.c.name + '.', pi); } },
    entourage: async function (G, pi, e, tg, ctx) {
      var L = G.players[pi].legend, OL = G.players[opp(pi)].legend;
      if (L.exhausted) { L.exhausted = false; L.used = {}; log(G, ctx.srcName + ' readies ' + L.c.name + '.', pi); }
      else if (OL.c && !OL.exhausted) { OL.exhausted = true; log(G, ctx.srcName + ' exhausts ' + OL.c.name + '.', pi); }
    },
    healHere: async function (G, pi, e, tg, ctx) { if (ctx.loc != null) unitsAt(G, ctx.loc, pi).forEach(function (u) { u.damage = 0; }); },
    ksante: async function (G, pi, e, tg, ctx) {
      var me = ctx.src; if (!me || me.dead) return;
      var us = unitsAt(G, me.loc, pi).map(function (u) { return { u: u, s: +kwOf(u).shield || 0 }; }).sort(function (a, b) { return b.s - a.s; });
      if (us.length && us[0].s) { us[0].u.combatShield = (us[0].u.combatShield || 0) + us[0].s; log(G, "K'Sante doubles " + us[0].u.c.name + "'s Shield this turn.", pi); }
    },
    exhaustFriendly: async function (G, pi, e, tg, ctx) {
      var r = unitsOf(G, pi).filter(function (u) { return !u.ex; }).sort(function (a, b) { return unitValue(a) - unitValue(b); });
      if (r.length) await exhaustUnits(G, pi, [r[0]]);
    },
    lastStand: async function (G, pi, e, tg, ctx) { tg.forEach(function (u) { u.temp += might(u); u.kwx = Object.assign({}, u.kwx || {}, { temporary: true }); log(G, ctx.srcName + ' doubles ' + u.c.name + "'s Might this turn; it gains Temporary.", pi); }); },
    selfBuffStack: async function (G, pi, e, tg, ctx) { var u = ctx.src; if (u && !u.dead) { u.buff = (u.buff || 0) + 1; log(G, u.c.name + ' buffs itself (' + u.buff + ' buffs).', pi); } },
    payPowerStun: async function (G, pi, e, tg, ctx) {
      var en = G.units.filter(function (u) { return u.ctrl !== pi && !u.dead && (!e.bf || u.loc !== 'base'); });
      if (!en.length || !(await payPowerOpt(G, pi, e.domain, ctx.srcName, 'Pay 1 ' + e.domain + ' power (additional cost) to stun an enemy unit?', en.some(function (u) { return might(u) >= 3; })))) return;
      await resolveEffects(G, pi, [{ op: 'stun', t: T('enemy', e.bf ? 'bf' : null) }], { src: ctx.src, loc: ctx.loc, srcName: ctx.srcName });
    },
    namiHold: async function (G, pi, e, tg, ctx) { G.players[pi].namiTurn = G.turnNo; },
    meditation: async function (G, pi, e, tg, ctx) {
      var r = unitsOf(G, pi).filter(function (u) { return !u.ex && (G.active !== pi || u.loc === 'base'); }).sort(function (a, b) { return unitValue(a) - unitValue(b); });
      if (r.length && (await confirm(G, pi, ctx.srcName, 'Exhaust ' + r[0].c.name + ' (additional cost) to draw 2 instead of 1?', G.active !== pi || might(r[0]) <= 3))) { await exhaustUnits(G, pi, [r[0]]); drawOne(G, pi); drawOne(G, pi); log(G, ctx.srcName + ': draw 2.', pi); }
      else { drawOne(G, pi); log(G, ctx.srcName + ': draw 1.', pi); }
    },
    partyFavors: async function (G, pi, e, tg, ctx) {
      var o = opp(pi), op = G.players[o], cards = op.hand.length <= 3 || !op.runeDeck.length;
      if (cards) { drawOne(G, pi); drawOne(G, o); log(G, op.name + ' choose' + (o === 0 ? '' : 's') + ' Cards: both players draw 1.', pi); }
      else { channel(G, pi, 1, true); channel(G, o, 1, true); log(G, op.name + ' choose' + (o === 0 ? '' : 's') + ' Runes: both players channel 1 rune exhausted.', pi); }
    },
    peakGuardian: async function (G, pi, e, tg, ctx) {
      var me = ctx.src; if (!me || me.dead) return; if (!me.buff) { me.buff = 1; await buffed(G, me); }
      if (me.loc !== 'base') { var us = unitsAt(G, me.loc, pi).filter(function (u) { return u !== me; }); for (var i = 0; i < us.length; i++) if (!us[i].buff) { us[i].buff = 1; await buffed(G, us[i]); } }
      log(G, ctx.srcName + ' buffs itself' + (me.loc !== 'base' ? ' and your other units here' : '') + '.', pi);
    },
    spendXp3: async function (G, pi, e, tg, ctx) { if (ctx.card && ctx.card.xpPaid) { G.players[pi].xp -= 3; log(G, ctx.srcName + ': spend 3 XP (additional cost).', pi); } },
    rally: async function (G, pi, e, tg, ctx) { G.players[pi].rallyTurn = G.turnNo; log(G, ctx.srcName + ': units you play this turn are buffed.', pi); },
    reinforce: async function (G, pi, e, tg, ctx) {
      var p = G.players[pi], top = p.deck.splice(0, 5), ok = top.filter(function (x) {
        if (x.c.type !== 'Unit') return false; p.payingUnitOrGear = true; var r = canPay(p, Math.max(0, (x.c.energy || 0) - 5), x.c.power || 0, cardDomains(x.c)); p.payingUnitOrGear = false; return r; });
      var got = null;
      if (ok.length) { var v = ok.map(function (x) { return (x.c.energy || 0) + (x.c.might || 0); }); G.cardsHint = ok; var k = await choose(G, pi, ctx.srcName, 'Top 5: banish a unit and play it for 5 energy less?', ok.map(function (x) { return x.c.name; }), true, v.indexOf(Math.max.apply(null, v))); got = k != null ? ok[k] : null; }
      top.forEach(function (x) { if (x !== got) p.deck.push(x); });
      if (got) { p.payingUnitOrGear = true; pay(G, pi, Math.max(0, (got.c.energy || 0) - 5), got.c.power || 0, cardDomains(got.c)); p.payingUnitOrGear = false; await playUnitFrom(G, pi, got, ctx.srcName); }
    },
    remember: async function (G, pi, e, tg, ctx) {
      for (var n = 0; n < 3; n++) {
        var p = G.players[pi], c = p.trash.filter(function (x) { return x.c.type === 'Unit' && (x.c.energy || 0) <= 3 && (x.c.power || 0) <= 1; });
        if (!c.length) return; var v = c.map(function (x) { return (x.c.energy || 0) + (x.c.might || 0); }), x = c[v.indexOf(Math.max.apply(null, v))];
        p.trash.splice(p.trash.indexOf(x), 1); await playUnitFrom(G, pi, x, ctx.srcName);
      }
    },
    rivenShattered: async function (G, pi, e, tg, ctx) { var me = ctx.src; if (!me || me.dead || !me.equips.length) return; await resolveEffects(G, pi, [{ op: 'deal', n: 2 * me.equips.length, t: T('enemy', 'here') }], { src: me, loc: me.loc, srcName: me.c.name }); },
    rousing: async function (G, pi, e, tg, ctx) { var big = G.players[pi].hand.some(function (x) { return (x.c.energy || 0) >= 7; }); await applyEffect(G, pi, { op: 'token', count: big ? 4 : 2, ready: false, might: 1, name: 'Recruit', kw: {}, here: false }, [], ctx); },
    safetyInspector: async function (G, pi, e, tg, ctx) {
      var paid = ctx.card && ctx.card.xpPaid;
      if (paid) { G.players[pi].xp -= 3; log(G, ctx.srcName + ': spend 3 XP (additional cost).', pi); }
      for (var q = 0; q < 2; q++) {
        var who = q === 0 ? opp(pi) : pi; if (who === pi && paid) continue;
        var us = unitsOf(G, who).filter(function (u) { return !u.dead; }).sort(function (a, b) { return unitValue(a) - unitValue(b); });
        if (us.length) { log(G, G.players[who].name + ' must kill ' + us[0].c.name + '.', who); await killUnit(G, us[0]); }
      }
    },
    xpPerUnit: async function (G, pi, e, tg, ctx) { gainXp(G, pi, unitsOf(G, pi).length, ctx.srcName); },
    seraToken: async function (G, pi, e, tg, ctx) { await applyEffect(G, pi, { op: 'token', count: 1, ready: false, might: 1, name: 'Recruit', kw: {}, here: false }, [], ctx); },
    shenHold: async function (G, pi, e, tg, ctx) {
      var me = ctx.src; if (!me || me.dead || unitsAt(G, me.loc, pi).length !== 2) return;
      if (e.score) addPoints(G, pi, 1, ctx.srcName + ' (held with exactly one other unit)'); else { drawOne(G, pi); log(G, ctx.srcName + ': draw 1.', pi); }
    },
    skywardStun: async function (G, pi, e, tg, ctx) { if (G.players[pi].xp >= 6) await resolveEffects(G, pi, [{ op: 'stun', t: T('enemy') }], { src: null, loc: ctx.loc, srcName: ctx.srcName }); },
    solariChief: async function (G, pi, e, tg, ctx) { var u = tg[0]; if (u.stun) { log(G, ctx.srcName + ' kills the stunned ' + u.c.name + '.', pi); await killUnit(G, u); } else { u.stun = 1; log(G, ctx.srcName + ' stuns ' + u.c.name + '.', pi); await stunned(G, pi, [u]); } },
    readyRunes: async function (G, pi, e, tg, ctx) { var rr = G.players[pi].runes.filter(function (r) { return r.ex; }).slice(0, e.n); rr.forEach(function (r) { r.ex = false; }); if (rr.length) log(G, ctx.srcName + ': ready ' + rr.length + ' rune' + (rr.length > 1 ? 's' : '') + '.', pi); },
    standUnited: async function (G, pi, e, tg, ctx) { G.players[pi].standTurn = G.turnNo; },
    retreat: async function (G, pi, e, tg, ctx) { tg.forEach(function (u) { u.retreatTurn = G.turnNo; log(G, ctx.srcName + ': ' + u.c.name + ' will be recalled instead of dying this turn.', pi); }); },
    drawIfLevel: async function (G, pi, e, tg, ctx) { if (G.players[pi].xp >= e.level) { drawOne(G, pi); log(G, ctx.srcName + ' (Level ' + e.level + '): draw 1.', pi); } },
    killGearOpt: async function (G, pi, e, tg, ctx) { if (G.players[opp(pi)].gear.length || G.units.some(function (u) { return u.ctrl !== pi && u.equips.length; })) await OPS.killGear(G, pi, e, tg, ctx); },
    noop: async function () {},
    divide: async function (G, pi, e, tg, ctx) {
      var bi = G.showdownAt != null && unitsAt(G, G.showdownAt, pi).length ? G.showdownAt : null; if (bi == null) return;
      unitsAt(G, bi, pi).forEach(function (u) { u.loc = 'base'; }); updateControl(G); log(G, ctx.srcName + ': your units at ' + bfName(G, bi) + ' return to base.', pi);
    },
    trapBird: async function (G, pi, e, tg, ctx) { var x = G.excess; if (x && x.turn === G.turnNo && x.pi === pi && x.bi === ctx.loc && x.n >= 3) await applyEffect(G, pi, { op: 'token', count: 1, ready: false, might: 1, name: 'Bird', kw: { deflect: 1 }, here: false }, [], ctx); },
    reckoner: async function (G, pi, e, tg, ctx) { var us = unitsAt(G, ctx.loc, pi); for (var i = 0; i < us.length && G.winner == null; i++) await fireUnit(G, us[i], 'conquer'); }
  });
  function losingAt(G, pi, bi) { if (bi == null) return false; var me = unitsAt(G, bi, pi).reduce(function (t, u) { return t + might(u, G.active === pi ? 'att' : 'def'); }, 0), en = unitsAt(G, bi, opp(pi)).reduce(function (t, u) { return t + (u.stun ? 0 : might(u, G.active === pi ? 'def' : 'att')); }, 0); return en > me + 1; }
  function vsFury(G, pi) { var at = G.showdownAt != null ? G.showdownAt : G.combatAt; return at != null && unitsAt(G, at, pi).length && unitsAt(G, at, opp(pi)).some(function (u) { return cardDomains(u.c).indexOf('Fury') >= 0; }) ? at : null; }
  Object.assign(OPS_VALUE, {
    ivernTag: function () { return 0.5; }, ivernScore: function () { return 0; }, ivernLook: function () { return 1.8; }, daisyStun: function () { return 0; },
    stalkingWolf: function () { return -1; }, recurPet: function (G, pi) { return G.players[pi].trash.some(function (x) { return x.c.type === 'Unit' && petCard(x.c); }) ? 1.6 : 0; },
    poroHerder: function (G, pi) { return unitsOf(G, pi).some(function (u) { return tagsOf(u).indexOf('Poro') >= 0; }) ? 3 : 0; },
    reanimPet: function (G, pi) { return G.players[pi].trash.some(function (x) { return x.c.type === 'Unit' && (x.c.energy || 0) <= 2 && (x.c.power || 0) <= 1; }) ? 3 : -5; },
    namePlay: function () { return 0.5; }, albus: function (G, pi) { return Math.min(2, unitsOf(G, pi).filter(function (u) { return u.buff; }).length) * 1.2; },
    asheBanish: function (G, pi) { return G.players[opp(pi)].hand.length ? 2.5 : 0; }, bloodGold: function () { return 0.5; },
    legionReady: function (G, pi) { return G.playedBy[pi] >= 1 ? 1 : 0; }, legionBuff: function (G, pi) { return G.playedBy[pi] >= 1 ? 1 : 0; },
    buffAllHere: function () { return 1.5; }, forDemacia: function (G, pi) { return G.showdownAt != null ? 2 : 0.2; },
    mightAll: function (G, pi) { return G.showdownAt != null || G.aiPreAttack ? unitsOf(G, pi).filter(function (u) { return u.loc !== 'base' || !u.ex; }).length * 1.2 : 0.2; },
    recurAny: function (G, pi) { return G.players[pi].trash.some(function (x) { return x.c.type === 'Unit' || x.c.type === 'Gear'; }) ? 1.6 : 0; },
    readyLegend: function () { return 1; }, entourage: function () { return 1; }, healHere: function () { return 0.3; },
    exhaustFriendly: function () { return -0.5; }, payPowerStun: function () { return 1; }, meditation: function () { return 1.8; }, partyFavors: function () { return 1; },
    peakGuardian: function () { return 2; }, rally: function () { return 0.6; }, reinforce: function () { return 4; },
    remember: function (G, pi) { return G.players[pi].trash.filter(function (x) { return x.c.type === 'Unit' && (x.c.energy || 0) <= 3 && (x.c.power || 0) <= 1; }).slice(0, 3).reduce(function (s, x) { return s + (x.c.energy || 0) + (x.c.might || 0); }, 0) - 4; },
    rousing: function (G, pi) { return G.players[pi].hand.some(function (x) { return (x.c.energy || 0) >= 7; }) ? 6 : 3; },
    safetyInspector: function (G, pi) { return unitsOf(G, opp(pi)).length ? 2 : 0; }, xpPerUnit: function (G, pi) { return 0.3 * unitsOf(G, pi).length; },
    seraToken: function () { return 1.5; }, skywardStun: function () { return 0; }, readyRunes: function () { return 1; }, standUnited: function () { return 0.5; },
    drawIfLevel: function (G, pi, e) { return G.players[pi].xp >= e.level ? 1.6 : 0; }, killGearOpt: function (G, pi) { return G.players[opp(pi)].gear.length ? 1.5 : 0; },
    divide: function (G, pi) { var bi = G.showdownAt; return bi != null && losingAt(G, pi, bi) ? unitsAt(G, bi, pi).reduce(function (t, u) { return t + 0.6 * unitValue(u); }, 0) : -2; }, trapBird: function () { return 0; }, reckoner: function () { return 0; },
    spendXp3: function () { return 0; }, killFodder: function () { return 0; }, noop: function () { return 0; }, rivenShattered: function () { return 0; }, ambessaKill: function () { return 0; },
    smith: function () { return 0.3; }, ksante: function () { return 0; }, namiHold: function () { return 0; }, shenHold: function () { return 0; }, affectionate: function () { return 0; }, drawIfNotAlone: function () { return 0; }, yuumi: function () { return 0; }
  });
  // Values of targeted custom effects (the AI weighs these when choosing plays).
  var TVALUE = {
    turnKw: function (G, pi, e, u) { return u.ctrl === pi ? (G.showdownAt != null && u.loc === G.showdownAt ? 2 : 0.4) : 0; },
    avian: function (G, pi, e, u) { return u.ctrl !== pi ? 0 : u.buff ? (G.showdownAt != null ? 1 : 0.1) : 1.5; },
    mightDyn: function (G, pi, e, u) { return u.ctrl === pi ? 0.25 * e.n : 0; },
    dealDyn: function (G, pi, e, u) { return u.ctrl !== pi && e.dyn && e.dynEst ? (e.dynEst(G, pi, u) >= might(u) - u.damage ? unitValue(u) + 1 : 0) : 0; },
    baseFive: function (G, pi, e, u) { var d = 5 - (u.c.might || 0); return u.ctrl === pi ? Math.max(0, d) * 0.3 : Math.max(0, -d) * 0.4; },
    lastStand: function (G, pi, e, u) { return u.ctrl === pi ? (G.showdownAt != null && u.loc === G.showdownAt ? 0.6 * might(u) : 0.2) : 0; },
    solariChief: function (G, pi, e, u) { return u.ctrl !== pi ? (u.stun ? unitValue(u) + 1 : 2) : 0; },
    retreat: function (G, pi, e, u) { return u.ctrl === pi && G.showdownAt != null && u.loc === G.showdownAt ? 0.5 * unitValue(u) : 0; }
  };
  /* ---------------- Ekko (Radiance): legend Boy Who Shattered Time, Ekko - Revolutionary, Ekko - Ingenious ---------------- */
  // Legend: [Empower] 1 energy, exhaust (only if not empowered). Disempower me, exhaust: the next unit you play this turn costs
  // 2 energy + 1 power (any domain) less and has "Kill me at end of turn" (u.ekkoDoom; killed in endTurn).
  var EKKO = {
    acts: [{
      id: 'empower', label: 'Empower me (1 energy, exhaust)', energy: 1, exhaust: true,
      req: function (G, pi, L) { return L.empowered ? 'Already empowered.' : null; },
      effs: [], pay: function (G, pi, L) { L.empowered = true; log(G, '✦ ' + L.c.name + ' is empowered.', pi); }
    }, {
      id: 'ekko', aiSkip: true, label: 'Disempower me, exhaust: the next unit you play this turn costs 2 energy + 1 power less (it dies at end of turn)', energy: 0, exhaust: true,
      req: function (G, pi, L) { return !L.empowered ? 'Ekko must be empowered first.' : G.players[pi].ekkoNext && G.players[pi].ekkoNext.turn === G.turnNo ? 'Already active this turn.' : null; },
      effs: [], pay: function (G, pi, L) { L.empowered = false; G.players[pi].ekkoNext = { turn: G.turnNo }; log(G, '⏳ ' + L.c.name + ': the next unit played this turn costs 2 energy + 1 power less and dies at end of turn.', pi); }
    }]
  };
  Object.assign(LEGEND_SCRIPTS, { ekkoboywhoshatteredtime: EKKO });
  function ekkoActIdx(G, pi) { var acts = legendActs(G, pi); for (var i = 0; i < acts.length; i++) if (acts[i].id === 'ekko') return i; return -1; }
  // How much the AI minds that a unit played with Ekko's discount dies at end of turn.
  function ekkoDoomCost(G, pi, c, accel) {
    var p = G.players[pi];
    if (c.P.trig.deathknell) return -1;   // it wants to die
    if (norm(c.name) === 'ekkorevolutionary') {   // he rewinds himself out of it if we can still pay discard 1 + 1 energy + Fury after playing him
      var cc = cardCost(c, false, G, pi, 'hand'), fromHand = p.hand.some(function (x) { return x.c === c; });
      if (p.hand.length - (fromHand ? 1 : 0) >= 1 && energyAvail(p) - cc.energy >= 2 && p.runes.some(function (r) { return r.d === 'Fury'; })) return 1.5;
    }
    var body = (c.might || 0) + (c.energy || 0) * 0.3;
    // a blink (Temporal Breach / Chronobreak) after it brings it back as a new object (no "kill me") and replays its play effect
    var left = energyAvail(p) - cardCost(c, accel, G, pi, 'hand').energy;
    var blink = p.hidden.some(function (h) { return norm(h.card.c.name) === 'temporalbreach' && h.turn !== G.turnNo; }) ||
      (left >= 3 && p.hand.some(function (x) { var n = norm(x.c.name); return n === 'temporalbreach' || n === 'chronobreak'; }));
    if (blink) { var pe = evalEffects(G, pi, playEffects(c), { src: null, loc: 'base' }); return 0.5 - (pe.good ? 0.6 * Math.max(0, pe.value) : 0); }
    return (accel || c.P.kw.entersready) ? 0.5 * body : body;
  }
  // Candidate: disempower Ekko, then play this unit from hand / champion zone at the discount.
  function ekkoChoices(G, pi) {
    var p = G.players[pi], L = p.legend, out = [];
    if (!L.c || !L.c.P.script || L.c.P.script !== EKKO || G.active !== pi || G.showdownAt != null) return out;
    var li = ekkoActIdx(G, pi);
    if (li < 0 || !canUseLegend(G, pi, li).ok) return out;
    var saved = p.ekkoNext; p.ekkoNext = { turn: G.turnNo };
    try {
      p.hand.concat(p.champion ? [p.champion] : []).forEach(function (card) {
        if (card.c.type !== 'Unit') return;
        var ch = aiCardChoice(G, pi, card);
        if (!ch) return;
        var save = Math.min(2, card.c.energy || 0) + Math.min(1, card.c.power || 0);
        if ((card.c.energy || 0) < 4 && !card.c.P.trig.deathknell) return;   // not worth a legend activation (and the unit)
        var v = ch.value - ekkoDoomCost(G, pi, card.c, ch.opts.accel) + 0.3 * save;
        out.push({ value: v, kind: 'ekko', iid: card.iid, opts: ch.opts, name: 'Ekko→' + card.c.name, li: li });
      });
    } finally { p.ekkoNext = saved; }
    return out.sort(function (a, b) { return b.value - a.value; });
  }
  async function applyEkko(G, pi, cand) {
    var li = ekkoActIdx(G, pi);
    if (li < 0) return { ok: false };
    var r = await useLegend(G, pi, li);
    if (!r || r.ok === false) return r;
    return playCard(G, pi, cand.iid, cand.opts);
  }
  Object.assign(OPS, {
    // Ekko - Revolutionary: [Action] Discard 1, 1 energy + Fury: banish me, then play me to your base, ignoring my cost.
    ekkoRewind: async function (G, pi, e, tg, ctx) {
      var u = ctx.src, p = G.players[pi];
      if (!u || u.dead || G.units.indexOf(u) < 0) return;
      await applyEffect(G, pi, { op: 'discard', n: 1 }, [], { srcName: u.c.name });
      (u.equips || []).forEach(function (g) { p.gear.push(g); }); u.equips = [];
      leaveBonus(G, u); removeUnit(G, u); u.dead = true; updateControl(G);
      log(G, '⏳ ' + u.c.name + ' is banished and replayed to base (a new object: no damage, no "kill me at end of turn").', pi);
      await playFree(G, pi, { iid: u.iid, c: u.c }, 'base', u.c.name, true);
    },
    // Ekko - Ingenious: additional cost, return another friendly unit to its owner's hand.
    ekkoBounce: async function (G, pi, e, tg, ctx) {
      var me = ctx.src, mine = unitsOf(G, pi).filter(function (u) { return u !== me && !u.dead; });
      if (!mine.length) return;
      var best = mine.slice().sort(function (a, b) { return ekkoBounceScore(G, pi, b) - ekkoBounceScore(G, pi, a); })[0];
      var id = await ask(G, pi, { type: 'target', title: ctx.srcName, text: 'Return a friendly unit to its owner\'s hand (additional cost)', cands: mine.map(function (u) { return u.uid; }), optional: false, auto: best.uid });
      var k = mine.filter(function (u) { return u.uid === id; })[0] || best;
      await applyEffect(G, pi, { op: 'tohand' }, [k], ctx);
    }
  });
  function ekkoBounceScore(G, pi, u) {
    if (u.ekkoDoom === G.turnNo && !u.c.P.trig.deathknell) return 10 + unitValue(u);
    if (u.token) return -1 - (u.c.might || 0) * 0.5;
    var etb = (u.c.P.trig.play || []).length ? 2 : 0;
    return etb - 0.5 * unitValue(u) - (u.loc !== 'base' ? 2 : 0);
  }
  Object.assign(OPS_VALUE, {
    ekkoRewind: function (G, pi) {
      // worth it when the Ekko would die at end of turn (played with the legend's discount), once he has done his attacking
      var doomed = G.units.filter(function (u) { return u.ctrl === pi && !u.dead && u.ekkoDoom === G.turnNo && norm(u.c.name) === 'ekkorevolutionary' && (u.ex || !G.aiPreAttack); });
      return doomed.length ? unitValue(doomed[0]) + 1 : 0;
    },
    ekkoBounce: function (G, pi) {
      var mine = unitsOf(G, pi).filter(function (u) { return !u.dead; });
      if (!mine.length) return -5;
      return Math.max.apply(null, mine.map(function (u) { return ekkoBounceScore(G, pi, u); }));
    }
  });
  // Chronobreak: as an additional cost pay any amount of power (X); banish X units you control, then each owner plays that unit back
  // to the same location or to their base, ignoring its cost. (Sim: X is chosen and the power paid as the spell resolves.)
  function chronoPicks(G, pi) {
    return unitsOf(G, pi).filter(function (u) { return !u.dead && !u.token; }).map(function (u) { return { u: u, v: blinkValue(G, pi, u) }; })
      .filter(function (x) { return x.v > 0.9; }).sort(function (a, b) { return b.v - a.v; });
  }
  Object.assign(OPS, {
    chronobreak: async function (G, pi, e, tg, ctx) {
      var p = G.players[pi], picks = chronoPicks(G, pi), maxX = Math.min(anyPowerAvail(p), unitsOf(G, pi).length);
      var auto = Math.min(maxX, picks.length);
      var k = await choose(G, pi, ctx.srcName, 'Chronobreak: pay how much power (banish and replay that many of your units)?', Array.from({ length: maxX + 1 }, function (_, i) { return String(i); }), false, auto);
      var X = Math.max(0, Math.min(maxX, +(k == null ? auto : k)));
      if (!X) { log(G, ctx.srcName + ': no power paid.', pi); return; }
      payAnyPower(G, pi, X, ctx.srcName);
      var mine = unitsOf(G, pi).filter(function (u) { return !u.dead; }), chosen = [];
      var pref = picks.map(function (x) { return x.u; }).concat(mine.filter(function (u) { return picks.every(function (x) { return x.u !== u; }); }).sort(function (a, b) { return (a.token ? 0 : 1) - (b.token ? 0 : 1); }));
      for (var i = 0; i < X; i++) {
        var left = mine.filter(function (u) { return chosen.indexOf(u) < 0; }), def = pref.filter(function (u) { return left.indexOf(u) >= 0; })[0];
        if (!left.length) break;
        var id = await ask(G, pi, { type: 'target', title: ctx.srcName, text: 'Banish a unit you control (it is played back)', cands: left.map(function (u) { return u.uid; }), optional: false, auto: def.uid });
        chosen.push(left.filter(function (u) { return u.uid === id; })[0] || def);
      }
      log(G, ctx.srcName + ': pay ' + X + ' power, banish ' + chosen.map(function (u) { return u.c.name; }).join(', ') + '.', pi);
      var back = [];
      chosen.forEach(function (u) { back.push({ c: u.c, iid: u.iid, owner: u.owner, loc: u.loc, token: u.token }); (u.equips || []).forEach(function (g) { G.players[u.ctrl].gear.push(g); }); u.equips = []; leaveBonus(G, u); removeUnit(G, u); u.dead = true; if (u.owner === pi) zedBanish(G, pi); });
      updateControl(G);
      for (var j = 0; j < back.length && G.winner == null; j++) {
        var b = back[j]; if (b.token) continue;
        var dest = b.loc;
        if (dest !== 'base' && (noUnitsPlayedAt(G, dest) || (G.bfs[dest].ctrl !== b.owner && unitsAt(G, dest, opp(b.owner)).length && G.showdownAt == null))) dest = 'base';
        var dk = dest !== 'base' ? await choose(G, b.owner, ctx.srcName, 'Play ' + b.c.name + ' back to:', [locName(G, dest), 'base'], false, 0) : 0;
        await playFree(G, b.owner, { iid: b.iid, c: b.c }, dk === 1 ? 'base' : dest, ctx.srcName);
      }
    }
  });
  Object.assign(OPS_VALUE, {
    chronobreak: function (G, pi) {
      var p = G.players[pi], X = Math.min(anyPowerAvail(p), chronoPicks(G, pi).length);
      return chronoPicks(G, pi).slice(0, X).reduce(function (s2, x) { return s2 + x.v - 0.8; }, 0);
    }
  });
  Object.assign(CARD_SCRIPTS, {
    chronobreak: { sim: 'all', effs: [{ op: 'chronobreak' }] },
    ekkorevolutionary: { sim: 'all', unitAct: { label: 'Discard 1, 1 energy + 1 Fury power: banish me, then play me to your base ready (ignoring my cost)', energy: 1, power: 1, domain: 'Fury', exhaust: false,
      req: function (G, u) { return G.players[u.ctrl].hand.length ? null : 'You need a card to discard.'; }, effs: [{ op: 'ekkoRewind' }] } },
    ekkoingenious: { sim: 'all', requires: function (G, pi) { return unitsOf(G, pi).length ? null : 'Needs a friendly unit to return to hand (additional cost).'; }, play: [{ op: 'ekkoBounce' }] }
  });
  var C2 = function (n) { return { op: 'might', n: n, t: T('friendly') }; };
  Object.assign(CARD_SCRIPTS, {
    // Ivern
    ivernfriendtoall: { sim: 'all', play: [{ op: 'ivernTag' }], conquerFx: [{ op: 'ivernScore' }], holdFx: [{ op: 'ivernScore' }] },
    ivernnurturer: { sim: 'all', play: [{ op: 'ivernLook' }], holdFx: [{ op: 'ivernLook' }] },
    daisy: { sim: 'all', costMod: function (G, pi) { return -petTagCount(G, pi); }, attackFx: [{ op: 'daisyStun' }] },
    friendship: { sim: 'all', effs: [{ op: 'mightDyn', n: 2, t: T('any'), dyn: function (G, pi) { return petTagCount(G, pi); } }] },
    undyingloyalty: { sim: 'all', costMod: function (G, pi) { return G.players[pi].trash.some(function (x) { return x.c.type === 'Unit' && petCard(x.c) && (x.c.energy || 0) <= 2 && (x.c.power || 0) <= 1; }) ? -2 : 0; },
      requires: function (G, pi) { return G.players[pi].trash.some(function (x) { return x.c.type === 'Unit' && (x.c.energy || 0) <= 2 && (x.c.power || 0) <= 1; }) ? null : 'No unit costing 2 energy or less in your trash.'; },
      effs: [{ op: 'reanimPet' }] },
    stalkingwolf: { sim: 'all', requires: function (G, pi) { return unitsOf(G, pi).some(isPet) ? null : 'Needs a Bird, Cat, Dog or Poro to kill (additional cost).'; }, play: [{ op: 'stalkingWolf' }] },
    starhound: { sim: 'all', play: [{ op: 'recurPet' }] },
    poroherder: { sim: 'all', play: [{ op: 'poroHerder' }] },
    doubletrouble: { sim: 'all', effs: [{ op: 'lookUnit', n: 3 }] },
    flurryoffeathers: { sim: 'all', counter: { also: true } },
    // Pets
    affectionateporo: { sim: 'all', flags: { combatEndDraw: true } },
    alphawildclaw: { sim: 'all', flags: { wildclaw: true } },
    crimsonpigeons: { sim: 'all', bonusMight: function (G, u) { return G.combatAt != null && G.combatAt === u.loc && G.combatAtt && G.combatAtt.indexOf(u) >= 0 && G.combatAtt.filter(function (v) { return !v.dead; }).length >= 2 ? 2 : 0; } },
    fallenfeline: { sim: 'all', play: [{ op: 'namePlay' }] },
    frostcoatmother: { sim: 'all', unitAct: EMP('Empower (12 energy, 1 less per rune you control)', 12, 0, 'Colorless', { energyFn: function (G, u) { return Math.max(0, 12 - G.players[u.ctrl].runes.length); } }), empoweredMight: 3 },
    hungrywolf: { sim: 'all', unitAct: { label: '1 Order power: ready me, +1 Might this turn', energy: 0, power: 1, domain: 'Order', exhaust: false,
      req: function (G, u) { var e = G.enemyChosen && G.enemyChosen[u.ctrl]; return u.actTurn === G.turnNo ? 'Once each turn.' : !(e && e.turn === G.turnNo) ? 'Choose an enemy unit this turn first.' : !u.ex ? 'Already ready.' : null; },
      effs: [{ op: 'readySelfMight', n: 1 }] } },
    iridescentavian: { sim: 'all', unitAct: { label: 'Exhaust: buff a unit (+2 Might this turn if already buffed)', energy: 0, power: 0, domain: 'Calm', exhaust: true, effs: [{ op: 'avian', t: T('friendly') }] } },
    loyalporo: { sim: 'all', deathknell: [{ op: 'drawIfNotAlone' }] },
    mosstomper: { sim: 'all', levelKw: { level: 3, kw: { deflect: 1 } }, bonusMight: function (G, u) { return G.players[u.ctrl].xp >= 3 ? 1 : 0; } },
    olporo: { sim: 'all', requires: function (G, pi) { return G.players[pi].turns <= 3 ? "Can't be played on your first three turns." : null; } },
    solarisunhawk: { sim: 'all', unitAct: EMP('Empower (2 energy)', 2, 0, 'Colorless'), empoweredMight: 1, empoweredKw: { deflect: 2 } },
    stormraptor: { sim: 'all', flags: { raptorDraw: true } },
    trustyramhound: { sim: 'all', bonusMight: function (G, u) { return unitsAt(G, u.loc, u.ctrl).length >= 2 ? 1 : 0; } },
    ultrasoftporo: { sim: 'all', unitAct: { label: 'Exhaust: play two 1 Might Bird tokens with Deflect', energy: 0, power: 0, domain: 'Order', exhaust: true,
      req: function (G, u) { return u.loc === 'base' ? 'Only while at a battlefield.' : null; }, effs: [{ op: 'token', count: 2, ready: false, might: 1, name: 'Bird', kw: { deflect: 1 }, here: false }] } },
    yuumimagicalcat: { sim: 'all', attackFx: [{ op: 'yuumi' }], defendFx: [{ op: 'yuumi' }] },
    eclipseherald: { sim: 'all', flags: { heraldOnStun: true } },
    // Calm/Order backlog
    ahrialluring: { sim: 'all', holdFx: [{ op: 'score', n: 1 }] },
    albusferros: { sim: 'all', play: [{ op: 'albus' }] },
    allayeageradmirer: { sim: 'all', flags: { deflectHere: true } },
    altarofmemories: { sim: 'all', flags: { altar: true } },
    ambessarespectedandfeared: { sim: 'all', unitAct: EMP('Empower (1 energy + 2 Order power)', 1, 2, 'Order'), empoweredKw: { assault: 2 }, attackFx: [{ op: 'ambessaKill' }] },
    apprenticesmith: { sim: 'all', moveFx: [{ op: 'smith' }] },
    ashefocused: { sim: 'all', play: [{ op: 'asheBanish' }] },
    aurokgeneral: { sim: 'all', unitAct: EMP('Empower (3 energy + 1 Order power)', 3, 1, 'Order'), flags: { aurok: true } },
    backtoback: { sim: 'all', effs: [C2(2), { op: 'might', n: 2, t: T('friendly', null, { notIt: true }) }] },
    bandlesoldier: { sim: 'all', entersReadyIf: function (G, pi) { return G.players[pi].xp >= 3; } },
    block: { sim: 'all', effs: [{ op: 'turnKw', kw: { shield: 3, tank: true }, t: T('friendly') }] },
    bloodmoney: { sim: 'all', effs: [{ op: 'kill', t: T('enemy', 'bf', { maxMight: 2 }) }, { op: 'bloodGold' }] },
    bondsofstrength: { sim: 'all', effs: [C2(1), { op: 'might', n: 1, t: T('friendly', null, { notIt: true }) }] },
    caitlynpatrolling: { sim: 'all', kw: { backline: true }, unitAct: { label: 'Exhaust: deal damage equal to my Might to a unit at a battlefield', energy: 0, power: 0, domain: 'Calm', exhaust: true,
      req: function (G, u) { return u.loc === 'base' ? 'Only while at a battlefield.' : null; },
      effs: [{ op: 'dealDyn', t: T('enemy', 'bf'), dyn: function (G, pi, ctx) { return ctx.src ? might(ctx.src) : 0; }, dynEst: function (G, pi) { return 3; } }] } },
    combatexperience: { sim: 'all', effs: [{ op: 'mightDyn', n: 1, t: T('friendly'), dyn: function (G, pi) { return G.players[pi].xp >= 6 ? 3 : 1; } }] },
    consulttheheavens: { sim: 'all', effs: [{ op: 'turnKw', kw: { shield: 2 }, t: T('friendly') }, { op: 'predict' }] },
    cruelpatron: { sim: 'all', requires: function (G, pi) { return unitsOf(G, pi).length ? null : 'Needs a friendly unit to kill (additional cost).'; }, play: [{ op: 'kill', t: T('friendly', null, { other: true }), selfOk: true }] },
    dariusexecutioner: { sim: 'all', play: [{ op: 'legionReady' }], flags: { auraHere: 1 } },
    decreeofunity: { sim: 'all', effs: [{ op: 'kill', t: T('enemy', null, { domain: 'Chaos' }) }] },
    demacianilluminators: { sim: 'all', flags: { buffOnDeath: true } },
    disarmingrake: { sim: 'all', play: [{ op: 'killGearOpt' }] },
    discipleofshen: { sim: 'all', flags: { pairKw: { shield: 3 } } },
    dragonform: { sim: 'all', effs: [{ op: 'baseFive', t: T('any') }] },
    dunedevourer: { sim: 'all', costMod: function (G, pi) { return unitsOf(G, pi).some(function (u) { return u.token || unitValue(u) <= 4; }) ? -2 : 0; }, play: [{ op: 'killFodder' }], flags: { fodder: true } },
    enthusiasticpromoter: { sim: 'all', holdFx: [{ op: 'buffAllHere' }] },
    ephemeralward: { sim: 'all', flags: { wardAura: 2 } },
    esteemedhierophant: { sim: 'all', flags: { hierophant: true } },
    fordemacia: { sim: 'all', effs: [{ op: 'forDemacia' }] },
    galioindefatigable: { sim: 'all', noCombatDamage: true },
    garencommander: { sim: 'all', flags: { auraHere: 1 } },
    grandstrategem: { sim: 'all', effs: [{ op: 'mightAll', n: 5 }] },
    guardianofthepassage: { sim: 'all', holdFx: [{ op: 'recurAny' }] },
    heraldoftheemperor: { sim: 'all', play: [{ op: 'baseFive', t: T('friendly') }] },
    heroiccharge: { sim: 'all', effs: [{ op: 'might', n: 1, t: T('friendly') }, { op: 'stun', t: T('enemy', 'itloc') }] },
    helmofsuppression: { sim: 'all', flags: { helm: true }, gearActs: [{ label: 'Empower (4 energy + 1 Calm power)', energy: 4, power: 1, domain: 'Calm', exhaust: false, req: function (G, pi, g) { return g.empowered ? 'Already empowered.' : null; }, run: function (G, pi, g) { g.empowered = true; log(G, '✦ Helm of Suppression is empowered.', pi); } }] },
    honeyfruit: { sim: [0, 1], entersExhausted: true, addPower: 'any' },
    jannasavior: { sim: 'all', play: [{ op: 'healHere' }, { op: 'tobase', t: T('enemy', 'here') }] },
    ksantedauntless: { sim: 'all', attackFx: [{ op: 'ksante' }], defendFx: [{ op: 'ksante' }] },
    keeperoflaw: { sim: 'all', costMod: function (G, pi) { return G.bfs.some(function (b, i) { return b.ctrl === pi && unitsAt(G, i).length === 2; }) ? -2 : 0; },
      powerMod: function (G, pi) { return G.bfs.some(function (b, i) { return b.ctrl === pi && unitsAt(G, i).length === 2; }) ? -1 : 0; } },
    kiburst: { sim: 'all', requires: function (G, pi) { return unitsOf(G, pi).some(function (u) { return !u.ex; }) ? null : 'Needs a ready friendly unit to exhaust (additional cost).'; }, effs: [{ op: 'exhaustFriendly' }, { op: 'stun', t: T('enemy') }] },
    laststand: { sim: 'all', effs: [{ op: 'lastStand', t: T('friendly') }] },
    leesinascetic: { sim: 'all', unitAct: { label: 'Exhaust: buff me (any number of buffs)', energy: 0, power: 0, domain: 'Calm', exhaust: true, effs: [{ op: 'selfBuffStack' }] } },
    leonazealot: { sim: 'all', entersReadyIf: function (G, pi) { return G.players[opp(pi)].points >= WIN - 3; }, flags: { leonaShrink: true } },
    lilliaprotectorofdreams: { sim: 'all', flags: { lilliaTokens: true } },
    machineevangel: { sim: 'all', deathknell: [{ op: 'token', count: 3, ready: false, might: 1, name: 'Recruit', kw: {}, here: false }] },
    masacrashingthunder: { sim: 'all', play: [{ op: 'payPowerStun', domain: 'Order', bf: true }] },
    masteryimeditative: { sim: 'all', bonusMight: function (G, u) { return G.players[u.ctrl].runes.length >= 8 ? 4 : 0; } },
    masteryiunstoppable: { sim: 'all', costMod: function (G, pi) { var x = G.players[pi].xp; return x >= 11 ? -6 : x >= 6 ? -4 : x >= 3 ? -2 : 0; },
      powerMod: function (G, pi) { var x = G.players[pi].xp; return x >= 11 ? -3 : x >= 6 ? -2 : x >= 3 ? -1 : 0; }, flags: { untargetLevel: 16 } },
    meditation: { sim: 'all', effs: [{ op: 'meditation' }] },
    monch: { sim: 'all', costMod: function (G, pi) { return G.units.some(function (u) { return u.ctrl !== pi && u.stun; }) ? -2 : 0; }, entersReadyIf: function (G, pi) { return G.units.some(function (u) { return u.ctrl !== pi && u.stun; }); } },
    mournfulspirit: { sim: 'all', deathknell: [{ op: 'kill', t: T('enemy', 'here'), opt: true }] },
    namiheadstrong: { sim: 'all', play: [{ op: 'payPowerStun', domain: 'Calm' }], holdFx: [{ op: 'namiHold' }] },
    needlesslylargeyordle: { sim: 'all', costMod: function (G, pi) { var p = G.players[pi]; return p.holdTurn === G.turnNo ? -2 * p.holdPts : 0; }, powerMod: function (G, pi) { var p = G.players[pi]; return p.holdTurn === G.turnNo ? -p.holdPts : 0; } },
    partycrasher: { sim: 'all', costMod: function (G, pi) { return -unitsOf(G, pi).filter(function (u) { return u.ex; }).length; } },
    partyfavors: { sim: 'all', effs: [{ op: 'partyFavors' }] },
    peakguardian: { sim: 'all', play: [{ op: 'peakGuardian' }] },
    poppydefenderofthemeek: { sim: 'all', costMod: function (G, pi) { return G.players[pi].xp >= 3 ? -3 : 0; }, flags: { xpCost: true }, play: [{ op: 'spendXp3' }] },
    rallythetroops: { sim: 'all', effs: [{ op: 'rally' }, { op: 'draw', n: 1 }] },
    reinforce: { sim: 'all', effs: [{ op: 'reinforce' }] },
    reluctantleader: { sim: 'all', flags: { leaderPump: true } },
    rememberthefallen: { sim: 'all', effs: [{ op: 'remember' }] },
    renataglascindustrialist: { sim: 'all', flags: { readyTokens: true } },
    rivenshattered: { sim: 'all', kw: { weaponmaster: true }, attackFx: [{ op: 'rivenShattered' }] },
    rousingdisplay: { sim: 'all', effs: [{ op: 'rousing' }] },
    royalentourage: { sim: 'all', play: [{ op: 'entourage' }] },
    sacredprotector: { sim: 'all', noCombatDamage: function (u) { return !(u.loc !== 'base' && unitsAt(u.G, u.loc, u.ctrl).length === 2); } },
    safetyinspector: { sim: 'all', flags: { xpCost: true }, play: [{ op: 'safetyInspector' }] },
    sanctumconservator: { sim: 'all', flags: { readyOnBig: true } },
    scrutinizingsergeant: { sim: 'all', play: [{ op: 'xpPerUnit' }] },
    seraphinenotalone: { sim: 'all', play: [{ op: 'seraToken' }], onExhausted: async function (G, pi, u) { await resolveEffects(G, pi, [{ op: 'seraToken' }], { src: u, loc: u.loc, srcName: u.c.name }); },
      bonusMight: function (G, u) { return G.units.filter(function (v) { return v !== u && v.ctrl === u.ctrl && !v.dead && v.ex; }).length; } },
    sereneascetic: { sim: 'all', unitAct: EMP('Empower (3 energy)', 3, 0, 'Colorless'), empoweredKw: { deflect: 1, shield: 3 } },
    shenleaderofthekinkouorder: { sim: 'all', holdFx: [{ op: 'shenHold', score: true }] },
    shenscourgeofshadows: { sim: 'all', holdFx: [{ op: 'shenHold' }] },
    simianancestor: { sim: 'all', flags: { readyOnBuff: true } },
    skywardstrike: { sim: 'all', effs: [{ op: 'moveUnit', t: T('enemy') }, { op: 'skywardStun' }] },
    solarichief: { sim: 'all', play: [{ op: 'solariChief', t: T('enemy') }] },
    solarishrine: { sim: 'all', flags: { shrineDraw: true } },
    sonaharmonious: { sim: 'all', flags: { sonaRunes: true } },
    spiritsrefuge: { sim: 'all', flags: { buffedDeflect: true } },
    standunited: { sim: 'all', effs: [{ op: 'buff', t: T('friendly') }, { op: 'standUnited' }] },
    steadfastoutrider: { sim: 'all', bonusMight: function (G, u) { if (u.loc === 'base') return 0; var n = unitsAt(G, u.loc, u.ctrl).length - 1 + G.players[u.ctrl].gear.filter(function (g) { return g.loc === u.loc; }).length; return n >= 2 ? 2 : 0; } },
    stoicferryman: { sim: [0] },   // "you may move another unit here to your base": the AI never does
    tacticalretreat: { sim: 'all', effs: [{ op: 'retreat', t: T('friendly') }] },
    taricprotector: { sim: 'all', flags: { shieldHereAura: true } },
    thwonk: { sim: 'all', effs: [{ op: 'stun', t: T('enemy', 'bf', { attacking: true }) }] },
    tiannacrownguard: { sim: 'all', flags: { noOppScore: true } },
    trifariangloryseeker: { sim: 'all', play: [{ op: 'legionBuff' }] },
    trovegolem: { sim: 'all', play: [{ op: 'gold', n: 4 }] },
    vanguardhelm: { sim: 'all', flags: { helmBuff: true } },
    vexmocking: { sim: 'all', flags: { vexMove: true } },
    watchfulcurator: { sim: 'all' },   // gear Deflect: no effect in the simulator (gear is never chosen by enemy spells here)
    wielderofwater: { sim: 'all', bonusMight: function (G, u) { return G.combatAt != null && G.combatAt === u.loc && unitsAt(G, u.loc, u.ctrl).length === 1 ? 2 : 0; } },
    windwall: { sim: 'all', counter: {} },
    crumblingsands: { sim: 'all', counter: { needPrior: true } },
    wizenedelder: { sim: 'all', bonusMight: function (G, u) { return u.buff ? 1 : 0; } },
    wujuapprentice: { sim: 'all', play: [{ op: 'drawIfLevel', level: 6 }] },
    emperorsdivide: { sim: 'all', effs: [{ op: 'divide' }] },
    decreeoffocus: { sim: 'all', requires: function (G, pi) { return vsFury(G, pi) != null ? null : 'Needs a friendly unit in combat with an enemy Fury unit.'; }, effs: [{ op: 'might', n: 4, t: T('friendly', null, { vsFury: true }) }] },
    trappinggrounds: { sim: 'all', bfconquer: [{ op: 'trapBird' }] },
    reckonersarena: { sim: 'all', bfhold: [{ op: 'reckoner' }] }
  });
  // Heartening Soul: ready a friendly legend; friendly legends have "exhaust: give a unit +3 Might this turn".
  CARD_SCRIPTS.hearteningsoul = { sim: 'all', play: [{ op: 'readyLegend' }] };
  var SOUL_ACT = { label: 'Heartening Soul: exhaust, give a unit +3 Might this turn', energy: 0, exhaust: true, timing: 'reaction', effs: [{ op: 'might', n: 3, t: T('friendly') }] };

  // Called from the core at the right moments (see the hooks marked "Ivern block").
  async function onStunned(G, pi, tg) {
    var en = tg.filter(function (u) { return u.ctrl !== pi && !u.dead; }); if (!en.length) return;
    var hs = G.units.filter(function (v) { return v.ctrl === pi && !v.dead && v.c.P.heraldOnStun; });
    hs.forEach(function (h) { h.ex = false; h.temp += 1; log(G, h.c.name + ' readies with +1 Might this turn (an enemy was stunned).', pi); });
    var vx = G.units.filter(function (v) { return v.ctrl === pi && !v.dead && v.c.P.vexMove; }), at = en.filter(function (u) { return u.loc !== 'base'; })[0];
    for (var i = 0; at && i < vx.length; i++) {
      var v = vx[i]; if (v.loc === at.loc || v.noMove) continue;
      if (!(await confirm(G, pi, v.c.name, 'Move ' + v.c.name + ' to ' + bfName(G, at.loc) + '?', G.active === pi && might(v) >= unitsAt(G, at.loc, opp(pi)).reduce(function (s, u) { return s + (u.stun ? 0 : might(u, 'def')); }, 0)))) continue;
      v.loc = at.loc; log(G, v.c.name + ' moves to ' + bfName(G, at.loc) + '.', pi); await fireUnit(G, v, 'move');
    }
  }
  var stunned = onStunned;
  async function buffed(G, u) { if (u.c.P.readyOnBuff && u.ex && !u.dead) { u.ex = false; log(G, u.c.name + ' readies (buffed).', u.ctrl); } }
  async function onUnitDied(G, u, loc) {
    var pi = u.ctrl, p = G.players[pi];
    if (!u.token || true) {
      var il = G.units.filter(function (v) { return v.ctrl === pi && !v.dead && v.c.P.buffOnDeath; });
      for (var i = 0; i < il.length; i++) await resolveEffects(G, pi, [{ op: 'buff', t: T('friendly') }], { src: il[i], loc: il[i].loc, srcName: il[i].c.name });
    }
    if (u.buff) { var vh = p.gear.filter(function (g) { return g.c.P.helmBuff; }); for (var j = 0; j < vh.length; j++) await resolveEffects(G, pi, [{ op: 'buff', t: T('friendly') }], { src: null, loc: 'base', srcName: vh[j].c.name }); }
    var al = p.gear.filter(function (g) { return g.c.P.altar && !g.ex; })[0];
    if (al && p.deck.length) {
      al.ex = true; drawOne(G, pi);
      var w = p.hand.slice().sort(function (a, b) { return (a.c.energy || 0) - (b.c.energy || 0); })[0];
      if (w) { p.hand.splice(p.hand.indexOf(w), 1); p.deck.push(w); }
      log(G, 'Altar of Memories: draw 1, then put a card on the bottom of the deck.', pi);
    }
    if (u.stun && loc !== 'base') {
      var o = opp(pi);
      G.units.filter(function (v) { return v.ctrl === o && !v.dead && v.loc === loc && v.c.P.raptorDraw; }).forEach(function (v) { drawOne(G, o); log(G, v.c.name + ': a stunned enemy died here, draw 1.', o); });
      var sh = G.players[o].gear.filter(function (g) { return g.c.P.shrineDraw && !g.ex; })[0];
      if (sh && G.active === o) { sh.ex = true; drawOne(G, o); log(G, 'Solari Shrine: draw 1.', o); }
    }
  }

  // Researched from riftbound.gg legend guides and tier lists (Oct 2026). `ai` tunes how the computer plays the deck:
  // key: play-priority bonus per card; attack: 'aggro' | 'normal' | 'safe'; reserve: energy kept open for reactions;
  // holdLone: defend a battlefield with exactly one unit; reinforce: send spare units to defend held battlefields;
  // moveDraw: shuttle "when I move, draw" units; hideEager: hide Hidden cards often; equipAlways: play Equipment even
  // without units (Azir); seraphine: use Seraphine's discount.
  var PLANS = {
    kennen: { style: 'Value / off-tempo', source: 'riftbound.gg/kennen-heart-of-the-tempest-guide',
      plan: 'Keep the opponent at bay early while filling your trash, then drop cheap threats. Rhasa the Sunderer costs 1 less per card in your trash, Lightning Rush and Traveling Merchant dig and discard, and Last Rites, Fizz and Tail-Cloaked Matriarch replay cards from the trash. Kennen\'s legend gives a unit Assault 2 once you\'ve played something from outside your hand.',
      keys: ['Rhasa the Sunderer', 'Lightning Rush', 'Tail-Cloaked Matriarch', 'Switcheroo', 'Star-Crossed', 'Ride The Wind'],
      tips: ['Play cheap digging cards first; Rhasa gets cheaper with every card in your trash.', 'Play your champion from the champion zone or a face-down card to empower Kennen, then give an attacker Assault 2 in the showdown.', 'Save Switcheroo and Star-Crossed for the opponent\'s biggest unit.'],
      ai: { key: { 'Lightning Rush': 2, 'Traveling Merchant': 1.5, 'Tail-Cloaked Matriarch': 1.5 }, attack: 'normal', reserve: 2, hideEager: true, reinforce: true } },
    yasuo: { style: 'Tempo / movement', source: 'riftwatch.gg (Haven Online Challenger #3 16th, joltiki; banned cards replaced)',
      plan: 'Calm/Chaos tempo built on movement: Yasuo\'s legend moves any friendly unit, even an exhausted one, between base and a battlefield, so units attack and then come home or strike from nowhere. Yasuo, Remorseful and Last Breath deal damage equal to a unit\'s Might; Wind and Ghosts and Star-Crossed remove blockers; Defy and Discipline protect the threats.',
      keys: ['Yasuo - Remorseful', 'Akali - Silent', 'Last Breath', 'Wind and Ghosts', 'Tornado Warrior', 'Ride The Wind'],
      tips: ['Use the legend on an exhausted unit: it can move onto a battlefield again the same turn.', 'Yasuo, Remorseful deals his Might to an enemy when he attacks: attack into their best unit.', 'Wind and Ghosts banishes small units for good.'],
      ai: { key: { 'Yasuo - Remorseful': 3, 'Akali - Silent': 2, 'Last Breath': 2, 'Tornado Warrior': 1.5 }, attack: 'normal', reserve: 2, hideEager: true } },
    yasuomove: { style: 'Tempo / movement (Windrider)', source: 'Player-submitted list (legend, runes and battlefields assumed: Yasuo, Unforgiven; Chaos 8 / Calm 4; Seat of Power, Sunken Temple, Targon\'s Peak)',
      plan: 'A unit-heavy Chaos movement deck where every move does something: Pakaa Protector draws units or gets +2 Might, Shadow Order Disciple burns for +1 Might, Traveling Merchant filters, Akali gets +2 Might at a battlefield, and Fae Porter brings a second unit along. Blade of the Exile gives a unit +3 Might and Ganking. Yasuo, Windrider (3 copies) scores a point on his third move in a turn: his own move, Ride the Wind, the legend, The Syren (to base) and Fae Porter all count. Vex stuns units the opponent plays at her battlefield; Kayn takes no damage after moving twice.',
      keys: ['Yasuo - Windrider', 'Blade of the Exile', 'Vex - Apathetic', 'Ride the Wind', 'Fae Porter', 'The Syren'],
      tips: ['Windrider\'s cheapest three-move turn: move to a battlefield, Ride the Wind somewhere else (he readies), move again; or end with The Syren back to base for 1 energy.', 'Fae Porter moving to a battlefield can bring Windrider along: that counts as one of his moves.', 'Put Blade of the Exile on a unit without Ganking so it can hop between battlefields.', 'Move Kayn twice before a fight and he takes no damage.'],
      ai: { key: { 'Yasuo - Windrider': 3, 'Vex - Apathetic': 2, 'Akali - Silent': 1.5, 'Kayn - Unleashed': 1.5 }, attack: 'normal', reserve: 0, windSave: true } },
    yasuowind: { style: 'Tempo / movement (Windrider)', source: 'riftwatch.gg (Lille Regional Qualifier 18th, GG Boky, 11-2; banned Stellacorn Herder, Zhonya\'s Hourglass and Stacked Deck replaced with 2 Adaptatron, 2 Rebuke, a third Irelia and a third Charm from its sideboard)',
      plan: 'Calm/Chaos movement deck. Early on, cheap units (Lonely Poro, Teemo, Traveling Merchant, Tideturner) take battlefields one at a time while Defy and Hard Bargain protect them. Yasuo, Windrider is the finisher: he has Ganking, and the third time he moves in a turn you score a point. A three-move turn is his own move, Ride the Wind (move and ready, so he can move again) and the legend (to or from base); Tideturner\'s swap also counts. Stop on empty battlefields along the way to conquer them too. Lone attackers get bigger from Mask of Foresight and En Garde.',
      keys: ['Yasuo - Windrider', 'Ride the Wind', 'Irelia - Fervent', 'Tideturner', 'Mask of Foresight', 'Hard Bargain'],
      tips: ['Three-move turn with Windrider ready: move to an empty battlefield, Ride the Wind to another (he readies), then move again. 2 energy.', 'The turn you play him he is exhausted: legend move (2), Ride the Wind (2), then his own move. 9 energy including his cost.', 'Moving to base counts as a move. Being sent to base by an effect does not.', 'Windrider scores once per turn, however many times he moves.', 'After attacking, use the legend to bring him home if the opponent can kill him where he stands.', 'Attack alone where you can: Mask of Foresight and En Garde both reward a single attacker.'],
      ai: { key: { 'Yasuo - Windrider': 3, 'Irelia - Fervent': 2, 'Tideturner': 1.5 }, attack: 'normal', reserve: 2, hideEager: true, windSave: true } },
    lux: { style: 'Control / big spells', source: 'riftwatch.gg (MFG Riftbound $2k 11th)',
      plan: 'Order/Mind control: trade early with Stupefy, Cull the Weak, Drag Under and Falling Comet while Seals and Vanguard Armory ramp you, then wipe the board with The Ruination (kill all units). Every 5+ cost spell draws a card through the legend, and Lux, Crownguard adds 2 energy for spells. Close with Mordekaiser and Recruit tokens after the wipe.',
      keys: ['The Ruination', 'Mordekaiser - Dominating', 'Lux - Crownguard', 'Vanguard Armory', 'Wages of Pain', 'Falling Comet'],
      tips: ['Cast The Ruination when the opponent has more on the board than you; keep your own units back.', 'Every spell costing 5+ draws a card: Falling Comet and The Ruination refill your hand.', "Vilemaw's Lair stops units retreating to base: attackers there are stuck."],
      ai: { key: { 'The Ruination': 2, 'Mordekaiser - Dominating': 2, 'Vanguard Armory': 1.5, 'Lux - Crownguard': 1.5 }, attack: 'safe', reserve: 3 } },
    ahri: { style: 'Midrange / combat tricks', source: 'riftwatch.gg (Pittsburgh Showdown 11th; banned battlefield replaced)',
      plan: 'Calm/Mind midrange that wins fights it should lose: the legend gives every attacker at your battlefields -1 Might, Ahri, Inquisitive shrinks an enemy by 2 whenever she fights, and Chakram Dancer ambushes in to give your defenders Shield. Charm, Desert\'s Call and Eclipse handle threats; Defy and Discipline protect Ahri.',
      keys: ['Ahri - Inquisitive', 'Chakram Dancer', 'Charm', 'Eclipse', 'Sprite Mother', 'Defy'],
      tips: ['Hold battlefields: attackers there get -1 Might from the legend.', 'Keep Chakram Dancer for their attack: it ambushes in and gives your defenders Shield.', 'Ahri shrinks the biggest enemy by 2 when she attacks or defends.'],
      ai: { key: { 'Ahri - Inquisitive': 3, 'Chakram Dancer': 1.5, 'Sprite Mother': 1.5 }, attack: 'normal', reserve: 2 } },
    teemo: { style: 'Hidden / tricks', source: 'riftwatch.gg (Sydney Regional 6th; banned cards replaced)',
      plan: 'Chaos/Mind face-down tricks: hide Teemo, Windsinger, Bone Skewer and other Hidden cards at your battlefields (the legend lets you pay energy instead of a rune), then flip them for 0 energy at the right moment. Teemo, Strategist reveals your top 5 and deals 1 per Hidden card to an enemy there. Guerilla Warfare refills your Hidden cards from the trash.',
      keys: ['Teemo - Strategist', 'Teemo - Scout', 'Windsinger', 'Bone Skewer', 'Guerilla Warfare', 'Sprite Fountain'],
      tips: ['Hide cards at battlefields you hold, then flip them for 0 energy.', 'Teemo, Strategist deals 1 per Hidden card in your top 5: the deck has lots of them.', 'Bone Skewer pulls a unit from their hand to your battlefield, stunned, where your units can beat it.'],
      ai: { key: { 'Teemo - Strategist': 3, 'Windsinger': 1.5, 'Bone Skewer': 1.5 }, attack: 'normal', reserve: 1, hideEager: true } },
    jinx: { style: 'Aggro / discard', source: 'riftwatch.gg (Lille Regional, best Jinx finish; banned cards replaced)',
      plan: 'Chaos/Fury aggro that empties its hand fast: cheap units (Noxus Hopeful, Treasure Hunter, Kai\'Sa) go down early, the legend draws a card every turn you start with 1 or fewer, and every discard readies Jinx, Rebel with +1 Might. Burn blockers with Piercing Light and Super Mega Death Rocket!, which comes back from the trash when you conquer.',
      keys: ['Jinx - Rebel', 'Super Mega Death Rocket!', 'Piercing Light', 'Noxus Hopeful', "Kai'Sa - Survivor", 'Darius - Trifarian'],
      tips: ['Empty your hand: the legend draws a card when you start a turn with 1 or fewer.', 'Discarding readies Jinx and gives her +1 Might: attack, discard, attack again.', 'Conquer to get Super Mega Death Rocket! back from the trash.'],
      ai: { key: { 'Jinx - Rebel': 3, 'Darius - Trifarian': 2, "Kai'Sa - Survivor": 1.5 }, attack: 'aggro', reserve: 0 } },
    lillia: { style: 'Sprites / protection', source: 'riftwatch.gg (Budapest Showdown 5th, Redik)',
      plan: 'Calm/Mind go-wide with Temporary Sprites: Lillia, Fae Fawn leaves a 3 Might Sprite wherever she moves from, the legend makes more Sprites (cheaper for each Temporary unit you have) and Sprite Fountain keeps one coming. Protect the real threats (Irelia, Fervent, Lillia) with Defy, Discipline, Hunker Down and Charm, and swap a Sprite with a real unit using Smoke and Mirrors.',
      keys: ['Lillia - Fae Fawn', 'Irelia - Fervent', 'Sprite Fountain', 'Smoke and Mirrors', 'Frigid Jewel', 'Ravenbloom Student'],
      tips: ['Move Lillia every turn: she leaves a Sprite behind.', 'The legend costs 1 less per Temporary unit: use it when you already have Sprites.', 'Sprites die at the start of your turn: attack with them first.'],
      ai: { key: { 'Lillia - Fae Fawn': 3, 'Irelia - Fervent': 3, 'Sprite Fountain': 2, 'Frigid Jewel': 1.5 }, attack: 'aggro', reserve: 1, hideEager: true, moveDraw: true } },
    khazix: { style: 'Tempo / XP', source: "riftwatch.gg (Budapest Showdown 37th, YBE dwdr)",
      plan: 'Body/Chaos tempo: win combats for XP (Kha\'Zix, Mutating Horror gains 2 XP and +2 Might against a lone enemy), spend XP on buffs or to rescue an exhausted unit. Void Assault moves your unit in and an enemy out to steal a battlefield; Punch First, Vex and Rengar push damage.',
      keys: ['Kha\'Zix - Mutating Horror', 'Void Assault', 'Punch First', 'Vex - Apathetic', 'Rengar - Trophy Hunter', 'The Good Stuff'],
      tips: ['Attack lone enemy units with Kha\'Zix for +2 Might and 2 XP.', 'Void Assault: move a unit onto a battlefield and send its lone defender home.', 'Spend 1 XP to buff a unit before a fight.'],
      ai: { key: { 'Kha\'Zix - Mutating Horror': 3, 'Void Assault': 2, 'Rengar - Trophy Hunter': 2, 'Vex - Apathetic': 2 }, attack: 'aggro', reserve: 1 } },
    draven: { style: 'Aggro / combat', source: 'riftwatch.gg (Budapest Showdown 20th, POGOFz)',
      plan: 'Chaos/Fury aggro: win combats to draw with Draven\'s legend, grow Draven, Showboat with your points, and equip Spinning Axe and Boots of Swiftness. Sneaky Deckhand lands on open battlefields, Kai\'Sa, Survivor and Pyke, Returned add pressure, and Gust, Rebuke and Switcheroo clear the way.',
      keys: ['Draven - Showboat', 'Spinning Axe', 'Kai\'Sa - Survivor', 'Sneaky Deckhand', 'Pyke - Returned', 'Boots of Swiftness'],
      tips: ['Every won combat draws a card: take fights you are sure to win.', 'Draven, Showboat gets +1 Might per point you have.', 'Play Sneaky Deckhand straight onto an open battlefield.'],
      ai: { key: { 'Draven - Showboat': 3, 'Kai\'Sa - Survivor': 3, 'Spinning Axe': 2, 'Sneaky Deckhand': 2 }, attack: 'aggro', reserve: 1, equipAlways: true } },
    diana: { style: 'Tempo / spells', source: 'riftwatch.gg (Budapest Showdown 16th, Matteo Scian)',
      plan: 'Mind/Chaos spell tempo: cheap units (Ravenbloom Student, Tideturner, Traveling Merchant) take battlefields, and showdowns are won with Moonfall, Eclipse, Stupefy and Smoke Screen. Diana\'s legend adds 1 energy for showdowns, so you can hold up an extra trick. Diana, Lunari digs a spell when a showdown starts at her battlefield, Hwei draws whenever he moves (Ride the Wind, Tideturner), and The Empyrean refills the hand late. Vex, Apathetic stuns what the opponent plays.',
      keys: ['Moonfall', 'Hwei - Brooding Painter', 'Vex - Apathetic', 'Ravenbloom Student', 'Ride The Wind', 'Eclipse'],
      tips: ['Keep 2-3 energy open: the legend adds one more in showdowns.', 'Move Hwei with Ride the Wind or Tideturner to draw.', 'Moonfall in a showdown gives every enemy unit there -2 and can drag in a weak one to kill it.'],
      ai: { key: { 'Hwei - Brooding Painter': 3, 'Vex - Apathetic': 3, 'Ravenbloom Student': 2, 'Moonfall': 2, 'The Empyrean': 2 }, attack: 'normal', reserve: 2, hideEager: true, reinforce: true, moveDraw: true } },
    lucian: { style: 'Equipment aggro', source: 'riftwatch.gg (Lucca Showdown 3rd, KRISMAS; no Lucian list was published from the Las Vegas RC, where 2 players ran him)',
      plan: 'Body/Fury aggro: cheap units carry Doran\'s Blade, Long Sword and Blighted Battleaxe, and the legend gives every equipped unit Assault. Lucian, Merciless re-equips for less (Weaponmaster) and readies the first time he conquers each turn, so he can attack twice. Punch First and Falling Star clear blockers.',
      keys: ['Lucian, Merciless', 'Blighted Battleaxe', 'Long Sword', "Doran's Blade", "Kai'Sa, Survivor"],
      tips: ['Each Equipment on a unit gives it Assault 1 from the legend.', 'Blighted Battleaxe falls off and deals 4 if its unit did not conquer this turn: put it on a unit that will.', 'Lucian readies after his first conquer each turn: conquer, then move him again.'],
      ai: { key: { 'Lucian, Merciless': 3, 'Blighted Battleaxe': 2, 'Long Sword': 1.5, "Doran's Blade": 1.5 }, attack: 'aggressive', reserve: 0, reinforce: true } },
    jax: { style: 'Equipment midrange', source: 'riftwatch.gg (Los Angeles Regional Qualifier 162nd, T1WIN; no Jax list was published from the Las Vegas RC, where 1 player ran him)',
      plan: 'Body/Calm Equipment: Brutalizer and Doran\'s Blade go on Rengar, Lucian and Irelia, and the legend attaches a loose Equipment for 1 energy. Jax, Unmatched lets you play Equipment from hand as a Reaction (Quick-Draw) to win fights. Counter Strike, Defy and Guardian Angel protect the key unit.',
      keys: ['Jax, Unmatched', 'Brutalizer', 'Lucian, Merciless', 'Rengar, Trophy Hunter', 'Guardian Angel'],
      tips: ['With Jax on the board, hold Equipment and Quick-Draw it in a showdown.', 'Brutalizer gives +2 more Might the turn it is attached: attach before attacking.', 'Use the legend to attach a detached Equipment without paying its Equip cost.'],
      ai: { key: { 'Jax, Unmatched': 3, 'Brutalizer': 1.5, 'Lucian, Merciless': 2, 'Rengar, Trophy Hunter': 2, 'Guardian Angel': 1 }, attack: 'normal', reserve: 1, reinforce: true } },
    ivernhold: { style: 'Hold / Brush midrange', source: 'Radiance-era consensus: the most-played card and count in each slot across 11 Showdown lists (riftwatch.gg: Budapest 127th-304th, Manila 139th-259th, Sacramento 217th-285th, Oct-Nov 2026)',
      plan: "Play cheap animals of different tags (Mouser, Stalwart Poro, Ramhound, Hunting Dog, Frisky Hunter). Pick one battlefield, ideally the opponent's: conquer it, turn it into Brush and stack units there. Hunting Blind on that battlefield gives your defenders Shield 2 and can drag an enemy unit in to fight on your terms. Hunker Down readies a defender and draws; Friendship (+1 Might per Bird, Cat, Dog and Poro tag on your board), Defy, Discipline, Hidden Blade and Emperor's Divide win or dodge the fights. Ultrasoft Poro makes Bird tokens while it sits there. Finish with Raucous Anthem (ready everything, +3 Might) or Daisy!.",
      keys: ['Raucous Anthem', 'Hunting Blind', 'Hunker Down', 'Ultrasoft Poro', 'Ivern - Nurturer'],
      tips: ['Mulligan for 2-cost animals and Defy. Hunting Blind and Anthem are good later, not in an opening hand.', 'Stack one battlefield and Brush it. Hunting Blind goes on the battlefield you are holding (an opponent holding it kills it).', 'Attack, then use Hunker Down or Raucous Anthem to ready your units so they can still defend.', 'Keep 1-2 energy up on their turn for Defy, Hunker Down or Friendship.', 'Friendship is a 1-energy reaction worth +3 to +4 Might with a mixed pet board; keep Poro, Dog, Bird and Cat on the board to power it. Tested -2 Discipline -1 Emperor\'s Divide +3 Friendship at 58.0% vs 56.4% for the pure consensus (1,200 games each, within noise).', 'Battlefields: Vilemaw\'s Lair when you do not know the opponent, Forbidding Waste going second, Rockfall Path against LeBlanc. Vaults of Helia is a common alternative.', 'Sideboard (8): 2 Hush, 2 Decree of Focus, 2 Disarming Rake, 1 Vilemaw, 1 Not So Fast.', 'Bring in Hush and Decree of Focus against Fury decks with big spells; Disarming Rake against gear; Vilemaw against go-wide.', 'Hard: Rengar, Diana, LeBlanc, Sett, Master Yi, Fiora. Good: Pyke, Kai\'Sa.'],
      ai: { key: { 'Raucous Anthem': 2.5, 'Hunting Blind': 2, 'Ivern - Nurturer': 2, 'Ultrasoft Poro': 1.5, 'Daisy!': 2 }, attack: 'normal', reserve: 1, reinforce: true } },
    ekko: { style: 'Combo / Deathknell value', source: 'Designed build (combo search, Dec 2026): Ekko, Boy Who Shattered Time has no tournament lists yet',
      plan: "Ekko's legend works over two turns. At the end of a turn, pay 1 energy and exhaust it to empower it. On a later turn, disempower and exhaust it: the next unit you play costs 2 energy and 1 power less, but dies at the end of the turn. Spend that discount on units that want to die. Clocktower Guardian costs 6 + 1: its 8 Might makes Sky Splitter almost free, and when it dies it plays the top card of your deck for free (set that card up with its Predict 3). Ruined Rex deals 4 when it dies; Ferrous Forerunner leaves two 3 Might Mechs. Ekko - Revolutionary costs 3, enters ready and attacks, then his own ability (discard 1, pay 1 energy + 1 Fury) replays him to base as a new unit, so he survives.",
      keys: ['Clocktower Guardian', 'Ekko - Revolutionary', 'Ruined Rex', 'Sky Splitter', 'The Empyrean', 'Thousand-Tailed Watcher'],
      tips: ['Mulligan for cheap interaction (Hextech Ray, Stupefy, Plundering Poro) plus a Clocktower Guardian or Ruined Rex.', 'Empower the legend with leftover energy at the end of any turn where you do not need it.', 'Best line: Clocktower Guardian for 6 + 1, then Sky Splitter for about 0 the same turn, then a free card when the Guardian dies.', 'Ekko - Revolutionary for 3 grabs an open battlefield; keep 1 energy, a Fury rune and a spare card so he can save himself.', 'Doomed units do not block, so never spend the discount on your only defender. The discount is lost if you play a different unit first. Do not spend it on 2-cost units.', 'Blink variant: -2 Watchful Sentry -3 Lecturing Yordle +3 Temporal Breach +2 Chronobreak. A blinked doomed unit comes back as a new unit (no longer dies) and its play effect triggers again (Empyrean draws 2 more, Riptide Rex deals 6 again). Simulated 53.8% vs 61.7% for this list, but the AI rarely sets it up; a human can.', 'Simulated 61.7% against the weighted Vegas field (600 games).'],
      ai: { key: { 'Clocktower Guardian': 2.5, 'The Empyrean': 2, 'Thousand-Tailed Watcher': 2, 'Ruined Rex': 1.5, 'Sky Splitter': 1.5 }, attack: 'normal', reserve: 1 } },
    ivernplaza: { style: 'Hold midrange / alternate win', source: 'Designed build: the Ivern hold deck with The Grand Plaza (hold with 7+ units there to win) and Flurry of Feathers',
      plan: "Plays exactly like the Ivern hold deck, plus an alternate win when The Grand Plaza is in play. The Grand Plaza: when you hold it with 7 or more of your units there, you win the game. Take it early and play every new unit straight onto it; Frisky Hunter, Ultrasoft Poro and Hunting Dog add extra bodies. Once you hold it with 3 or more units, keep 4 energy open and cast Flurry of Feathers (Reaction: four 1 Might Birds) there at the end of the opponent's turn, after their attacks. You then have 7+ units at your next hold and win. Vilemaw protects the pile: while she is at the Plaza, enemy units with less Might than her (8) deal no combat damage there, and with Ambush you can drop her in as a reaction when they attack.",
      keys: ['The Grand Plaza', 'Flurry of Feathers', 'Vilemaw', 'Ultrasoft Poro', 'Hunting Blind', 'Raucous Anthem'],
      tips: ['Mulligan like the hold deck: 2-cost animals plus Frisky Hunter or Ultrasoft Poro. Flurry is a fine keep but not a must.', 'Once you control The Grand Plaza, play units directly onto it and walk ready units from base in every turn.', 'Cast Flurry of Feathers at the END of the opponent\'s turn, never on your own turn: the Birds should not have to survive an attack.', 'Put Hunting Blind on the Plaza so your 1 Might tokens get Shield 2.', 'Vilemaw: keep 8 energy open on their turn once the Plaza is stacked and Ambush her in when they attack it; enemies smaller than her deal no combat damage there, and she draws a card each time you hold.', 'Never Brush The Grand Plaza with the legend.', 'Watch for big attacks that trade one unit into many Birds, and Charm effects that pull a unit off the Plaza.', 'In the simulator this deck always uses The Grand Plaza as its battlefield. In a real event you choose your battlefield, so pick the Plaza; the other two are listed only to make the deck legal.', 'When you play Flurry of Feathers (or another token card) while you control the Plaza, you are asked whether to put the tokens there; say yes.', 'Simulated 66.3% vs 62.1% for the previous Azir version (1,000 games each, same seeds). Tested in Azir\'s slot: Vilemaw best; Faithful Manufactor, Vanguard Captain, Royal Guard, Garen, Darius, Taric and Lillia all a little better than Azir. A third Vilemaw or adding Faithful Manufactor did not help.', 'Sideboard (8): 1 Hidden Blade, 1 Back Off, 2 Vengeance, 2 Decree of Unity, 2 Hush.', 'Games 2 and 3 (you cannot pick the Plaza again): -2 Flurry of Feathers, +1 Hidden Blade, +1 Back Off. Simulated 62.9% on Vilemaw\'s Lair / Forbidding Waste (1,000 games). Tested and worse: the unchanged list 61.7%, -2 Ultrasoft Poro +2 Royal Guard 61.4%, -2 Hunting Dog +2 Faithful Manufactor 61.3%, Azir + Emperor\'s Divide 59.5%, Vanguard Captain 58.3%, Garen + Taric 56.9%, the full Azir hold list 58.3%. Keep both Vilemaw.', 'Against Diana: -1 Discipline, -1 Hunting Blind, +2 Vengeance (+9 to +10% in two runs); Decree of Unity was about as good. Against Irelia, Vengeance gave +1 to +8%. Keep Hunting Blind in against Vex: every list that cut it lost 6 to 20% there.', 'Tested and not worth it in this deck: Hush, Decree of Focus, Not So Fast, Wind Wall, Thwonk!, Rune Prison, Crumbling Sands, Disarming Rake. None fixed Fiora, Kai\'Sa or Master Yi (34 to 42%), which stay the hard matchups. Hush is in the sideboard as the flex answer for Fiora, Irelia and Master Yi: it gained 4 to 6% there in the first run but nothing in the second, so the simulator does not prove it.'],
      ai: { key: { 'Raucous Anthem': 2.5, 'Hunting Blind': 2, 'Ivern - Nurturer': 2, 'Ultrasoft Poro': 1.5, 'Daisy!': 2, 'Flurry of Feathers': 2 }, attack: 'normal', reserve: 1, reinforce: true } },
    ivernsvell: { style: 'Four-tag combo / all-in', source: "Designed build: the four-tag Reckoner deck with 3 Svellsongur, after the casual 'Bye Bye Daisy' list (Bountii, Oct 2026)",
      plan: "Get Bird, Cat, Dog and Poro on board (Friend to All can take the missing tag himself), then equip Svellsongur to Friend to All. Svellsongur copies his text, so each copy scores his bonus point again. Holding any battlefield with all four tags: 2 points with no Svellsongur, 3 with one, 4 with two. On Reckoner's Arena his conquer effect also triggers on hold: 3 points with none, 5 with one, 7 with two. That can win from 1 point in a single turn. Everything else in the deck covers tags or protects Friend to All.",
      keys: ['Ivern - Friend to All', 'Svellsongur', "Reckoner's Arena", 'Alpha Wildclaw', 'Not So Fast'],
      tips: ['Equip Svellsongur only to Friend to All. On anything else it is a 4-mana do-nothing.', 'Equip and play cards on the turn before you hold, then keep Not So Fast, Block or Defy open on their turn. They need to kill Friend to All or take the battlefield back.', 'Alpha Wildclaw (7 Might) next to Friend to All (6 Might) stops enemy spells and abilities from choosing him.', "Never turn Reckoner's Arena into Brush.", 'Count the tags before you commit: if the only Bird is a token, keep a second Bird source in hand.', 'If Friend to All dies, the Svellsongurs stay in play; re-equip them to the next copy.', "The AI pilots this deck badly (42% in AI-vs-AI tests) because it rarely lines up the tags and the hold; it is built for a human to play."],
      ai: { key: { 'Ivern - Friend to All': 3.5, 'Svellsongur': 2.5, 'Alpha Wildclaw': 2, 'Daisy!': 2, 'Friendship': 1.5 }, attack: 'normal', reserve: 1, reinforce: true } },
    ivernreckoner: { style: 'Four-tag combo / control', source: "Designed build: the community Ivern core (Defy, Discipline, Mouser, Stalwart Poro, Ramhound, Friendship, Back Off, Hidden Blade; Vilemaw's Lair and Forbidding Waste; 7 Calm / 5 Order) with Friend to All as champion, 3 Daisy! and the Reckoner's Arena combo",
      plan: "Get all four tags (Bird, Cat, Dog, Poro) on board early. Mouser is a Cat, Stalwart Poro a Poro, Ramhound and Hunting Dog Dogs; Iridescent Avian, Frisky Hunter's token and Hunting Dog's token cover Bird, and Friend to All can take the tag you are missing. With all four: Daisy! costs 5 instead of 9, enters ready and stuns when she attacks; Friendship gives +4 Might for 1 energy; Friend to All scores an extra point whenever he conquers or holds. The combo: park Friend to All on Reckoner's Arena. Holding it re-triggers his conquer effect, so one hold scores 3 points. Protect him with Block, Not So Fast, Defy and Alpha Wildclaw.",
      keys: ['Ivern - Friend to All', 'Daisy!', "Reckoner's Arena", 'Friendship', 'Iridescent Avian'],
      tips: ["Never turn Reckoner's Arena into Brush: you lose the double trigger. Make Brush on the other battlefield.", 'Mulligan for 2-cost animals of different tags; Bird is the one you are most likely to miss.', 'Alpha Wildclaw (7 Might) next to Friend to All (6 Might) stops enemy spells and abilities from choosing him.', 'Hold Not So Fast or Block for the turn they try to remove Friend to All.', 'All-in option: swap 2 Daisy! for 2 Svellsongur and equip it to Friend to All; each copy triggers his point again, so an Arena hold with one attached scores 5. In AI testing the Daisy! version was clearly stronger, so treat Svellsongur as a high-risk swap.', "Reckoner's Arena is in only about one game in three; otherwise win with Daisy! and Friendship."],
      ai: { key: { 'Ivern - Friend to All': 3, 'Daisy!': 3, 'Alpha Wildclaw': 2, 'Friendship': 1.5, 'Iridescent Avian': 1.5 }, attack: 'normal', reserve: 1, reinforce: true } },
    ivernsim: { style: 'Pets / go-wide midrange', source: 'Sim build: cross-entropy search over every legal Calm/Order card, then hill-climbed against the Las Vegas RC field',
      plan: 'Flood the board with cheap pets (Hunting Dog, Lonely Poro, Soaring Scout, Crimson Pigeons, Hungry Wolf, Frostcoat Mother) so every tag is covered and Ivern - Green Father can turn battlefields into Brush. Ivern - Nurturer digs for more units, Pakaa Protector and Solari Sunhawk hold the line, and Mordekaiser - Dominating closes games.',
      keys: ['Mordekaiser - Dominating', 'Ivern - Nurturer', 'Crimson Pigeons', 'Frostcoat Mother', 'Hungry Wolf'],
      tips: ['Ivern - Friend to All rarely gets all four tags in time; treat him as a big body and a bonus when it happens.', 'Crimson Pigeons gets +2 Might when attacking alongside another unit, so attack in pairs.', 'Make Brush only where you have more pets than the opponent.'],
      ai: { key: { 'Mordekaiser - Dominating': 3, 'Ivern - Nurturer': 2, 'Crimson Pigeons': 1.5, 'Frostcoat Mother': 1.5, 'Ivern - Friend to All': 2 }, attack: 'normal', reserve: 1, reinforce: true } },
    ivern: { style: 'Pets / Brush midrange', source: 'riftwatch.gg (Melbourne Showdown, 24-25 Oct 2026, 48th, Sadnath)',
      plan: 'Play pets (Poro, Dog, Cat, Bird) and keep a mix of tags on the board. When you conquer or hold, Ivern - Green Father turns that battlefield into Brush, where your pets and Ivern units get +1 Might. Ivern - Nurturer and Daisy! reward a wide pet board; Defy, Block, Discipline and Back Off protect the board while you score.',
      keys: ['Ivern - Nurturer', 'Daisy!', 'Affectionate Poro', 'Astral Heron', 'Friendship'],
      tips: ['Brush buffs enemy pets too, so avoid making Brush where the opponent has more pets.', 'Turning an opponent\'s battlefield into Brush removes its text, which is useful against hostile battlefields.', 'Birds are the thinnest tag; Iridescent Avian and Astral Heron help cover it.'],
      ai: { key: { 'Ivern - Nurturer': 3, 'Daisy!': 2, 'Affectionate Poro': 1.5, 'Astral Heron': 1.5, 'Friendship': 1.5 }, attack: 'normal', reserve: 1, reinforce: true } },
    jinxbaron: { style: 'Discard / Baron reanimator', source: 'Sim build: the Las Vegas RC 1st-place Kennen core (asc-a-turtle) with Jinx discard cards in place of the Order cards',
      plan: 'Discard Baron Nashor early with Jinx - Demolitionist (discard 2), Chemtech Enforcer, Evershade Stalker and Traveling Merchant, then play it from the trash with The Harrowing or Soulgorger. Every discard readies Jinx - Rebel and gives her +1 Might, and the legend refills an empty hand. Up from the Deep and Illaoi make Tentacles that grow Illaoi.',
      keys: ['Baron Nashor', 'The Harrowing', 'Jinx - Demolitionist', 'Illaoi - Prophet of the Great Kraken', 'Soulgorger'],
      tips: ['Discard Barons rather than cheap cards while you still have The Harrowing or Soulgorger.', 'The Harrowing ignores the energy cost but you still pay the Power: 2 Chaos for the spell and 3 Chaos for Baron.', 'Jinx - Rebel readies whenever you discard, so loot after she attacks.'],
      ai: { key: { 'Baron Nashor': 3, 'The Harrowing': 3, 'Soulgorger': 2, 'Illaoi - Prophet of the Great Kraken': 3, 'Jinx - Demolitionist': 1.5 }, attack: 'normal', reserve: 1, reinforce: true } },
    kennenchaos: { style: 'Tentacles / big Chaos', source: 'riftwatch.gg (Las Vegas RC Day 2, asc-a-turtle)',
      plan: 'All 12 runes are Chaos: the Order cards (Kennen, Keeper of Balance, Carrion Dredger, Hunting Dog) cost energy only. Up from the Deep and Illaoi flood the board with Tentacle tokens, which grow Illaoi. Tideturner, Ride the Wind and Switcheroo reposition; The Harrowing, Soulgorger and Baron Nashor finish.',
      keys: ['Illaoi - Prophet of the Great Kraken', 'Up from the Deep', 'Baron Nashor', 'The Harrowing', 'Kennen - Keeper of Balance'],
      tips: ['Every token you control gives Illaoi +1 Might.', 'Up from the Deep can be replayed from the trash with Flow for 3 energy.', 'Soulgorger can replay a Baron Nashor from your trash without paying its energy.'],
      ai: { key: { 'Illaoi - Prophet of the Great Kraken': 3, 'Up from the Deep': 2, 'Baron Nashor': 3, 'The Harrowing': 2, 'Kennen - Keeper of Balance': 2 }, attack: 'normal', reserve: 1, reinforce: true } },
    kennenpack: { style: 'Pack / big units', source: 'riftwatch.gg (Manila Showdown 3rd, Lorenzo Dyogi)',
      plan: 'Chaos/Order value: cheap units (Trifarian Captain, Tideturner, Vanguard Captain, Soaring Scout) hold the board while Treasure Trove and Pack of Wonders loop for cards and runes. Pack of Wonders returns a Hidden Tideturner or a spent unit to replay it, which also empowers Kennen\'s legend. Ramp into Rift Herald, Mordekaiser, Dominating and Baron Nashor; Sacrifice and Deathgrip turn the big units into removal or a huge attacker, and The Harrowing replays one from the trash.',
      keys: ['Pack of Wonders', 'Treasure Trove', 'Rift Herald', 'Baron Nashor', 'Mordekaiser - Dominating', 'Tideturner'],
      tips: ['Kill Treasure Trove with Pack of Wonders or its own ability for a card and a rune.', 'Return Tideturner or Trifarian Captain with Pack of Wonders to replay its play effect.', 'Baron Nashor can\'t be chosen by enemy spells: land it once you have 10 energy.'],
      ai: { key: { 'Pack of Wonders': 2, 'Treasure Trove': 2, 'Rift Herald': 2, 'Baron Nashor': 3, 'Mordekaiser - Dominating': 2 }, attack: 'normal', reserve: 1, reinforce: true } },
    leblanc: { style: 'Deathknell synergy', source: "riftwatch.gg (Manila Showdown 15th, MtyAlley Angelo)",
      plan: 'Build around Deathknell: units that give value when they die. LeBlanc - Fragmented and Karthus (Deathknells trigger twice) are the engine; Baited Hook kills your own unit to pull a bigger one from the deck. Snowball the mid-game or out-value the opponent.',
      keys: ['Karthus - Eternal', 'LeBlanc - Fragmented', 'Baited Hook', 'Mirror Image', 'Ruined Rex', 'Glasc Mixologist'],
      tips: ['Get Karthus on the board before your big Deathknell units die.', 'Use Baited Hook on a unit whose Deathknell you want anyway.', 'Mirror Image can copy an enemy unit to fight the original.'],
      ai: { key: { 'Karthus - Eternal': 3, 'Ruined Rex': 1, 'Glasc Mixologist': 1 }, attack: 'aggro', reserve: 0, reinforce: true } },
    rengar: { style: 'Aggro', source: "riftwatch.gg (Manila Showdown 10th, Justin Cu)",
      plan: 'Seize the lead early and never give it back. Win the first showdowns with cheap units like Inferna (3 Might when attacking) and Irresistible Faefolk (drags a defender in), use Ambush to hide how much Might you really have, and keep drawing with Kai\'Sa, Kinkou Initiate and Nidalee.',
      keys: ['Inferna', 'Irresistible Faefolk', 'Pit Rookie', 'Kai\'Sa, Survivor', 'Punch First', 'Rengar, Trophy Hunter'],
      tips: ['Attack every turn early — Rengar has few comeback tools.', 'Play a unit before attacking: the legend gives +1 Might.', 'Hold Ambush units to surprise a defender or an attacker.'],
      ai: { key: { 'Inferna': 2, 'Irresistible Faefolk': 1.5, 'Pit Rookie': 1, 'Punch First': 1 }, attack: 'aggro', reserve: 0 } },
    irelia: { style: 'Tempo / value', source: 'riftbound.gg/irelia-blade-dancer-guide',
      plan: 'Control the pace while Irelia, Fervent dominates the board and Stellacorn Herder draws cards whenever it moves. Some lists add Astral Heron to hold battlefields late. Protect key units with Zhonya\'s Hourglass, Discipline, Defiant Dance and Defy; move them with Tideturner, Ride The Wind and Boots of Swiftness.',
      keys: ['Irelia, Fervent', 'Stellacorn Herder', 'Tideturner', 'Discipline', 'Defy', 'Zhonya\'s Hourglass'],
      tips: ['Keep 1–2 runes open for Defy or Discipline once your key units are out.', 'Move Stellacorn Herder back and forth to keep drawing.', 'Target your own exhausted units with spells to ready them through the legend.'],
      ai: { key: { 'Irelia, Fervent': 3, 'Tideturner': 1 }, attack: 'safe', reserve: 2, moveDraw: true, reinforce: true } },
    akali: { style: 'Value / protect', source: "riftwatch.gg (Manila Showdown 6th, lovestorm)",
      plan: "Calm/Fury midrange: Kai'Sa, Jhin and Ferrous Forerunner pressure early, Shuriken Flip and Falling Star clear blockers, and Defy, Discipline and Guardian Angel keep Akali and Jhin alive. Vilemaw ambushes in late; Long Swords make every unit a threat.",
      keys: ["Akali - Deadly Weapon", "Jhin - Murderous Artist", "Kai'Sa - Survivor", "Shuriken Flip", "Falling Star", "Vilemaw"],
      tips: ["Don't fall behind on board early: Shuriken Flip and Falling Star are your catch-up tools.", "Jhin adds energy and power every time he moves: move him every turn.", "Akali's legend can pull a unit out of a losing showdown."],
      ai: { key: {"Jhin - Murderous Artist": 2, "Kai'Sa - Survivor": 1.5, "Shuriken Flip": 1.5, "Vilemaw": 1.5}, attack: 'normal', reserve: 2, moveDraw: true, reinforce: true } },
    jayce: { style: 'Ramp / big threats', source: "riftwatch.gg (Budapest Showdown 26th, JSTR kanister)",
      plan: "Body/Mind dragon ramp: Herald of Scales makes Dragons 2 cheaper, Gentle Gemdragon readies 2 runes for every Dragon you play, and Catalyst of Aeons, Platewyrm Egg, Energy Conduit and Acceleration Gate ramp into Elder Dragon and The Empyrean. Temporal Breach takes extra turns once the board is yours.",
      keys: ["Herald of Scales", "Gentle Gemdragon", "Elder Dragon", "Catalyst of Aeons", "Acceleration Gate", "Platewyrm Egg"],
      tips: ["Play Herald of Scales before your Dragons: they cost 2 less.", "Every Dragon you play readies 2 runes while Gentle Gemdragon is out.", "Acceleration Gate readies 4 runes: it's a big ramp turn."],
      ai: { key: {"Herald of Scales": 2.5, "Gentle Gemdragon": 2.5, "Elder Dragon": 3, "Catalyst of Aeons": 2, "Platewyrm Egg": 1.5}, attack: 'normal', reserve: 0, reinforce: true } },
    masteryi: { style: 'Hold with a lone defender', source: 'riftbound.gg/master-yi-wuju-bladesman-guide',
      plan: 'Seize a battlefield early and hold it with a single unit: Master Yi gives a lone defender +2 Might, so cheap units like Lonely Poro and Scuttle Crab beat early attackers. The opponent either lets you score, or spends cards to break through. Then develop bigger threats like Ruin Runner and retake battlefields.',
      keys: ['Master Yi - Tempered', 'Lonely Poro', 'Scuttle Crab', 'Ruin Runner', 'Charm', 'Punch First'],
      tips: ['Defend each battlefield with exactly one unit to get the +2.', 'Play a 2-cost unit on turn 2 every game.', 'Charm can drag a unit into your defender or pull a defender away.'],
      ai: { key: { 'Master Yi - Tempered': 2, 'Ruin Runner': 2, 'Lonely Poro': 1, 'Scuttle Crab': 1 }, attack: 'normal', reserve: 1, holdLone: true } },
    azir: { style: 'Equipment → Sand Soldiers', source: "riftwatch.gg (Budapest Showdown 34th, Patrizio Spadoni)",
      plan: 'Play cheap Equipment every turn so Azir\'s legend can make a Sand Soldier, and build a wide board while controlling the opponent with stuns and removal (Back Off, Hidden Blade). Late game, Arise! makes a Sand Soldier per Equipment, two of them ready to conquer immediately.',
      keys: ['Arise!', 'Guards!', 'Back Off', 'Hidden Blade', 'Discipline', 'Defy'],
      tips: ['Play an Equipment every turn, then use the legend for a Sand Soldier.', 'Save Arise! for when you control many Equipment.', 'Stun the attacker that threatens your Sand Soldiers.'],
      ai: { key: { 'Arise!': 3, 'Back Off': 1, 'Hidden Blade': 1 }, attack: 'normal', reserve: 1, equipAlways: true, reinforce: true } },
    vex: { style: 'Hold / control', source: "riftwatch.gg (Manila Showdown 5th, Arcturus Gabriel Mendenilla)",
      plan: "Calm/Chaos hold control: get set on a battlefield and control what the opponent sends at it. Vex, Apathetic stuns units played while she's on a battlefield; Astral Heron and Sneaky Deckhand make support cheap; Tornado Warrior and Steel Paws hold the line. Back Off, Switcheroo, Defy and Discipline handle attacks; Guardian Angel keeps key units alive.",
      keys: ["Vex - Apathetic", "Astral Heron", "Tornado Warrior", "Steel Paws", "Back Off", "Switcheroo"],
      tips: ["Holding draws a card each turn through the legend: keep units on your battlefield.", "Get Vex, Apathetic onto a battlefield early.", "Stun or bounce big attackers instead of trading."],
      ai: { key: {"Vex - Apathetic": 3, "Astral Heron": 2, "Tornado Warrior": 1.5, "Back Off": 1}, attack: 'safe', reserve: 2, reinforce: true } },
    reksai: { style: 'Aggro tokens', source: "riftwatch.gg (Manila Showdown 28th, TD YouJulzz)",
      plan: 'A proactive deck that plays on its own turn: flood the board with tokens (Noxian Emissary, Forge of the Future), remove blockers cheaply (Cull the Weak, Imperial Decree), and conquer — Rek\'Sai\'s legend plays cards off the top of your deck every time you conquer. Strong when the opponent can\'t remove the tokens; predictable otherwise.',
      keys: ['Noxian Emissary', 'Forge of the Future', 'Void Rush', 'Cleave', 'Blood Rush', 'Rek\'Sai - Breacher'],
      tips: ['Conquer every turn you can — the legend refunds you in cards.', 'Assault spells (Cleave, Blood Rush) turn small tokens into attackers.', 'Cull the Weak is great when you have tokens and they don\'t.'],
      ai: { key: { 'Noxian Emissary': 1.5, 'Forge of the Future': 1.5, 'Void Rush': 2, 'Rek\'Sai - Breacher': 1.5 }, attack: 'aggro', reserve: 0, conquerReserve: 3 } },
    riven: { style: 'Hold / exhaust synergy', source: "riftwatch.gg (Manila Showdown 4th, Rey Andrian Perez)",
      plan: "Calm/Chaos: units you play to battlefields you control enter ready, and Riven's cards reward exhausting your own units (Reckless Innovator makes Gold or draws). Hold a battlefield with Astral Heron and Blitzcrank, protect it with Defy, Discipline and Rebuke, and use Blade of the Exile (Ganking); Forge of the Fluft lets the legend attach it for free.",
      keys: ["Riven - Deserter", "Blade of the Exile", "Reckless Innovator", "Astral Heron", "Blitzcrank - Impassive", "Baron Nashor"],
      tips: ["Hold one battlefield and protect it.", "Equip Blade of the Exile for +Might and Ganking; with Forge of the Fluft the legend attaches it for free.", "Astral Heron makes your next support card cheaper."],
      ai: { key: {"Blade of the Exile": 2, "Astral Heron": 2, "Reckless Innovator": 1, "Baron Nashor": 1.5}, attack: 'normal', reserve: 1, moveDraw: true, reinforce: true } },
    evelynn: { style: 'Hidden cards', source: "riftwatch.gg (Manila Showdown 1st, Andre Ryan See)",
      plan: "Body/Chaos hidden cards: hide cards at battlefields you hold and reveal them on your own turn (Evelynn's legend draws the first time each turn you play from face down). Gutter Guardian and Pyke, Returned make Gold to pay for hiding; Rengar, Trophy Hunter, Vex and K'Sante pressure the board, and Hold 'Em, Switcheroo and Star-Crossed blow out attacks.",
      keys: ["Evelynn - Entrancing", "Pyke - Returned", "Rengar - Trophy Hunter", "Gutter Guardian", "Hold 'Em", "Switcheroo"],
      tips: ["Hide a card every turn you can afford it.", "Reveal hidden cards on your turn to draw from the legend.", "Keep a hidden Switcheroo or Hold 'Em where the opponent wants to attack."],
      ai: { key: {"Evelynn - Entrancing": 1.5, "Pyke - Returned": 1.5, "Rengar - Trophy Hunter": 1.5, "Gutter Guardian": 1}, attack: 'normal', reserve: 1, hideEager: true, reinforce: true } },
    mordekaiser: { style: 'Brute force', source: "riftwatch.gg (Budapest Showdown 18th, Papagathangelou Michail)",
      plan: "Fury/Order big units: Mordekaiser's legend banishes units or gear from your trash to pay power, so trade early units freely. Trifarian Captain and Honest Broker dig; Jarvan IV, Harnessed Dragon and Rift Herald hit hard; Forbidden Technique and Meticulous Restorationist come back from the trash whenever you play a 7+ cost card. Mordekaiser, Dominating finishes.",
      keys: ["Mordekaiser - Dominating", "Jarvan IV - Royal Heir", "Trifarian Captain", "Harnessed Dragon", "Realm of Death", "Rift Herald"],
      tips: ["Trade early units: they fuel the legend's power later.", "Playing a 7+ cost card lets Meticulous Restorationist and Forbidden Technique come back from the trash.", "Jarvan IV pulls another unit into his attack."],
      ai: { key: {"Mordekaiser - Dominating": 3, "Jarvan IV - Royal Heir": 2, "Trifarian Captain": 1.5, "Harnessed Dragon": 1.5}, attack: 'aggro', reserve: 0 } },
    orianna: { style: 'Gear into units', source: "riftwatch.gg (Manila Showdown 51st, AKB HAVATITE)",
      plan: "Calm/Mind gear into units: play strong gear (The Ball, Frigid Jewel, Brutalizer) and turn the biggest one into a unit each turn with Orianna's legend. Orianna, Exquisite only deals damage with a gear nearby, so keep gear on her battlefield. Defy, Discipline and Stupefy protect the board; Irelia and Thousand-Tailed Watcher add threats.",
      keys: ["The Ball", "Frigid Jewel", "Orianna - Exquisite", "Brutalizer", "Irelia - Fervent", "Consult the Past"],
      tips: ["Turn your most expensive gear into a unit each turn.", "Keep a gear at Orianna, Exquisite's battlefield so she deals damage.", "Expect gear removal: keep Defy up if you can."],
      ai: { key: {"The Ball": 2.5, "Frigid Jewel": 2, "Orianna - Exquisite": 1.5, "Irelia - Fervent": 1.5}, attack: 'safe', reserve: 1, reinforce: true } },
    seraphine: { style: 'Token swarm', source: 'riftbound.gg/seraphine-starry-eyed-songstress-guide',
      plan: 'Flood the board with Recruit tokens and exhaust three units at once to trigger Seraphine: her legend makes a spell cost 2 less, and Seraphine, Inspiring draws when you exhaust three. Raucous Anthem is the finisher; Encore and Concert Poster keep the tokens coming.',
      keys: ['Seraphine - Inspiring', 'Encore', 'Concert Poster', 'Raucous Anthem', 'Vanguard Captain', 'Eclipse'],
      tips: ['Make tokens early; exhausting three at once is your engine.', 'Use the legend discount on your expensive spells.', 'Raucous Anthem with a wide board usually wins the game.'],
      ai: { key: { 'Seraphine - Inspiring': 2, 'Encore': 2, 'Raucous Anthem': 2, 'Concert Poster': 1 }, attack: 'normal', reserve: 0, seraphine: true } },
    sett: { style: "Aggro / Battlefield control (buffs)", source: "riftbound.gg/sett-the-boss-guide/",
      plan: "Body/Order buff aggro that scores at all costs: put +1 buffs on cheap units, make Fiora - Victorious Mighty early, then spend buffs for free pump (Call to Glory, Sett - Brawler) to win every showdown. The legend recalls a buffed unit that would die, and readies itself whenever you conquer, so trades always favour you.",
      keys: ["Fiora - Victorious", "Pit Rookie", "Pillaged Armory", "Showstopper", "Trifarian Captain", "Irresistible Faefolk"],
      tips: ["Turn 1: Trifarian Captain (dig for Pit Rookie / First Mate / Pillaged Armory) or Irresistible Faefolk.", "Turn 2: Pit Rookie buffing your turn-1 unit; or Pillaged Armory deployed at the battlefield you want plus Showstopper to buff a base unit and move it there.", "Turn 3: Fiora - Victorious, then buff her (Pit Rookie / Showstopper / Pillaged Armory) to 5 Might: Mighty gives Deflect, Ganking and Shield."],
      ai: { key: {"Fiora - Victorious": 4, "Pit Rookie": 3, "Pillaged Armory": 3, "Showstopper": 3, "Trifarian Captain": 2, "Irresistible Faefolk": 2}, attack: "aggro", reserve: 1 } },
    fiora: { style: "Midrange / Ramp (Mighty)", source: "runesandrift.com (Qingdao Regional Open 3rd, JHM)",
      plan: "Body/Order Mighty ramp: whenever one of your units becomes Mighty (5+ Might), the legend channels a rune. Buffs make that happen early: Sea Monkey (pay 1 more), Pillaged Armory, Shepherd's Heirloom, Valley of Idols, Pit Rookie and Punch First. The extra runes reach the 8-cost top end early: Rift Herald (7 Might, draws units when it moves) and Harnessed Dragon (kills an enemy unit). Fiora, Victorious gets Deflect, Ganking and Shield while Mighty. Vi ambushes and stuns, and Hidden Blade and Riposte handle threats.",
      keys: ["Rift Herald", "Harnessed Dragon", "Fiora - Victorious", "Vi - Peacekeeper", "Shepherd's Heirloom", "Pillaged Armory"],
      tips: ["Every unit that reaches 5 Might channels a rune through the legend: buff early to ramp into Rift Herald and Harnessed Dragon.", "Pay the extra 1 for Sea Monkey when you can: the buff is permanent.", "Call to Glory is free if you spend a buff.", "Keep Fiora, Victorious at 5+ Might so she has Shield, Ganking and Deflect."],
      ai: { key: {"Rift Herald": 3, "Harnessed Dragon": 3, "Fiora - Victorious": 3, "Vi - Peacekeeper": 2, "Shepherd's Heirloom": 2, "Pillaged Armory": 2}, attack: "normal", reserve: 1, reinforce: true } },
    jhin: { style: "Control / Big spells", source: "riftwatch.gg (Manila Showdown 25th)",
      plan: "Mind/Fury spell control: cast removal and card draw, and every spell you pay 4+ energy for is banished by the legend; at four banished they go back to the trash, you channel 4 runes and draw 1. After a 4-energy spell, Jhin, Meticulous Killer costs only 1 Mind power. Curtain Call is the flexible finisher: pick modes and pay to repeat.",
      keys: ["Curtain Call", "Jhin - Meticulous Killer", "Singularity", "Rocket Barrage", "Time Warp", "Thousand-Tailed Watcher"],
      tips: ["Cast your 4+ energy spell first, then play Jhin, Meticulous Killer for 1 power.", "Four banished spells refund 4 runes: count toward it before committing to a Time Warp turn.", "Curtain Call: repeat it when two modes kill something."],
      ai: { key: {"Curtain Call": 2, "Jhin - Meticulous Killer": 3, "Singularity": 2, "Thousand-Tailed Watcher": 2}, attack: "normal", reserve: 2 } },
    zed: { style: "Aggro / Hidden", source: "riftwatch.gg (Manila Showdown 27th)",
      plan: "Chaos/Fury tempo: cheap units and face-down cards. Katarina, Reckless readies whenever you hide a card and pings an enemy when you play one from face down; Mischievous Marai deals 2 when played to a battlefield. Death Mark burns and leaves a Shadow Clone, which Zed, Without a Sound can swap with to jump into fights. The legend empowers when you banish your own cards and can then loot.",
      keys: ["Zed - Without a Sound", "Katarina - Reckless", "Death Mark", "Rek'Sai - Breacher", "Edge of Night", "Pyke - Returned"],
      tips: ["Hide cards early: each one readies Katarina.", "Place Shadow Clones at contested battlefields so Zed can swap in.", "Use the empowered legend to loot away dead cards."],
      ai: { key: {"Zed - Without a Sound": 3, "Katarina - Reckless": 2, "Rek'Sai - Breacher": 2, "Edge of Night": 1}, attack: "aggro", reserve: 1, hideEager: true } },
    mel: { style: "Control / Empower", source: "riftwatch.gg (Manila Showdown 52nd)",
      plan: "Chaos/Mind spells and empower: Mel, Defiant Soul empowers by discarding a spell and banishes an enemy with 3 Might or less at a battlefield. Every time you empower something else the legend empowers too, and can spend it for -2 Might in a fight. Applied Researchers (empowered) make spells cheaper, Shock Blast costs 2 less while you control something empowered, and Rebuttal counters.",
      keys: ["Mel - Defiant Soul", "Applied Researchers", "Shock Blast", "Rebuttal", "Time Warp", "Thousand-Tailed Watcher"],
      tips: ["Empower Mel, Defiant Soul right away to banish a small enemy unit.", "Hold the legend's -2 Might for a showdown.", "Keep 2 energy up for Rebuttal on their big turn."],
      ai: { key: {"Mel - Defiant Soul": 3, "Applied Researchers": 2, "Thousand-Tailed Watcher": 2}, attack: "normal", reserve: 2 } },
    vi: { style: "Midrange / Excess damage", source: "riftwatch.gg (Manila Showdown 53rd)",
      plan: "Fury/Order beatdown: attack with more Might than you need. When you conquer with 3+ excess damage the legend readies a unit, and Hextech Gauntlets draw a card. Long Sword and Gem Jammer push damage; Seal of Rage ramps Fury power. Lost to the Sands and Hidden Blade clear blockers.",
      keys: ["Vi - Peacekeeper", "Hextech Gauntlets", "Trifarian Captain", "Kai'Sa - Survivor", "Jhin - Murderous Artist", "Lost to the Sands"],
      tips: ["Overkill on purpose: 3 excess damage readies a unit to attack again.", "Equip Hextech Gauntlets on your biggest attacker.", "Clear the lone blocker with Lost to the Sands before attacking."],
      ai: { key: {"Vi - Peacekeeper": 3, "Hextech Gauntlets": 2, "Trifarian Captain": 2, "Kai'Sa - Survivor": 2}, attack: "aggro", reserve: 1 } },
    pyke: { style: "Midrange / Gold", source: "riftwatch.gg (Manila Showdown 56th)",
      plan: "Chaos/Fury value: Pyke and The List turn enemy deaths into Gold, Falling Star and Lost to the Sands remove units, and Fizz replays spells from the trash. Downwell resets the board when you are behind; Mindsplitter strips their best card; Lingering Animus enters ready after a friendly death.",
      keys: ["Pyke - Dockside Butcher", "The List", "Fizz - Trickster", "Falling Star", "Downwell", "Vex - Apathetic"],
      tips: ["Cast Downwell only when their board is worth more than yours.", "Play Lingering Animus after a trade so it can attack at once.", "Mindsplitter takes their most expensive card."],
      ai: { key: {"Pyke - Dockside Butcher": 3, "The List": 2, "Fizz - Trickster": 2, "Vex - Apathetic": 2}, attack: "normal", reserve: 1 } },
    poppy: { style: "Midrange / XP", source: "riftwatch.gg (Manila Showdown 63rd)",
      plan: "Body/Order XP: the legend gains 1 XP whenever you hold and spends 3 XP to draw. Enthralling Protector spends 2 XP to buff itself, Gemhand Hunter grows at level 6, and Keeper's Verdict puts an enemy unit back on top of its owner's deck. Fiora, Master Yi and Trifarian Captain are the beef.",
      keys: ["Poppy - Paragon", "Fiora - Victorious", "Master Yi - Tempered", "Keeper's Verdict", "Enthralling Protector", "Shepherd's Heirloom"],
      tips: ["Hold battlefields to bank XP, then cash 3 XP for a card.", "Keeper's Verdict on a big unit costs them a whole turn.", "Buff Enthralling Protector with spare XP."],
      ai: { key: {"Poppy - Paragon": 3, "Fiora - Victorious": 3, "Master Yi - Tempered": 2, "Trifarian Captain": 2}, attack: "normal", reserve: 1, reinforce: true } },
    jarvan: { style: "Aggro / Deploy gear", source: "riftwatch.gg (Manila Showdown 75th)",
      plan: "Body/Order go-wide: deploy gear at battlefields (Pillaged Armory, Demacian Standard) and the legend pays 1 power to move a unit there. Jarvan IV, Martial Paragon channels a rune when he conquers next to a Deploy gear; Qiyana ramps or draws on conquer; Unsung Hero draws 2 if it dies Mighty. Punch First, Rampage and Call to Glory win fights.",
      keys: ["Jarvan IV - Martial Paragon", "Demacian Standard", "Qiyana - Victorious", "Pillaged Armory", "Punch First", "Skystrike Squadron"],
      tips: ["Deploy gear where you plan to attack: the legend moves a unit in.", "Demacian Standard gives +2 Might every attack there.", "Get Unsung Hero to 5 Might before trading it."],
      ai: { key: {"Jarvan IV - Martial Paragon": 3, "Qiyana - Victorious": 2, "Demacian Standard": 2, "Pillaged Armory": 1}, attack: "aggro", reserve: 1 } },
    viktor: { style: "Midrange / Tokens", source: "riftwatch.gg (Manila Showdown 83rd)",
      plan: "Mind/Order Recruits: the legend makes Recruits, and Viktor, Leader adds a Recruit whenever another friendly non-Recruit unit dies. Imperial Decree, Cull the Weak and Eclipse control the board; Burn Away banishes a small unit or gear; Facebreaker stuns a blocker.",
      keys: ["Viktor - Leader", "Imperial Decree", "Sprite Fountain", "Burn Away", "Thousand-Tailed Watcher", "Escaped Grayback"],
      tips: ["Trade units freely once Viktor, Leader is out: each death leaves a Recruit.", "Use Recruits to pay for Escaped Grayback's empower.", "Save Imperial Decree for a wide board."],
      ai: { key: {"Viktor - Leader": 3, "Sprite Fountain": 2, "Thousand-Tailed Watcher": 2}, attack: "normal", reserve: 1 } },
    volibear: { style: "Ramp / Big units", source: "riftbound.gg/volibear-relentless-storm-guide/",
      plan: "Fury/Body ramp: every Mighty unit you play lets the legend channel an extra rune, so Jayce - Hammer in Hand (5 Might for 4) and Minotaur Reckoner snowball into Kadregrin, Volibear - Furious and Elder Dragon. Post-ban Dazzling Aurora is gone, so the deck wins by hard-casting fatties and clearing blockers with Stormbringer and Sky Splitter.",
      keys: ["Jayce - Hammer in Hand", "Elder Dragon", "Volibear - Furious", "Platewyrm Egg", "Mobilize", "Minotaur Reckoner"],
      tips: ["Turn 1: Mobilize (channel 1 rune exhausted) or Platewyrm Egg (empower it next turn for +2 energy per use).", "Turn 2: Jayce - Hammer in Hand (5 Might, Mighty) -> exhaust legend to channel a rune. Choose Ganking or Assault 2 when he readies.", "Minotaur Reckoner or Rengar - Trophy Hunter (each Mighty -> legend rune). Reckoner stops units moving back to base."],
      ai: { key: {"Jayce - Hammer in Hand": 4, "Elder Dragon": 4, "Volibear - Furious": 4, "Platewyrm Egg": 3, "Mobilize": 3, "Minotaur Reckoner": 3}, attack: "safe", reserve: 0 } },
    kaisa: { style: "Control / Removal", source: "riftwatch.gg (Budapest Showdown 8th, CC Jey)",
      plan: "Fury/Mind spell control: kill every unit that reaches a battlefield with cheap damage (Hextech Ray, Falling Star, Sky Splitter, Void Seeker, Singularity), using the legend's free rune for spells. Then land Thousand-Tailed Watcher or The Empyrean and take extra turns with Temporal Breach and Time Warp.",
      keys: ["Thousand-Tailed Watcher", "Sky Splitter", "Falling Star", "Hextech Ray", "The Empyrean", "Time Warp"],
      tips: ["Turn 1: Plundering Poro to take an empty battlefield, or hold Hextech Ray.", "Use Kai'Sa's legend every turn: it adds 1 any rune for a spell.", "Singularity: 6 damage to two units (two-for-one)."],
      ai: { key: {"Thousand-Tailed Watcher": 4, "Singularity": 3, "Void Seeker": 3, "Falling Star": 3, "Hextech Ray": 3, "The Empyrean": 3, "Sky Splitter": 2}, attack: "safe", reserve: 2, reinforce: true } },
    ezreal: { style: 'Gear / control', source: "riftwatch.gg (Budapest Showdown 51st, Mateusz Gadzina)",
      plan: "Chaos/Mind control: answer threats with Stupefy, Gust, Star-Crossed, Deadly Flourish, Wages of Pain and Singularity, grind value with Treasure Trove and Pack of Wonders, and use Ezreal's legend to draw once you have chosen enemy units or gear twice in a turn. Vex, Fizz and Thousand-Tailed Watcher hold the battlefields.",
      keys: ["Vex - Apathetic", "Thousand-Tailed Watcher", "The List", "Treasure Trove", "Pack of Wonders", "Deadly Flourish"],
      tips: ["Target two enemy units or gear with spells in one turn, then exhaust Ezreal to draw.", "Name the opponent's champion tag with The List.", "Kill Treasure Trove yourself when you need the card and the rune."],
      ai: { key: {"Vex - Apathetic": 3, "Thousand-Tailed Watcher": 3, "The List": 2, "Treasure Trove": 2, "Fizz - Trickster": 1}, attack: 'safe', reserve: 2, reinforce: true } },
    settkingpin: { style: 'Buff aggro (Kingpin)', source: 'riftwatch.gg (Stuttgart Regional 23rd of 315)',
      plan: 'Body/Order buff aggro built around Sett, Kingpin: every buffed friendly unit at his battlefield gives him +1 Might, and he has Tank. Buff cheap units with Pit Rookie, Pillaged Armory, Showstopper and Valley of Idols, push with Fiora, Victorious and Rengar, and let the legend save buffed units that would die.',
      keys: ['Sett - Kingpin', 'Fiora - Victorious', 'Pit Rookie', 'Pillaged Armory', 'Showstopper', 'Call to Glory'],
      tips: ['Stack buffed units on Sett, Kingpin\'s battlefield.', 'Pay 1 at Valley of Idols to buff units you play there.', 'Spend a buff to cast Call to Glory for free.'],
      ai: { key: { 'Sett - Kingpin': 3, 'Fiora - Victorious': 3, 'Pit Rookie': 2, 'Pillaged Armory': 2, 'Showstopper': 2 }, attack: 'aggro', reserve: 1 } },
    ornn: { style: 'Gear ramp', source: 'riftbound.gg (LDXP Sacramento 88th of 755)',
      plan: 'Calm/Mind gear deck: Ornn\'s legend adds power for gear, Seal of Focus and Poro Snax smooth mana and draw, Ornn, Blacksmith digs gear, Pit Crew readies when you play gear, and Plaza Guardian gets cheaper for every gear you control.',
      keys: ['Ornn - Blacksmith', 'Plaza Guardian', 'Pit Crew', 'Sprite Fountain', 'Aspiring Engineer', 'Poro Snax'],
      tips: ['Play gear every turn: it fuels Plaza Guardian and readies Pit Crew.', 'Use Ornn\'s legend to pay for gear or gear abilities.', 'Crack Poro Snax when you need a card.'],
      ai: { key: { 'Ornn - Blacksmith': 3, 'Plaza Guardian': 3, 'Pit Crew': 2, 'Sprite Fountain': 2 }, attack: 'normal', reserve: 1, reinforce: true } },
    nasus: { style: 'Calm/Mind control', source: 'riftdecks.com (Jin Ren Shi list)',
      plan: 'Calm/Mind control: trade early with Scuttle Crab, Steel Paws, Stupefy and Bellows Breath, ramp with Find Your Center and Life from Stone, then land The Empyrean (the legend readies 2 runes when you play a 7+ energy unit) and Nasus, Ascended. Temporal Breach and Time Warp take extra turns; Defy, Discipline and Retreat protect the threats, and Strigian Oracle predicts whenever it exhausts.',
      keys: ['The Empyrean', 'Nasus - Ascended', 'Time Warp', 'Temporal Breach', 'Thousand-Tailed Watcher', 'Find Your Center'],
      tips: ['The legend readies 2 runes whenever you play a 7+ energy unit or gear: The Empyrean effectively costs 6.', 'Keep Defy up for their key spell.', "Retreat a unit from Ripper's Bay to channel an extra rune."],
      ai: { key: { 'The Empyrean': 3, 'Nasus - Ascended': 2, 'Time Warp': 2, 'Temporal Breach': 1.5 }, attack: 'normal', reserve: 2, reinforce: true } }
  };
  function keyBonus(A, name) {
    if (!A.key) return 0;
    if (!A.keyN) { A.keyN = {}; Object.keys(A.key).forEach(function (k) { A.keyN[norm(k)] = A.key[k]; }); }
    return A.keyN[norm(name)] || 0;
  }
  // Deck guides researched from pro play (src/guides.json): decision tree for the Guide screen + hints the AI follows.
  function loadGuides(gs) {
    Object.keys(gs || {}).forEach(function (id) {
      var pl = PLANS[id], g = gs[id];
      if (!pl || !g) return;
      pl.guide = g;
      var A = pl.ai, h = g.ai || {};
      A.key = A.key || {};
      Object.keys(h.priority || {}).forEach(function (k) { A.key[k] = Math.max(A.key[k] || 0, h.priority[k]); });
      A.keyN = null;
      A.holdN = {}; (h.holdForShowdown || g.holdFor || []).forEach(function (k) { A.holdN[norm(k)] = 1; });
      A.mullN = {}; ((g.mulligan && g.mulligan.keep) || h.mulliganKeep || []).forEach(function (k) { A.mullN[norm(k)] = 1; });
      A.tossN = {}; ((g.mulligan && g.mulligan.toss) || []).forEach(function (k) { A.tossN[norm(k)] = 1; });
      if (h.attack) A.attack = h.attack;
      if (h.reserveEnergy != null) A.reserve = h.reserveEnergy;
      A.rules = h.rules || [];
    });
  }
  function planOf(G, pi) { var d = G.players[pi].deckDef; return (d && (PLANS[d.planId] || PLANS[d.id])) || null; }
  // Experiment hook (node only): RT_PLAN="irelia:reserve=0,attack=normal;akali:reserve=1" overrides a deck's AI plan.
  var PLAN_OVR = {};
  ((typeof process !== 'undefined' && process.env && process.env.RT_PLAN) || '').split(';').forEach(function (part) {
    var m = part.split(':'); if (m.length < 2) return; var o = PLAN_OVR[m[0]] = {};
    m[1].split(',').forEach(function (kv) { var q = kv.split('='); o[q[0]] = isNaN(+q[1]) ? (q[1] === 'true' ? true : q[1] === 'false' ? false : q[1]) : +q[1]; });
  });
  function aiOf(G, pi) {
    var pl = planOf(G, pi), a = (pl && pl.ai) || {}, id = G.players[pi].deckDef && G.players[pi].deckDef.id;
    if (id && PLAN_OVR[id]) { if (!a.__ovr) { a = Object.assign({}, a, PLAN_OVR[id], { __ovr: true }); if (pl) pl.ai = a; } }
    return a;
  }

  /* ---------------- AI ---------------- */
  function evalEffects(G, pi, effs, ctx) {
    var r = evalEffectsInner(G, pi, effs, ctx, []);
    return r;
  }
  function evalEffectsInner(G, pi, effs, ctx, virt) {
    try { return evalEffectsCore(G, pi, effs, ctx, virt); }
    finally { virt.forEach(function (v) { v.u.damage -= v.n; v.u._vdmg = 0; v.u._vdead = false; }); }
  }
  function evalEffectsCore(G, pi, effs, ctx, virt) {
    var value = 0, good = true, targets = [];
    effs.forEach(function (e) {
      if (needsChoice(e)) {
        var cands = candidates(G, pi, e, ctx).filter(function (x) { return !x._vdead; }), u = autoChoose(G, pi, e, cands);
        if (u && e.op === 'deal') { u._vdmg = (u._vdmg || 0) + e.n; u.damage += e.n; virt.push({ u: u, n: e.n }); if (u.damage >= might(u)) u._vdead = true; }
        if (!u) { targets.push(null); if (!e.opt && (isHarmful(e) || e.op === 'buff')) good = false; return; }
        targets.push(u.uid);
        ctx.it = u;
        if (u.ctrl === pi && isHarmful(e) && !e.selfOk) {
          if ((e.op === 'tohand' || e.op === 'tobase') && G.showdownAt != null && u.loc === G.showdownAt) { value += 0.5 * unitValue(u); return; }
          good = false; return;
        }
        if (e.op === 'moveUnit') {
          if (u.ctrl === pi) {
            var open = G.bfs.some(function (b, i) { return i !== u.loc && b.ctrl !== pi && !unitsAt(G, i, opp(pi)).length; });
            value += (open ? 3 : 0) + (e.ready && u.ex ? 1 : 0) + (moveDraws(u) ? 1.6 : 0) + (windNext(G, u) ? 5 : 0);
          }
          return;
        }
        if (e.op === 'kill' && u.ctrl === pi) { value -= unitValue(u); return; }
        if (e.op === 'kill') value += unitValue(u) + 1;
        else if (e.op === 'deal') value += u.damage >= might(u) ? unitValue(u) + 1 : 0;   // the damage is already applied (virtually) above
        else if (e.op === 'stun') value += u.loc !== 'base' && might(u) >= 3 ? 2 : 0.5;
        else if (e.op === 'tohand' || e.op === 'tobase') value += (u.loc !== 'base' && (G.bfs[u.loc].ctrl === u.ctrl || u.loc === G.showdownAt)) ? unitValue(u) : 0;
        else if (e.op === 'buff') value += u.buff ? 0 : 1.5;
        else if (e.op === 'might') value += e.n < 0 ? 0.3 : 0.2;
        else if (e.op === 'ready') value += u.ex ? 1 : 0;
        else if (e.op === 'blink') value += blinkValue(G, pi, u);
        else if (TVALUE[e.op]) value += TVALUE[e.op](G, pi, e, u);
        else if (e.op === 'shroud' && !OFF.shroud) {   // +1 and can't be chosen by enemy spells this turn: protect the unit about to attack while they have mana up
          var oe = energyAvail(G.players[opp(pi)]);
          value += G.aiPreAttack && G.active === pi && !u.ex && !u.stun && oe >= 1 ? 0.6 + 0.25 * unitValue(u) : 0.2;
        }
        return;
      }
      if (OPS_VALUE[e.op]) { value += OPS_VALUE[e.op](G, pi, e); return; }
      if (e.op === 'draw') value += 1.6 * e.n;
      else if (e.op === 'channel') value += 1.5 * e.n;
      else if (e.op === 'xp') value += 0.3 * e.n;
      else if (e.op === 'token') value += e.count * (e.might + 0.5);
      else if (e.op === 'score') value += 10 * e.n;
      else if (e.op === 'discard') value -= 1.2 * e.n;
      else if (e.op === 'deal' || e.op === 'kill' || e.op === 'stun' || e.op === 'tobase' || e.op === 'tohand') {
        if (e.t.sel === 'allEnemyHere') value += 1;
      }
    });
    return { value: value, good: good, targets: targets };
  }
  // Combat tricks: Reaction/Action spells that only pump or protect a unit (Discipline, En Garde, Defiant Dance...).
  // The AI keeps these for showdowns, where they can flip a fight, instead of casting them in the main phase.
  function trickN(c) {
    if (c.type !== 'Spell' || !(c.P.kw.reaction || c.P.kw.action) || !c.P.spell.length) return 0;
    var n = 0, ok = c.P.spell.every(function (e) {
      if (e.op === 'might') { if (e.n > 0 && (e.t.sel === 'friendly' || e.t.sel === 'any')) n += e.n; return true; }
      if (e.op === 'engarde') { n += 2; return true; }
      if (e.op === 'kiBarrier') { n += 3; return true; }   // Ki Barrier: the AI treats preventing 7 damage like a +3 trick
      if (e.op === 'shroud') { n += 1; return true; }
      if (e.op === 'turnKw') { n += (e.kw.shield || 0) + (e.kw.tank ? 1 : 0); return true; }
      if (e.op === 'mightDyn') { n += e.n; return true; }
      if (e.op === 'lastStand') { n += 3; return true; }
      if (e.op === 'forDemacia') { n += 3; return true; }
      if (e.op === 'predict') return true;
      return e.op === 'draw' || e.op === 'spendBuffCost';
    });
    return ok ? n : 0;
  }
  function trickBonus(G, pi, energy) {
    var p = G.players[pi], left = energy == null ? energyAvail(p) : energy, tot = 0;
    p.hand.map(function (x) { return x; }).filter(function (x) { return trickN(x.c) > 0; })
      .sort(function (a, b) { return trickN(b.c) - trickN(a.c); }).forEach(function (x) {
        var cost = cardCost(x.c, false, G, pi, 'hand').energy;
        if (cost <= left && canPlay(G, pi, x.iid, false, { reaction: true }).ok) { left -= cost; tot += trickN(x.c); }
      });
    return tot;
  }
  // Pack of Wonders: what is worth returning to hand? Treasure Trove (it draws and ramps as it leaves, then can be played
  // again), a unit whose "when you play me" effect is worth replaying this turn (Ezreal, Prodigy; Fizz; Bewitching Spirit;
  // Thousand-Tailed Watcher), or a damaged unit about to die. Returns { x, value } or null.
  function packTarget(G, pi, packGear) {
    var p = G.players[pi], best = null, energy = energyAvail(p);
    var consider = function (x, v) { if (v > 0.5 && (!best || v > best.value)) best = { x: x, value: v }; };
    p.gear.forEach(function (g) {
      if (g === packGear || g.token || g.c.supertype === 'Token' || norm(g.c.name) === 'packofwonders') return;
      if (g.c.P.onLeave) { var lv = evalEffects(G, pi, g.c.P.onLeave, { src: null, loc: null }); consider(g, (lv.good ? lv.value : 0) + (energy >= (g.c.energy || 0) + 1 ? 0.5 : -0.5)); }
      // The List: its named tag has no enemy to hit any more; replay it to name one that does
      if (g.namedTag && norm(g.c.name) === 'thelist' && energy >= (g.c.energy || 0) &&
          !G.units.some(function (u) { return u.ctrl !== pi && (u.c.tags || []).indexOf(g.namedTag) >= 0; }) &&
          G.units.some(function (u) { return u.ctrl !== pi && (u.c.tags || []).length; })) consider(g, 1.2);
    });
    unitsOf(G, pi).forEach(function (u) {
      if (u.token) return;
      var c = u.c, cost = cardCost(c, false, G, pi, 'hand').energy;
      if (u.damage > 0 && u.damage >= might(u) - 1) { consider(u, unitValue(u) * 0.6); return; }
      var ev = evalEffects(G, pi, playEffects(c), { src: null, loc: 'base' });
      if (!ev.good || ev.value < 1) return;
      if (energy < cost + 0) return;                                        // only if we can replay it this turn
      var holding = u.loc !== 'base' && G.bfs[u.loc] && G.bfs[u.loc].ctrl === pi && unitsAt(G, u.loc, pi).length === 1;
      consider(u, ev.value - 0.25 * cost - (holding ? 2.5 : 0) - (u.ex ? 0 : 0.8));
    });
    return best;
  }
  function aiCardChoice(G, pi, card) {
    var c = card.c, A = aiOf(G, pi), p = G.players[pi], bonus = keyBonus(A, c.name), sera = false;
    if (!canPlay(G, pi, card.iid, false).ok) {
      // Seraphine: exhaust the legend and three units to make a spell affordable
      if (A.seraphine && c.type === 'Spell' && seraphineReady(G, pi) && canPlay(G, pi, card.iid, false, { seraphine: true }).ok) sera = true;
      else return null;
    }
    // Keep energy open for reactions (Defy, Discipline...) once the board is developed, unless this is a key card.
    if (A.reserve && !sera && !c.P.kw.reaction && unitsOf(G, pi).length >= 2 && bonus < 2.5 &&
        p.hand.some(function (x) { return x !== card && (x.c.P.counter || (x.c.type === 'Spell' && x.c.P.kw.reaction)); }) &&
        energyAvail(p) - cardCost(c, false, G, pi, 'hand').energy < A.reserve) return null;
    // Reactions that make permanent tokens (Flurry of Feathers) wait for the end of the opponent's turn on our own turn:
    // the tokens enter exhausted either way, and at end of turn they dodge the opponent's attack (see aiPlazaReact).
    if (G.active === pi && G.showdownAt == null && plazaOf(G, null) != null && c.type === 'Spell' && c.P.kw.reaction && reactTokens(c)) return null;
    // Holding The Grand Plaza with a token Reaction in hand: keep its energy open for the end of the opponent's turn.
    if (G.active === pi && plazaOf(G, pi) != null && !(c.type === 'Spell' && c.P.kw.reaction)) {
      var rcp = p.hand.filter(function (x) { return x !== card && x.c.type === 'Spell' && x.c.P.kw.reaction && reactTokens(x.c); })[0];
      if (rcp && energyAvail(p) - cardCost(c, false, G, pi, 'hand').energy < (rcp.c.energy || 0)) return null;
    }
    var hid = p.hidden.filter(function (h) { return h.card === card; })[0];
    // Azir: once an Equipment is down this turn, keep 1 energy for the legend's Sand Soldier (it equips for free).
    if (p.legend.c && p.legend.c.P.sandWeaponmaster && !p.legend.exhausted && p.equipTurn === G.turnNo && !sera &&
        energyAvail(p) - cardCost(c, false, G, pi, hid ? 'hidden' : 'hand').energy < 1 && G.showdownAt == null) return null;
    // Rek'Sai: keep energy before attacking to pay for what the legend reveals on a conquer.
    if (A.conquerReserve && G.aiPreAttack && !p.legend.exhausted && G.units.some(function (u) { return u.ctrl === pi && u.loc === 'base' && !u.ex; }) &&
        energyAvail(p) - cardCost(c, false, G, pi, 'hand').energy < A.conquerReserve && bonus < 2.5) return null;
    var ctx = { src: null, loc: hid ? hid.loc : c.type === 'Unit' ? 'base' : null, fromHidden: !!hid, reserveRunes: c.power || 0 };
    if (aiLvl(G, pi) >= 1) bonus += aiSynergy(G, pi, c);
    if (aiLvl(G, pi) >= 2) { var rr = aiRules(G, pi, c); if (rr === null) return null; bonus += rr; }
    if (c.type === 'Unit') {
      var ev = evalEffects(G, pi, playEffects(c), ctx);
      var v = (c.energy || 0) + (c.might || 0) + (c.power || 0) * 0.5 + (ev.good ? Math.max(0, ev.value) : 0) + bonus;
      var accel = !!c.P.kw.accelerate && canPlay(G, pi, card.iid, true).ok;
      if (norm(c.name) === 'ekkoingenious') v += Math.min(0, OPS_VALUE.ekkoBounce(G, pi));   // the additional cost can hurt
      if (c.P.playOpen) {   // Sneaky Deckhand: grab an open battlefield we don't hold
        var open = G.bfs.map(function (b, i) { return i; }).filter(function (i) { return G.bfs[i].ctrl !== pi && !unitsAt(G, i).length && canPlay(G, pi, card.iid, false, { loc: i }).ok; })[0];
        if (open != null) return { value: v + 2, opts: { accel: accel, targets: ev.targets, loc: open } };
      }
      // The Grand Plaza: units are played to your base or a battlefield you control, so new units go straight onto a held Plaza.
      var pzU = plazaOf(G, pi);
      if (pzU != null && !accel && G.active === pi && G.showdownAt == null && canPlay(G, pi, card.iid, false, { loc: pzU }).ok) return { value: v, opts: { accel: false, targets: ev.targets, loc: pzU } };
      return { value: v, opts: { accel: accel, targets: ev.targets } };
    }
    if (c.type === 'Spell') {
      if (G.showdownAt == null && trickN(c) > 0) return null;
      // Reactions the guide says pros keep for the opponent's turn (holding Action-only cards measured worse: the AI rarely finds the showdown for them).
      if (G.showdownAt == null && A.holdN && A.holdN[norm(c.name)] && c.P.kw.reaction && !c.P.counter) return null;
      var es = evalEffects(G, pi, c.P.spell, ctx);
      if (!es.good || es.value + bonus < 1.5) return null;
      return { value: es.value + 0.5 + bonus, opts: { targets: es.targets, seraphine: sera } };
    }
    if (c.type === 'Gear') {
      if (c.P.equip) return unitsOf(G, pi).length || A.equipAlways ? { value: 2 + c.P.equipBonus + bonus, opts: {} } : null;
      var eg = evalEffects(G, pi, playEffects(c), { src: null, loc: 'base' });
      return { value: 0.5 + Math.max(0, eg.value) + bonus, opts: { targets: eg.targets } };
    }
    return null;
  }
  // Level 1+: equipping, gear abilities and unit abilities scored like cards so they compete for energy every step.
  function aiAbilityChoices(G, pi) {
    var p = G.players[pi], out = [], A = aiOf(G, pi);
    p.gear.filter(function (g) { return g.c.P.equip && canEquip(G, pi, g).ok; }).forEach(function (g) {
      out.push({ value: 2 + (g.c.P.equipBonus || 0) + (A.equipAlways ? 1 : 0) + keyBonus(A, g.c.name) * 0.5, run: function () { return equipGear(G, pi, g); }, what: 'equip ' + g.c.name, kind: 'ability',
        apply: function (H) { var hg = H.players[pi].gear.filter(function (x) { return x.iid === g.iid; })[0]; return hg ? equipGear(H, pi, hg) : { ok: false }; } });
    });
    p.gear.forEach(function (g) {
      (g.c.P.gearActs || []).forEach(function (a, idx) {
        if (!canUseGear(G, pi, g.iid, idx).ok || g.c.P.addPower) return;   // Seals pay automatically when needed
        if (a.selfOk || (a.effs || []).some(function (e) { return e.selfOk; })) return;
        var v;
        if (a.aiValue) v = a.aiValue(G, pi, g);
        else if (a.effs && a.effs.length) { var ev = evalEffects(G, pi, a.effs, { src: null, loc: g.loc != null ? g.loc : null, gear: g }); if (!ev.good) return; v = ev.value; }
        else v = 1.2;
        v -= 0.6 * (a.energy || 0) + 0.8 * (a.power || 0);
        if (a.discard) { if (p.hand.length < 4) return; v -= 1.2; }
        if (a.killSelf) v -= 0.5;
        out.push({ value: v, run: function () { return useGear(G, pi, g.iid, idx); }, what: g.c.name, kind: 'ability', apply: function (H) { return useGear(H, pi, g.iid, idx); } });
      });
    });
    G.units.forEach(function (u) {
      if (u.ctrl !== pi || !u.c.P.unitAct || !canUseUnit(G, pi, u.uid).ok) return;
      var a = u.c.P.unitAct;
      if (a.killFriendly && !unitsOf(G, pi).some(function (x) { return x !== u && x.token; })) return;
      var ev = evalEffects(G, pi, a.effs || [], { src: u, loc: u.loc });
      if (!ev.good) return;
      var v = ev.value - 0.6 * unitActEnergy(G, u, a) - 0.8 * (a.power || 0) - (a.killFriendly ? 1 : 0) - (a.exhaustFriendly ? 0.6 : 0);
      // Empower: worth what it adds (Steel Paws +7 Might for 7 energy; Nasus, Ascended scores a point on each conquer)
      if ((a.effs || []).some(function (e) { return e.op === 'empowerSelf'; })) v += 0.9 * (u.c.P.empoweredMight || 0) + ((u.c.P.trig.conquer || []).some(function (t) { return t.effs.some(function (e) { return e.op === 'scoreIfEmpowered'; }); }) ? 4 : 0);
      out.push({ value: v, run: function () { return useUnit(G, pi, u.uid); }, what: u.c.name, kind: 'ability', apply: function (H) { return useUnit(H, pi, u.uid); } });
    });
    return out;
  }
  // Level 2: sequencing rules from the deck guide (guides.json ai.rules):
  //   { type: 'hold', card, until: cond }        don't play card until cond holds
  //   { type: 'before', first: [..], then: [..] } play a 'first' card before any 'then' card while one is in hand
  //   { type: 'prefer', card, when: cond, bonus } extra priority when cond holds
  // cond keys (all must hold): units, gear, equipment, turn (your turn number), enemyUnits, enemyMight (biggest enemy
  // unit's Might), hand, trash, onBoard (card name), points, oppPoints, runes
  function aiCond(G, pi, w) {
    var p = G.players[pi], mine = unitsOf(G, pi), foes = G.units.filter(function (u) { return u.ctrl !== pi && !u.dead; });
    var myTurn = pi === G.first ? Math.ceil(G.turnNo / 2) : Math.floor(G.turnNo / 2);
    var eq = mine.reduce(function (s2, u) { return s2 + u.equips.length; }, 0) + p.gear.filter(function (g) { return g.c.P.equip; }).length;
    var chk = {
      units: function (n) { return mine.length >= n; }, gear: function (n) { return p.gear.filter(function (g) { return !g.token; }).length + eq - p.gear.filter(function (g) { return g.c.P.equip; }).length >= n; },
      equipment: function (n) { return eq >= n; }, turn: function (n) { return myTurn >= n; }, enemyUnits: function (n) { return foes.length >= n; },
      enemyMight: function (n) { return foes.some(function (u) { return might(u) >= n; }); }, hand: function (n) { return p.hand.length >= n; },
      trash: function (n) { return p.trash.length >= n; }, runes: function (n) { return p.runes.length >= n; },
      points: function (n) { return p.points >= n; }, oppPoints: function (n) { return G.players[opp(pi)].points >= n; },
      onBoard: function (nm) { return mine.some(function (u) { return norm(u.c.name) === norm(nm); }) || p.gear.some(function (g) { return norm(g.c.name) === norm(nm); }); }
    };
    return Object.keys(w || {}).every(function (k) { return !chk[k] || chk[k](w[k]); });
  }
  function aiRules(G, pi, c) {
    var rules = aiOf(G, pi).rules || [], p = G.players[pi], v = 0, n = norm(c.name);
    for (var i = 0; i < rules.length; i++) {
      var r = rules[i];
      if (r.type === 'hold' && norm(r.card) === n && !aiCond(G, pi, r.until)) return null;
      if (r.type === 'prefer' && norm(r.card) === n && aiCond(G, pi, r.when)) v += r.bonus || 2;
      if (r.type === 'before' && (r.then || []).some(function (x) { return norm(x) === n; })) {
        var first = p.hand.filter(function (x) { return (r.first || []).some(function (f) { return norm(f) === norm(x.c.name); }); })[0];
        if (first && !aiCond(G, pi, { onBoard: first.c.name })) v -= canPlay(G, pi, first.iid, false).ok ? 4 : 1;
      }
    }
    return v;
  }
  // Level 1+: combo enablers and engines are worth more than their immediate effect.
  function aiSynergy(G, pi, c) {
    var p = G.players[pi], v = 0, hand = p.hand.map(function (x) { return x.c; }), mine = unitsOf(G, pi);
    var isDK = function (x) { return x.P && x.P.trig && x.P.trig.deathknell; };
    if (c.P.doubleDeathknell) v += 0.8 * Math.min(4, hand.filter(isDK).length + mine.filter(function (u) { return isDK(u.c); }).length);
    if (isDK(c) && !c.P.doubleDeathknell && !mine.some(function (u) { return u.c.P.doubleDeathknell; })) {
      var k = p.hand.filter(function (x) { return x.c.P.doubleDeathknell; })[0];
      // wait for Karthus only when both fit this turn; otherwise play the better card now
      if (k && canPlay(G, pi, k.iid, false).ok && energyAvail(p) >= cardCost(k.c, false, G, pi, 'hand').energy + cardCost(c, false, G, pi, 'hand').energy) v -= 2.5;
    }
    if (c.P.equip) {
      if (p.legend.c && p.legend.c.P.sandWeaponmaster) v += 1;
      v += 0.5 * mine.filter(function (u) { return u.c.P.kw.weaponmaster; }).length;
    }
    var early = G.turnNo <= 8;
    if (c.type === 'Gear' && !c.P.equip && !c.P.kw.deploy && ((c.P.gearActs && !c.P.addPower) || c.P.addEnergy || c.P.onLeave)) v += early ? 1 : 0.4;
    if (c.type === 'Unit' && (c.might || 0) >= 5 && p.legend.c && (p.legend.c.P.legendMighty || p.legend.c.P.legendPlayMighty) && !p.legend.exhausted) v += 1;
    return v;
  }
  /* ---------- level 3: turn lookahead ---------- */
  // Copy the game for a what-if line: card definitions are shared (immutable), everything else is copied; every decision
  // in the copy is answered automatically and it has its own random generator, so the real game is untouched.
  function cloneGame(G, seed) {
    var seen = new Map();
    var cp = function (v, key) {
      if (v === null || typeof v !== 'object') return v;
      if (key === 'c' || key === 'deckDef' || key === 'legendCard' || key === 'championCard' || key === 'bfCards') return v;
      if (seen.has(v)) return seen.get(v);
      var o = Array.isArray(v) ? [] : {};
      seen.set(v, o);
      if (Array.isArray(v)) { for (var i = 0; i < v.length; i++) o[i] = cp(v[i]); }
      else for (var k in v) {
        if (v === G && (k === 'log' || k === 'events' || k === 'onLog' || k === 'ask' || k === 'rnd')) continue;
        o[k] = cp(v[k], k);
      }
      return o;
    };
    var NG = cp(G);
    NG.windHint = null; NG.log = []; NG.events = []; NG.onLog = null; NG.ask = null; NG.human = -1; NG.isClone = true; NG.mightyBusy = false;
    NG.rnd = (function (a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; })(seed);
    NG.aiLevel = [2, 2]; NG.probe = null; NG.recordHuman = false; NG.decisions = null;
    return NG;
  }
  // Position features (mine minus the opponent's unless named otherwise), used by the learned evaluation (level 4).
  var EVAL_FEATURES = ['ptsDiff', 'myPts2', 'oppPts2', 'bfDiff', 'boardValDiff', 'bfMightDiff', 'unitDiff', 'handDiff', 'runeDiff',
    'energyGearDiff', 'gearDiff', 'goldDiff', 'buffDiff', 'xpDiff', 'hiddenDiff', 'deckDiff', 'champDiff'];
  function evalFeatures(G, pi) {
    var o = opp(pi), me = G.players[pi], op = G.players[o];
    var side = function (q) {
      var pl = G.players[q], us = G.units.filter(function (u) { return u.ctrl === q && !u.dead; });
      return {
        bf: G.bfs.filter(function (b) { return b.ctrl === q; }).length,
        val: us.reduce(function (s2, u) { return s2 + unitValue(u); }, 0),
        bfm: us.filter(function (u) { return u.loc !== 'base'; }).reduce(function (s2, u) { return s2 + might(u); }, 0),
        units: us.length, hand: pl.hand.length, runes: pl.runes.length,
        eg: pl.gear.filter(function (g) { return g.c.P.addEnergy; }).reduce(function (s2, g) { return s2 + (g.empowered ? 2 : 1); }, 0),
        gear: pl.gear.filter(function (g) { return !g.token && g.c.supertype !== 'Token'; }).length + us.reduce(function (s2, u) { return s2 + u.equips.length; }, 0),
        gold: pl.gear.filter(function (g) { return g.c.P.consumed; }).length, buffs: us.filter(function (u) { return u.buff; }).length,
        xp: pl.xp || 0, hidden: pl.hidden.length, deck: pl.deck.length, champ: pl.champion ? 1 : 0
      };
    };
    var a = side(pi), b = side(o);
    return [me.points - op.points, me.points * me.points / 8, op.points * op.points / 8, a.bf - b.bf, a.val - b.val, a.bfm - b.bfm, a.units - b.units,
      a.hand - b.hand, a.runes - b.runes, a.eg - b.eg, a.gear - b.gear, a.gold - b.gold, a.buffs - b.buffs, a.xp - b.xp, a.hidden - b.hidden,
      Math.max(-10, Math.min(10, a.deck - b.deck)), a.champ - b.champ];
  }
  // Learned by self-play (quant/train_eval.js + quant/fit_eval.py): logistic win probability from evalFeatures.
  // EVAL_MODEL_START
  var EVAL_MODEL = {"names":["ptsDiff","myPts2","oppPts2","bfDiff","boardValDiff","bfMightDiff","unitDiff","handDiff","runeDiff","energyGearDiff","gearDiff","goldDiff","buffDiff","xpDiff","hiddenDiff","deckDiff","champDiff"],"b":-0.0,"w":[0.148,0.40674,-0.40674,-0.20618,0.10561,-0.01006,0.00325,0.1234,0.20567,0.12502,0.14283,0.15678,0.1798,0.00347,0.41925,0.01747,0.34399]};
  // EVAL_MODEL_END
  // Experiment hook (node only): RT_EVAL="boardValDiff=0.5,handDiff=2" multiplies learned weights.
  (function () {
    var ov = (typeof process !== 'undefined' && process.env && process.env.RT_EVAL) || '';
    if (!ov || !EVAL_MODEL) return;
    ov.split(',').forEach(function (kv) { var q = kv.split('='), i = EVAL_MODEL.names.indexOf(q[0]); if (i >= 0) EVAL_MODEL.w[i] *= +q[1]; });
  })();
  // How good is this position for pi (after the opponent's reply)? learned: use the self-play model (level 4).
  function evalState(G, pi, learned) {
    var o = opp(pi);
    if (G.winner === pi) return 1e4;
    if (G.winner === o) return -1e4;
    if (learned && EVAL_MODEL) {
      var f = evalFeatures(G, pi), z = EVAL_MODEL.b;
      for (var fi = 0; fi < f.length; fi++) z += EVAL_MODEL.w[fi] * f[fi];
      return 10 * z;   // logit scaled to the hand-tuned score's range
    }
    var me = G.players[pi], op = G.players[o], v = 12 * (me.points - op.points);
    G.bfs.forEach(function (b) { if (b.ctrl === pi) v += 3; else if (b.ctrl === o) v -= 3; });
    G.units.forEach(function (u) { if (u.dead) return; var w = unitValue(u) + (u.loc !== 'base' ? 0.5 : 0); v += u.ctrl === pi ? w : -w; });
    var eg = function (pl) { return pl.gear.filter(function (g) { return g.c.P.addEnergy; }).reduce(function (s2, g) { return s2 + (g.empowered ? 2 : 1); }, 0); };
    v += 1.0 * (me.hand.length - op.hand.length) + 0.8 * (me.runes.length - op.runes.length) + 0.8 * (eg(me) - eg(op)) +
      0.4 * (me.gear.filter(function (g) { return !g.token; }).length - op.gear.filter(function (g) { return !g.token; }).length);
    return v;
  }
  // Candidate first moves: the heuristic's best few cards and abilities, the legend, and "stop playing now".
  function aiCandidates(G, pi) {
    var p = G.players[pi], out = [];
    p.hand.concat(p.champion ? [p.champion] : [], p.hidden.map(function (h) { return h.card; }), p.trash.filter(function (x) { return x.c.P.trashCost; })).forEach(function (card) {
      var ch = aiCardChoice(G, pi, card);
      if (ch) out.push({ value: ch.value, kind: 'card', iid: card.iid, opts: ch.opts, name: card.c.name });
    });
    out.sort(function (a, b) { return b.value - a.value; });
    out = out.slice(0, 4);
    aiAbilityChoices(G, pi).filter(function (a) { return a.value >= 0.5; }).sort(function (a, b) { return b.value - a.value; }).slice(0, 2).forEach(function (a) { out.push(a); });
    ekkoChoices(G, pi).slice(0, 2).forEach(function (x) { out.push(x); });
    legendActs(G, pi).forEach(function (a, idx) {
      if (!canUseLegend(G, pi, idx).ok) return;
      var le = actEffects(G, pi, a);
      if (!le.length || le.some(function (e) { return e.op === 'assault' || e.op === 'tobase'; })) return;
      var ev = evalEffects(G, pi, le, { src: null, loc: null });
      if (ev.good && ev.value >= 1) out.push({ value: ev.value, kind: 'legend', idx: idx, targets: ev.targets, name: 'legend' });
    });
    out.push({ value: 0, kind: 'stop', name: 'stop' });
    return out;
  }
  async function applyCandidate(G, pi, c) {
    if (c.kind === 'card') return playCard(G, pi, c.iid, c.opts);
    if (c.kind === 'legend') return useLegend(G, pi, c.idx, c.targets);
    if (c.kind === 'ekko') return applyEkko(G, pi, c);
    if (c.kind === 'ability') return c.apply(G);
    return { ok: true };
  }
  // Play the candidate on a copy, finish the turn and the opponent's reply with the level-2 AI, and score the result.
  async function rollout(G, pi, c, seed, learned) {
    var H = cloneGame(G, seed), pre = !!G.aiPreAttack, noop = function () { return Promise.resolve(); };
    // Fair play: the AI can't see the opponent's hand or either deck order, so each line uses a random guess for them
    // (the opponent's hand is redealt from their unseen cards, both decks are shuffled).
    var oh = H.players[opp(pi)], unseen = oh.hand.concat(oh.deck);
    shuffle(unseen, H.rnd);
    oh.hand = unseen.slice(0, oh.hand.length); oh.deck = unseen.slice(oh.hand.length);
    shuffle(H.players[pi].deck, H.rnd);
    var r = await applyCandidate(H, pi, c);
    if (r && r.ok === false) return -Infinity;
    if (H.winner == null && c.kind !== 'stop') await aiPlayLoop(H, pi, noop);
    if (pre) {
      H.aiPreAttack = false;
      if (H.winner == null) await aiLegend(H, pi, noop);
      if (H.winner == null) await aiLoneDefenders(H, pi, noop);
      if (H.winner == null) await aiAttack(H, pi, noop);
      if (H.winner == null) await aiPlayLoop(H, pi, noop);
    }
    if (H.winner == null) await aiLegend(H, pi, noop, true);
    if (H.winner == null) await aiPlaza(H, pi, noop);
    if (H.winner == null) await aiPosition(H, pi, noop);
    if (H.winner == null) await aiHide(H, pi, noop);
    if (H.winner == null) await endTurn(H);
    for (var guard = 0; guard < 3 && H.winner == null && H.active !== pi; guard++) { await aiTurn(H, H.active); if (H.winner == null) await endTurn(H); }
    return evalState(H, pi, learned);
  }
  var LOOK_SAMPLES = (typeof process !== 'undefined' && process.env && +process.env.RT_LOOK_SAMPLES) || 2;
  async function aiLookahead(G, pi) {
    var cands = aiCandidates(G, pi);
    if (cands.length <= 1) return cands[0];
    var best = null, bv = -Infinity;
    var crn = aiLvl(G, pi) >= 7, nS = crn ? Math.max(3, LOOK_SAMPLES) : LOOK_SAMPLES, base = (G.turnNo * 7919 + (G.lookSeed = (G.lookSeed || 0) + 1) * 15485863) | 0;
    for (var i = 0; i < cands.length; i++) {
      var v = 0;   // average over guesses of the hidden cards (level 7: the same guesses for every candidate)
      for (var sm = 0; sm < nS; sm++) v += await rollout(G, pi, cands[i], crn ? (base + sm * 31337) | 0 : (G.turnNo * 7919 + i * 104729 + sm * 31337 + (G.lookSeed = (G.lookSeed || 0) + 1)) | 0, aiLvl(G, pi) >= 4);
      v /= nS;
      if (v > bv + 0.25 || (best && best.kind === 'stop' && v > bv)) { bv = v; best = cands[i]; }
    }
    return best;
  }
  // Level 5: showdown lookahead. Reactive play (tricks, stuns, removal and Ambush in a fight) is where spell and combo decks
  // win games, and the level-2 heuristic plays it greedily. For each response (and passing), play it on a copy, let the rest of
  // the showdown, the fight, the rest of the turn and the next turn play out (level 2), and keep the best average result.
  var SD_SAMPLES = 2;
  function determinize(H, pi) {
    var oh = H.players[opp(pi)], unseen = oh.hand.concat(oh.deck);
    shuffle(unseen, H.rnd);
    oh.hand = unseen.slice(0, oh.hand.length); oh.deck = unseen.slice(oh.hand.length);
    shuffle(H.players[pi].deck, H.rnd);
  }
  async function finishTurnAndNext(H) {
    var noop = function () { return Promise.resolve(); }, a = H.active;
    if (H.winner == null) await aiPlayLoop(H, a, noop);
    if (H.winner == null) await aiLegend(H, a, noop, true);
    if (H.winner == null) await aiPosition(H, a, noop);
    if (H.winner == null) await aiHide(H, a, noop);
    if (H.winner == null) await endTurn(H);
    if (H.winner == null) { await aiTurn(H, H.active); if (H.winner == null) await endTurn(H); }
  }
  async function showdownRollout(G, side, attacker, bi, nonCombat, o, passes, seed) {
    var H = cloneGame(G, seed);
    determinize(H, side);
    if (o) {
      var r = o.kind === 'legend' ? await useLegend(H, side, o.idx, null, { showdown: bi })
        : await playCard(H, side, o.card.iid, { reaction: true, showdown: bi, loc: o.kind === 'ambush' ? bi : undefined });
      if (r && r.ok === false) return -Infinity;
    }
    if (H.winner == null) await showdown(H, attacker, bi, nonCombat, { side: opp(side), passes: o ? 0 : passes + 1 });
    if (H.winner == null) {
      if (nonCombat) {
        var mine = unitsAt(H, bi, attacker), foes = unitsAt(H, bi, opp(attacker));
        if (mine.length && foes.length) await combat(H, attacker, bi, mine, foes);
        else if (mine.length && H.bfs[bi].ctrl !== attacker) await conquer(H, attacker, bi, mine);
      } else await combatResolve(H, attacker, bi, H.combatReport || { played: [[], []] });
    }
    H.combatReport = null;
    await finishTurnAndNext(H);
    return evalState(H, side, true);
  }
  async function aiShowdownLookahead(G, side, attacker, bi, nonCombat, opts, passes, heur) {
    var idx = opts.map(function (_, i) { return i; });
    if (idx.length > 5) idx = (heur != null ? [heur] : []).concat(idx.filter(function (i) { return i !== heur; })).slice(0, 5);
    var cands = [null].concat(idx), vals = [];
    var saved = G.showdownAt, crn = aiLvl(G, side) >= 7, nS = crn ? 3 : SD_SAMPLES, base = (G.turnNo * 7919 + (G.lookSeed = (G.lookSeed || 0) + 1) * 15485863) | 0;
    for (var k = 0; k < cands.length; k++) {
      var v = 0, o = cands[k] == null ? null : opts[cands[k]];
      for (var sm = 0; sm < nS; sm++) v += await showdownRollout(G, side, attacker, bi, nonCombat, o, passes, crn ? (base + sm * 31337) | 0 : (G.turnNo * 7919 + k * 104729 + sm * 31337 + (G.lookSeed = (G.lookSeed || 0) + 1)) | 0);
      vals.push(v / nS);
    }
    G.showdownAt = saved;
    // keep the heuristic's choice unless another line is clearly better
    var hk = cands.indexOf(heur == null ? null : heur), best = hk, bv = vals[hk];
    for (var j = 0; j < cands.length; j++) if (vals[j] > bv + 0.25) { bv = vals[j]; best = j; }
    return cands[best];
  }
  async function aiPlayLoop(G, pi, wait) {
    for (var guard = 0; guard < 30 && G.winner == null; guard++) {
      var p = G.players[pi], best = null;
      if (aiLvl(G, pi) >= 3 && !G.isClone && G.showdownAt == null && G.active === pi) {
        var pick = await aiLookahead(G, pi);
        if (!pick || pick.kind === 'stop') return;
        var before3 = G.log.length, r3 = await applyCandidate(G, pi, pick);
        if ((r3 && r3.ok === false) || G.log.length === before3) return;
        await wait(); continue;
      }
      p.hand.concat(p.champion ? [p.champion] : [], p.hidden.map(function (h) { return h.card; }), p.trash.filter(function (x) { return x.c.P.trashCost; })).forEach(function (card) {
        var ch = aiCardChoice(G, pi, card);
        if (ch && (!best || ch.value > best.value)) best = { value: ch.value, card: card, opts: ch.opts };
      });
      var ekc = ekkoChoices(G, pi)[0];
      if (ekc && (!best || ekc.value > best.value + 0.5)) { var bek = G.log.length, rek = await applyEkko(G, pi, ekc); if ((rek && rek.ok === false) || G.log.length === bek) return; await wait(); continue; }
      if (aiLvl(G, pi) >= 1) {
        var ab = aiAbilityChoices(G, pi).sort(function (a, b) { return b.value - a.value; })[0];
        if (ab && ab.value >= (best ? Math.max(1, best.value) : 0.5)) {
          var before = G.log.length; await ab.run(); await wait();
          if (G.log.length === before) return;   // nothing happened: stop rather than loop
          continue;
        }
      }
      // Legend abilities compete with cards for energy (e.g. Azir's Sand Soldier needs 1 energy after the Equipment).
      legendActs(G, pi).forEach(function (a, idx) {
        if (!canUseLegend(G, pi, idx).ok) return;
        var le = actEffects(G, pi, a);
        if (!le.length || le.some(function (e) { return e.op === 'assault' || e.op === 'tobase'; })) return;
        var ev = evalEffects(G, pi, le, { src: null, loc: null });
        if (ev.good && ev.value >= 1.5 && (!best || ev.value + 1 > best.value)) best = { value: ev.value + 1, legend: idx, targets: ev.targets };
      });
      if (best && best.legend != null) { await useLegend(G, pi, best.legend, best.targets); await wait(); continue; }
      if (!best) {
        var did = false;
        var loose = p.gear.filter(function (g) { return g.c.P.equip && canEquip(G, pi, g).ok; })[0];
        if (loose) { await equipGear(G, pi, loose); did = true; }
        // simple gear use: empower an egg, draw with Garbage Grabber, make a Bird with Gutter Palace when the hand is big
        for (var gq = 0; gq < p.gear.length && !did; gq++) {
          var gg = p.gear[gq], acts = gg.c.P.gearActs || [];
          for (var ai2 = 0; ai2 < acts.length && !did; ai2++) {
            if (!canUseGear(G, pi, gg.iid, ai2).ok || acts[ai2].killSelf) continue;
            if (acts[ai2].discard && p.hand.length < 4) continue;
            if (acts[ai2].selfOk) continue;
            await useGear(G, pi, gg.iid, ai2); did = true;
          }
        }
        for (var ui = 0; ui < G.units.length && !did; ui++) {
          var uu = G.units[ui];
          if (uu.ctrl === pi && canUseUnit(G, pi, uu.uid).ok && (!uu.c.P.unitAct.killFriendly || unitsOf(G, pi).some(function (x) { return x !== uu && x.token; }))) { await useUnit(G, pi, uu.uid); did = true; }
        }
        for (var ti = 0; ti < p.trash.length && !did; ti++) {
          var tc = p.trash[ti];
          if (canFlow(G, pi, tc.iid).ok) {
            var fe = evalEffects(G, pi, tc.c.P.spell, { src: null, loc: null });
            if (fe.good && fe.value >= 1.5) { await playFlow(G, pi, tc.iid); did = true; }
          }
        }
        if (!did) return;
        await wait(); continue;
      }
      var r = await playCard(G, pi, best.card.iid, best.opts);
      if (!r.ok) return;
      await wait();
    }
  }
  function subsets(arr, f) { var n = Math.min(arr.length, 12); for (var m = 1; m < (1 << n); m++) { var s = []; for (var i = 0; i < n; i++) if (m & (1 << i)) s.push(arr[i]); f(s); } }
  function planAttack(G, pi, bi, avail, bonus, margin) {
    margin = margin || 0;
    var defs = unitsAt(G, bi, opp(pi));
    var need = defs.reduce(function (s, u) { return s + Math.max(1, might(u, 'def') - u.damage); }, 0);
    var dD = defs.reduce(function (s, u) { return s + (dealsDamage(u) ? might(u, 'def') : 0); }, 0);
    var best = null;
    // Azir, Sovereign: when he attacks, your token units at base join him
    var tokJoin = function (S) {
      if (!S.some(function (u) { return (u.c.P.trig.attack || []).some(function (t) { return t.effs.some(function (e) { return e.op === 'moveTokensHere'; }); }); })) return 0;
      return unitsAt(G, 'base', pi).filter(function (u) { return u.token && S.indexOf(u) < 0; }).reduce(function (s, u) { return s + might(u, 'att'); }, 0);
    };
    subsets(avail, function (S) {
      var tj = tokJoin(S);
      var aD = S.reduce(function (s, u) { return s + might(u, 'att'); }, 0) + (bonus || 0) + tj;
      var tough = S.reduce(function (s, u) { return s + Math.max(1, might(u, 'att')); }, 0) + (bonus || 0) + tj;
      if (aD >= need && dD + margin < tough) {
        var cost = S.reduce(function (s, u) { return s + might(u, 'att'); }, 0) + S.length * 0.1;
        if (!best || cost < best.cost) best = { cost: cost, units: S };
      }
    });
    return best && best.units;
  }
  // Charm-style spells ("move an enemy unit"): pull one defender home if the attack then wins.
  function aiCharm(G, pi, bi, avail, margin) {
    var p = G.players[pi], defs = unitsAt(G, bi, opp(pi));
    var cards = p.hand.filter(function (x) { return x.c.type === 'Spell' && x.c.P.spell.length === 1 && x.c.P.spell[0].op === 'moveUnit' && x.c.P.spell[0].t.sel === 'enemy' && canPlay(G, pi, x.iid, false).ok; });
    if (!cards.length) return null;
    var cands = candidates(G, pi, cards[0].c.P.spell[0], {}).filter(function (u) { return u.loc === bi && !u.noMove; });
    for (var i = 0; i < cands.length; i++) {
      var d = cands[i]; d.loc = 'base';
      var S = defs.length > 1 ? planAttack(G, pi, bi, avail, 0, margin) : avail.length;
      d.loc = bi;
      if (S) return { card: cards[0], target: d.uid };
    }
    return null;
  }
  // Ways the AI can add attacking Might before moving: "+N Might this turn" spells, or an "Assault N" legend ability.
  function aiPumps(G, pi) {
    var p = G.players[pi], out = [];
    p.hand.forEach(function (card) {
      var c = card.c;
      if (c.type !== 'Spell' || !c.P.spell.length) return;
      var e = c.P.spell.filter(function (x) { return (x.op === 'might' && x.n > 0 || x.op === 'shroud') && (x.t.sel === 'any' || x.t.sel === 'friendly') && !x.t.where; })[0];
      if (e && canPlay(G, pi, card.iid, false).ok) out.push({ n: e.op === 'shroud' ? 1 : e.n, card: card });
    });
    legendActs(G, pi).forEach(function (a, idx) {
      var e = actEffects(G, pi, a).filter(function (x) { return x.op === 'assault'; })[0];
      if (e && canUseLegend(G, pi, idx).ok) out.push({ n: e.n, act: idx });
    });
    return out.sort(function (a, b) { return b.n - a.n; });
  }
  async function aiAttack(G, pi, wait) {
    for (var bi = 0; bi < G.bfs.length && G.winner == null; bi++) {
      if (G.bfs[bi].ctrl === pi) continue;
      var avail = unitsAt(G, 'base', pi).filter(function (u) { return !u.ex && !u.stun; }).concat(gankers(G, pi, bi));
      if (!avail.length) continue;
      var enemies = unitsAt(G, bi, opp(pi));
      if (!enemies.length) {
        var weakest = avail.slice().sort(function (a, b) { return unitValue(a) - unitValue(b); })[0];
        await moveUnits(G, pi, [weakest.uid], bi); await wait(); continue;
      }
      var A = aiOf(G, pi), oppEnergy = energyAvail(G.players[opp(pi)]);
      // 'safe' decks leave room for the opponent's tricks when they have energy up
      var margin = A.attack === 'safe' && oppEnergy > 0 ? 2 : A.attack === 'aggro' ? 0 : (oppEnergy > 1 ? 1 : 0);
      var S = planAttack(G, pi, bi, avail, 0, margin);
      if (!S && A.attack === 'aggro') {
        // aggro: take a trade that clears every defender even if nobody survives to conquer
        var needAll = enemies.reduce(function (s2, u) { return s2 + Math.max(1, might(u, 'def') - u.damage); }, 0);
        var allD = avail.reduce(function (s2, u) { return s2 + might(u, 'att'); }, 0);
        var lostV = avail.reduce(function (s2, u) { return s2 + unitValue(u); }, 0), killV = enemies.reduce(function (s2, u) { return s2 + unitValue(u); }, 0);
        if (allD >= needAll && killV >= lostV * 0.8) S = avail;
      }
      if (!S) {
        var ch = aiCharm(G, pi, bi, avail, margin);
        if (ch) {
          await playCard(G, pi, ch.card.iid, { targets: [ch.target] }); await wait();
          avail = avail.filter(function (u) { return !u.dead && u.loc === 'base' && !u.ex; });
          if (G.winner != null || !avail.length) continue;
          S = unitsAt(G, bi, opp(pi)).length ? planAttack(G, pi, bi, avail, 0, margin) : [avail.slice().sort(function (a, b) { return unitValue(a) - unitValue(b); })[0]];
        }
      }
      // Attack into a fight we lose on paper when tricks in hand (kept for the showdown) cover the gap.
      var tb = S ? 0 : trickBonus(G, pi);
      if (!S && tb > 0) S = planAttack(G, pi, bi, avail, tb, margin);
      if (!S) {
        var pump = aiPumps(G, pi).filter(function (q) { return !q.card || !trickN(q.card.c); })[0];
        if (pump) {
          S = planAttack(G, pi, bi, avail, pump.n);
          if (S) {
            var host = S.slice().sort(function (a, b) { return might(b) - might(a); })[0];
            if (pump.card) {
              var tq = pump.card.c.P.spell.filter(needsChoice).map(function (e) { return e.op === 'might' && e.n > 0 || e.op === 'shroud' ? host.uid : null; });
              await playCard(G, pi, pump.card.iid, { targets: tq });
            } else await useLegend(G, pi, pump.act, [host.uid]);
            await wait();
            if (host.dead || host.loc !== 'base') continue;
          }
        }
      }
      if (S) { await moveUnits(G, pi, S.filter(function (u) { return !u.dead; }).map(function (u) { return u.uid; }), bi); await wait(); }
    }
  }
  // Level 6: attack search. Which units go where (and whether to attack at all) is the decision humans think hardest
  // about; the level-5 bot used a fixed rule. Candidate plans (the rule's own plan, no attack, and for each battlefield:
  // the cheapest winning group, a group with spare Might to play around tricks, everything, and an empty-battlefield grab
  // combined with the best attack elsewhere) are each played out on copies through the rest of the turn and the
  // opponent's reply (same guesses of hidden cards for every plan), and the best average result is used.
  var ENV = (typeof process !== 'undefined' && process.env) || {};
  var ATK_SAMPLES = +ENV.RT_ATK_SAMPLES || 6, ATK_HORIZON = ENV.RT_ATK_HORIZON != null ? +ENV.RT_ATK_HORIZON : 0, ATK_MARGIN = ENV.RT_ATK_MARGIN != null ? +ENV.RT_ATK_MARGIN : 0.5;
  function attackPlans(G, pi) {
    var avail = function (bi) { return unitsAt(G, 'base', pi).filter(function (u) { return !u.ex && !u.stun && canMove(G, u, bi); }).concat(gankers(G, pi, bi)); };
    var plans = [{ name: 'rule', rule: true }, { name: 'none', steps: [] }], seen = {};
    var add = function (name, steps) {
      steps = steps.filter(function (st) { return st.uids.length; });
      if (!steps.length) return;
      var key = steps.map(function (st) { return st.dest + ':' + st.uids.slice().sort().join(','); }).sort().join('|');
      if (seen[key]) return; seen[key] = 1; plans.push({ name: name, steps: steps });
    };
    var ids = function (us) { return us.map(function (u) { return u.uid; }); };
    var grab = [], fights = [];
    for (var bi = 0; bi < G.bfs.length; bi++) {
      if (G.bfs[bi].ctrl === pi) continue;
      var av = avail(bi); if (!av.length) continue;
      if (!unitsAt(G, bi, opp(pi)).length) {
        var weak = av.slice().sort(function (a, b) { return unitValue(a) - unitValue(b); })[0], strong = av.slice().sort(function (a, b) { return might(b, 'def') - might(a, 'def'); })[0];
        grab.push({ bi: bi, u: weak });
        add('grab-weak', [{ uids: [weak.uid], dest: bi }]); add('grab-strong', [{ uids: [strong.uid], dest: bi }]);
        continue;
      }
      var tight = planAttack(G, pi, bi, av, 0, 0), safe = planAttack(G, pi, bi, av, 0, 2) || planAttack(G, pi, bi, av, 0, 1);
      if (tight) { add('tight', [{ uids: ids(tight), dest: bi }]); fights.push({ bi: bi, units: tight }); }
      if (safe) add('safe', [{ uids: ids(safe), dest: bi }]);
      if (av.length > 1) add('all-in', [{ uids: ids(av), dest: bi }]);
      av.filter(function (u) { return (u.c.P.trig.attack || []).some(function (t) { return t.effs.some(function (e) { return e.op === 'moveTokensHere'; }); }); })
        .forEach(function (u) { add('sovereign', [{ uids: [u.uid], dest: bi }]); });
    }
    // grab an empty battlefield with the weakest unit and fight elsewhere with the rest
    grab.forEach(function (g) {
      fights.forEach(function (f) {
        if (f.bi === g.bi) return;
        var rest = avail(f.bi).filter(function (u) { return u !== g.u; }), S = planAttack(G, pi, f.bi, rest, 0, 0);
        if (S) add('grab+fight', [{ uids: [g.u.uid], dest: g.bi }, { uids: ids(S), dest: f.bi }]);
      });
    });
    return plans.slice(0, 9);
  }
  // Ready units with [Ganking] at another battlefield (one with no enemy units) can move straight to attack bi.
  function gankers(G, pi, bi) {
    return G.units.filter(function (u) { return u.ctrl === pi && u.loc !== 'base' && u.loc !== bi && !u.ex && !u.stun && !unitsAt(G, u.loc, opp(pi)).length && canMove(G, u, bi); });
  }
  async function applyAttackPlan(G, pi, plan, wait) {
    if (plan.rule) return aiAttack(G, pi, wait);
    for (var k = 0; k < plan.steps.length && G.winner == null; k++) {
      var st = plan.steps[k], uids = st.uids.filter(function (id) { return G.units.some(function (u) { return u.uid === id && u.ctrl === pi && !u.ex && !u.stun && canMove(G, u, st.dest); }); });
      if (uids.length) { await moveUnits(G, pi, uids, st.dest); await wait(); }
    }
  }
  async function attackRollout(G, pi, plan, seed) {
    var H = cloneGame(G, seed), noop = function () { return Promise.resolve(); };
    determinize(H, pi);
    H.aiPreAttack = false;
    await applyAttackPlan(H, pi, plan, noop);
    if (H.winner == null) await finishTurnAndNext(H);
    for (var t = 0; t < ATK_HORIZON && H.winner == null; t++) { await aiTurn(H, H.active); if (H.winner == null) await endTurn(H); }
    return evalState(H, pi, true);
  }
  async function aiAttackSearch(G, pi, wait) {
    var plans = attackPlans(G, pi);
    if (plans.length <= 2 && !plans.some(function (p) { return p.steps && p.steps.length; })) return aiAttack(G, pi, wait);
    var base = (G.turnNo * 7919 + (G.lookSeed = (G.lookSeed || 0) + 1) * 104729) | 0, vals = [];
    for (var i = 0; i < plans.length; i++) {
      var v = 0;
      for (var sm = 0; sm < ATK_SAMPLES; sm++) v += await attackRollout(G, pi, plans[i], (base + sm * 31337) | 0);   // same guesses for every plan
      vals.push(v / ATK_SAMPLES);
    }
    var best = 0;   // the rule's plan unless another is clearly better
    for (var j = 1; j < plans.length; j++) if (vals[j] > vals[best] + ATK_MARGIN) best = j;
    G.lastAttackPlan = plans[best].name;
    return applyAttackPlan(G, pi, plans[best], wait);
  }
  async function aiLegend(G, pi, wait, late) {
    var acts = legendActs(G, pi);
    for (var i = 0; i < acts.length && G.winner == null; i++) {
      if (acts[i].aiSkip) continue;
      if (!canUseLegend(G, pi, i).ok) continue;
      var effs = actEffects(G, pi, acts[i]);
      if (effs.some(function (e) { return e.op === 'assault' || e.op === 'tobase'; })) continue; // used during attacks only
      var ev = evalEffects(G, pi, effs, { src: null, loc: null });
      var A = aiOf(G, pi), keep = A.reserve && G.players[pi].hand.some(function (x) { return x.c.P.counter || (x.c.type === 'Spell' && x.c.P.kw.reaction); }) ? A.reserve : 0;
      if (!effs.length && energyAvail(G.players[pi]) - actEnergy(G, pi, acts[i]) < keep) continue;
      if (!effs.length && G.players[pi].legend.c && G.players[pi].legend.c.P.autoPower) continue;   // used automatically when paying
      if ((!effs.length && late) || (effs.length && ev.good && ev.value >= 1.5)) { await useLegend(G, pi, i, ev.targets); await wait(); }
    }
  }
  /* ---------------- human vs bot decisions ---------------- */
  // While a human plays (G.recordHuman), every action they take is stored next to the action the bot (level 5) would
  // have taken in exactly the same position, plus every prompt answered (with the bot's default answer). Used to
  // measure how human-like the bot is and to tune it on real human play (quant/human_compare.js).
  var PROBE_STOP = { probe: true };
  function probeHit(G, desc) { G.probe.act = desc; throw PROBE_STOP; }
  function actDesc(G, kind, pi, a) {
    var p = G.players[pi], nm = function (uid) { var u = G.units.filter(function (x) { return x.uid === uid; })[0]; return u ? u.c.name : '?'; };
    var where = function (l) { return l == null || l === 'base' ? 'base' : bfName(G, l); };
    if (kind === 'play') { var f = findInHand(p, a[0]); return { k: 'play', card: f ? f.card.c.name : '?', loc: a[1] && a[1].loc != null ? where(a[1].loc) : null }; }
    if (kind === 'move') return { k: 'move', units: a[0].map(nm).sort(), dest: where(a[1]) };
    if (kind === 'gear') { var g = p.gear.filter(function (x) { return x.iid === a[0]; })[0]; if (!g) G.units.forEach(function (u) { u.equips.forEach(function (e) { if (e.iid === a[0]) g = e; }); }); return { k: 'gear', card: g ? g.c.name : '?', idx: a[1] || 0 }; }
    if (kind === 'equip') return { k: 'equip', card: a[0] && a[0].c ? a[0].c.name : '?' };
    if (kind === 'hide') { var h = p.hand.filter(function (x) { return x.iid === a[0]; })[0]; return { k: 'hide', card: h ? h.c.name : '?', loc: where(a[1]) }; }
    if (kind === 'unit') return { k: 'unit', card: nm(a[0]) };
    if (kind === 'flow') { var t = p.trash.filter(function (x) { return x.iid === a[0]; })[0]; return { k: 'flow', card: t ? t.c.name : '?' }; }
    if (kind === 'legend') return { k: 'legend', idx: a[0] };
    return { k: kind };
  }
  // What would the bot do next from this exact position? Plays the bot's turn on a copy and stops at its first action.
  async function botWouldDo(G, pi, level) {
    var H = cloneGame(G, (G.turnNo * 92821 + (G.decisions ? G.decisions.length : 0) * 68917) | 0);
    H.isClone = false; H.human = -1; H.aiLevel = [level || AI_LEVEL, level || AI_LEVEL]; H.probe = {};
    try { await aiTurn(H, pi); } catch (e) { if (e !== PROBE_STOP) return { k: 'error', msg: String(e && e.message || e) }; }
    return H.probe.act || { k: 'end' };
  }
  function decisionState(G, pi) {
    return { turn: G.turnNo, pts: [G.players[pi].points, G.players[opp(pi)].points],
      deck: G.players[pi].deckDef && G.players[pi].deckDef.id, vs: G.players[opp(pi)].deckDef && G.players[opp(pi)].deckDef.id,
      x: evalFeatures(G, pi).map(function (v) { return Math.round(v * 100) / 100; }) };
  }
  function recordDecision(G, pi, d, st) {
    if (!G.decisions) G.decisions = [];
    var s0 = st || decisionState(G, pi); for (var k in s0) d[k] = s0[k];
    G.decisions.push(d);
  }
  function sameAct(a, b) {
    if (!a || !b || a.k !== b.k) return false;
    if (a.k === 'move') return a.dest === b.dest && a.units.join('|') === b.units.join('|');
    if (a.k === 'play' || a.k === 'hide') return a.card === b.card && (a.loc || 'base') === (b.loc || 'base');
    if (a.k === 'legend') return a.idx === b.idx;
    if (a.k === 'end') return true;
    return a.card === b.card;
  }
  // Wrap the public action functions: when the human acts on their own turn, record their action and the bot's.
  function recorded(kind, fn) {
    return async function () {
      var args = Array.prototype.slice.call(arguments), G = args[0], pi = kind === 'end' ? G.active : args[1];
      if (G && G.recordHuman && !G.isClone && G.human === pi && G.active === pi && G.winner == null && G.showdownAt == null) {
        var human = kind === 'end' ? { k: 'end' } : actDesc(G, kind, pi, kind === 'equip' ? [args[2], args[3]] : args.slice(2));
        var bot = await botWouldDo(G, pi), st = decisionState(G, pi);
        var res = await fn.apply(null, args);
        if (!(res && res.ok === false)) recordDecision(G, pi, { k: 'action', human: human, bot: bot, same: sameAct(human, bot), loose: !!bot && human.k === bot.k && (human.card || '') === (bot.card || '') }, st);
        return res;
      }
      return fn.apply(null, args);
    };
  }
  function decisionSummary(G) {
    var ds = G.decisions || [], acts = ds.filter(function (d) { return d.k === 'action'; }), asks = ds.filter(function (d) { return d.k === 'ask' && d.bot !== undefined; });
    var eq = function (d) { return JSON.stringify(d.human) === JSON.stringify(d.bot); };
    return { actions: acts.length, sameAction: acts.filter(function (d) { return d.same; }).length, sameKindCard: acts.filter(function (d) { return d.loose; }).length,
      prompts: asks.length, samePrompt: asks.filter(eq).length };
  }

  async function aiEndOfOppTurn(G, q) {
    var p = G.players[q];
    for (var guard = 0; guard < 4 && G.winner == null; guard++) {
      var best = null;
      p.hand.forEach(function (card) {
        var c = card.c;
        if (c.type !== 'Spell' || !c.P.kw.reaction || c.P.counter || !canPlay(G, q, card.iid, false, { reaction: true }).ok) return;
        if (!(c.P.spell || []).some(function (e) { return e.op === 'draw' || e.op === 'channel'; })) return;
        var ev = evalEffects(G, q, c.P.spell, { src: null, loc: null });
        if (!ev.good) return;
        var v = ev.value - 0.3 * ((c.energy || 0) + (c.power || 0));
        if (v >= 1 && (!best || v > best.v)) best = { v: v, card: card, targets: ev.targets };
      });
      if (!best) return;
      var r = await playCard(G, q, best.card.iid, { reaction: true, targets: best.targets });
      if (r && r.ok === false) return;
    }
  }
  async function aiTurn(G, pi, wait) {
    wait = wait || function () { return Promise.resolve(); };
    if (G.winner != null) return;
    G.aiPreAttack = true;
    if (G.winner == null) await aiWindCombo(G, pi, wait);
    await aiPlayLoop(G, pi, wait);
    G.aiPreAttack = false;
    if (G.winner == null) await aiWindCombo(G, pi, wait);
    if (G.winner == null) await aiLegend(G, pi, wait);
    if (G.winner == null) await aiLoneDefenders(G, pi, wait);
    if (G.winner == null) await (aiLvl(G, pi) >= 6 && !G.isClone ? aiAttackSearch(G, pi, wait) : aiAttack(G, pi, wait));
    if (G.winner == null) await aiPlayLoop(G, pi, wait);
    if (G.winner == null) await aiLegend(G, pi, wait, true);
    if (G.winner == null) await aiPlaza(G, pi, wait);
    if (G.winner == null) await aiPosition(G, pi, wait);
    if (G.winner == null) await aiHide(G, pi, wait);
  }
  // Yasuo, Windrider: plan a turn of three moves (his third move scores a point). Move sources: his own move (Ganking),
  // Ride the Wind (move + ready = two moves), the Yasuo legend (to or from base), Tideturner from hand (swaps him to base).
  // Each stop at an empty battlefield we don't hold also conquers it.
  // Zed, Master of Shadows: when you banish a card you own, empower me.
  function zedBanish(G, pi) {
    var L = G.players[pi].legend;
    if (L.c && L.c.P.zedLegend && !L.empowered) { L.empowered = true; log(G, '✦ ' + L.c.name + ' is empowered.', pi); }
  }
  // Mel, Soul's Reflection: when you empower something else, empower me.
  async function melEmpowered(G, pi) {
    var L = G.players[pi].legend;
    if (L.c && L.c.P.melLegend && !L.empowered) { L.empowered = true; log(G, '✦ ' + L.c.name + ' is empowered.', pi); }
  }
  // The Syren's target: Windrider for his third move (a point), else a unit the opponent can kill where it stands (after attacking).
  function syrenTarget(G, pi) {
    if (G.active !== pi || G.showdownAt != null) return null;
    if (G.windHint && G.windHint.u.ctrl === pi && G.windHint.u.loc !== 'base' && G.units.indexOf(G.windHint.u) >= 0) return { u: G.windHint.u, v: 9 };
    var w = G.units.filter(function (u) { return u.ctrl === pi && !u.dead && u.loc !== 'base' && windNext(G, u); })[0];
    if (w) return { u: w, v: 5 };
    if (G.aiPreAttack) return null;
    var threat = G.units.filter(function (u) { return u.ctrl === opp(pi) && !u.dead; }).reduce(function (s2, u) { return s2 + might(u, 'att'); }, 0);
    var best = null;
    G.units.forEach(function (u) {
      if (u.ctrl !== pi || u.dead || u.loc === 'base' || u.noMove) return;
      var def = unitsAt(G, u.loc, pi).reduce(function (s2, v) { return s2 + might(v, 'def'); }, 0);
      if (threat >= def && unitValue(u) >= 4 && (!best || unitValue(u) > unitValue(best))) best = u;
    });
    return best ? { u: best, v: 1.5 } : null;
  }
  // Moonfall: the enemy unit worth pulling to battlefield loc, if after -2 Might to every enemy there we win the fight.
  function moonPull(G, pi, loc) {
    var mine = unitsAt(G, loc, pi).reduce(function (s2, u) { return s2 + (dealsDamage(u) ? might(u, G.active === pi ? 'att' : 'def') : 0); }, 0);
    if (!mine) return null;
    var here = unitsAt(G, loc, opp(pi)), hereM = here.reduce(function (s2, u) { return s2 + Math.max(0, might(u, 'def') - 2); }, 0);
    var fights = G.showdownAt === loc || (G.active === pi && G.showdownAt == null);
    if (!fights) return null;
    var cand = G.units.filter(function (u) { return u.ctrl !== pi && u.loc !== loc && !u.dead && u.c.P.untargetable !== 'always' && Math.max(0, might(u, 'def') - 2) + hereM < mine; })
      .sort(function (a, b) { return unitValue(b) - unitValue(a); });
    return cand[0] || null;
  }
  function windDestScore(G, pi, W, d, last) {
    if (d === 'base') return last ? 1 : 0.2;
    var en = unitsAt(G, d, opp(pi)), em = en.reduce(function (s2, v) { return s2 + might(v, 'def'); }, 0);
    if (!en.length) return G.bfs[d].ctrl !== pi ? 4 : 1;
    var mm = might(W, 'att') + unitsAt(G, d, pi).reduce(function (s2, v) { return s2 + might(v, 'att'); }, 0);
    return mm > em + 1 ? 3 : -10;
  }
  function windBest(G, pi, W, dests, last) {
    var b = null; dests.forEach(function (d) { var v = windDestScore(G, pi, W, d, last); if (!b || v > b.v) b = { d: d, v: v }; });
    return b && b.v > -5 ? b.d : null;
  }
  async function aiWindCombo(G, pi, wait) {
    if (G.isClone && G.probe) return;
    var W = G.units.filter(function (u) { return u.ctrl === pi && !u.dead && !u.stun && !u.noMove && norm(u.c.name) === 'yasuowindrider'; })[0];
    if (!W || G.active !== pi || G.showdownAt != null) return;
    var p = G.players[pi], done = function () { return W.moveTurn === G.turnNo ? W.moveN : 0; };
    if (done() >= 3) return;
    var acts = legendActs(G, pi), li = -1;
    acts.forEach(function (a, i) { if ((actEffects(G, pi, a) || []).some(function (e) { return e.op === 'yasuoMove'; })) li = i; });
    var rtw = function () { return p.hand.filter(function (x) { return x.c.type === 'Spell' && x.c.P.spell.length === 1 && x.c.P.spell[0].op === 'moveUnit' && x.c.P.spell[0].ready && x.c.P.spell[0].t.sel === 'friendly' && canPlay(G, pi, x.iid, false).ok; }); };
    var tide = function () { return p.hand.filter(function (x) { return norm(x.c.name) === 'tideturner' && canPlay(G, pi, x.iid, false).ok; }); };
    // can three moves be reached with the energy we have?
    var syr = function () { return p.gear.filter(function (g) { return norm(g.c.name) === 'thesyren' && canUseGear(G, pi, g.iid, 0).ok; }); };
    var E = energyAvail(p), n = W.ex ? 0 : 1, r = rtw().length, legend = li >= 0 && canUseLegend(G, pi, li).ok, t = tide().length, sy = syr().length;
    if (sy && E >= 1) { n += 1; E -= 1; }
    while (r > 0 && E >= 2) { n += 2; E -= 2; r--; }
    if (legend && E >= 2) { n += 1; E -= 2; }
    if (t > 0 && E >= 2) n += 1;
    if (done() + n < 3) return;
    for (var step = 0; step < 6 && done() < 3 && !W.dead && G.winner == null; step++) {
      var before = done(), last = before === 2, d;
      if (!W.ex && !W.stun) {
        d = windBest(G, pi, W, destinations(G, W).filter(function (x) { return canMove(G, W, x); }), last);
        if (d == null) break;
        await moveUnits(G, pi, [W.uid], d);
      } else if (rtw().length) {
        d = windBest(G, pi, W, destinations(G, W), last); if (d == null) break;
        G.windHint = { u: W, dest: d };
        try { await playCard(G, pi, rtw()[0].iid, { targets: [W.uid] }); } finally { G.windHint = null; }
      } else if (li >= 0 && canUseLegend(G, pi, li).ok) {
        d = W.loc === 'base' ? windBest(G, pi, W, G.bfs.map(function (b, i) { return i; }), last) : 'base'; if (d == null) break;
        G.windHint = { u: W, dest: d };
        try { await useLegend(G, pi, li, null); } finally { G.windHint = null; }
      } else if (W.loc !== 'base' && syr().length) {
        G.windHint = { u: W, dest: 'base' };
        try { await useGear(G, pi, syr()[0].iid, 0); } finally { G.windHint = null; }
      } else if (W.loc !== 'base' && tide().length) {
        G.windHint = { u: W, dest: 'base' };
        try { await playCard(G, pi, tide()[0].iid, { targets: [W.uid] }); } finally { G.windHint = null; }
      } else break;
      await wait();
      if (done() === before) break;
    }
  }
  function moveDraws(u) { return (u.c.P.trig.move || []).concat(u.c.P.trig.moveBf || []).some(function (t) { return t.effs.some(function (e) { return e.op === 'draw'; }); }); }
  // Master Yi: a battlefield is defended by exactly one unit (it gets +2 Might alone); extras go back to base.
  async function aiLoneDefenders(G, pi, wait) {
    if (!aiOf(G, pi).holdLone) return;
    for (var bi = 0; bi < G.bfs.length; bi++) {
      var mine = unitsAt(G, bi, pi);
      if (mine.length < 2 || G.bfs[bi].ctrl !== pi) continue;
      var keep = mine.slice().sort(function (a, b) { return might(b, 'def') - might(a, 'def'); })[0];
      var extra = mine.filter(function (u) { return u !== keep && !u.ex; });
      if (extra.length) { await moveUnits(G, pi, extra.map(function (u) { return u.uid; }), 'base'); await wait(); }
    }
  }
  // After attacking: shuttle draw-on-move units and reinforce held battlefields the opponent can attack.
  async function aiPosition(G, pi, wait) {
    var A = aiOf(G, pi);
    if (A.moveDraw) {
      for (var bi = 0; bi < G.bfs.length; bi++) {
        var here = unitsAt(G, bi, pi), mv = here.filter(function (u) { return !u.ex && !u.stun && moveDraws(u); });
        if (mv.length && here.length > mv.length && G.bfs[bi].ctrl === pi) { await moveUnits(G, pi, [mv[0].uid], 'base'); await wait(); }
      }
    }
    if (!A.reinforce || A.holdLone) return;
    var enemyThreat = unitsAt(G, 'base', opp(pi)).reduce(function (s2, u) { return s2 + might(u, 'att'); }, 0);
    for (var b2 = 0; b2 < G.bfs.length && G.winner == null; b2++) {
      if (G.bfs[b2].ctrl !== pi) continue;
      var def = unitsAt(G, b2, pi).reduce(function (s2, u) { return s2 + might(u, 'def'); }, 0);
      var spare = unitsAt(G, 'base', pi).filter(function (u) { return !u.ex && !u.stun; }).sort(function (a, b) { return moveDraws(b) - moveDraws(a) || might(b, 'def') - might(a, 'def'); });
      var send = [];
      while (spare.length && def <= enemyThreat) { var u = spare.shift(); send.push(u); def += might(u, 'def'); }
      if (send.length) { await moveUnits(G, pi, send.map(function (x) { return x.uid; }), b2); await wait(); }
    }
  }
  // The Grand Plaza: once we control it, every ready unit at base walks in (7+ units there at our hold wins the game).
  async function aiPlaza(G, pi, wait) {
    if (G.ask && G.human === pi) return;
    var bi = plazaOf(G, pi); if (bi == null) return;
    var go = unitsAt(G, 'base', pi).filter(function (u) { return canMove(G, u, bi) && !(u.c.P.kw && u.c.P.kw.temporary); });
    if (!go.length) return;
    await moveUnits(G, pi, go.map(function (u) { return u.uid; }), bi); await wait();
  }
  // At the end of the opponent's turn: a Reaction that makes permanent tokens (Flurry of Feathers) or a hidden token card
  // (Guards!) puts them straight onto a Grand Plaza we control, ready to be counted when we hold it.
  function reactTokens(c) { return (c.P.spell || []).reduce(function (s2, e) { return s2 + (e.op === 'token' && !(e.kw && e.kw.temporary) ? e.count : e.op === 'guards' ? 1 : 0); }, 0); }
  async function aiPlazaReact(G, q) {
    if (plazaOf(G, null) == null) return;
    var p = G.players[q];
    for (var guard = 0; guard < 4 && G.winner == null; guard++) {
      var pick = null;
      p.hand.concat(p.hidden.map(function (h) { return h.card; })).forEach(function (card) {
        var c = card.c; if (c.type !== 'Spell') return;
        var hid = p.hidden.some(function (h) { return h.card === card; });
        if (!hid && !c.P.kw.reaction) return;
        var n = reactTokens(c);
        if (!n || !canPlay(G, q, card.iid, false, { reaction: true }).ok) return;
        if (!pick || n > pick.n) pick = { n: n, card: card };
      });
      if (!pick) return;
      var r = await playCard(G, q, pick.card.iid, { reaction: true });
      if (r && r.ok === false) return;
    }
  }
  // Hide one reactive card per turn when there are runes to spare.
  async function aiHide(G, pi, wait) {
    var p = G.players[pi], eager = aiOf(G, pi).hideEager && !OFF['hide_' + (p.deckDef && p.deckDef.id)];
    for (var n = 0; n < (eager ? 2 : 1); n++) {
      if (p.runes.length < (eager ? 3 : 5)) return;
      var cands = p.hand.filter(function (x) { return hideSpots(G, pi, x.iid).length; })
        .sort(function (a, b) { return (b.c.type === 'Spell') - (a.c.type === 'Spell') || (b.c.energy || 0) - (a.c.energy || 0); });
      if (!cands.length) return;
      hideCard(G, pi, cands[0].iid, hideSpots(G, pi, cands[0].iid)[0]);
      await wait();
    }
  }

  /* ---------------- coverage stats ---------------- */
  function deckCoverage(d) {
    var sim = 0, total = 0;
    [d.legendCard].concat(d.bfCards, d.cards).forEach(function (c) {
      if (!c) return;
      c.P.lines.forEach(function (l) { total++; if (l.sim) sim++; });
    });
    return { sim: sim, total: total };
  }

  // Post-game review built from what actually happened (G.events): the few moments that mattered most, with turn numbers.
  function reviewGame(G, pi) {
    var ev = G.events || [], out = [], o = opp(pi), you = function (q) { return q === pi ? 'You' : 'The AI'; };
    var names = function (arr) {   // "Karthus ×2" when a unit and its Reflection both appear
      var u = [], k = {}; arr.forEach(function (n) { if (!k[n]) { k[n] = 0; u.push(n); } k[n]++; });
      u = u.map(function (n) { return n + (k[n] > 1 ? ' ×' + k[n] : ''); });
      return u.slice(0, 2).join(' and ') + (u.length > 2 ? ' +' + (u.length - 2) : '');
    };
    ev.forEach(function (e) {
      if (e.t === 'combat') {
        var mine = e.sides.filter(function (sd) { return sd.pi === pi; })[0], theirs = e.sides.filter(function (sd) { return sd.pi === o; })[0];
        if (!mine || !theirs) return;
        var lost = mine.units.filter(function (x) { return x.died; }), killed = theirs.units.filter(function (x) { return x.died; });
        var lostCost = lost.reduce(function (s2, x) { return s2 + x.cost; }, 0), killCost = killed.reduce(function (s2, x) { return s2 + x.cost; }, 0);
        var skipped = (e.couldPlay[pi] || []).filter(function (n) { return (e.played[pi] || []).indexOf(n) < 0; });
        if (e.attacker === pi && e.winner !== pi) {
          var need = Math.max(0, theirs.units.reduce(function (s2, x) { return s2 + Math.max(1, x.might); }, 0) - mine.total);
          var lostAll = lost.length && lost.length === mine.units.length, killedAll = killed.length && killed.length === theirs.units.length;
          if (killedAll && lostAll && lostCost <= killCost) return; // an even or good trade isn't a mistake
          var txt = 'You attacked ' + e.bf + ' with ' + mine.total + ' Might into ' + theirs.total + ': ' +
            (killedAll && lostAll ? 'everything died, and you lost more than they did (' + names(lost.map(function (x) { return x.name; })) + ').' :
             lostAll ? 'you lost ' + names(lost.map(function (x) { return x.name; })) + '.' : 'both sides survived, so your units went back to base.') + ' ';
          var aiPlayed = e.played[o] || [];
          txt += aiPlayed.length ? 'The AI answered with ' + aiPlayed[0] + ' in the showdown — keep a trick or spare Might for that.'
            : skipped.length ? 'You could have played ' + skipped[0] + ' in the showdown.'
            : need ? 'You needed about ' + need + ' more Might to clear them.'
            : 'Their units had more total health than your damage once Tank/Shield applied — bring another unit.';
          out.push({ turn: e.turn, kind: 'bad', score: 3 + lostCost - killCost / 2, text: txt });
        } else if (e.attacker === o && e.winner === o) {
          var t2 = 'The AI took ' + e.bf + ' (' + theirs.total + ' vs your ' + mine.total + ' Might)' + (lost.length ? ', killing ' + names(lost.map(function (x) { return x.name; })) : '') + '. ';
          t2 += skipped.length ? skipped[0] + ' was playable in the showdown — use reactions when defending.' : 'Leave a stronger defender there, or retake it on your turn.';
          out.push({ turn: e.turn, kind: 'bad', score: 2 + lostCost + (e.ptsAfter[o] - e.ptsBefore[o]) * 2, text: t2 });
        } else if (e.attacker === pi && e.winner === pi) {
          out.push({ turn: e.turn, kind: 'good', score: 2 + killCost + (e.ptsAfter[pi] - e.ptsBefore[pi]) * 2, text: 'Good attack: you took ' + e.bf + ' with ' + mine.total + ' Might vs ' + theirs.total + (killed.length ? ', killing ' + names(killed.map(function (x) { return x.name; })) : '') + '.' });
        } else if (e.attacker === o && e.winner === pi && killed.length) {
          out.push({ turn: e.turn, kind: 'good', score: 2 + killCost, text: 'Good defence at ' + e.bf + ': ' + mine.total + ' vs ' + theirs.total + ', killing ' + names(killed.map(function (x) { return x.name; })) + '.' });
        }
      } else if (e.t === 'end' && e.pi === pi) {
        if (e.unused >= 3 && e.playable.length) out.push({ turn: e.turn, kind: 'bad', cat: 'unused', score: e.unused, text: 'You ended the turn with ' + e.unused + ' energy unused while ' + e.playable[0] + ' was playable.' });
        if (e.idle.length && e.oppHolds.length) out.push({ turn: e.turn, kind: 'bad', cat: 'idle', score: 3, text: names(e.idle) + ' stayed in base while the AI held ' + e.oppHolds.join(' and ') + ' — it scored again next turn.' });
      } else if (e.t === 'fizzle' && e.pi === pi && e.spell) {
        out.push({ turn: e.turn, kind: 'bad', score: 2, text: e.src + ' fizzled (' + e.what.toLowerCase() + ' had no target). Check targets before casting.' });
      }
    });
    // the AI's biggest scoring turn
    var byTurn = {};
    ev.forEach(function (e) { if (e.t === 'pts' && e.pi === o) { (byTurn[e.turn] = byTurn[e.turn] || []).push(e); } });
    Object.keys(byTurn).forEach(function (t) {
      var list = byTurn[t], n = list.reduce(function (s2, e) { return s2 + e.n; }, 0);
      if (n >= 2) out.push({ turn: +t, kind: 'bad', score: 2 + n, text: 'The AI scored ' + n + ' that turn (' + list.map(function (e) { return e.why; }).join(', ') + ').' });
    });
    var bad = out.filter(function (x) { return x.kind === 'bad'; }).sort(function (a, b) { return b.score - a.score; });
    var good = out.filter(function (x) { return x.kind === 'good'; }).sort(function (a, b) { return b.score - a.score; });
    var seenTurn = {}, seenCat = {}, picks = [];
    bad.forEach(function (x) {
      if (picks.length >= 3 || seenTurn[x.turn + x.text.slice(0, 12)] || (x.cat && seenCat[x.cat])) return;
      seenTurn[x.turn + x.text.slice(0, 12)] = 1; if (x.cat) seenCat[x.cat] = 1; picks.push(x);
    });
    if (good[0]) picks.push(good[0]);
    picks.sort(function (a, b) { return a.turn - b.turn; });
    var last = ev.filter(function (e) { return e.t === 'pts'; }).slice(-1)[0];
    var ending = G.winner === pi ? 'You won' : G.winner === o ? 'The AI won' : 'Draw';
    if (last && G.winner != null && G.winner >= 0) ending += ' on turn ' + last.turn + ' (' + (last.why || 'points') + ').';
    return { moments: picks, ending: ending };
  }

  // Two or three short, specific tips for the human player after a game.
  function gameTips(G, pi) {
    var st = G.stats && G.stats[pi], o = G.stats && G.stats[opp(pi)], tips = [];
    if (!st) return tips;
    var L = G.players[pi].legend.c ? G.players[pi].legend.c.name : '';
    if (st.attacksLost + st.attacksBounced >= 2) tips.push('Check the fight preview on Move buttons (⚔ your Might vs 🛡 theirs) — ' + (st.attacksLost + st.attacksBounced) + ' of your ' + st.attacks + ' attacks failed.');
    if (st.unspent >= 2) tips.push('Spend your energy: ' + st.unspent + ' turns ended with 2+ runes ready and a playable card in hand.');
    if (st.idle >= 3) tips.push('Move ready units out of base — they sat idle on ' + st.idle + ' turns. Units on battlefields score every turn.');
    if (o && o.holdPts >= 3) tips.push('The AI scored ' + o.holdPts + ' points just by holding. Contest its battlefields sooner, even with a weak unit, to stop the hold points.');
    if (st.holdPts === 0 && st.conquerPts > 0) tips.push("You conquered but never held: keep a defender on battlefields you take so they score again at your next turn.");
    if (st.emptyBfTurns >= 3) tips.push('You had no units on battlefields for ' + st.emptyBfTurns + ' turns. Early cheap units that go out and score win races.');
    if (st.unitsLost >= 8 && st.attacks <= 3) tips.push('You lost ' + st.unitsLost + ' units mostly on defence — trade on your terms by attacking first.');
    var legendTip = /Tempest/.test(L) ? 'Kennen: play cards from your champion zone, face down or the trash to empower the legend, then use it for Assault 2.'
      : /LeBlanc/.test(L) ? 'LeBlanc: conquer or hold with a strong unit there so the Reflection copies something big.'
      : /Rengar/.test(L) ? 'Rengar: play a unit before you attack — the legend gives +1 Might to an attacker.'
      : /Irelia/.test(L) ? 'Irelia: target your own exhausted units with spells to ready them through the legend.'
      : /Akali/.test(L) ? 'Akali: empower the legend early so its recall also readies the unit.'
      : /Jayce/.test(L) ? 'Jayce: Platewyrm Egg + the legend readying gear gives you extra energy every turn.'
      : /Master Yi/.test(L) ? 'Master Yi: defend with a single unit — it gets +2 Might when defending alone.'
      : /Azir/.test(L) ? 'Azir: play an Equipment first, then use the legend for Sand Soldiers that can grab it with Weaponmaster.'
      : /Vex/.test(L) ? 'Vex: holding battlefields draws you a card each time — keep units on them.'
      : /Rek/.test(L) ? "Rek'Sai: conquer to trigger the legend and play cards off the top of your deck for free tempo." : '';
    if (tips.length < 3 && legendTip) tips.push(legendTip);
    return tips.slice(0, 3);
  }

  return {
    plan: function (id) { return PLANS[id] || null; }, loadGuides: loadGuides,
    validateDeck: validateDeck, makeDeck: makeDeck, parseDeckText: parseDeckText, deckToText: deckToText, specOf: specOf,
    championsFor: championsFor, deckPool: deckPool, battlefieldPool: battlefieldPool, legalFor: legalFor, cardSimulated: cardSimulated,
    findCard: function (n) { return findCard(n).c; }, DOMAIN_LIST: DOMAIN_LIST,
    // H5 ablation: the same card with its rules text removed (same cost, type, domains, Might, tags), no scripts.
    blankCard: function (c) {
      var b = Object.assign({}, c, { name: c.name + ' (blank)', rich: '', plain: '', mightBonus: c.mightBonus });
      b.P = parseCard(b);
      return b;
    },
    real: function (id) { return REAL[id] || null; }, REAL_DATE: REAL_DATE, REAL_MATCHES: REAL_MATCHES,
    tierList: function () { return TIER_LIST; }, tierOf: function (id) { return TIER_LIST && TIER_LIST.decks[id] || null; },
    reviewGame: reviewGame,
    levelCards: levelCards,
    gameTips: gameTips,
    WIN: WIN, DOMAIN_COLORS: DOMAIN_COLORS, DECKS: DECKS, FIXES: FIXES, norm: norm,
    loadCards: loadCards, cards: function () { return CARDS; }, parseCard: parseCard, richToLines: richToLines,
    evalFeatures: evalFeatures, EVAL_FEATURES: EVAL_FEATURES, killUnitForTest: killUnit, drawForTest: drawOne, leblancForTest: leblancTrigger, lookaheadForTest: aiLookahead, cloneForTest: cloneGame,
    botWouldDo: botWouldDo, decisionSummary: decisionSummary, sameAct: sameAct,
    newGame: newGame, endTurn: recorded('end', endTurn), playCard: recorded('play', playCard), canPlay: canPlay, targetSlots: targetSlots, ambushSpots: ambushSpots,
    empoweredList: function (G, pi) {
      var out = [], L = G.players[pi].legend;
      if (L.empowered) out.push(L.c.name);
      G.units.forEach(function (u) { if (u.ctrl === pi && u.empowered) out.push(u.c.name); });
      return out;
    },
    checkDeaths: checkDeaths, canUseGear: canUseGear, useGear: recorded('gear', useGear), seraphineReady: seraphineReady, deploySpots: deploySpots,  roostSpots: roostSpots, energyAvail: energyAvail, hideSpots: hideSpots, hideCard: recorded('hide', hideCard), canEquip: canEquip, equipGear: recorded('equip', equipGear), equipCostText: equipCostText, canUseUnit: canUseUnit, useUnit: recorded('unit', useUnit), canFlow: canFlow, playFlow: recorded('flow', playFlow), legendActs: legendActs, canUseLegend: canUseLegend, useLegend: recorded('legend', useLegend), canMove: canMove, moveUnits: recorded('move', moveUnits), unitsAt: unitsAt, might: might, kwOf: kwOf,
    equipBonus: equipBonus, describeEffect: describeEffect, cardCost: cardCost, aiTurn: aiTurn, deckCoverage: deckCoverage, cardDomains: cardDomains
  };
})();
if (typeof module !== 'undefined') {
  module.exports = RT;
  // Node (tests, harness): load the researched deck guides next to this file, if present.
  try { if (!process.env.RT_NO_GUIDES) RT.loadGuides(require('./guides.json')); } catch (e) { if (e.code !== 'MODULE_NOT_FOUND') throw e; }
}
