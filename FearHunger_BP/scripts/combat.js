// Wound application: sever, break, cuts, lesions, bleeding.
import { LIMBS, SEVER_HP, BREAK_HP, getState, saveState, announce } from "./limbs.js";
import { damageClass, armorProtection } from "./weapons.js";

// Weighted random limb pick per damage class.
// Fall damage -> legs/feet. Magic -> torso/head favored.
export function pickLimb(type) {
  const table = {
    CUT:    { head: 8, torso: 22, arm_r: 10, arm_l: 10, hand_r: 7, hand_l: 7, leg_r: 10, leg_l: 10, foot_r: 8, foot_l: 8 },
    BLUNT:  { head: 12, torso: 25, arm_r: 8, arm_l: 8, hand_r: 6, hand_l: 6, leg_r: 12, leg_l: 12, foot_r: 5, foot_l: 5 },
    MAGIC:  { head: 10, torso: 30, arm_r: 8, arm_l: 8, hand_r: 5, hand_l: 5, leg_r: 8, leg_l: 8, foot_r: 3, foot_l: 3 },
    HOLY:   { head: 8, torso: 28, arm_r: 8, arm_l: 8, hand_r: 5, hand_l: 5, leg_r: 9, leg_l: 9, foot_r: 4, foot_l: 4 },
    CURSED: { head: 12, torso: 24, arm_r: 9, arm_l: 9, hand_r: 6, hand_l: 6, leg_r: 10, leg_l: 10, foot_r: 7, foot_l: 7 }
  };
  const weights = table[type] || table.BLUNT;
  let total = 0;
  for (const k in weights) total += weights[k];
  let r = Math.random() * total;
  for (const k in weights) {
    r -= weights[k];
    if (r <= 0) return LIMBS.find(l => l.id === k);
  }
  return LIMBS[1];
}

// Damage passed here is the hit's raw damage scaled for limb HP.
export function applyHit(entity, dmg, type, cause) {
  const st = getState(entity);

  // Fall damage always hits a random leg or foot.
  let limb;
  if (cause === "fall") {
    const legs = LIMBS.filter(l => ["leg_r", "leg_l", "foot_r", "foot_l"].includes(l.id));
    limb = legs[Math.floor(Math.random() * legs.length)];
    type = "BLUNT";
  } else {
    limb = pickLimb(type);
  }

  const l = st.limbs[limb.id];
  const prot = entity.typeId === "minecraft:player" ? armorProtection(entity, limb.group) : 0;
  const dealt = Math.max(1, Math.round(dmg * 3 * (1 - prot)));

  if (l.severed) {
    announce(entity, `§4Your ${limb.name.toLowerCase()} is already severed!`);
    return;
  }

  l.hp = Math.max(0, l.hp - dealt);

  // Armor can downgrade a sever/break into a lesser wound.
  if (l.hp <= 0) {
    if (type === "CUT" || type === "CURSED") {
      if (prot >= 0.5 && Math.random() < prot) {
        l.hp = 15; l.cut = true;
        announce(entity, `§cYour armor deflected it: ${limb.name.toLowerCase()} §7(cut, bleeding)`);
        saveState(entity, st);
        return;
      }
      l.severed = true;
      l.cut = true; // bleeding stump until bandaged
      announce(entity, `§4§lSEVERED§r§4: your ${limb.name.toLowerCase()} was cut off! Bandage it NOW!`);
      // Side effects
      if (limb.id.startsWith("leg") || limb.id.startsWith("foot")) entity.addEffect("slowness", 999999, { amplifier: 2, showParticles: false });
      if (limb.id.startsWith("arm") || limb.id.startsWith("hand")) entity.addEffect("mining_fatigue", 999999, { amplifier: 1, showParticles: false });
    } else {
      if (prot >= 0.5 && Math.random() < prot) {
        l.hp = 20; l.lesion = true;
        announce(entity, `§eYour armor absorbed the blow: ${limb.name.toLowerCase()} §7(lesion)`);
        saveState(entity, st);
        return;
      }
      l.broken = true;
      announce(entity, `§6§lBROKEN§r§6: your ${limb.name.toLowerCase()} is broken! Use a splint.`);
      if (limb.id.startsWith("leg") || limb.id.startsWith("foot")) entity.addEffect("slowness", 999999, { amplifier: 1, showParticles: false });
      if (limb.id === "head") entity.addEffect("nausea", 200, { amplifier: 0 });
    }
  } else if (l.hp < 50 && (type === "CUT" || type === "CURSED")) {
    if (!l.cut && !l.lesion && Math.random() < 0.5) {
      l.cut = true;
      announce(entity, `§cYour ${limb.name.toLowerCase()} is cut and bleeding! Clean it with water.`);
    }
  } else if (l.hp < 60 && type === "BLUNT" && !l.lesion && Math.random() < 0.4) {
    l.lesion = true;
    announce(entity, `§eYour ${limb.name.toLowerCase()} is lesioned. It heals with rest.`);
  }
  saveState(entity, st);
}
