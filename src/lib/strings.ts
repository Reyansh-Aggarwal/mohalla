/**
 * All user-facing copy for Mohalla lives here (English v1, ready for
 * Hindi/regional later). Voice: warm, local, active, sentence case. Errors
 * direct rather than apologize; empty states invite action.
 *
 * Feature phases add their strings under new keys; do not inline literals in
 * components.
 */

export const strings = {
  app: {
    name: "Mohalla",
    /** One-line identity used on the splash / brand moment. */
    tagline: "Your street, looking after itself.",
  },

  /** Bottom tab labels. */
  tabs: {
    map: "Map",
    myReports: "My reports",
    profile: "Profile",
  },

  /** Home / live-map surface. The signature screen. */
  map: {
    /** Compact header shown over the map (the big Screen header is dropped
     *  here so the map fills the frame). */
    heading: "Your mohalla",
    /** Live activity line under the heading — count of open cases nearby. */
    liveCount: (n: number): string =>
      n === 1 ? "1 case open near you" : `${n} cases open near you`,
    liveCountAllClear: "All quiet near you right now",
    /** Filter group headers (screen-reader / section labels). */
    filterStatus: "Status",
    filterCategory: "Kind",
    /** The reset chip that clears every active filter. */
    filterAll: "All",
    /** Floating actions. */
    report: "Report an animal",
    sos: "SOS",
    /** Callout card action. */
    viewCase: "View case",
    /** Distance line in the callout, mono. `m` under 1 km, else `km`. */
    distanceMeters: (m: number): string => `${m} m away`,
    distanceKm: (km: string): string => `${km} km away`,
    /** Loading / error / empty for the map's case data. */
    loading: "Reading your streets…",
    errorTitle: "Couldn't load the map",
    errorBody: "Check your connection and pull the map again.",
    errorRetry: "Try again",
    empty: "Nothing reported near you right now. That's a good day.",
    /** Accessibility label for a pin. */
    pinLabel: (category: string, status: string): string =>
      `${category}, ${status}`,
    /** Anonymous reporter attribution on the callout. */
    anonymous: "Reported anonymously",
  },

  /** Status vocabulary — used by StatusBadge and the timeline. */
  status: {
    reported: "Reported",
    acknowledged: "Acknowledged",
    resolved: "Resolved",
    sos: "SOS",
  },

  /** Category vocabulary — short label + a one-line helper for the report flow
   *  and filters. `dead` is worded with dignity, never clinical. */
  category: {
    injured: {
      label: "Injured",
      hint: "Hurt, bleeding, or unable to move.",
    },
    abuse: {
      label: "Abuse",
      hint: "Someone is hurting or mistreating an animal.",
    },
    stray_hazard: {
      label: "Stray hazard",
      hint: "In danger, stuck, or a danger to traffic.",
    },
    dead: {
      label: "Passed away",
      hint: "Needs a respectful pickup.",
    },
  },

  /** Timeline captions for each status transition (past tense, warm). */
  timeline: {
    reported: "Reported to the mohalla",
    acknowledged: "A volunteer is on it",
    resolved: "Resolved",
    claimedBy: (name: string): string => `Claimed by ${name}`,
    reportedBy: (name: string): string => `Reported by ${name}`,
    anonymousReporter: "Reported anonymously",
  },

  /** Report flow copy. */
  report: {
    title: "Report an animal",
    /** Close the flow (X in the header). */
    close: "Close",
    /** Step labels for the small progress header (mono step counter uses these). */
    stepOf: (n: number, total: number): string => `Step ${n} of ${total}`,
    steps: {
      media: "Photo",
      category: "Kind",
      location: "Where",
      details: "Details",
    },
    /** Media step. */
    capturePrompt: "Add a photo — it helps a volunteer show up ready.",
    captureHint: "1 to 4 photos. A clear shot means someone shows up ready.",
    takePhoto: "Take a photo",
    pickFromLibrary: "Choose from library",
    addAnother: "Add another",
    photoCount: (n: number): string =>
      n === 1 ? "1 photo added" : `${n} photos added`,
    removePhoto: "Remove photo",
    cameraDenied: "Camera's off for Mohalla. Turn it on in Settings to take a photo.",
    libraryDenied: "Photo access is off. Turn it on in Settings, or take a photo instead.",
    openSettings: "Open settings",
    needPhoto: "Add at least one photo to report.",
    /** Category step. */
    categoryPrompt: "What's happening?",
    /** Location step. */
    locationPrompt: "Where is it?",
    locationEditHint: "Drag the map to move the pin over the exact spot.",
    locationFetching: "Finding your location…",
    locationDenied: "Couldn't fetch location. Turn on GPS and try again.",
    locationManualHint: "No location yet — drag the map to place the pin yourself.",
    locationRetry: "Try again",
    addressLabel: "Address",
    addressPlaceholder: "e.g. Near the tea stall, Lane 6",
    /** Details step. */
    descriptionPrompt: "Anything that helps someone find it fast?",
    descriptionPlaceholder: "e.g. brown dog, limping, near the tea stall",
    anonymousToggle: "Report anonymously",
    anonymousHint: "Your name stays off this report — the case still reaches volunteers.",
    /** Navigation + submit. */
    next: "Next",
    back: "Back",
    submit: "Put it on the map",
    submittingLabel: "Placing your report…",
    submitError: "Couldn't place your report. Check your connection and try again.",
    /** Confirmation payoff. */
    confirmKicker: "It's on the map.",
    confirmBody: "Nearby volunteers can see it now. We'll tell you the moment someone claims it.",
    /** e.g. "MOH-0042 is now on the map." — the mono id lands first. */
    confirmIdLine: (id: string): string => `${id} is now on the map.`,
  },

  /** Duplicate / nearby-report dedup prompt (prevents 5 reports for 1 dog). */
  dedup: {
    title: "This might already be reported",
    body: "Someone nearby may have flagged the same animal. Take a look before you add another.",
    viewExisting: "View that report",
    reportAnyway: "It's a different animal — report",
    distanceAway: (meters: number): string => `${meters} m away`,
  },

  /** SOS copy — used only for the red emergency path. Never decorative. */
  sos: {
    button: "SOS",
    title: "Emergency",
    body: "One photo, your location, and we alert nearby volunteers right away.",
    close: "Close",
    /** The one-screen quick flow. */
    categoryPrompt: "What's the emergency?",
    photoPrompt: "A quick photo helps — or skip it and send.",
    takePhoto: "Take a photo",
    pickFromLibrary: "Choose photo",
    notePrompt: "Add a note",
    notePlaceholder: "e.g. hit by a car, near the bridge",
    locating: "Getting your location…",
    located: "Location locked.",
    locationDenied: "No GPS yet — we'll send what we have. Turn on GPS for a precise spot.",
    needCategory: "Pick what's happening so volunteers know what they're coming to.",
    send: "Send SOS",
    sending: "Alerting nearby volunteers…",
    sendError: "Couldn't send the SOS. Check your connection and try again.",
    /** Confirmation — faster and plainer than the normal flow. */
    sentTitle: "SOS sent.",
    sentBody: "Nearby volunteers alerted.",
    badge: "Emergency",
  },

  /**
   * Volunteer dashboard + the claim / update / resolve flow (Phase 6). The
   * canonical volunteer copy. Warm neighbour voice: buttons say what happens,
   * errors direct not apologetic, empty states invite.
   */
  volunteer: {
    /** Dashboard header. */
    title: "Lend a hand",
    subtitle: "Cases near you, and the ones you're seeing through.",
    /** The two views. */
    tabNearby: "Nearby",
    tabMine: "Mine",

    /** Role gating — shown when volunteering is off. One marigold: the opt-in. */
    inviteTitle: "Help out your mohalla",
    inviteBody:
      "Turn on volunteering to see injured, stray, and emergency cases near you — and be the neighbour who shows up.",
    inviteAction: "Start volunteering",
    invitingLabel: "Turning it on…",
    inviteError: "Couldn't turn that on. Check your connection and try again.",

    /** Distance line on a nearby row (mono). */
    distanceMeters: (m: number): string => `${m} m away`,
    distanceKm: (km: string): string => `${km} km away`,

    /** Nearby view. */
    nearbyHeading: "Open near you",
    nearbyCount: (n: number): string =>
      n === 1 ? "1 open case" : `${n} open cases`,
    emptyNearbyTitle: "Nothing reported near you right now",
    emptyNearbyBody: "That's a good day. We'll surface cases here as they come in.",

    /** Mine view. */
    mineHeading: "Cases you're on",
    mineCount: (n: number): string =>
      n === 1 ? "1 case" : `${n} cases`,
    emptyMineTitle: "You haven't claimed a case yet",
    emptyMineBody: "Nearby cases show up under Nearby — claim one and it lands here.",

    /** Row + case actions. */
    claim: "Claim this case",
    claiming: "Claiming…",
    /** Micro-confirmation once claimed. */
    claimedLine: "You've got this one.",
    alreadyClaimed: "Someone just claimed this case. Here's what's still open.",
    claimError: "Couldn't claim it. Check your connection and try again.",

    /** The affordance that opens the manage sheet (post update / resolve). */
    manage: "Manage this case",

    /** On-the-way note. */
    noteHeading: "Post an update",
    notePrompt: "Let the reporter know you're on the way.",
    notePlaceholder: "e.g. on my way, five minutes out",
    postNote: "Post update",
    postingNote: "Posting…",
    notePosted: "Update posted.",
    noteError: "Couldn't post that. Check your connection and try again.",
    /** A short menu of quick note suggestions (tap to fill). */
    quickNotes: ["On my way", "Five minutes out", "Found the animal", "At the vet"],

    /** Resolve flow. */
    resolveHeading: "Close this out",
    resolvePrompt: "Add an 'after' photo so the reporter sees how it ended.",
    resolveAddPhoto: "Add the 'after' photo",
    resolveTakePhoto: "Take a photo",
    resolvePickPhoto: "Choose from library",
    resolveRetakePhoto: "Change photo",
    resolveNotePrompt: "A closing note (optional)",
    resolveNotePlaceholder: "e.g. handed to Anaya shelter, resting now",
    resolve: "Mark resolved",
    resolving: "Wrapping up…",
    needProof: "Add an 'after' photo to mark this resolved.",
    resolveError: "Couldn't wrap it up. Check your connection and try again.",
    /** Resolution payoff copy (neem confirmation). */
    resolvedTitle: "Resolved.",
    resolvedBody: "The reporter's been told. Thank you for showing up.",

    /** Section on the case-detail screen for the assigned volunteer. */
    yourCaseHeading: "You're on this case",

    /** Loading + error for the dashboard data. */
    loading: "Reading your streets…",
    errorTitle: "Couldn't load cases",
    errorBody: "Check your connection and try again.",
    retry: "Try again",
  },

  /** Kudos / thanks loop copy. */
  thanks: {
    action: "Thank the volunteer",
    thanking: "Sending your thanks…",
    // e.g. "Resolved. Rocky was picked up by Asha." — kept plain and warm.
    resolvedBy: (who: string): string => `Resolved by ${who}.`,
    sent: "Thanks sent. It means a lot.",
    /** Personalised thank button: "Thank Asha". */
    thankPerson: (name: string): string => `Thank ${name}`,
    /** Settled confirmation once thanked, mirrors "Resolved. Rocky was picked
     *  up by Asha." warmth. */
    thankedLine: (name: string): string => `Thanks sent to ${name}. It means a lot.`,
  },

  /** Case detail screen. */
  caseDetail: {
    /** Header title (screen has no big display header — the media leads). */
    title: "Case",
    /** Back affordance (screen-reader label for the header back button). */
    back: "Back",
    /** Section headers. */
    aboutHeading: "What was reported",
    timelineHeading: "Status",
    locationHeading: "Where",
    reporterHeading: "Reported by",
    volunteerHeading: "On the case",
    proofHeading: "How it ended",
    /** Reporter / volunteer lines. */
    anonymousReporter: "Reported anonymously",
    volunteerVerified: "Verified volunteer",
    volunteerUnverified: "Volunteer",
    unclaimed: "No one on it yet — nearby volunteers can see it.",
    /** Proof caption under the resolution photo. */
    proofCaption: "The volunteer's photo from the scene.",
    /** Gallery accessibility. */
    photoLabel: (n: number, total: number): string => `Photo ${n} of ${total}`,
    /** Loading + not-found + error states. */
    loading: "Opening the case…",
    notFoundTitle: "This case isn't here",
    notFoundBody: "It may have been removed, or the link's gone stale.",
    errorTitle: "Couldn't open the case",
    errorBody: "Check your connection and try again.",
    goBack: "Back to the map",
  },

  /** My reports tab — the reporter's own cases + where each stands. */
  myReports: {
    title: "My reports",
    /** Live count line under the title (mono). */
    count: (n: number): string =>
      n === 1 ? "1 report" : `${n} reports`,
    /** One-line description fallback when a case has none. */
    noDescription: "No details added.",
    /** Empty state — inviting, warm, mirrors the map's "good day" voice. */
    emptyTitle: "You haven't reported anything yet",
    emptyBody:
      "The day you do, you'll track it here — from reported to resolved.",
    /** Loading + error. */
    loading: "Gathering your reports…",
    errorTitle: "Couldn't load your reports",
    errorBody: "Check your connection and try again.",
    retry: "Try again",
  },

  /** Relative + absolute time phrasing (mono line renders the absolute form). */
  time: {
    justNow: "just now",
    minutesAgo: (m: number): string => `${m} min ago`,
    hoursAgo: (h: number): string => (h === 1 ? "1 hr ago" : `${h} hrs ago`),
    daysAgo: (d: number): string => (d === 1 ? "yesterday" : `${d} days ago`),
  },

  /**
   * Community feed (Phase 7) — the feed screen, post cards, comments, and the
   * compose sheet. Canonical feed copy. Warm neighbour voice: buttons say what
   * happens, errors direct not apologetic, empty states invite.
   */
  feed: {
    /** Screen header. */
    title: "The mohalla",
    subtitle: "Updates and rescues from the streets around you.",
    /** The one marigold on the screen — the compose entry. */
    compose: "Share an update",

    /** Post card interactions (all quiet — ink / indigo). */
    like: "Like this post",
    liked: "Unlike this post",
    comment: "Comment on this post",
    share: "Share this post",
    likeCount: (n: number): string => (n === 1 ? "1 like" : `${n} likes`),
    commentCount: (n: number): string =>
      n === 0 ? "Comment" : n === 1 ? "1 comment" : `${n} comments`,
    /** Attribution when a post's author can't be resolved. */
    someone: "A neighbour",

    /** Inline comments. */
    commentsHeading: "Comments",
    noComments: "No comments yet. Be the first to say something kind.",
    commentPlaceholder: "Add a kind word…",
    sendComment: "Post comment",
    sendingComment: "Posting…",
    commentError: "Couldn't post that. Check your connection and try again.",

    /** Share sheet message (built-in Share.share). */
    shareSuffix: "— shared from Mohalla",

    /** Compose sheet. */
    composeTitle: "Share an update",
    composePrompt: "A rescue, a heads-up, a kind word for the mohalla.",
    composePlaceholder: "What's happening on your streets?",
    composeAddPhoto: "Add a photo",
    composeTakePhoto: "Take a photo",
    composePickPhoto: "Choose from library",
    composeRemovePhoto: "Remove photo",
    /** Quiet mono counter, appears only near the cap. */
    charsLeft: (n: number): string => `${n} left`,
    post: "Post update",
    posting: "Posting…",
    postError: "Couldn't post that. Check your connection and try again.",
    /** Settled confirmation after posting (quiet neem check, not a bloom). */
    posted: "Update posted.",

    /** Loading + error + empty for the feed data. */
    loading: "Reading the mohalla…",
    errorTitle: "Couldn't load the feed",
    errorBody: "Check your connection and try again.",
    retry: "Try again",
    emptyTitle: "Nothing here yet",
    emptyBody: "Share what's happening on your streets.",
  },

  /** Profile impact stats labels. */
  impact: {
    heading: "Your impact",
    reportsMade: "Reports made",
    casesResolved: "Cases resolved",
    animalsHelped: "Animals helped",
  },

  /**
   * Onboarding (Phase 8). A short set of held moments — role framing,
   * an optional volunteer opt-in, and permission priming — before landing on the map.
   * Warm neighbour voice; one marigold CTA per step.
   */
  onboarding: {
    /** Skip straight to the map. Present from the first step. */
    skip: "Skip",
    next: "Continue",
    back: "Back",

    /** Step 1 — welcome / role framing. */
    welcome: {
      kicker: "Welcome to the mohalla",
      title: "Your street, looking after itself.",
      body: "See an animal in trouble — hurt, stuck, or worse — and put it on a live map in three taps. Nearby neighbours claim it and see it through.",
      cta: "Step inside",
    },

    /** Step 2 — optional volunteer opt-in. */
    volunteer: {
      title: "Want to help out too?",
      body: "Volunteers see injured, stray, and emergency cases nearby — and are the neighbour who shows up. You can turn this on any time from your profile.",
      optIn: "Yes, I'll volunteer",
      optInWorking: "Turning it on…",
      skip: "Maybe later",
      /** Warm confirmation once opted in. */
      optedIn: "You're on the volunteer list. Thank you.",
    },

    /** Step 5 — permission priming (mock — explains, doesn't request). */
    permissions: {
      title: "Two quick things",
      body: "Mohalla works best when it can find where you are and let you snap a photo. You'll be asked when you first report — nothing turns on now.",
      locationTitle: "Your location",
      locationBody: "Drops your report on the right spot so help finds it fast.",
      cameraTitle: "Your camera",
      cameraBody: "A clear photo means a volunteer shows up ready.",
      cta: "Take me to the map",
    },
  },

  /**
   * Profile tab (Phase 8) — canonical copy. Identity, quiet impact stats, the
   * volunteer role toggle, links, and honest settings.
   */
  profile: {
    title: "You",
    /** Live count line under the title (mono), e.g. "USR-0007". */
    idLine: (id: string): string => id,

    /** Identity block. */
    editName: "Edit name",
    nameSheetTitle: "Your name",
    namePlaceholder: "e.g. Asha Kulkarni",
    saveName: "Save name",
    savingName: "Saving…",
    nameError: "Couldn't save that. Check your connection and try again.",
    nameEmpty: "A name helps volunteers know who reported.",
    cancel: "Cancel",

    /** Volunteer role row. */
    volunteerRole: "Volunteering",
    volunteerRoleOn: "On — you can claim cases nearby.",
    volunteerRoleOff: "Off — turn it on to help out nearby.",
    /** Warm confirmation line shown when the toggle flips on. */
    volunteerTurnedOn: "You're on the volunteer list. Thank you.",
    volunteerVerified: "Verified volunteer",
    roleError: "Couldn't change that. Check your connection and try again.",
    openDashboard: "Open volunteer dashboard",

    /** Links block. */
    linksHeading: "Your activity",
    myReports: "My reports",

    /** Settings block — mock switches, honest placeholder copy. */
    settingsHeading: "Notifications",
    notifyUpdates: "Case updates",
    notifyUpdatesHint: "When a report of yours is claimed or resolved.",
    notifySos: "Nearby SOS alerts",
    notifySosHint: "When an emergency is raised close to you.",
    notifyFeed: "Community feed",
    notifyFeedHint: "New posts and rescues from your streets.",
    /** Honest note that these are a preview. */
    settingsNote: "Preview — notifications switch on in a later update.",

    /** Dev/demo affordance. */
    replayOnboarding: "Replay onboarding",
    replayHint: "See the welcome flow again (demo).",

    /** Loading + error for the profile data. */
    loading: "Getting your profile…",
    errorTitle: "Couldn't load your profile",
    errorBody: "Check your connection and try again.",
    retry: "Try again",
  },

  /** Empty states — every data-backed screen ships one, in-voice, inviting. */
  empty: {
    mapNoCases: "Nothing reported near you right now. That's a good day.",
    myReports: "Nothing reported yet. When you do, you'll track it here.",
    claimedCases: "You haven't claimed a case yet. Nearby ones show up here.",
    feed: "Quiet for now. Be the first to post an update.",
    nearbyNone: "No open cases nearby. All clear for now.",
  },

  /** Shared action verbs (buttons say what happens). */
  actions: {
    report: "Report this animal",
    claim: "Claim this case",
    resolve: "Mark resolved",
    thank: "Thank the volunteer",
    retry: "Try again",
    back: "Go back",
  },

  /** System-state copy, in-voice. Feature screens reuse these. */
  system: {
    loading: "Getting your mohalla ready…",
    errorTitle: "Something didn't load",
    errorBody: "Check your connection and try again.",
    offlineTitle: "You're offline",
    offlineBody: "We'll sync your mohalla the moment you're back.",
  },

  /**
   * Data-layer errors surfaced by the Supabase repository (`RepositoryError`
   * messages). The DB's guarded RPCs raise coded exceptions (already_claimed,
   * not_volunteer, …); the repository maps each to one of these in-voice
   * sentences. Direct, never apologetic — the warm-neighbour voice.
   */
  data: {
    /** Fallback for any unmapped repository / network failure. */
    generic: "Something went wrong. Check your connection and try again.",
    /** Session couldn't be established (anonymous sign-in failed). */
    notSignedIn: "Couldn't set up your session. Check your connection and try again.",
    /** A case / profile / post lookup came back empty. */
    caseNotFound: "That case couldn't be found.",
    profileNotFound: "That profile couldn't be found.",
    postNotFound: "That post couldn't be found.",
    /** claim_case guards. */
    alreadyClaimed: "Someone already claimed this case.",
    notVolunteer: "Turn on volunteering to claim cases nearby.",
    alreadyResolved: "This case is already resolved.",
    /** update_case_status / resolve_case / thank_volunteer authorisation. */
    notAuthorized: "You're not on this case.",
    notClaimer: "Only the volunteer on this case can resolve it.",
    notReporter: "Only the reporter can thank the volunteer.",
    notResolved: "This case isn't resolved yet.",
    /** Media upload failed before a report could be filed. */
    uploadFailed: "Couldn't upload your photo. Check your connection and try again.",
  },
} as const;

export type Strings = typeof strings;
