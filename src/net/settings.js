// Multiplayer settings shared by the browser and the multiplayer server
// (server/config.mjs can override the server's from environment variables;
// the browser takes a few from the page address, see src/multiplayer/).
// Rates are per real second, times in real seconds, distances in meters.
// Plain data: nothing here draws or opens a connection.
export const NET = {
  protocol: 3, // raise when a message changes shape; older clients are told to reload
  path: '/mp', // where the server listens for WebSocket connections (and /mp/status over HTTP)
  capacity: 100, // real players on the one public campus at once
  sendRate: 15, // player state messages a second from each browser, only while something changed
  tickRate: 15, // server broadcasts a second
  heartbeat: 5, // seconds between a browser's pings (also used to keep the shared clock in step)
  stale: 15, // seconds without any message before the server drops a connection
  helloTimeout: 10, // seconds a new connection has to introduce itself
  reconnectGrace: 60, // seconds a dropped player's place, scooter, and look are kept for them to reconnect

  // Who receives whose movement, and how often (server/interest.mjs). Everyone shares one campus:
  // distance only decides how often a player's movement is sent, and whether at all beyond `far`.
  interest: {
    cell: 50, // grid cell size
    near: 60, mid: 150, far: 300, // band edges; a player is first sent within `far`
    leaveMargin: 25, // ...and stops being sent only beyond far + this (no flicker at the edge)
    reselect: 3, // broadcasts between working out who each browser hears about (the set is kept in between)
    every: [1, 3, 8], // broadcasts between updates in the near, mid, and far band (15, 5, and about 2 a second)
    fullCap: 24, // at most this many players are sent at the near band's rate; the next nearest at the mid rate
    midCap: 60, // ...and beyond this many, everyone at the far rate (a crowd of 100 in one plaza stays bounded)
    maxVisible: 100, // the most players one browser is told about at once (all 100 by default)
  },

  // Abuse limits (server/game.mjs)
  limits: {
    maxMessageBytes: 4096, // larger messages close the connection
    rate: 40, burst: 80, // messages a second, and the most at once, per connection
    appearanceCooldown: 3, // seconds between "New appearance" requests
    spawnCooldown: 0.5, // seconds between spawn requests
    nameLength: 20, // characters in a display name
    maxStrikes: 30, // rejected messages (malformed, unauthorized, implausible) within strikeWindow before a kick
    strikeWindow: 60,
  },

  // Preset chat messages between players near each other (chat-messages.js, server/chat.mjs). Off unless the server is
  // started with MP_CHAT=1
  chat: {
    range: 25, // meters a message carries
    every: 2, // seconds between one player's messages
    logBytes: 500e6, // the chat log in all (millions of messages); past this the oldest days are deleted
  },
  blocks: 500, // players one player can have blocked

  // Plausible movement, checked by the server (server/movement.mjs). Speeds in m/s, with headroom over the
  // game's own limits (walk 3, run 8, scooter 30, Traveler 20, drone 24 level and 9 climbing) for network timing.
  movement: {
    walk: 11, ride: 34, drone: 28, horse: 25,
    climb: 10, // upward on foot, scooter or horse (a jump starts at about 7 m/s, Traveler's at 9)
    fall: 45, // downward on foot or scooter (falling from a terrace)
    droneVertical: 13, // drone climbing and descending
    landingVertical: 60, // a landing glide drops up to 120 m in a few seconds
    slack: 2.5, // meters of allowance on top of speed × time
    burst: 1.2, // seconds of unused allowance that can be spent at once (packets bunched by the network)
    scooterReach: 3, // meters from the scooter at which getting on is believed (the game uses 1.8)
    statueReach: 6, // meters from Traveler's statue at which getting on him is believed (the game uses 4.2)
    summonReach: 9.5, // meters from the player a scooter may be summoned (the game tries up to 8)
    minY: -25, maxY: 200, // feet or drone heights accepted (the Coliseum field is 12.6 m below the street)
  },

  // How other players are drawn in the browser (src/multiplayer/remote-avatars.js)
  // Campus students, run on the server (server/students.mjs) and sent to each browser by distance from its
  // player: within `near` m every 2 broadcasts, `mid` every 5, `far` every 10; from the drone also out to
  // `droneFar` every 30 (the map view draws far crowds). Only students outdoors, only what changed.
  students: {
    near: 45, mid: 100, far: 200, droneFar: 650, every: [2, 5, 10, 30], leaveMargin: 20,
    maxSent: 160, // the most students one browser is told about at once (nearest first)
    askEvery: 1, // seconds between one player's questions
    // Drawn a little in the past, like players, but far ones update rarely: a longer greatest delay
    view: { delayMin: 0.15, delayMax: 3.5, snap: 12, extrapolate: 0 },
  },
  view: {
    delayMin: 0.1, delayMax: 1.0, // seconds remote players are drawn behind the newest update (to interpolate)
    extrapolate: 0, // seconds a remote player may be carried on past their newest update (0: they hold still; carrying on overshoots a stop)
    snap: 12, // meters: farther than this between two updates is a jump (spawn, correction), not a glide
    figures: 100, // the most full figures for other players; the rest are plain distant figures
    crowdBeyond: 160, // meters: farther than this, other players are plain distant figures
    shadows: 6, // the nearest few cast their own shadow
    vehicleShadows: 4, // ...and of other players' scooters and drones, the nearest few (within 30 m)
    names: 16, nameRange: 30, // name tags: the nearest this many, within this distance
    buildBudget: 2.5, // milliseconds a frame may spend making figures
    cache: 24, // figures kept (hidden) for players who walked out of range
  },

  reconnect: { delays: [1, 2, 4, 8, 10], giveUp: 120 }, // seconds between tries, and when to stop trying
};
