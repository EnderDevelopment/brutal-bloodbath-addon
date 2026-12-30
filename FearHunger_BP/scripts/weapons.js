// Weapons: requirements, one/two-handed handling and damage classes.
// A weapon's requirements are written in its item lore, e.g.:
//   FH: STR 10 | DEX 6 | INT 0 | HANDS 2 | CUT
// HANDS 2 = two-handed. CUT / BLUNT / MAGIC / HOLY / CURSED = damage class.
export function parseWeapon(item) {
  if (!item) return null;
  const lore = item.getLore();
  let req = null;
  for (const line of lore) {
    if (line.startsWith("FH:")) {
      const grab = (key) => {
        const m = line.match(new RegExp(key + "\\s+(\\d+)", "i"));
        return m ? parseInt(m[1]) : 0;
      };
      const handsM = line.match(/HANDS\s+(\d)/i);
      const typeM = line.match(/\b(CUT|BLUNT|MAGIC|HOLY|CURSED)\b/i);
      req = {
        str: grab("STR"), dex: grab("DEX"), int: grab("INT"),
        hands: handsM ? parseInt(handsM[1]) : 1,
        type: typeM ? typeM[1].toUpperCase() : "CUT",
        name: item.typeId.replace(/^minecraft:/, "").replace(/_/g, " ")
      };
    }
  }
  return req;
}

export function canUse(player, weapon) {
  if (!weapon) return { ok: true, missing: [] };
  const missing = [];
  if (player.level < weapon.str) missing.push(`STR ${weapon.str}`);
  if (player.level < weapon.dex) missing.push(`DEX ${weapon.dex}`);
  if (player.level < weapon.int) missing.push(`INT ${weapon.int}`);
  return { ok: missing.length === 0, missing };
}

// Damage class of the held item: used to pick wound effects.
export function damageClass(player) {
  const eq = player.getComponent("minecraft:equippable");
  if (!eq) return "BLUNT";
  const main = eq.getEquipment("Mainhand");
  const w = parseWeapon(main);
  if (w) return w.type;
  // Vanilla fallback: swords and axes cut, everything else is blunt.
  if (main) {
    const id = main.typeId;
    if (/_sword|_knife|_dagger|shears|arrow/.test(id)) return "CUT";
    if (/_axe|_pickaxe|_shovel|_hoe/.test(id)) return "BLUNT";
    if (/trident/.test(id)) return "CUT";
  }
  return "BLUNT";
}

// Armor protection: reduces sever/break chance for the hit limb group.
// Returns a protection value 0..1.
export function armorProtection(player, group) {
  const eq = player.getComponent("minecraft:equippable");
  if (!eq) return 0;
  const slotMap = {
    head: "Head", chest: "Chest", legs: "Legs", feet: "Feet"
  };
  const slot = slotMap[group];
  if (!slot) return 0;
  const item = eq.getEquipment(slot);
  if (!item) return 0;
  const tier = /netherite/.test(item.typeId) ? 0.8
    : /diamond/.test(item.typeId) ? 0.65
    : /iron/.test(item.typeId) ? 0.5
    : /golden/.test(item.typeId) ? 0.4
    : /chainmail/.test(item.typeId) ? 0.4
    : /leather/.test(item.typeId) ? 0.25
    : 0.15;
  return tier;
}
