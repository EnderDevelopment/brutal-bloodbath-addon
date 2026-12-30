// Health menu: per-limb view with colored bars and status text.
// Navigation is done in chat: !fh or !saude opens, numbers pick a limb.
import { LIMBS, getState, saveState, statusList, hpBarColor, announce } from "./limbs.js";
import { tickTreatment, useTreatmentItem } from "./treatment.js";
import { applyHit } from "./combat.js";
import { parseWeapon, canUse } from "./weapons.js";import { world, system } from "@minecraft/server";

const stateByPlayer = new Map();

function bar(hp) {
  const color = hpBarColor(hp);
  const n = Math.round(hp / 10);
  return `${color}${"|".repeat(n)}§7${"|".repeat(10 - n)}§r ${color}${Math.round(hp)}%`;
}

function overview(player, state) {
  const lines = [
    "§8==§r §cFear & Hunger: Limbs§r §8==§r"
  ];
  for (const l of LIMBS) {
    const limb = state.limbs[l.id];
    const sts = statusList(limb);
    lines.push(`${l.name}: ${bar(limb.hp)} ${sts.length ? sts.join(" ") : ""}`);
  }
  lines.push("§7Use §f!fh <number>§7 to examine a limb:");
  LIMBS.forEach((l, i) => { if (i % 3 === 0) lines.push(`§7${LIMBS.slice(i, i + 3).map((x, j) => `${i + j + 1}.${x.name}`).join("  ")}`); });
  lines.push("§7Heal: stick=splint, water=clean, wool/paper=bandage");
  player.sendMessage(lines.join("\n"));
}

function examine(player, state, index) {
  const l = LIMBS[index];
  if (!l) return;
  const limb = state.limbs[l.id];
  player.setDynamicProperty("fh_target", l.id); // treatments act on this limb
  const sts = statusList(limb);
  const notes = [];
  if (limb.broken) notes.push(limb.splinted ? "§aSplinted§r §7- healing" : "§eNeeds a splint (stick)§r");
  if (limb.severed) notes.push("§4Permanent loss. Bandaged: " + (limb.bandaged ? "§ayes" : "§cNO - bleeding!") + "§r");
  if (limb.cut) notes.push(limb.bandaged ? "§aBandaged§r" : (limb.cleaned ? "§bCleaned - bandage it (wool)§r" : "§cDirty open wound - clean with water!§r"));
  if (limb.lesion) notes.push("§7Lesion - heals with rest§r");
  if (limb.infected) notes.push("§5Infected - heals slower and worsens§r");
  player.sendMessage([
    `§8== §fExamining: ${l.name} §8==`,
    ` ${bar(limb.hp)}`,
    ` Status: ${sts.length ? sts.join(", ") : "§aHealthy"}`,
    ...notes.map(n => " " + n)
  ].join("\n"));
}

export function registerHealthSystem() {
  world.afterEvents.playerSpawn.subscribe(({ player }) => {
    if (!stateByPlayer.has(player.id)) {
      stateByPlayer.set(player.id, getState(player));
    }
  });

  // Chat commands
  world.beforeEvents.chatSend.subscribe((ev) => {
    const msg = ev.message.trim();
    if (!msg.startsWith("!fh") && !msg.startsWith("!saude")) return;
    ev.cancel = true;
    const player = ev.sender;
    const state = stateByPlayer.get(player.id) || getState(player);
    const parts = msg.split(/\s+/);
    if (parts[1]) {
      const idx = parseInt(parts[1]) - 1;
      if (!isNaN(idx)) {
        examine(player, state, idx);
        return;
      }
    }
    overview(player, state);
  });

  // Item use: treatments + weapon requirement check
  world.afterEvents.itemUse.subscribe((ev) => {
    const { source: player, itemStack: item } = ev;
    if (!player || player.typeId !== "minecraft:player") return;
    const state = stateByPlayer.get(player.id) || getState(player);

    if (["minecraft:stick", "minecraft:potion", "minecraft:water_bucket", "minecraft:string", "minecraft:white_wool", "minecraft:paper"].includes(item.typeId)) {
      if (useTreatmentItem(player, item, state)) {
        stateByPlayer.set(player.id, state);
      }
      return;
    }

    // Weapon requirement check feedback (blocking happens in damage hook)
    const w = parseWeapon(item);
    if (w) {
      const chk = canUse(player, w);
      if (!chk.ok) {
        player.sendMessage(`§cYou lack the stats to wield ${w.name}: ${chk.missing.join(", ")}.`);
      } else if (w.hands === 2 && player.getComponent("minecraft:equippable")?.getEquipment("Offhand")) {
        player.sendMessage(`§c${w.name} is two-handed: empty your offhand!`);
      }
    }
  });

  // Damage hook
  world.afterEvents.entityHurt.subscribe(({ hurtEntity, damage, cause }) => {
    const st = stateByPlayer.get(hurtEntity.id) || getState(hurtEntity);
    if (hurtEntity.typeId === "minecraft:player") {
      const map = { entityAttack: "attack", fall: "fall", projectile: "attack", entityExplosion: "attack" };
      if (!map[cause]) return;
      let type = "BLUNT";
      const dmgSource = hurtEntity.lastDamageSource && hurtEntity.lastDamageSource.damagingEntity;
      if (cause === "entityAttack" && dmgSource && dmgSource.getComponent) {
        const eq = dmgSource.getComponent("minecraft:equippable");
        const held = eq && eq.getEquipment("Mainhand");
        const heldItem = held && held.typeId ? held : null;
        type = heldItem ? (parseWeapon(heldItem)?.type || "BLUNT") : "BLUNT";
      }
      if (cause === "projectile") type = "CUT";
      if (cause === "entityExplosion") type = "BLUNT";
      if (cause === "fall") applyHit(hurtEntity, damage, "BLUNT", "fall");
      else applyHit(hurtEntity, damage, type, "attack");
      stateByPlayer.set(hurtEntity.id, st);
    } else if (["minecraft:zombie", "minecraft:skeleton", "minecraft:spider", "minecraft:creeper"].includes(hurtEntity.typeId)) {
      // Hostile mobs get limb damage too (severed/broken side effects via weakness/slowness)
      applyHit(hurtEntity, damage, "BLUNT", "attack");
      const l = st.limbs;
      const sev = Object.values(l).filter(x => x.severed).length;
      const brk = Object.values(l).filter(x => x.broken).length;
      if (sev > 0) hurtEntity.addEffect("weakness", 200, { amplifier: Math.min(4, sev), showParticles: false });
      if (brk > 0) hurtEntity.addEffect("slowness", 200, { amplifier: Math.min(4, brk), showParticles: false });
    }
  });

  // Main loop
  system.runInterval(() => {
    for (const player of world.getAllPlayers()) {
      const state = stateByPlayer.get(player.id);
      if (!state) continue;
      if (tickTreatment(player, state)) saveState(player, state);
    }
  }, 20);
}
