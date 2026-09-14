/** The user's named activities, each with a fixed color and group. */

export type GroupId = "fitness" | "health" | "focus" | "business" | "learning" | "life" | "drift";

export interface PresetActivity {
  name: string;
  color: string;
  group: GroupId;
}

export const GROUP_META: Record<GroupId, { label: string; color: string }> = {
  fitness: { label: "Fitness", color: "#f97316" },
  health: { label: "Health", color: "#22c55e" },
  focus: { label: "Digital discipline", color: "#06b6d4" },
  business: { label: "Business", color: "#3b82f6" },
  learning: { label: "Learning", color: "#8b5cf6" },
  life: { label: "Life & rest", color: "#eab308" },
  drift: { label: "Drift", color: "#71717a" },
};

export const GROUP_ORDER: GroupId[] = ["fitness", "health", "focus", "business", "learning", "life", "drift"];

export const PRESET_ACTIVITIES: PresetActivity[] = [
  { name: "Gym", color: "#f97316", group: "fitness" },
  { name: "Home Exercise", color: "#fb923c", group: "fitness" },
  { name: "Martial Arts", color: "#ef4444", group: "fitness" },
  { name: "Walk", color: "#f59e0b", group: "fitness" },

  { name: "Pranayama", color: "#22c55e", group: "health" },
  { name: "Kegel Exercise", color: "#10b981", group: "health" },

  { name: "No-Phone Work", color: "#06b6d4", group: "focus" },
  { name: "No-Phone Time", color: "#0891b2", group: "focus" },

  { name: "Business Work", color: "#3b82f6", group: "business" },
  { name: "Business Time", color: "#2563eb", group: "business" },

  { name: "Book Reading", color: "#8b5cf6", group: "learning" },
  { name: "MBA Learning", color: "#7c3aed", group: "learning" },
  { name: "Skill Learning", color: "#a855f7", group: "learning" },
  { name: "Research", color: "#6366f1", group: "learning" },
  { name: "Investigation", color: "#0ea5e9", group: "learning" },

  { name: "Enjoy Time", color: "#f59e0b", group: "life" },
  { name: "Relax Time", color: "#eab308", group: "life" },
  { name: "Free Time", color: "#fbbf24", group: "life" },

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
