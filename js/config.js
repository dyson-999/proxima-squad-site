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
    est: "2021",
    coords: "06.9271° N · 79.8612° E"
  },

  links: {
    discord: "https://discord.gg/your-invite-code",   // ← replace with your server invite
    primaryCtaLabel: "Join Discord",
    secondaryCtaLabel: "View archive",
    socials: [
      { label: "Discord",  href: "https://discord.gg/your-invite-code" },
      { label: "YouTube",  href: "#" },
      { label: "Twitch",   href: "#" },
      { label: "X / Twitter", href: "#" },
      { label: "TikTok",   href: "#" }
    ]
  },

  /* Live Discord server updates (proxied via Vercel /api/live -> Oracle Cloud bot) */
  live: {
    apiUrl: "/",
    useStream: false,    // uses edge-cached Vercel serverless proxy (/api/live)
    pollMs: 12000,       // live refresh every 12s
    guildId: "",         // optional fallback: Discord Server ID (if Server Widget is enabled)
    inviteCode: ""       // optional fallback: permanent Discord invite code (e.g. "proximasquad")
  },

  nav: [
    { id: "intro",   label: "Intro" },
    { id: "squads",  label: "Squads" },
    { id: "about",   label: "About" },
    { id: "archive", label: "Archive" },
    { id: "path",    label: "Path" },
    { id: "network", label: "Network" },
    { id: "logs",    label: "Logs" },
    { id: "join",    label: "Join" }
  ],

  preloader: { lines: ["Mounting lobby", "Compiling shaders", "Extruding emblem", "Syncing comms", "Ready"] },

  hero: {
    tag: "[ 01 — INTRO ]",
    headlineBefore: "",                                  // text before inline wordmark
    headlineAfter: "is a Discord squad built for the late lobby.",
    statement: "Est. 2021 — Scrims, cups, clips and comms. One signal, every timezone.",
    scrollCue: "Scroll to enter",
    stage2Tag: "[ EMBLEM — 3D ]",
    stage2Caption: "Sculpted from the official mark. Every chamfer follows the original 4 × 5 unit grid.",
    events: [
      { title: "Friday scrims — 5v5 open lobby", meta: "VALORANT · 21:00 UTC · VOICE: WAR ROOM", art: "target", seed: 3 },
      { title: "Proxima Cup S4 — qualifiers",   meta: "CS2 · SAT 18:00 UTC · 32 TEAMS",       art: "bars",   seed: 7 },
      { title: "Movie night & clip review",     meta: "STAGE · SUN 20:00 UTC · ALL ROLES",    art: "wave",   seed: 11 },
      { title: "Ranked grind — duo queue",       meta: "APEX · DAILY 19:00 UTC · LFG",         art: "stairs", seed: 5 }
    ]
  },

  /* Reel posters (procedurally rendered — no image files needed) */
  reel: [
    { type: "monument", kicker: "VOL. 04 — SEASON ARCHIVE", line: "Built for the late lobby." },
    { type: "emblem",   kicker: "MARK 01 — OFFICIAL",       line: "Squad up." },
    { type: "bento",    kicker: "TELEMETRY — LIVE",         line: "12,400 members strong." },
    { type: "field",    kicker: "PROXIMA CUP — S4",         line: "Every bracket, archived." },
    { type: "radar",    kicker: "SIGNAL — 24/7",            line: "Always one ping away." }
  ],

  /* 3D helical spiral — 10 cards */
  squads: {
    tag: "[ 02 — SQUADS ]",
    kicker: "Divisions",
    items: [
      { code: "VAL", game: "Valorant",          title: "Tactical precision", summary: "Five-stack scrims every Friday, VOD reviews on Mondays and a coaching bench for climbers.", tags: ["5v5", "Scrims", "Coaching"], art: "target", seed: 1 },
      { code: "APX", game: "Apex Legends",      title: "Third-party proof",  summary: "Trios rotations, ranked grind nights and a drop-spot atlas maintained by the squad.", tags: ["Trios", "Ranked", "LFG"], art: "stairs", seed: 2 },
      { code: "CS2", game: "Counter-Strike 2",  title: "Utility first",      summary: "Nade lineup library, retake drills and our long-running Proxima Cup bracket.", tags: ["5v5", "Cups", "Drills"], art: "grid", seed: 3 },
      { code: "LOL", game: "League of Legends", title: "Macro over mechanics", summary: "Clash rosters, draft labs and a patient environment for new summoners.", tags: ["Clash", "Draft", "Flex"], art: "rings", seed: 4 },
      { code: "FNB", game: "Fortnite",          title: "Build. Edit. Archive.", summary: "Creative map jams, box-fight ladders and weekly zone-wars playlists.", tags: ["Creative", "Ladders"], art: "bars", seed: 5 },
      { code: "RKL", game: "Rocket League",     title: "Aerial division",    summary: "2s and 3s ladders, rotation clinics and freestyle showcases.", tags: ["2v2", "3v3", "Clinics"], art: "wave", seed: 6 },
      { code: "MCB", game: "Minecraft",         title: "The build guild",    summary: "A persistent survival world, redstone labs and seasonal mega-builds.", tags: ["SMP", "Builds", "Redstone"], art: "dots", seed: 7 },
      { code: "OW2", game: "Overwatch 2",       title: "Composition theory", summary: "Role-locked scrims, hero pools and team-comp whiteboard sessions.", tags: ["Role queue", "Scrims"], art: "mark", seed: 8 },
      { code: "WZN", game: "Warzone",           title: "Squad wipe protocol", summary: "Quads nights, loadout boards and resurgence tournaments.", tags: ["Quads", "Tourneys"], art: "grid", seed: 9 },
      { code: "LAB", game: "Broadcast lab",     title: "Clips into canon",   summary: "Editors, streamers and designers turning squad moments into the archive.", tags: ["Clips", "Design", "Streams"], art: "rings", seed: 10 }
    ]
  },

  about: {
    tag: "[ 03 — ABOUT ]",
    statement: "Proxima Squad is a home base for players who take the game seriously and each other lightly. We run scrims, cups and late-night lobbies, archive every highlight, and keep the comms open across every timezone.",
    primary: "Join Discord",
    secondary: "Read the rules",
    secondaryHref: "#path",
    stats: [
      { value: "12,400+", label: "Members across 6 regions" },
      { value: "340",     label: "Events hosted since 2021" },
      { value: "1.2M",    label: "Hours logged in voice" },
      { value: "48",      label: "Active squads & rosters" }
    ]
  },

  archive: {
    tag: "[ 04 — ARCHIVE ]",
    title: "The archive",
    intro: "Seasons, cups and community moments — each entry resolves as it enters the frame.",
    items: [
      { id: "A-01", year: "2021", cat: "Founding",   title: "Lobby zero",            desc: "Seven friends, one voice channel and a bracket on a napkin. The server goes public.", stat: "7 → 400 members", art: "mark",   seed: 21 },
      { id: "A-02", year: "2022", cat: "Tournament", title: "Proxima Cup S1",        desc: "Our first 5v5 Valorant cup: 32 teams, 3 days, one infamous 1v4 clutch.", stat: "32 teams", art: "target", seed: 22 },
      { id: "A-03", year: "2022", cat: "Build",      title: "Proxima City",          desc: "A six-month Minecraft mega-build with a working rail network and a 1:1 server HQ.", stat: "410 builders", art: "dots", seed: 23 },
      { id: "A-04", year: "2023", cat: "Charity",    title: "24h signal",            desc: "A 24-hour relay stream raising funds for local gaming access programmes.", stat: "24 hours live", art: "wave", seed: 24 },
      { id: "A-05", year: "2023", cat: "League",     title: "Apex scrim league",     desc: "An eight-week trios league with weekly power rankings and a live finals night.", stat: "20 trios", art: "stairs", seed: 25 },
      { id: "A-06", year: "2024", cat: "Media",      title: "Clutch reel vol. 3",    desc: "The broadcast lab’s best-of: 41 clips, one edit, way too many replays.", stat: "41 clips", art: "bars", seed: 26 },
      { id: "A-07", year: "2025", cat: "System",     title: "Server rework v4",      desc: "Roles, channels and bots rebuilt from scratch around squads, not games.", stat: "120 channels → 46", art: "grid", seed: 27 },
      { id: "A-08", year: "2026", cat: "Season",     title: "Proxima Cup S4",        desc: "Cross-game qualifiers across CS2, Valorant and Rocket League. Archive in progress.", stat: "64 teams", art: "rings", seed: 28 }
    ]
  },

  path: {
    tag: "[ 05 — PATH ]",
    headlineA: "From first ping to",
    glowWord: "legend",
    headlineB: "— mapped in four jumps.",
    tiers: [
      { code: "T-01", name: "Recruit",       ra: "05h 34m 31.9s", dec: "+22° 00′ 52″", deliverable: "Verified role, squad finder access, newcomer lobbies and a buddy from the welcome crew.", perks: ["Welcome lobby", "Squad finder", "Buddy system"] },
      { code: "T-02", name: "Operator",      ra: "09h 27m 35.2s", dec: "−08° 39′ 31″", deliverable: "Scrim eligibility, VOD review queue and access to division-specific voice rooms.", perks: ["Scrims", "VOD queue", "Division rooms"] },
      { code: "T-03", name: "Vanguard",      ra: "14h 15m 39.7s", dec: "+19° 10′ 57″", deliverable: "Cup rosters, event-host tools and a seat on the squad council for season planning.", perks: ["Cup rosters", "Host tools", "Council seat"] },
      { code: "T-04", name: "Proxima Elite", ra: "18h 36m 56.3s", dec: "+38° 47′ 01″", deliverable: "Featured in the archive, custom role colour, early access drops and a permanent pass.", perks: ["Archive feature", "Custom role", "Elite pass"] }
    ]
  },

  network: {
    tag: "[ 06 — NETWORK ]",
    title: "One squad, every timezone.",
    intro: "Drag the globe or pick a hub. Each node is a regional lobby with its own voice rooms and event calendar.",
    hubs: [
      { id: "SAS", name: "Asia South",    city: "Colombo",    lat: 6.93,   lon: 79.86,   ping: 18, members: "3.1K" },
      { id: "EUC", name: "Europe",        city: "Frankfurt",  lat: 50.11,  lon: 8.68,    ping: 24, members: "3.4K" },
      { id: "NAE", name: "N. America",    city: "Ashburn",    lat: 39.04,  lon: -77.49,  ping: 31, members: "2.6K" },
      { id: "APS", name: "Asia Pacific",  city: "Singapore",  lat: 1.35,   lon: 103.82,  ping: 12, members: "1.8K" },
      { id: "SAM", name: "S. America",    city: "São Paulo",  lat: -23.55, lon: -46.63,  ping: 44, members: "0.9K" },
      { id: "OCE", name: "Oceania",       city: "Sydney",     lat: -33.87, lon: 151.21,  ping: 38, members: "0.6K" }
    ]
  },

  logs: {
    tag: "[ 07 — LOGS ]",
    title: "Comms log",
    quotes: [
      { text: "I joined for scrims and stayed for the 3am clip reviews. Best-run server I’ve been in, full stop.", who: "VEX", role: "VALORANT · OPERATOR · EU" },
      { text: "The cup brackets are cleaner than some paid leagues. Check-ins, seeding, VODs — everything just works.", who: "KAIRO", role: "CS2 · VANGUARD · SAS" },
      { text: "Came in hard-stuck, left with a duo partner, a coach and a squad that actually rotates.", who: "MOTH", role: "APEX · OPERATOR · NA" },
      { text: "Proxima City took six months and 400 builders. The rail network still runs. Legendary.", who: "BRICKWORK", role: "MINECRAFT · ELITE · APAC" },
      { text: "Moderation that feels human. Rules are clear, drama is short, and the welcome crew is unreal.", who: "SOLACE", role: "COMMUNITY · RECRUIT · OCE" },
      { text: "Our broadcast lab turned a messy 1v4 into a reel with 200K views. That’s the archive doing its job.", who: "NOVA", role: "BROADCAST LAB · ELITE · EU" }
    ]
  },

  cta: {
    tag: "[ 08 — JOIN ]",
    title: "Your seat in the lobby is open.",
    body: "Free to join. Bring a mic, a main and a sense of humour — we’ll handle the bracket.",
    buttons: [
      { label: "Join Discord", href: "https://discord.gg/your-invite-code", primary: true },
      { label: "Generate pass", action: "pass" },
      { label: "Back to top", href: "#intro" }
    ]
  },

  footer: {
    columns: [
      { title: "Explore", links: [ { label: "Squads", href: "#squads" }, { label: "Archive", href: "#archive" }, { label: "Path", href: "#path" }, { label: "Network", href: "#network" } ] },
      { title: "Community", links: [ { label: "Discord", href: "https://discord.gg/your-invite-code" }, { label: "Rules", href: "#path" }, { label: "Events", href: "#intro" }, { label: "Comms log", href: "#logs" } ] },
      { title: "Follow", links: [ { label: "YouTube", href: "#" }, { label: "Twitch", href: "#" }, { label: "X / Twitter", href: "#" }, { label: "TikTok", href: "#" } ] }
    ],
    legal: "© 2026 Proxima Squad. Community project — not affiliated with any game publisher.",
    passCard: { kicker: "[ PASS — GENERATOR ]", title: "Mint your squad pass", cta: "Open generator" }
  },

  pass: {
    roles: ["Recruit", "Operator", "Vanguard", "Proxima Elite"],
    games: ["Valorant", "Apex Legends", "Counter-Strike 2", "League of Legends", "Fortnite", "Rocket League", "Minecraft", "Overwatch 2", "Warzone", "Broadcast lab"],
    regions: ["Asia South", "Europe", "N. America", "Asia Pacific", "S. America", "Oceania"]
  }
};
