// Limb definitions, per-entity limb state and persistence.
import { world } from "@minecraft/server";

// All 11 limbs, with display names and a group for armor mapping.
export const LIMBS = [
  { id: "head", name: "Head", group: "head" },
  { id: "torso", name: "Torso", group: "chest" },
  { id: "arm_r", name: "Right Arm", group: "chest" },
  { id: "arm_l", name: "Left Arm", group: "chest" },
  { id: "hand_r", name: "Right Hand", group: "chest" },
  { id: "hand_l", name: "Left Hand", group: "chest" },
  { id: "leg_r", name: "Right Leg", group: "legs" },
  { id: "leg_l", name: "Left Leg", group: "legs" },
  { id: "foot_r", name: "Right Foot", group: "feet" },
  { id: "foot_l", name: "Left Foot", group: "feet" }
];

export const SEVER_HP = 100;   // limb HP reaching 0 by a cutting hit -> severed
export const BREAK_HP = 100;   // limb HP reaching 0 by an impact hit -> broken

// Wound flags per limb:
// cut (bleeding open wound), lesion (soft tissue), broken, severed,
// inflamed, infected, splinted, bandaged, cleaned
export function defaultState() {
  const limbs = {};
  for (const l of LIMBS) {
    limbs[l.id] = {
      hp: 100,
      cut: false, lesion: false, broken: false, severed: false,
      inflamed: false, infected: false,
      splinted: false, bandaged: false, cleaned: false,
      healTimer: 0
    };
  }
  return { limbs, stats: { str: 0, dex: 0, int: 0 } };
}

export function getState(entity) {
  try {
    const raw = entity.getDynamicProperty("fh_state");
    if (raw) {
      const st = JSON.parse(raw);
      // Merge for forward compatibility
      const def = defaultState();
      for (const id of Object.keys(def.limbs)) {
        st.limbs[id] = Object.assign(def.limbs[id], st.limbs[id] || {});
      }
      st.stats = Object.assign(def.stats, st.stats || {});
      return st;
    }
  } catch (e) { /* corrupted state -> reset */ }
  const st = defaultState();
  saveState(entity, st);
  return st;
}

export function saveState(entity, state) {
  try {
    entity.setDynamicProperty("fh_state", JSON.stringify(state));
  } catch (e) { /* unloaded entity */ }
}

// Color bucket for the health menu.
export function hpColor(hp) {
  if (hp >= 50) return "§a"; // green  50..100
  if (hp >= 15) return "§6"; // orange 15..49
  return "§c";               // red    1..14
}

// Full bar colors used by the menu per spec:
// green 100%, yellow 90-50%* (spec), orange 49-15%, red 14-1%.
export function hpBarColor(hp) {
  if (hp >= 100) return "§a";
  if (hp >= 50) return "§e";
  if (hp >= 15) return "§6";
  return "§c";
}

export function statusList(l) {
  const s = [];
  if (l.severed) s.push("§4Severed§r");
  if (l.broken) s.push("§6Broken§r");
  if (l.infected) s.push("§5Infected§r");
  if (l.inflamed) s.push("§cInflamed§r");
  if (l.cut) s.push("§7Cut/Bleeding§r");
  if (l.lesion) s.push("§8Lesioned§r");
  return s;
}

export function announce(entity, msg) {
  if (entity.typeId === "minecraft:player") {
    entity.onScreenDisplay.setActionBar(msg);
  }
}
