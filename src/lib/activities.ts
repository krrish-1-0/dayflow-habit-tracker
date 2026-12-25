/** The user's named activities, grouped cleanly with a restrained neutral + emerald palette. */

export type GroupId = "fitness" | "health" | "focus" | "business" | "learning" | "life" | "drift";

export interface PresetActivity {
  name: string;
  color: string;
  group: GroupId;
}

export const GROUP_META: Record<GroupId, { label: string; color: string }> = {
  fitness: { label: "Fitness", color: "#059669" },
  health: { label: "Health", color: "#059669" },
  focus: { label: "Digital discipline", color: "#059669" },
  business: { label: "Business", color: "#059669" },
  learning: { label: "Learning", color: "#059669" },
  life: { label: "Life & rest", color: "#64748b" },
  drift: { label: "Drift", color: "#71717a" },
};

export const GROUP_ORDER: GroupId[] = ["fitness", "health", "focus", "business", "learning", "life", "drift"];

export const PRESET_ACTIVITIES: PresetActivity[] = [
  { name: "Gym", color: "#059669", group: "fitness" },
  { name: "Home Exercise", color: "#059669", group: "fitness" },
  { name: "Martial Arts", color: "#059669", group: "fitness" },
  { name: "Walk", color: "#059669", group: "fitness" },

  { name: "Pranayama", color: "#059669", group: "health" },
  { name: "Kegel Exercise", color: "#059669", group: "health" },

  { name: "No-Phone Work", color: "#059669", group: "focus" },
  { name: "No-Phone Time", color: "#059669", group: "focus" },

  { name: "Business Work", color: "#059669", group: "business" },
  { name: "Business Time", color: "#059669", group: "business" },

  { name: "Book Reading", color: "#059669", group: "learning" },
  { name: "MBA Learning", color: "#059669", group: "learning" },
  { name: "Skill Learning", color: "#059669", group: "learning" },
  { name: "Research", color: "#059669", group: "learning" },
  { name: "Investigation", color: "#059669", group: "learning" },

  { name: "Enjoy Time", color: "#64748b", group: "life" },
  { name: "Relax Time", color: "#64748b", group: "life" },
  { name: "Free Time", color: "#64748b", group: "life" },

  { name: "Waste Time", color: "#71717a", group: "drift" },
];

const LOOKUP = new Map(PRESET_ACTIVITIES.map((a) => [a.name.toLowerCase(), a]));

export function presetFor(name: string): PresetActivity | null {
  return LOOKUP.get(name.toLowerCase().trim()) ?? null;
}

/** Groups where MORE is worse — delta colors are inverted for these. */
export const INVERTED_GROUPS = new Set<GroupId>(["drift"]);

export function isInverted(name: string): boolean {
  const p = presetFor(name);
  return p ? INVERTED_GROUPS.has(p.group) : false;
}
