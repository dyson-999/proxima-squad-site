/* =====================================================================
   PROXIMA SQUAD — SITE CONFIG
   ---------------------------------------------------------------------
   Every customizable link, stat, line of copy and item on the site lives
   in this one file. Edit freely — no build step required.
   Brand colours were sampled directly from the official logo files.
   ===================================================================== */
window.PROXIMA_CONFIG = {

  brand: {
    name: "Proxima Squad",
    colors: {
      accent: "#FD4449",      // official logo red (sampled from uploaded mark + wordmark)
      official: "#1A1A1A",    // official dark surface behind the logo
      stage: "#09090C",       // deep WebGL stage black
      stage2: "#111116",      // secondary stage
      stars: "#0D0D10",       // star-chart stage
      paper: "#ECECE8",       // light archival paper
      paper2: "#E1E1DC",      // alternate paper row
      ink: "#1A1A1A"
    },
    est: "JUN 2022",
    coords: "07.2528° N · 80.4454° E"
  },

  links: {
    discord: "https://discord.gg/kb7uDbZepf",
    primaryCtaLabel: "Join Discord",
    secondaryCtaLabel: "Explore ranks",
    socials: [
      { label: "Discord", href: "https://discord.gg/kb7uDbZepf" }
    ]
  },

  /* Live Discord server updates (proxied via Vercel /api/live -> Oracle Cloud bot) */
  live: {
    apiUrl: "/",
    useStream: false,       // uses edge-cached Vercel serverless proxy (/api/live)
    pollMs: 12000,          // live refresh every 12s
    guildId: "",            // optional fallback: Discord Server ID (if Server Widget is enabled)
    inviteCode: "kb7uDbZepf" // permanent Discord invite code fallback
  },

  nav: [
    { id: "intro",   label: "Intro" },
    { id: "about",   label: "About" },
    { id: "squads",  label: "Squads" },
    { id: "archive", label: "Archive" },
    { id: "path",    label: "Path" },
    { id: "network", label: "Network" },
    { id: "logs",    label: "Logs" },
    { id: "merch",   label: "Merch" },
    { id: "join",    label: "Join" }
  ],

  preloader: { lines: ["Mounting lobby", "Linking Prox Morgan", "Tuning Frontier Radio", "Syncing live comms", "Ready"] },

  hero: {
    tag: "[ 01 · INTRO ]",
    headlineBefore: "",                                  // text before inline wordmark
    headlineAfter: "is a Discord squad built for the late lobby.",
    statement: "Est. Jun 2022. Multi-game lobbies, movie nights, chill hangouts, and 2 custom 24/7 bots.",
    scrollCue: "Scroll to enter",
    portalImage: "assets/reel/reel-01-diana-proxima.jpg?v=2",
    stage2Tag: "[ EMBLEM · PROX ]",
    stage2Caption: "Sculpted from the official PROX mark. Every chamfer follows the original 4 × 5 unit grid.",
    events: [
      { title: "Nightly Campfire Ambience",       meta: "HANGOUT VC · 8 PM-5 AM",       art: "wave",   logo: "assets/bots/prox-morgan.jpg",       fit: "contain", seed: 3 },
      { title: "The Proxima Gazette",             meta: "#GENERAL · NIGHTLY 11:59 PM",  art: "bars",   logo: "assets/gallery/proxima-gazette.jpg", fit: "contain", seed: 7 },
      { title: "Frontier Radio (4 Stations)",     meta: "/PLAY · 49 WILD WEST TRACKS",  art: "rings",  logo: "assets/bots/frontier-radio.jpg",    fit: "contain", seed: 11 },
      { title: "Multi-Game Squad Lobbies",        meta: "51+ GAMES · OPEN VOICE ROOMS", art: "target", logo: "assets/gallery/rdo-valentine.jpg",  fit: "cover",   seed: 5 }
    ]
  },

  /* 96 unique real game screenshots orbiting the 3D PROX emblem (5 rows — zero repeats) */
  orbitCards: [
    { code: "MCB",  label: "Minecraft",            image: "assets/wall/w01.jpg", fit: "cover" },
    { code: "RDO",  label: "Red Dead Online",      image: "assets/wall/w02.jpg", fit: "cover" },
    { code: "GTA",  label: "GTA V",                image: "assets/wall/w03.jpg", fit: "cover" },
    { code: "CRD",  label: "Crimson Desert",       image: "assets/wall/w04.jpg", fit: "cover" },
    { code: "BMW",  label: "Black Myth: Wukong",   image: "assets/wall/w05.jpg", fit: "cover" },
    { code: "BAT",  label: "Arkham Knight",        image: "assets/wall/w06.jpg", fit: "cover" },
    { code: "PEK",  label: "PEAK",                 image: "assets/wall/w07.jpg", fit: "cover" },
    { code: "DST",  label: "Dustwell Co-op",       image: "assets/wall/w08.jpg", fit: "cover" },
    { code: "ARM",  label: "Arma Reforger",        image: "assets/wall/w09.jpg", fit: "cover" },
    { code: "BF6",  label: "Battlefield 6",        image: "assets/wall/w10.jpg", fit: "cover" },
    { code: "CHV",  label: "Chivalry 2",           image: "assets/wall/w11.jpg", fit: "cover" },
    { code: "PUB",  label: "PUBG Battlegrounds",   image: "assets/wall/w12.jpg", fit: "cover" },
    { code: "SCH",  label: "Schedule I",           image: "assets/wall/w13.jpg", fit: "cover" },
    { code: "SOT",  label: "Sea of Thieves",       image: "assets/wall/w14.jpg", fit: "cover" },
    { code: "SQD",  label: "Squad",                image: "assets/wall/w15.jpg", fit: "cover" },
    { code: "WWM",  label: "Where Winds Meet",     image: "assets/wall/w16.jpg", fit: "cover" },
    { code: "BFV",  label: "Battlefield V",        image: "assets/wall/w17.jpg", fit: "cover" },
    { code: "LBR",  label: "Liar's Bar",           image: "assets/wall/w18.jpg", fit: "cover" },
    { code: "NUC",  label: "Nuclear Nightmare",    image: "assets/wall/w19.jpg", fit: "cover" },
    { code: "OTH",  label: "Over The Hill",        image: "assets/wall/w20.jpg", fit: "cover" },
    { code: "ACS",  label: "AC Shadows",           image: "assets/wall/w21.jpg?v=2", fit: "cover" },
    { code: "RVY",  label: "RV There Yet",         image: "assets/wall/w22.jpg", fit: "cover" },
    { code: "ACU",  label: "AC Unity",             image: "assets/wall/w23.jpg", fit: "cover" },
    { code: "AOT",  label: "Attack on Titan",      image: "assets/wall/w24.jpg", fit: "cover" },
    { code: "COE",  label: "Expedition 33",        image: "assets/wall/w25.jpg", fit: "cover" },
    { code: "CON",  label: "Conan Exiles",         image: "assets/wall/w26.jpg", fit: "cover" },
    { code: "CS2",  label: "Counter-Strike 2",     image: "assets/wall/w27.jpg", fit: "cover" },
    { code: "ELD",  label: "Elden Ring",           image: "assets/wall/w28.jpg", fit: "cover" },
    { code: "GOT",  label: "Ghost of Tsushima",    image: "assets/wall/w29.jpg", fit: "cover" },
    { code: "CR2",  label: "The Crew 2",           image: "assets/wall/w30.jpg", fit: "cover" },
    { code: "VLH",  label: "Valheim",              image: "assets/wall/w31.jpg", fit: "cover" },
    { code: "KCD",  label: "Kingdom Come",         image: "assets/wall/w32.jpg", fit: "cover" },
    { code: "PROX", label: "Minecraft · Proxima",  image: "assets/wall/w33.jpg", fit: "cover" },
    { code: "OHM",  label: "Once Human",           image: "assets/wall/w34.jpg", fit: "cover" },
    { code: "CP7",  label: "Cyberpunk 2077",       image: "assets/wall/w35.jpg", fit: "cover" },
    { code: "R6S",  label: "Rainbow Six Siege",    image: "assets/wall/w36.jpg", fit: "cover" },
    { code: "RBR",  label: "Co-op Raid",           image: "assets/wall/w37.jpg", fit: "cover" },
    { code: "SEK",  label: "Sekiro",               image: "assets/wall/w38.jpg", fit: "cover" },
    { code: "SLD",  label: "Sleeping Dogs",        image: "assets/wall/w39.jpg", fit: "cover" },
    { code: "MUD",  label: "MudRunner",            image: "assets/wall/w40.jpg", fit: "cover" },
    { code: "VAL",  label: "Valorant · Ace",       image: "assets/wall/w41.jpg", fit: "cover" },
    { code: "MCB",  label: "Minecraft",            image: "assets/wall/w42.jpg", fit: "cover" },
    { code: "RDO",  label: "Red Dead Online",      image: "assets/wall/w43.jpg", fit: "cover" },
    { code: "GTA",  label: "GTA V",                image: "assets/wall/w44.jpg", fit: "cover" },
    { code: "CRD",  label: "Crimson Desert",       image: "assets/wall/w45.jpg", fit: "cover" },
    { code: "BMW",  label: "Black Myth: Wukong",   image: "assets/wall/w46.jpg", fit: "cover" },
    { code: "BAT",  label: "Arkham Origins",       image: "assets/wall/w47.jpg", fit: "cover" },
    { code: "PEK",  label: "PEAK",                 image: "assets/wall/w48.jpg", fit: "cover" },
    { code: "DST",  label: "Dustwell Co-op",       image: "assets/wall/w49.jpg", fit: "cover" },
    { code: "ARM",  label: "Arma Reforger",        image: "assets/wall/w50.jpg", fit: "cover" },
    { code: "BF6",  label: "Battlefield 6",        image: "assets/wall/w51.jpg", fit: "cover" },
    { code: "CHV",  label: "Chivalry 2",           image: "assets/wall/w52.jpg", fit: "cover" },
    { code: "PUB",  label: "PUBG Battlegrounds",   image: "assets/wall/w53.jpg", fit: "cover" },
    { code: "SCH",  label: "Schedule I",           image: "assets/wall/w54.jpg", fit: "cover" },
    { code: "SOT",  label: "Sea of Thieves",       image: "assets/wall/w55.jpg", fit: "cover" },
    { code: "SQD",  label: "Squad",                image: "assets/wall/w56.jpg", fit: "cover" },
    { code: "WWM",  label: "Where Winds Meet",     image: "assets/wall/w57.jpg", fit: "cover" },
    { code: "BFV",  label: "Battlefield V",        image: "assets/wall/w58.jpg", fit: "cover" },
    { code: "LBR",  label: "Liar's Bar",           image: "assets/wall/w59.jpg", fit: "cover" },
    { code: "NUC",  label: "Nuclear Nightmare",    image: "assets/wall/w60.jpg", fit: "cover" },
    { code: "OTH",  label: "Over The Hill",        image: "assets/wall/w61.jpg", fit: "cover" },
    { code: "PRG",  label: "Pragmata",             image: "assets/wall/w62.jpg", fit: "cover" },
    { code: "RVY",  label: "RV There Yet",         image: "assets/wall/w63.jpg", fit: "cover" },
    { code: "MCB",  label: "Minecraft",            image: "assets/wall/w64.jpg", fit: "cover" },
    { code: "RDO",  label: "Red Dead Online",      image: "assets/wall/w65.jpg", fit: "cover" },
    { code: "GTA",  label: "GTA V",                image: "assets/wall/w66.jpg", fit: "cover" },
    { code: "CRD",  label: "Crimson Desert",       image: "assets/wall/w67.jpg", fit: "cover" },
    { code: "BMW",  label: "Black Myth: Wukong",   image: "assets/wall/w68.jpg", fit: "cover" },
    { code: "BAT",  label: "LEGO Batman",          image: "assets/wall/w69.jpg", fit: "cover" },
    { code: "PEK",  label: "PEAK",                 image: "assets/wall/w70.jpg", fit: "cover" },
    { code: "DST",  label: "Dustwell Co-op",       image: "assets/wall/w71.jpg", fit: "cover" },
    { code: "ARM",  label: "Arma Reforger",        image: "assets/wall/w72.jpg", fit: "cover" },
    { code: "BF6",  label: "Battlefield 6",        image: "assets/wall/w73.jpg", fit: "cover" },
    { code: "CHV",  label: "Chivalry 2",           image: "assets/wall/w74.jpg", fit: "cover" },
    { code: "PUB",  label: "PUBG Battlegrounds",   image: "assets/wall/w75.jpg", fit: "cover" },
    { code: "SCH",  label: "Schedule I",           image: "assets/wall/w76.jpg", fit: "cover" },
    { code: "SOT",  label: "Sea of Thieves",       image: "assets/wall/w77.jpg", fit: "cover" },
    { code: "SQD",  label: "Squad",                image: "assets/wall/w78.jpg", fit: "cover" },
    { code: "WWM",  label: "Where Winds Meet",     image: "assets/wall/w79.jpg", fit: "cover" },
    { code: "MCB",  label: "Minecraft",            image: "assets/wall/w80.jpg", fit: "cover" },
    { code: "RDO",  label: "Red Dead Online",      image: "assets/wall/w81.jpg", fit: "cover" },
    { code: "GTA",  label: "GTA V",                image: "assets/wall/w82.jpg", fit: "cover" },
    { code: "CRD",  label: "Crimson Desert",       image: "assets/wall/w83.jpg", fit: "cover" },
    { code: "BMW",  label: "Black Myth: Wukong",   image: "assets/wall/w84.jpg", fit: "cover" },
    { code: "BAT",  label: "LEGO Batman",          image: "assets/wall/w85.jpg", fit: "cover" },
    { code: "PEK",  label: "PEAK",                 image: "assets/wall/w86.jpg", fit: "cover" },
    { code: "DST",  label: "Dustwell Co-op",       image: "assets/wall/w87.jpg", fit: "cover" },
    { code: "MCB",  label: "Minecraft",            image: "assets/wall/w88.jpg", fit: "cover" },
    { code: "RDO",  label: "Red Dead Online",      image: "assets/wall/w89.jpg", fit: "cover" },
    { code: "GTA",  label: "GTA V",                image: "assets/wall/w90.jpg", fit: "cover" },
    { code: "CRD",  label: "Crimson Desert",       image: "assets/wall/w91.jpg", fit: "cover" },
    { code: "MCB",  label: "Minecraft",            image: "assets/wall/w92.jpg", fit: "cover" },
    { code: "RDO",  label: "Red Dead Online",      image: "assets/wall/w93.jpg", fit: "cover" },
    { code: "GTA",  label: "GTA V",                image: "assets/wall/w94.jpg", fit: "cover" },
    { code: "MCB",  label: "Minecraft",            image: "assets/wall/w95.jpg", fit: "cover" },
    { code: "PRG",  label: "Pragmata · Proxima",   image: "assets/reel/reel-01-diana-proxima.jpg?v=2", fit: "cover" }
  ],

  /* Reel posters: 100% real HD Proxima Squad screenshots (Reel 01 docks directly into NODE 96 on the 3D wall) */
  reel: [
    { type: "heroPhoto", image: "assets/reel/reel-01-diana-proxima.jpg?v=2", kicker: "PRAGMATA · CODE NUMBER 01",    line: "Proxima Squad." },
    { type: "heroPhoto", image: "assets/brand/lead-proxima-squad.jpg",   kicker: "RED DEAD ONLINE · POSSE",      line: "Lead Proxima Squad." },
    { type: "heroPhoto", image: "assets/reel/reel-02-milkyway.jpg?v=2",  kicker: "RED DEAD 2 · LATE NIGHT",      line: "Under the frontier stars." },
    { type: "heroPhoto", image: "assets/reel/reel-03-tsushima.jpg",    kicker: "GHOST OF TSUSHIMA · CINEMA",   line: "Game. Chill. Vibe." },
    { type: "heroPhoto", image: "assets/reel/reel-04-bf6-squad.jpg",   kicker: "BATTLEFIELD 6 · 4-MAN DROP",   line: "Drop in with the squad." },
    { type: "heroPhoto", image: "assets/reel/reel-05-arthur-grave.jpg",    kicker: "PROX MORGAN · OUTLAW TRIBUTE",     line: "Always by the campfire." },
    { type: "heroPhoto", image: "assets/reel/reel-07-arthur-sunrise.jpg",  kicker: "RED DEAD 2 · GOLDEN DAWN",         line: "Peace by the water." }
  ],

  /* 3D helical spiral: 10 authentic Proxima Squad top games & custom bots (100% real imagery) */
  squads: {
    tag: "[ 03 · SQUADS ]",
    kicker: "Top Games & Bots",
    items: [
      { code: "VAL", game: "Valorant",               title: "#1 · Where it began", summary: "Our #1 most-played game (18 active squad players). Proxima Squad started in June 2022 when two friends ditched Telegram for better Valorant voice comms.", tags: ["#1 Popular", "18 Players", "5-Stack"], art: "target", logo: "assets/gallery/valorant-ace.jpg",      fit: "cover",   seed: 1 },
      { code: "RBR", game: "ROB RUN",                title: "#2 · Heist chaos",    summary: "Currently #2 in the server (7 active players), full of chaotic co-op heists, frantic getaway runs, and packed late-night voice rooms.", tags: ["#2 Popular", "7 Players", "Co-op"], art: "grid",   logo: "assets/gallery/rob-run.jpg",           fit: "cover",   seed: 2 },
      { code: "RBL", game: "ROBLOX",                 title: "#3 · Party nights",   summary: "Holding the #3 spot (5 active players) with unfiltered party chaos, obbies, horror modes, and chill multiplayer laughs with the crew.", tags: ["#3 Popular", "5 Players", "Party"], art: "dots",   logo: "assets/gallery/roblox.jpg",            fit: "contain", seed: 3 },
      { code: "CS2", game: "Counter-Strike 2",       title: "#4 · Five-stack",     summary: "Our #4 most-played game (4 active players) for crisp five-stack premier queues, clutch rounds, and high-stakes voice comms.", tags: ["#4 Popular", "4 Players", "5v5"], art: "stairs", logo: "assets/gallery/cs2-squad.jpg",         fit: "cover",   seed: 4 },
      { code: "PRX", game: "Prox Morgan",            title: "Campfire AI host",    summary: "Our custom 24/7 Arthur Morgan voice bot in Hangout, packing 795 RVC v2 AI clips, live voice reactions, a 12-quote soundboard, High Noon duels, WANTED posters & nightly Proxima Gazette.", tags: ["Prox App", "/prox", "795 Clips"], art: "mark",   logo: "assets/bots/prox-morgan.jpg",          fit: "contain", seed: 5 },
      { code: "FTR", game: "Frontier Radio",         title: "Wild West radio",     summary: "Our second custom Oracle-hosted bot streaming 49 curated Red Dead & Spaghetti Western tracks across Calm & Campfire, Saloon & Bar, Iconic Themes, and Wild West Classics.", tags: ["Prox App", "/play", "4 Stations"], art: "wave",   logo: "assets/bots/frontier-radio.jpg",       fit: "contain", seed: 6 },
      { code: "RDO", game: "Red Dead Online",        title: "Lead Proxima Squad",  summary: "Frontier posse rides through snowy Valentine, Tall Trees moonshine saloons, and nightly 8 PM-5 AM (Sri Lanka time) crackling campfire vibes in Hangout.", tags: ["Posse", "Hangout VC", "8PM-5AM SL"], art: "rings",  logo: "assets/gallery/rdo-saloon.jpg",        fit: "cover",   seed: 7 },
      { code: "MCB", game: "Minecraft",              title: "Proxima worlds",      summary: "Custom multiplayer survival worlds, late-night builds, and classic squad group shots in front of our glowing red PROXIMA sign.", tags: ["SMP", "Co-op", "Builds"], art: "bars",   logo: "assets/gallery/minecraft-proxima.jpg", fit: "cover",   seed: 8 },
      { code: "BF6", game: "Battlefield & Tactical", title: "All-out warfare",     summary: "Battlefield 6, Battlefield V, Arma Reforger, Squad, and PUBG for full-squad tactical convoys, night sieges, and coordinated firefights.", tags: ["BF6", "Arma", "PUBG"], art: "target", logo: "assets/gallery/battlefield-6.jpg",     fit: "cover",   seed: 9 },
      { code: "GTA", game: "GTA V & 51+ Games",      title: "51 games a week",     summary: "32 active members played 51 different games in the last 7 days, from GTA V tunnel runs and Sea of Thieves to Where Winds Meet and movie nights.", tags: ["51 Games/Wk", "32 Gamers", "Open VC"], art: "wave",   logo: "assets/gallery/gta-v.jpg",             fit: "cover",   seed: 10 }
    ]
  },

  about: {
    tag: "[ 02 · ABOUT ]",
    statement: "Proxima Squad started in June 2022 as a simple solution for two friends who just wanted to play Valorant together with better voice chat instead of Telegram. Today we're 200+ friendly gamers who play, chill, and hang out together, powered 24/7 by our own Prox Morgan and Frontier Radio bots.",
    primary: "Join Discord",
    secondary: "Explore ranks",
    secondaryHref: "#path",
    bots: [
      {
        id: "prox-morgan",
        name: "Prox Morgan",
        command: "/prox",
        tag: "VOICE & CAMPFIRE AI",
        logo: "assets/bots/prox-morgan.jpg",
        summary: "24/7 Arthur Morgan (RVC v2, 795 clips) campfire companion in Hangout with live voice reactions, 12-clip soundboard, High Noon quick-draw duels, Old West WANTED posters, Outlaw ranks, 8 PM-5 AM (Sri Lanka time) campfire ambience & 11:59 PM Proxima Gazette.",
        badges: ["795 AI Voice Clips", "High Noon Duels", "Proxima Gazette", "Live Telemetry"],
        audioPreview: {
          deckLabel: "HEAR PROX MORGAN · RVC V2 VOICE",
          idleText: "Tap any button to hear Arthur Morgan's live AI voice from Hangout.",
          tracks: [
            { label: "Hey Mister!",    file: "assets/audio/prox-hey-mister.mp3",    caption: "\"Hey there, mister! Fine day we're havin', ain't it?\"" },
            { label: "LENNY!",         file: "assets/audio/prox-lenny.mp3",         caption: "\"Lenny! Where are ya, Lenny? Oh, not again!\"" },
            { label: "Off to Tahiti",  file: "assets/audio/prox-tahiti.mp3",        caption: "\"Just one more big score, and we're off to Tahiti, partners!\"" },
            { label: "That's My Boah", file: "assets/audio/prox-thats-my-boah.mp3", caption: "\"Hah! That's my boah right there!\"" }
          ]
        }
      },
      {
        id: "frontier-radio",
        name: "Frontier Radio",
        command: "/play",
        tag: "WILD WEST RADIO",
        logo: "assets/bots/frontier-radio.jpg",
        summary: "24/7 local-audio Red Dead & Wild West music bot co-hosted on Oracle Cloud, streaming 49 curated tracks across Calm & Campfire, Saloon & Bar, Iconic Themes, and Wild West Classics with interactive playback controls and Prox-Bot-aware auto-leave.",
        badges: ["49 Curated Tracks", "4 Frontier Stations", "Interactive Player", "Zero Lag Audio"],
        audioPreview: {
          deckLabel: "TUNE FRONTIER RADIO · 4 STATIONS",
          idleText: "Tap any station for a 14-second stereo preview from our 49-track library.",
          tracks: [
            { label: "Calm & Campfire", file: "assets/audio/radio-calm.mp3",     caption: "STATION 01 · Lonely Cowboy Under 1899 Desert Stars" },
            { label: "Saloon & Bar",    file: "assets/audio/radio-saloon.mp3",   caption: "STATION 02 · RDR2 Piano: A Quiet Time" },
            { label: "Iconic Themes",   file: "assets/audio/radio-themes.mp3?v=2", caption: "STATION 03 · American Venom (Red Dead OST)" },
            { label: "Wild West",       file: "assets/audio/radio-wildwest.mp3", caption: "STATION 04 · For a Few Dollars More (Ennio Morricone)" }
          ]
        }
      }
    ],
    stats: [
      { value: "206",  label: "Community members · Est. Jun 2022" },
      { value: "02",   label: "Custom Prox Apps · Prox Morgan & Frontier Radio" },
      { value: "795+", label: "Arthur Morgan AI voice clips & 49 radio tracks" },
      { value: "51+",  label: "Different games played weekly across the squad" }
    ]
  },

  archive: {
    tag: "[ 04 · ARCHIVE ]",
    title: "The archive",
    intro: "From two friends leaving Telegram for Valorant comms to a 200+ member hangout with two custom bots.",
    items: [
      { id: "A-01", year: "2022",     cat: "Origin",     title: "Ditching Telegram",     desc: "June 2022: two friends, Dyson and Vix, spin up a private Discord server just to play Valorant together with better voice chat than Telegram.", stat: "2 friends · Est. Jun 2022", art: "mark",   logo: "assets/gallery/archive-origin.jpg?v=2",   fit: "contain", seed: 21 },
      { id: "A-02", year: "2023",     cat: "Community",  title: "Beyond one game",       desc: "What began as a Valorant duo lobby expanded into multi-game squad nights. Today 32 active members play 51+ different games in a single week.", stat: "51+ games weekly", art: "target", logo: "assets/gallery/archive-games-stats.jpg",  fit: "contain", seed: 22 },
      { id: "A-03", year: "2024",     cat: "Growth",     title: "200+ members strong",   desc: "Friendly zero-drama vibes, active voice channels, and late-night hangouts turned a private voice room into a 206-member Discord community.", stat: "150+ → 206 members", art: "dots",   logo: "assets/gallery/archive-server-card.jpg",  fit: "contain", seed: 23 },
      { id: "A-04", year: "JAN 2025", cat: "Legend",     title: "Proxima in ink",        desc: "January 2025: Moderator Batta became the first member in Proxima Squad history to permanently ink 'Proxima' on his arm, turning a late-night gaming hangout into lifelong loyalty.", stat: "1st Squad Tattoo · Batta (Mod)", art: "mark",   logo: "assets/gallery/batta-proxima-tattoo.jpg", fit: "contain", seed: 29 },
      { id: "A-05", year: "2025",     cat: "Identity",   title: "The PROX mark",         desc: "Proxima Squad locks in its signature interlocking red emblem, official PROX guild tag, and Sri Lanka late-lobby identity.", stat: "Tag: [ PROX ]", art: "stairs", logo: "assets/brand/prox-banner.png",            fit: "contain", seed: 24 },
      { id: "A-06", year: "2026",     cat: "Prox App 1", title: "Prox Morgan awakens",   desc: "Launched our custom 24/7 Arthur Morgan voice bot in Hangout, upgraded to RVC v2 across 795 clips with soundboard, duels, and WANTED posters.", stat: "795 RVC v2 clips", art: "bars",   logo: "assets/bots/prox-morgan.jpg",             fit: "contain", seed: 25 },
      { id: "A-07", year: "2026",     cat: "System",     title: "The Proxima Gazette",   desc: "Automated nightly 11:59 PM (Sri Lanka time) recaps in #general, separate Hangout & Gaming VC tracking, Outlaw ranks, and 8 PM-5 AM crackling campfire audio.", stat: "Daily 11:59 PM SL", art: "grid",   logo: "assets/gallery/proxima-gazette.jpg",      fit: "contain", seed: 26 },
      { id: "A-08", year: "2026",     cat: "Prox App 2", title: "Frontier Radio live",   desc: "Co-hosted our second custom bot on Oracle Cloud with 49 Red Dead & Western tracks streaming across 4 Frontier stations via /play.", stat: "49 tracks · 4 stations", art: "wave",   logo: "assets/bots/frontier-radio.jpg",          fit: "contain", seed: 27 },
      { id: "A-09", year: "2026",     cat: "Outlaw Lore", title: "Wanted & live signal", desc: "Old West WANTED posters (/prox wanted) and real-time Discord voice, game, and bot status wired live to proximasquad.vercel.app.", stat: "Live 24/7 uplink", art: "rings",  logo: "assets/gallery/wanted-pack-rat.jpg",      fit: "contain", seed: 28 }
    ]
  },

  path: {
    tag: "[ 05 · SQUAD CONSTELLATION ]",
    constellationEndpoint: "/api/constellation",
    headlineA: "Every star is a",
    glowWord: "Squadmate",
    headlineB: "ranked live around the fire.",
    subtitle: "Live 3D constellation of real Proxima Squad members tracked 24/7 by Prox Morgan. Scroll to fly from Camp Drifter (0h+) to Campfire Legend (200h+), click any star to inspect their live stats, or search your own Discord name.",
    tiers: [
      { code: "R-01", hours: "0H+",   req: "0H+ VOICE · CAMP DRIFTER & RANCH HAND", name: "Camp Drifter",    ra: "00H+ VOICE",  dec: "$100 BASE BOUNTY",   deliverable: "Join Hangout or any Gaming voice channel in Discord. Prox Morgan greets you in Arthur Morgan's voice, opens your $100 starting bounty, and places your star at the outer rim of the constellation.", perks: ["Voice greeting", "$100 base bounty", "/prox stats"] },
      { code: "R-02", hours: "10H+",  req: "10H+ VOICE · TRAIL RIDER & GUNSLINGER", name: "Trail Rider",     ra: "10H+ VOICE",  dec: "+$75 DUEL / +$25 STREAK", deliverable: "Unlock the 12-clip Arthur Morgan soundboard (/prox board), challenge squadmates to High Noon Quick-Draw Duels (+$75 bounty), and stack daily campfire streaks (+$25/day) as your star moves inward.", perks: ["/prox board", "High Noon duels", "Daily streaks"] },
      { code: "R-03", hours: "50H+",  req: "50H+ VOICE · CAMP OUTLAW & DEPUTY",     name: "Camp Outlaw",     ra: "50H+ VOICE",  dec: "GAZETTE 11:59 PM SL", deliverable: "Climb the Live Campfire Board across Hangout and Gaming VCs, earn nightly highlights in The Proxima Gazette (#general at 11:59 PM Sri Lanka time), and generate custom Old West WANTED posters (/prox wanted).", perks: ["Proxima Gazette", "/prox wanted", "Live Camp Board"] },
      { code: "R-04", hours: "200H+", req: "200H+ VOICE · TOP SERVER LEADERBOARD",  name: "Campfire Legend", ra: "200H+ VOICE", dec: "TOP OUTLAW CROWN",   deliverable: "The highest Proxima Squad Outlaw rank, forged across 200+ hours of Hangout campfires and gaming sessions, blazing permanently at the heart of the 3D constellation.", perks: ["200h+ Legend", "/prox leaderboard", "PROX guild tag"] }
    ]
  },

  network: {
    tag: "[ 06 · NETWORK ]",
    title: "How our squad connects.",
    intro: "Born in Mawanella, Sri Lanka. Click any pin below or drag the globe to see where our community, 24/7 Discord bots, voice channels, and game servers actually run.",
    hubs: [
      {
        id: "HOME",
        name: "Home Base",
        city: "Mawanella, LK",
        shortLabel: "MAWANELLA",
        role: "Squad Home Base",
        lat: 7.2528,
        lon: 80.4454,
        labelOffset: [10, 8],
        statusLine: "HOME BASE · MAWANELLA, SRI LANKA (GMT+5:30)",
        desc: "Where Founder Dyson started Proxima Squad in June 2022. Our hometown roots and the main Sri Lanka community behind our late-night lobbies."
      },
      {
        id: "BOTS",
        name: "24/7 Bot Server",
        city: "Hyderabad, IN",
        shortLabel: "HYDERABAD",
        role: "Oracle Cloud Host",
        lat: 17.3850,
        lon: 78.4867,
        labelOffset: [10, -8],
        statusLine: "ORACLE CLOUD SERVER · HYDERABAD, INDIA · ONLINE 24/7",
        desc: "Our always-on cloud server running both custom bots (Prox Morgan & Frontier Radio) 24/7 and streaming real-time member and game status to this website."
      },
      {
        id: "VOICE",
        name: "Discord Voice",
        city: "Mumbai, IN",
        shortLabel: "MUMBAI",
        role: "Voice Channels",
        lat: 19.0760,
        lon: 72.8777,
        labelOffset: [-10, -4],
        alignRight: true,
        statusLine: "DISCORD VOICE SERVER · MUMBAI, INDIA · LOW PING",
        desc: "Discord's nearest South Asia voice server, handling our Hangout campfire channel, Frontier Radio audio, and squad comms with low ping from Sri Lanka."
      },
      {
        id: "GAMES",
        name: "Game Servers",
        city: "Singapore",
        shortLabel: "SINGAPORE",
        role: "SEA Game Lobbies",
        lat: 1.3521,
        lon: 103.8198,
        labelOffset: [10, 0],
        statusLine: "GAME SERVERS · SINGAPORE (SOUTHEAST ASIA)",
        desc: "The regional Southeast Asia game servers where Proxima Squad queues together for Valorant, CS2, ROB RUN, ROBLOX, Battlefield, and PUBG."
      }
    ]
  },

  logs: {
    tag: "[ 07 · LOGS ]",
    title: "Server dispatch",
    quotes: [
      {
        text: "Started in June 2022 as two friends ditching Telegram for better Valorant voice chat. Now a friendly 200+ member home to game, chill, and vibe together.",
        who: "PROXIMA SQUAD",
        role: "EST. JUN 2022 · BUILT BY DYSON",
        secretTag: "CAMP WHISPER",
        secret: "Dyson and Vix swore it was just for one Valorant stack. Four years later, 200+ outlaws never left."
      },
      {
        text: "Prox Morgan holds down Hangout 24/7 in Arthur Morgan's voice with 795 RVC v2 voice clips, live reactions, High Noon duels, WANTED posters, and nightly campfire ambience.",
        who: "PROX MORGAN",
        role: "PROX APP #1 · /PROX · VOICE AI",
        secretTag: "ARTHUR NOTE",
        secret: "795 voice clips and counting. Do not ask Dyson how many 2 AM cups of tea that took, partner."
      },
      {
        text: "Need atmosphere while hanging out or riding across the frontier? Type /play to spin up 49 curated Red Dead and Wild West tracks across four custom stations.",
        who: "FRONTIER RADIO",
        role: "PROX APP #2 · /PLAY · WILD WEST RADIO",
        secretTag: "SALOON SECRET",
        secret: "Type /play at midnight and American Venom turns every chill lobby into an instant showdown."
      },
      {
        text: "Every night at 11:59 PM Sri Lanka Time, The Proxima Gazette hits #general with the day's top voices across both Hangout and Gaming channels.",
        who: "THE PROXIMA GAZETTE",
        role: "DAILY RECAP · 11:59 PM SRI LANKA TIME",
        secretTag: "LEDGER WHISPER",
        secret: "11:59 PM sharp. Nobody escapes the nightly Gazette callout after camping Hangout for six hours."
      },
      {
        text: "From Valorant, THE FINALS, and League of Legends to Assetto Corsa, Fall Guys, and Rob Run, hop into any open voice room and squad up.",
        who: "GAMING LOBBIES",
        role: "19+ GAMES · LIVE VOICE TRACKING",
        secretTag: "SQUAD CODE",
        secret: "Lose three ranked games in a row? Switch to ROB RUN or a late-night watch party. Never end on a tilt."
      },
      {
        text: "In January 2025, Moderator Batta became the first member of Proxima Squad to permanently ink 'Proxima' on his arm, proof that this crew is way more than just a voice lobby.",
        who: "BATTA · PROXIMA IN INK",
        role: "MODERATOR · 1ST SQUAD TATTOO · JAN 2025",
        secretTag: "ARTHUR NOTE",
        secret: "Now that is true gang loyalty, partner. First outlaw in camp history to wear Proxima in real ink."
      }
    ]
  },

  founders: {
    tag: "[ ORIGIN · JUN 2022 ]",
    title: "The two friends who started it all.",
    intro: "Back in June 2022, two friends got tired of Telegram voice calls while playing Valorant and created a small Discord server. That simple late-night lobby grew into the 200+ member Proxima Squad community we call home today.",
    items: [
      {
        code: "ORIGIN // 01",
        role: "FOUNDER",
        callsign: "Dyson",
        name: "Dilshan Udara",
        photo: "assets/founders/dyson.png",
        bio: "Founder of Proxima Squad. Created the server in June 2022 so the squad could play Valorant with proper comms, and built the community, Prox Morgan, Frontier Radio, and this live website."
      },
      {
        code: "ORIGIN // 02",
        role: "CO-FOUNDER",
        callsign: "Vix",
        name: "Sahan Vishwajith",
        photo: "assets/founders/vix.png",
        bio: "Co-founder and the other half of Lobby Zero. Teamed up with Dyson on day one to leave Telegram behind for Valorant, helping spark the friendly, zero-drama hangout that grew into 200+ members."
      }
    ],
    crewLabel: "[ INNER CIRCLE · CORE PILLARS ]",
    crew: [
      {
        code: "CORE // 03",
        role: "ADMIN · GAME DEV",
        badge: "AKA // Zabo",
        name: "Binupa Weerakoon",
        photo: "assets/founders/zabo.png",
        bio: "Server Admin, one of Dyson's closest friends right alongside Vix, and a real indie game developer at Sabotage Games. Built and launched his full PC game Wanderer Wheels on Steam in December 2026.",
        action: { type: "scroll", target: "squadDev", label: "Wanderer Wheels ↓" }
      },
      {
        code: "CORE // 04",
        role: "MODERATOR · LEGEND",
        badge: "AKA // Batta",
        name: "Vihanga Sathsara",
        photo: "assets/founders/batta.png",
        bio: "Server Moderator and camp legend who became the very first Proxima Squad member to permanently ink 'Proxima' in real life back in January 2025, turning a late-night hangout into lifelong loyalty.",
        action: { type: "archive", archiveId: "A-04", label: "View Tattoo Proof →" }
      },
      {
        code: "CORE // 05",
        role: "3D ARTIST · DESIGNER",
        badge: "BRAND ARCHITECT",
        name: "Kasun Navodya",
        photo: "assets/founders/kasun.png",
        bio: "3D Artist and Graphic Designer who crafted every single official PROX logo and emblem entirely by himself. The exact interlocking crimson geometry extruded in 3D across this entire website is Kasun's original work.",
        markStamp: "ALL PROX LOGOS BY KASUN"
      }
    ]
  },

  devSpotlight: {
    tag: "[ BUILT BY THE SQUAD · STEAM RELEASE ]",
    badge: "OUT NOW ON STEAM · DEC 2026",
    devName: "Binupa Weerakoon",
    devCallsign: "Zabo",
    devPhoto: "assets/founders/zabo.png",
    devRole: "AKA // ZABO · ADMIN & INDIE GAME DEV",
    studio: "Sabotage Games",
    devBio: "Server Admin, one of Dyson's closest friends right alongside Vix, and a real indie game developer. Under Sabotage Games, Binupa (Zabo) built and shipped his own full PC game on Steam in December 2026.",
    appId: "4279900",
    steamUrl: "https://store.steampowered.com/app/4279900/Wanderer_Wheels_A_Road_Trip_Trading_Game/",
    gameTitle: "Wanderer Wheels",
    gameSubtitle: "A Road Trip Trading Game",
    gameDesc: "Turn an old cargo van into a mobile shop, drive scenic countryside roads, repair worn goods to raise their value, help eccentric locals for Karma, and earn enough to bring your wife home.",
    cover: "assets/dev/ww-cover.jpg",
    specs: [
      { k: "STUDIO", v: "SABOTAGE GAMES" },
      { k: "RELEASED", v: "DEC 3, 2026" },
      { k: "GENRE", v: "COZY ROAD-TRIP SIM" },
      { k: "SUPPORT", v: "FULL CONTROLLER / PC" }
    ],
    tags: ["Mobile Van Shop", "Item Restoration", "Karma & Side Quests", "Camping & Fuel"],
    shots: [
      { img: "assets/dev/ww-highway.jpg", label: "HIGHWAY",       stop: "OPEN HIGHWAY",      caption: "Cruise sunlit mountain roads in your loaded cargo van." },
      { img: "assets/dev/ww-stall.jpg",   label: "TRADING STALL", stop: "ROADSIDE MARKET",   caption: "Set up your pop-up shop and bargain with passing locals." },
      { img: "assets/dev/ww-station.jpg", label: "GAS STOP",      stop: "PINERIDGE HOLLOW",  caption: "Refuel at dusk, grab supplies, and take on town odd jobs." },
      { img: "assets/dev/ww-store.jpg",   label: "LOCAL SHOP",    stop: "TOWN SUPPLY",       caption: "Buy low, meet memorable characters, and follow Jack's story." },
      { img: "assets/dev/ww-sunset.jpg",  label: "SUNSET CAMP",   stop: "ROAD HOME",         caption: "Pull over at golden hour, camp out, and plan the next mile." }
    ]
  },

  merch: {
    tag: "[ MERCH · CONCEPT 01 ]",
    status: "CONCEPT · IN DEVELOPMENT",
    title: "Proxima Tee 01",
    desc: "Our first official squad T-shirt concept: regular-fit heavyweight matte #1A1A1A charcoal cotton matching the exact background of our emblem, featuring the official #FD4449 interlocking PROX mark on the chest and stacked Proxima Squad typography across the back.",
    frontImage: "assets/merch/tshirt-front.jpg?v=4",
    backImage: "assets/merch/tshirt-back.jpg?v=6",
    defaultSize: "M",
    tags: ["Sri Lanka Regular Unisex", "Exact #1A1A1A Charcoal", "Front: #FD4449 Mark", "Back: Proxima Squad"],
    hint: "Switch between Front & Back studio views · Click the Loupe (⊕) to inspect the cotton weave & print up close.",
    sizes: [
      { id: "XS",  chest: "36\" (91 CM)",  length: "25.5\" (65 CM)", shoulder: "16.5\" (42 CM)", fit: "SL UNISEX · 5'0\"-5'4\"", scale: 0.94 },
      { id: "S",   chest: "38\" (97 CM)",  length: "26.5\" (67 CM)", shoulder: "17.5\" (44 CM)", fit: "SL UNISEX · 5'3\"-5'6\"", scale: 0.97 },
      { id: "M",   chest: "40\" (102 CM)", length: "27.5\" (70 CM)", shoulder: "18.5\" (47 CM)", fit: "SL UNISEX · 5'5\"-5'8\"", scale: 1.00 },
      { id: "L",   chest: "42\" (107 CM)", length: "28.5\" (72 CM)", shoulder: "19.5\" (50 CM)", fit: "SL UNISEX · 5'7\"-5'10\"", scale: 1.03 },
      { id: "XL",  chest: "44\" (112 CM)", length: "29.5\" (75 CM)", shoulder: "20.5\" (52 CM)", fit: "SL UNISEX · 5'9\"-6'0\"", scale: 1.06 },
      { id: "XXL", chest: "46\" (117 CM)", length: "30.5\" (77 CM)", shoulder: "21.5\" (55 CM)", fit: "SL UNISEX · 5'11\"+",     scale: 1.09 }
    ]
  },

  cta: {
    tag: "[ 08 · JOIN ]",
    title: "Pull up a seat by the fire.",
    body: "Free to join. Hop into Hangout to meet Prox Morgan, spin up Frontier Radio, squad up across 51+ games, or chill for a late-night watch party.",
    buttons: [
      { label: "Join Discord", href: "https://discord.gg/kb7uDbZepf", primary: true },
      { label: "High Noon Duel", action: "duel" },
      { label: "Generate pass", action: "pass" },
      { label: "Back to top", href: "#intro" }
    ]
  },

  footer: {
    columns: [
      { title: "Explore", links: [ { label: "Squads & Bots", href: "#squads" }, { label: "Proxima Centauri", href: "#proxima" }, { label: "Zabo's Steam Game", href: "#squadDev" }, { label: "Archive", href: "#archive" }, { label: "Merch Concept", href: "#merch" } ] },
      { title: "Community", links: [ { label: "Join Discord", href: "https://discord.gg/kb7uDbZepf" }, { label: "Live Network", href: "#network" }, { label: "Server Dispatch", href: "#logs" }, { label: "Founders", href: "#founders" } ] },
      { title: "Prox Apps", links: [ { label: "Ask Prox Morgan", href: "#ask" }, { label: "High Noon Duel", href: "#duel" }, { label: "Frontier Radio (/play)", href: "#proxApps" }, { label: "Campfire Ranks", href: "#path" } ] }
    ],
    legal: "© 2026 Proxima Squad · Est. Jun 2022 · Built by Dyson. Community project, not affiliated with any game publisher.",
    passCard: { kicker: "[ PASS · GENERATOR ]", title: "Mint your PROX pass", cta: "Open generator" }
  },

  duel: {
    endpoint: "/api/duels"
  },

  pass: {
    memberEndpoint: "/api/member",
    roles: ["Camp Drifter", "Ranch Hand", "Trail Rider", "Gunslinger", "Camp Outlaw", "Squad Deputy", "Campfire Legend"],
    nonGames: [
      "Hangout & Chill",
      "Watch Parties & Movies",
      "Music & Frontier Radio",
      "Late-Night Chats",
      "Dev & Creative",
      "Just Vibing (Non-Gamer)"
    ],
    games: [
      "Valorant",
      "Red Dead Online",
      "Red Dead Redemption 2",
      "Counter-Strike 2",
      "ROBLOX",
      "ROB RUN",
      "Minecraft",
      "Battlefield 6",
      "GTA V / GTA Online",
      "Sea of Thieves",
      "PUBG: Battlegrounds",
      "Call of Duty: Warzone",
      "Apex Legends",
      "Fortnite",
      "League of Legends",
      "Dota 2",
      "Overwatch 2",
      "Rainbow Six Siege",
      "Rocket League",
      "Marvel Rivals",
      "Delta Force",
      "The Finals",
      "Helldivers 2",
      "EA FC / FIFA",
      "Ghost of Tsushima",
      "Elden Ring",
      "Cyberpunk 2077",
      "R.E.P.O.",
      "Lethal Company",
      "Phasmophobia",
      "Among Us",
      "Dead by Daylight",
      "Schedule I",
      "Rust",
      "DayZ",
      "Palworld",
      "Genshin Impact",
      "Wuthering Waves",
      "Forza Horizon 5",
      "Assetto Corsa",
      "Euro Truck Simulator 2",
      "It Takes Two",
      "Split Fiction",
      "Mobile Legends",
      "Clash Royale",
      "Variety Gamer"
    ],
    regions: ["Sri Lanka", "South Asia", "SEA / Singapore", "Middle East", "Europe", "Global"]
  }
};
