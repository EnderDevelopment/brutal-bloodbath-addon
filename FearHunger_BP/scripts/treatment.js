// Treatment: splints, water cleaning, bandages, healing ticks, infection.
import { LIMBS, saveState, announce } from "./limbs.js";

const HEAL_TICKS = 100; // 5s
const BLEED_DMG = 1;    // per tick batch when bleeding
const INFECT_CHANCE = 0.35;

// Called from the main tick loop.
export function tickTreatment(player, state) {
  let bleeding = false;
  let changed = false;
  for (const id in state.limbs) {
    const l = state.limbs[id];
    if (l.severed) {
      if (!l.bandaged) bleeding = true;
      continue; // severed limbs never heal
    }
    // Bleeding from untreated cuts
    if (l.cut && !l.bandaged) bleeding = true;

    // Infection: dirty open wounds
    if (l.cut && !l.cleaned && !l.bandaged && Math.random() < INFECT_CHANCE / (HEAL_TICKS * 20)) {
      if (!l.infected && Math.random() < 0.002) {
        l.infected = true; l.inflamed = true;
        announce(player, `§5Your wound on the ${id.replace(/_/g, " ")} got §lINFECTED§r§5!`);
        changed = true;
      }
    }

    // Healing
    if (l.hp < 100) {
      l.healTimer++;
      let rate = 1;
      if (l.lesion) rate = 2;              // lesions heal on their own
      if (l.splinted && l.broken) rate = 3; // splints fix broken bones over time
      if (l.infected) rate = -1;            // infected wounds get worse
      if (l.inflamed) rate = Math.min(rate, 1);
      l.hp = Math.min(100, l.hp + rate);
      l.healTimer = 0;
      changed = true;
      if (l.broken && l.splinted && l.hp >= 100) {
        l.broken = false; l.splinted = false;
        announce(player, `§aYour ${id.replace(/_/g, " ")} has healed!`);
      }
      if (l.lesion && l.hp >= 100) l.lesion = false;
    }
  }
  if (bleeding) {
    const h = player.getComponent("minecraft:health");
    if (h && h.currentValue > 1) h.setCurrentValue(Math.max(1, h.currentValue - BLEED_DMG));
    player.onScreenDisplay.setActionBar("§4You are §lBLEEDING§r§4! Bandage or cauterize the wound!");
  }
  if (changed || bleeding) return true;
  return false;
}

function treatAnnounce(player, msg) {
  player.onScreenDisplay.setActionBar(msg);
}

// Item usage on self: splint, bandage, water bottle.
export function useTreatmentItem(player, item, state) {
  const id = item.typeId;
  // Target limb: the one examined in the health menu (fh_target), else worst limb.
  let target = player.getDynamicProperty("fh_target");
  if (!target || !state.limbs[target]) {
    // pick most damaged treatable limb
    let best = null;
    for (const lid in state.limbs) {
      const l = state.limbs[lid];
      if (l.severed) continue;
      if (!best || l.hp < state.limbs[best].hp) best = lid;
    }
    target = best;
  }
  const l = state.limbs[target];
  const tname = target.replace(/_/g, " ");

  if (id === "minecraft:stick" && l.broken && !l.splinted) {
    l.splinted = true;
    announce(player, `§aSplint applied to ${tname}. Keep it still and it will heal.`);
    saveState(player, state);
    return true;
  }
  if (id === "minecraft:potion" || id === "minecraft:water_bucket") {
    if (l.cut && !l.cleaned) {
      l.cleaned = true;
      treatAnnounce(player, `§b${tname} cleaned. Now bandage it.`);
      saveState(player, state);
      return true;
    }
    treatAnnounce(player, `§7Nothing to clean on ${tname}.`);
    return false;
  }
  if (id === "minecraft:string" || id === "minecraft:white_wool" || id === "minecraft:paper") {
    const isSevered = l.severed;
    if (l.cut || isSevered) {
      if (l.cut && !l.cleaned) {
        treatAnnounce(player, `§cClean the wound with water before bandaging ${tname}!`);
        return true;
      }
      l.bandaged = true;
      treatAnnounce(player, `§aBandage applied to ${tname}. Bleeding stopped.`);
      saveState(player, state);
      return true;
    }
    announce(player, `§7No wound to bandage on ${tname}.`);
    return false;
  }
  return false;
}
