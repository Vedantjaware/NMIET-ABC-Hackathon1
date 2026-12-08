// NMIET Campus Connect — Configuration & Domain Constants
window.NCC_CONFIG = {
  // Optional: Provide your public Supabase Project URL and Anon Key to enable live DB + RLS.
  // Leave empty to run in local Demo Mode (localStorage). Never place service_role keys here.
  supabaseUrl: "",
  supabaseAnonKey: "",

  demoOtp: "123456",

  academicYears: ["First", "Second", "Third", "Fourth"],

  complaintStatuses: [
    "Submitted",
    "Under Review",
    "In Progress",
    "Resolved",
    "Rejected",
    "More Info Needed"
  ],

  priorityLevels: ["Urgent", "High", "Medium", "Low"],

  timelineStages: [
    { key: "Submitted", label: "Complaint Submitted" },
    { key: "Under Review", label: "Under Review" },
    { key: "Assigned to Staff", label: "Assigned to Staff" },
    { key: "In Progress", label: "Work In Progress" },
    { key: "Resolved", label: "Resolved" }
  ],

  staffStatuses: [
    "Under Review",
    "In Progress",
    "Resolved",
    "More Info Needed"
  ],

  itemStatuses: ["Available", "Claimed", "Returned", "Closed"],

  locationPresets: [
    "Classroom (enter number)",
    "Boys' Toilet",
    "Girls' Toilet",
    "Auditorium",
    "Library",
    "Lobby",
    "Other"
  ],

  categoryRules: {
    Electrical: /fan|light|bulb|switch|socket|power|ac\b|tube|wire|breaker/i,
    Cleaning: /toilet|dirty|unclean|clean|smell|dustbin|garbage|wash|trash|stain/i,
    Plumbing: /tap|water|leak|flush|pipe|drain|sink|overflow/i,
    Furniture: /bench|desk|chair|board|door|window|hinge|lock|table/i,
    "IT / Network": /projector|wifi|computer|network|pc\b|internet|printer|speaker|mic/i
  },

  defaultCampus: {
    wings: [
      {
        name: "Wing A",
        floors: [
          { name: "Floor 1", locations: ["Classroom (enter number)", "Boys' Toilet", "Girls' Toilet", "Lobby", "Other"] },
          { name: "Floor 2", locations: ["Classroom (enter number)", "Boys' Toilet", "Girls' Toilet", "Other"] },
          { name: "Floor 3", locations: ["Classroom (enter number)", "Boys' Toilet", "Girls' Toilet", "Other"] },
          { name: "Auditorium", locations: ["Auditorium", "Lobby", "Boys' Toilet", "Girls' Toilet", "Other"] }
        ]
      },
      {
        name: "Wing B",
        floors: [
          { name: "Floor 1", locations: ["Classroom (enter number)", "Boys' Toilet", "Girls' Toilet", "Lobby", "Other"] },
          { name: "Floor 2", locations: ["Classroom (enter number)", "Boys' Toilet", "Girls' Toilet", "Other"] },
          { name: "Floor 3", locations: ["Classroom (enter number)", "Boys' Toilet", "Girls' Toilet", "Other"] }
        ]
      },
      {
        name: "Wing C",
        floors: [
          { name: "Floor 1 (Library)", locations: ["Library", "Classroom (enter number)", "Boys' Toilet", "Girls' Toilet", "Lobby", "Other"] },
          { name: "Floor 2", locations: ["Classroom (enter number)", "Boys' Toilet", "Girls' Toilet", "Other"] },
          { name: "Floor 4 (Auditorium)", locations: ["Auditorium", "Lobby", "Boys' Toilet", "Girls' Toilet", "Other"] }
        ]
      }
    ]
  },

  // Clearly labelled demo accounts for local testing
  demoUsers: {
    "9000000001": {
      mobile: "9000000001",
      name: "Demo Admin",
      role: "admin",
      approved: true,
      isDemo: true
    },
    "9000000002": {
      mobile: "9000000002",
      name: "Demo Coordinator",
      role: "coordinator",
      approved: true,
      isDemo: true
    },
    "9000000003": {
      mobile: "9000000003",
      name: "Demo Maintenance Staff",
      role: "staff",
      approved: true,
      isDemo: true
    }
  }
};
