import type { DashboardData, Event, Profile } from "./types";

const created_at = "2026-12-01T12:00:00Z";
const person = (
  id: string,
  name: string,
  headline: string,
  interests: string[],
  goals: string[],
): Profile => ({
  id,
  name,
  headline,
  interests,
  networking_goals: goals,
  bio: "Always up for a thoughtful conversation and meeting people who care about what they make.",
  onboarded: true,
  created_at,
});

export const demoPeople: Profile[] = [
  person(
    "demo-you",
    "Alex Morgan",
    "Product designer · Making good things with good people",
    ["Design", "Startups", "Community"],
    ["Find collaborators", "Meet my community"],
  ),
  person(
    "demo-maya",
    "Maya Chen",
    "Founder at Common Ground",
    ["Startups", "Sustainability", "Community"],
    ["Find collaborators"],
  ),
  person(
    "demo-jordan",
    "Jordan Williams",
    "Creative developer · Independent",
    ["Design", "Creative coding", "Music"],
    ["Meet my community"],
  ),
  person(
    "demo-priya",
    "Priya Shah",
    "Product lead at Daylight",
    ["Product", "Startups", "Mentorship"],
    ["Share what I know"],
  ),
  person(
    "demo-sam",
    "Sam Rivera",
    "Brand designer & very good listener",
    ["Design", "Photography", "Coffee"],
    ["Find collaborators"],
  ),
  person(
    "demo-noah",
    "Noah Park",
    "Software engineer at Fern",
    ["Open source", "Startups", "Climbing"],
    ["Make new friends"],
  ),
  person(
    "demo-amara",
    "Amara Okafor",
    "Community builder at The Social Club",
    ["Community", "Writing", "Coffee"],
    ["Meet my community"],
  ),
];

export function getDemoData(): DashboardData {
  const upcoming = (days: number, hour: number) => {
    const date = new Date();
    date.setUTCDate(date.getUTCDate() + days);
    date.setUTCHours(hour, 0, 0, 0);
    return date.toISOString();
  };
  const events: Event[] = [
    {
      id: "demo-builders",
      title: "The builders’ social",
      description:
        "Big ideas. Small talk optional. An easygoing evening for founders, makers, and the wonderfully curious. Grab a drink, share what you’re working on, and find a few people you’ll be glad you met. No pitches required.",
      location: "The Well, Toronto",
      starts_at: upcoming(3, 23),
      category: "Tech & startups",
      cover_style: "coral",
      duration_minutes: 120,
      created_at,
    },
    {
      id: "demo-design",
      title: "Good people, great design",
      description:
        "A little inspiration, a lot of good company. Join designers, creatives, and people who see the world a little differently for an evening of stories and new connections. Come as you are.",
      location: "West Queen West, Toronto",
      starts_at: upcoming(6, 23),
      category: "Design & creative",
      cover_style: "lilac",
      duration_minutes: 90,
      created_at,
    },
    {
      id: "demo-coffee",
      title: "Coffee & new connections",
      description:
        "Your next good conversation might be one coffee away. Start your weekend with a relaxed meetup for people from all walks of working life. First-timers and solo arrivals are especially welcome.",
      location: "Pilot Coffee, Toronto",
      starts_at: upcoming(9, 15),
      category: "Community",
      cover_style: "sage",
      duration_minutes: 90,
      created_at,
    },
  ];
  return {
    userId: "demo-you",
    profile: demoPeople[0],
    events,
    people: demoPeople,
    connections: [],
    attendance: [
      ...demoPeople
        .slice(1, 6)
        .map((p) => ({
          event_id: "demo-builders",
          profile_id: p.id,
          created_at,
        })),
      ...demoPeople
        .slice(2, 6)
        .map((p) => ({
          event_id: "demo-design",
          profile_id: p.id,
          created_at,
        })),
      ...[demoPeople[1], demoPeople[4], demoPeople[6]].map((p) => ({
        event_id: "demo-coffee",
        profile_id: p.id,
        created_at,
      })),
    ],
  };
}
