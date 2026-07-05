/**
 * Seed data for the MockRepository — a believable slice of one Pune
 * neighbourhood (Kalyani Nagar / Koregaon Park, ~18.54N 73.90E) so the map
 * phase has real-feeling pins and hotspot clusters, and every screen has warm,
 * lived-in content to render against.
 *
 * Locations cluster around a few streets. Timestamps spread over the days
 * leading up to 2026-07-04 (the app's "today"). A couple of in-flight SOS,
 * several resolved cases with proof + thanks. Indian names throughout.
 *
 * Media uris are picsum placeholders (deterministic by seed number) so the
 * gallery has stable images without any backend.
 */

import type { Case, FeedPost, User } from "../types";

/** picsum with a fixed seed → stable image per call. */
const img = (seed: string): string => `https://picsum.photos/seed/${seed}/800/600`;

// ─── Users ──────────────────────────────────────────────────────────────────
// USR-0001 is the seeded "current user" (a reporter who also volunteers).

export const seedUsers: User[] = [
  {
    id: "USR-0001",
    name: "Rhea Kulkarni",
    phone: "+91 98220 10001",
    isVolunteer: true,
    volunteerVerified: true,
    impact: { reportsMade: 4, casesResolved: 3, animalsHelped: 3 },
  },
  {
    id: "USR-0002",
    name: "Asha Menon",
    phone: "+91 98220 10002",
    isVolunteer: true,
    volunteerVerified: true,
    impact: { reportsMade: 1, casesResolved: 6, animalsHelped: 7 },
  },
  {
    id: "USR-0003",
    name: "Imran Shaikh",
    phone: "+91 98220 10003",
    isVolunteer: true,
    volunteerVerified: true,
    impact: { reportsMade: 2, casesResolved: 4, animalsHelped: 5 },
  },
  {
    id: "USR-0004",
    name: "Neha Bhosale",
    phone: "+91 98220 10004",
    isVolunteer: false,
    volunteerVerified: false,
    impact: { reportsMade: 3, casesResolved: 0, animalsHelped: 0 },
  },
  {
    id: "USR-0005",
    name: "Vikram Rao",
    phone: "+91 98220 10005",
    isVolunteer: true,
    volunteerVerified: false,
    impact: { reportsMade: 0, casesResolved: 1, animalsHelped: 1 },
  },
  {
    id: "USR-0006",
    name: "Sana Qureshi",
    phone: "+91 98220 10006",
    isVolunteer: false,
    volunteerVerified: false,
    impact: { reportsMade: 2, casesResolved: 0, animalsHelped: 0 },
  },
];

/** The signed-in user for the mock session. */
export const CURRENT_USER_ID = "USR-0001";

// ─── Cases ──────────────────────────────────────────────────────────────────
// Coordinates hand-placed around Kalyani Nagar / Koregaon Park lanes so the
// map shows a plausible cluster with a denser hotspot near the market end.

export const seedCases: Case[] = [
  // 1 — in-flight SOS, just reported, unclaimed. The urgent pin.
  {
    id: "MOH-0042",
    category: "injured",
    sos: true,
    media: [{ kind: "photo", uri: img("moh42-dog") }],
    location: {
      lat: 18.5461,
      lng: 73.9012,
      address: "Near Kalyani Nagar bridge, Pune",
    },
    description:
      "Dog hit by a scooter near the bridge, back leg looks bad. It's scared and limping into traffic.",
    anonymous: false,
    reporterId: "USR-0004",
    claimedBy: null,
    status: "reported",
    statusEvents: [
      {
        status: "reported",
        timestamp: "2026-07-04T08:12:00.000Z",
        actorId: "USR-0004",
      },
    ],
    resolutionProofUri: null,
    thanked: false,
    createdAt: "2026-07-04T08:12:00.000Z",
  },

  // 2 — in-flight SOS, acknowledged, volunteer en route.
  {
    id: "MOH-0041",
    category: "injured",
    sos: true,
    media: [{ kind: "photo", uri: img("moh41-cat") }],
    location: {
      lat: 18.5389,
      lng: 73.8969,
      address: "Lane 6, Koregaon Park",
    },
    description:
      "Kitten stuck high in a drain pipe, crying since morning. Can't reach it alone.",
    anonymous: false,
    reporterId: "USR-0006",
    claimedBy: "USR-0002",
    status: "acknowledged",
    statusEvents: [
      {
        status: "reported",
        timestamp: "2026-07-04T06:40:00.000Z",
        actorId: "USR-0006",
      },
      {
        status: "acknowledged",
        timestamp: "2026-07-04T07:05:00.000Z",
        actorId: "USR-0002",
        note: "On my way with a ladder.",
      },
    ],
    resolutionProofUri: null,
    thanked: false,
    createdAt: "2026-07-04T06:40:00.000Z",
  },

  // 3 — reported, unclaimed, non-SOS. Fresh in the queue.
  {
    id: "MOH-0040",
    category: "stray_hazard",
    sos: false,
    media: [{ kind: "photo", uri: img("moh40-pups") }],
    location: {
      lat: 18.5423,
      lng: 73.9034,
      address: "Behind Kalyani Nagar market",
    },
    description:
      "Litter of pups born under a parked truck near the market. Truck may move today — they'll get crushed.",
    anonymous: true,
    reporterId: null,
    claimedBy: null,
    status: "reported",
    statusEvents: [
      {
        status: "reported",
        timestamp: "2026-07-04T05:20:00.000Z",
        actorId: null,
      },
    ],
    resolutionProofUri: null,
    thanked: false,
    createdAt: "2026-07-04T05:20:00.000Z",
  },

  // 4 — abuse, acknowledged, claimed.
  {
    id: "MOH-0039",
    category: "abuse",
    sos: false,
    media: [{ kind: "photo", uri: img("moh39-report") }],
    location: {
      lat: 18.5407,
      lng: 73.8991,
      address: "Lane 7, Koregaon Park",
    },
    description:
      "A shopkeeper keeps hitting the puppy that sleeps outside his shutter. Third time this week.",
    anonymous: true,
    reporterId: null,
    claimedBy: "USR-0003",
    status: "acknowledged",
    statusEvents: [
      {
        status: "reported",
        timestamp: "2026-07-03T14:10:00.000Z",
        actorId: null,
      },
      {
        status: "acknowledged",
        timestamp: "2026-07-03T16:30:00.000Z",
        actorId: "USR-0003",
        note: "Spoke to the shop owner, keeping an eye. Will move the pup if it repeats.",
      },
    ],
    resolutionProofUri: null,
    thanked: false,
    createdAt: "2026-07-03T14:10:00.000Z",
  },

  // 5 — injured, reported, unclaimed, a day old.
  {
    id: "MOH-0038",
    category: "injured",
    sos: false,
    media: [{ kind: "photo", uri: img("moh38-limp") }],
    location: {
      lat: 18.5375,
      lng: 73.9008,
      address: "Near North Main Road cafe strip",
    },
    description: "Street dog with a swollen paw, not putting weight on it. Friendly, easy to approach.",
    anonymous: false,
    reporterId: "USR-0004",
    claimedBy: null,
    status: "reported",
    statusEvents: [
      {
        status: "reported",
        timestamp: "2026-07-03T11:45:00.000Z",
        actorId: "USR-0004",
      },
    ],
    resolutionProofUri: null,
    thanked: false,
    createdAt: "2026-07-03T11:45:00.000Z",
  },

  // 6 — resolved with proof + thanks. The "it worked" case.
  {
    id: "MOH-0037",
    category: "injured",
    sos: false,
    media: [{ kind: "photo", uri: img("moh37-before") }],
    location: {
      lat: 18.5448,
      lng: 73.9026,
      address: "Kalyani Nagar market chowk",
    },
    description: "Dog with a deep cut on its ear, bleeding. Sitting quietly by the tea stall.",
    anonymous: false,
    reporterId: "USR-0001",
    claimedBy: "USR-0002",
    status: "resolved",
    statusEvents: [
      {
        status: "reported",
        timestamp: "2026-07-02T09:00:00.000Z",
        actorId: "USR-0001",
      },
      {
        status: "acknowledged",
        timestamp: "2026-07-02T09:40:00.000Z",
        actorId: "USR-0002",
        note: "Reaching in 10 minutes.",
      },
      {
        status: "resolved",
        timestamp: "2026-07-02T12:15:00.000Z",
        actorId: "USR-0002",
        note: "Cleaned and stitched at Anaya clinic, back on the street by evening.",
      },
    ],
    resolutionProofUri: img("moh37-after"),
    thanked: true,
    createdAt: "2026-07-02T09:00:00.000Z",
  },

  // 7 — resolved with proof + thanks (anonymous reporter can't thank; leave
  //     thanked false to reflect that path).
  {
    id: "MOH-0036",
    category: "stray_hazard",
    sos: false,
    media: [{ kind: "photo", uri: img("moh36-before") }],
    location: {
      lat: 18.5412,
      lng: 73.8977,
      address: "Lane 5, Koregaon Park",
    },
    description: "Puppy fell into an open storm drain, can't climb out.",
    anonymous: true,
    reporterId: null,
    claimedBy: "USR-0003",
    status: "resolved",
    statusEvents: [
      {
        status: "reported",
        timestamp: "2026-07-01T17:20:00.000Z",
        actorId: null,
      },
      {
        status: "acknowledged",
        timestamp: "2026-07-01T17:55:00.000Z",
        actorId: "USR-0003",
      },
      {
        status: "resolved",
        timestamp: "2026-07-01T18:40:00.000Z",
        actorId: "USR-0003",
        note: "Lifted out safe, reunited with the mother two lanes down.",
      },
    ],
    resolutionProofUri: img("moh36-after"),
    thanked: false,
    createdAt: "2026-07-01T17:20:00.000Z",
  },

  // 8 — resolved with proof + thanks, SOS that ended well.
  {
    id: "MOH-0035",
    category: "injured",
    sos: true,
    media: [{ kind: "photo", uri: img("moh35-before") }],
    location: {
      lat: 18.5394,
      lng: 73.9019,
      address: "North Main Road signal",
    },
    description: "Cat hit at the signal, not moving much. People crowding around.",
    anonymous: false,
    reporterId: "USR-0006",
    claimedBy: "USR-0002",
    status: "resolved",
    statusEvents: [
      {
        status: "reported",
        timestamp: "2026-07-01T08:05:00.000Z",
        actorId: "USR-0006",
      },
      {
        status: "acknowledged",
        timestamp: "2026-07-01T08:20:00.000Z",
        actorId: "USR-0002",
        note: "Two minutes away.",
      },
      {
        status: "resolved",
        timestamp: "2026-07-01T10:30:00.000Z",
        actorId: "USR-0002",
        note: "Concussion, no fractures. Resting at the shelter, will be fine.",
      },
    ],
    resolutionProofUri: img("moh35-after"),
    thanked: true,
    createdAt: "2026-07-01T08:05:00.000Z",
  },

  // 9 — dead, resolved (dignified pickup). Handled plainly.
  {
    id: "MOH-0034",
    category: "dead",
    sos: false,
    media: [{ kind: "photo", uri: img("moh34-report") }],
    location: {
      lat: 18.5433,
      lng: 73.8998,
      address: "Kalyani Nagar service road",
    },
    description: "A dog was run over on the service road last night. Needs a respectful pickup.",
    anonymous: false,
    reporterId: "USR-0001",
    claimedBy: "USR-0003",
    status: "resolved",
    statusEvents: [
      {
        status: "reported",
        timestamp: "2026-06-30T22:10:00.000Z",
        actorId: "USR-0001",
      },
      {
        status: "acknowledged",
        timestamp: "2026-06-30T22:35:00.000Z",
        actorId: "USR-0003",
      },
      {
        status: "resolved",
        timestamp: "2026-07-01T07:00:00.000Z",
        actorId: "USR-0003",
        note: "Picked up first thing, handed to the municipal team for a proper disposal.",
      },
    ],
    resolutionProofUri: img("moh34-after"),
    thanked: true,
    createdAt: "2026-06-30T22:10:00.000Z",
  },

  // 10 — abuse, resolved. Reporter is current user.
  {
    id: "MOH-0033",
    category: "abuse",
    sos: false,
    media: [{ kind: "photo", uri: img("moh33-report") }],
    location: {
      lat: 18.5381,
      lng: 73.8985,
      address: "Lane 8, Koregaon Park",
    },
    description: "Kids throwing stones at the cats near the compost yard.",
    anonymous: false,
    reporterId: "USR-0001",
    claimedBy: "USR-0005",
    status: "resolved",
    statusEvents: [
      {
        status: "reported",
        timestamp: "2026-06-30T15:50:00.000Z",
        actorId: "USR-0001",
      },
      {
        status: "acknowledged",
        timestamp: "2026-06-30T16:20:00.000Z",
        actorId: "USR-0005",
      },
      {
        status: "resolved",
        timestamp: "2026-06-30T17:10:00.000Z",
        actorId: "USR-0005",
        note: "Talked to the kids and their parents, put out a feeding spot away from the yard.",
      },
    ],
    resolutionProofUri: img("moh33-after"),
    thanked: true,
    createdAt: "2026-06-30T15:50:00.000Z",
  },

  // 11 — stray hazard, acknowledged, claimed by current user (for the
  //     "my claimed cases" view of USR-0001).
  {
    id: "MOH-0032",
    category: "stray_hazard",
    sos: false,
    media: [{ kind: "photo", uri: img("moh32-report") }],
    location: {
      lat: 18.5456,
      lng: 73.9003,
      address: "Kalyani Nagar bridge underpass",
    },
    description: "Pack of dogs cornered a delivery rider under the bridge. Tense, no injuries yet.",
    anonymous: false,
    reporterId: "USR-0004",
    claimedBy: "USR-0001",
    status: "acknowledged",
    statusEvents: [
      {
        status: "reported",
        timestamp: "2026-07-03T19:30:00.000Z",
        actorId: "USR-0004",
      },
      {
        status: "acknowledged",
        timestamp: "2026-07-03T20:00:00.000Z",
        actorId: "USR-0001",
        note: "I feed this pack, heading over to settle them.",
      },
    ],
    resolutionProofUri: null,
    thanked: false,
    createdAt: "2026-07-03T19:30:00.000Z",
  },

  // 12 — injured, reported, unclaimed, older (still open, for the queue tail).
  {
    id: "MOH-0031",
    category: "injured",
    sos: false,
    media: [{ kind: "photo", uri: img("moh31-report") }],
    location: {
      lat: 18.5369,
      lng: 73.8962,
      address: "Lane 4, Koregaon Park",
    },
    description: "Old dog with cloudy eyes bumping into things, seems to have lost its sight. Gentle.",
    anonymous: false,
    reporterId: "USR-0006",
    claimedBy: null,
    status: "reported",
    statusEvents: [
      {
        status: "reported",
        timestamp: "2026-07-02T13:15:00.000Z",
        actorId: "USR-0006",
      },
    ],
    resolutionProofUri: null,
    thanked: false,
    createdAt: "2026-07-02T13:15:00.000Z",
  },

  // 13 — dead, reported, unclaimed (needs pickup, on the queue).
  {
    id: "MOH-0030",
    category: "dead",
    sos: false,
    media: [{ kind: "photo", uri: img("moh30-report") }],
    location: {
      lat: 18.5419,
      lng: 73.9041,
      address: "Kalyani Nagar market back gate",
    },
    description: "A cat didn't make it near the back gate. Needs a respectful pickup before the heat.",
    anonymous: true,
    reporterId: null,
    claimedBy: null,
    status: "reported",
    statusEvents: [
      {
        status: "reported",
        timestamp: "2026-07-04T04:50:00.000Z",
        actorId: null,
      },
    ],
    resolutionProofUri: null,
    thanked: false,
    createdAt: "2026-07-04T04:50:00.000Z",
  },

  // 14 — stray hazard, resolved, reporter current user, thanked.
  {
    id: "MOH-0029",
    category: "stray_hazard",
    sos: false,
    media: [{ kind: "photo", uri: img("moh29-before") }],
    location: {
      lat: 18.5401,
      lng: 73.9015,
      address: "North Main Road, near the bakery",
    },
    description: "Injured pigeon flapping in the middle of the road, causing bikes to swerve.",
    anonymous: false,
    reporterId: "USR-0001",
    claimedBy: "USR-0002",
    status: "resolved",
    statusEvents: [
      {
        status: "reported",
        timestamp: "2026-06-29T18:40:00.000Z",
        actorId: "USR-0001",
      },
      {
        status: "acknowledged",
        timestamp: "2026-06-29T19:00:00.000Z",
        actorId: "USR-0002",
      },
      {
        status: "resolved",
        timestamp: "2026-06-29T19:45:00.000Z",
        actorId: "USR-0002",
        note: "Wing was clipped, not broken. Moved it to a safe ledge to recover.",
      },
    ],
    resolutionProofUri: img("moh29-after"),
    thanked: true,
    createdAt: "2026-06-29T18:40:00.000Z",
  },
];

// ─── Feed ─────────────────────────────────────────────────────────────────

export const seedFeed: FeedPost[] = [
  {
    id: "FED-0006",
    authorId: "USR-0002",
    text: "Rocky from the market chowk is home and healing — ear stitched up, tail wagging by evening. Thank you Rhea for spotting him fast. This is the whole point.",
    media: { kind: "photo", uri: img("feed-rocky") },
    likes: ["USR-0001", "USR-0003", "USR-0004", "USR-0006"],
    comments: [
      {
        id: "CMT-0001",
        authorId: "USR-0001",
        text: "So glad. He was so calm the whole time.",
        createdAt: "2026-07-02T13:00:00.000Z",
      },
      {
        id: "CMT-0002",
        authorId: "USR-0004",
        text: "This made my day 🧡",
        createdAt: "2026-07-02T13:20:00.000Z",
      },
    ],
    createdAt: "2026-07-02T12:30:00.000Z",
  },
  {
    id: "FED-0005",
    authorId: "USR-0003",
    text: "Monsoon reminder for the mohalla: please keep a shallow bowl of clean water out for the strays. The lanes get hot between showers and they struggle to find any.",
    likes: ["USR-0001", "USR-0002", "USR-0005"],
    comments: [
      {
        id: "CMT-0003",
        authorId: "USR-0006",
        text: "Doing this outside the shop from today.",
        createdAt: "2026-07-03T09:10:00.000Z",
      },
    ],
    createdAt: "2026-07-03T08:30:00.000Z",
  },
  {
    id: "FED-0004",
    authorId: "USR-0002",
    text: "Anaya clinic on Lane 6 is doing free sterilisation this Sunday. If you feed a pack near you, bring them by — it's the kindest long game for the street.",
    likes: ["USR-0001", "USR-0003"],
    comments: [],
    createdAt: "2026-07-03T11:00:00.000Z",
  },
  {
    id: "FED-0003",
    authorId: "USR-0001",
    text: "The blind old dog on Lane 4 has been reported — if anyone passes that way, a gentle word and some shade helps. He's the sweetest.",
    likes: ["USR-0002", "USR-0006"],
    comments: [
      {
        id: "CMT-0004",
        authorId: "USR-0002",
        text: "I'll swing by tomorrow morning.",
        createdAt: "2026-07-02T14:30:00.000Z",
      },
    ],
    createdAt: "2026-07-02T14:00:00.000Z",
  },
  {
    id: "FED-0002",
    authorId: "USR-0005",
    text: "First case I ever claimed, resolved today. Thought I'd feel out of place — instead the kids near the compost yard ended up helping me set the new feeding spot. This neighbourhood is alright.",
    likes: ["USR-0001", "USR-0002", "USR-0003", "USR-0004"],
    comments: [
      {
        id: "CMT-0005",
        authorId: "USR-0003",
        text: "Welcome to it. First of many.",
        createdAt: "2026-06-30T18:00:00.000Z",
      },
    ],
    createdAt: "2026-06-30T17:30:00.000Z",
  },
  {
    id: "FED-0001",
    authorId: "USR-0002",
    text: "Started Mohalla for our few lanes this week. If you see an animal in trouble, don't walk past — three taps and one of us will come. That's the promise.",
    likes: ["USR-0001", "USR-0003", "USR-0004", "USR-0005", "USR-0006"],
    comments: [],
    createdAt: "2026-06-29T10:00:00.000Z",
  },
];
