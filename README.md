# Fear & Hunger Limbs — Minecraft Bedrock Add-on

Fear & Hunger Limbs is a brutal, souls-inspired combat add-on for Minecraft Bedrock Edition that adds a full limb-based wound system to players and hostile mobs. Every hit can cut, break, lesion or even sever one of ten body parts, causing bleeding, infection, slowness, mining fatigue and nausea. Wounds must be cleaned with water, splinted with sticks and bandaged with wool, string or paper, while an armor-aware protection system can downgrade severing into lesser injuries. A hidden health menu (chat command `!fh` or `!saude`) shows colored per-limb health bars and status, and weapons can define stat requirements and damage classes through item lore.

## Install

1. Download the add-on pack (behavior pack folder `FearHunger_BP`).
2. Copy or move the `FearHunger_BP` folder into your world's `behavior_packs` directory (or import the `.mcaddon`/`.mcpack` file by double-clicking it).
3. In Minecraft Bedrock (engine version 1.26.40 or newer), open the world settings and activate the "Fear & Hunger Limbs" behavior pack for your world.
4. Enable the "Beta APIs" experiment for the world, since the add-on uses `@minecraft/server` 2.9.0.
5. (Optional) Activate a matching resource pack if one is provided; the core system works with the behavior pack alone.
6. Start or restart the world. The system initializes automatically when players spawn.

## Use

1. **Take damage normally.** When you are hit in melee, by a projectile, an explosion, or you take fall damage, the add-on rolls a limb based on the damage class (cut, blunt, magic, holy, cursed) and applies a wound. Fall damage always strikes a leg or foot.
2. **Watch the action bar.** Messages announce cuts, lesions, broken bones and severings, and warn you about bleeding.
3. **Open the health menu.** Type `!fh` (or `!saude`) in chat to see all limbs with colored HP bars and statuses. Type `!fh <number>` (for example `!fh 3`) to examine one limb and set it as the treatment target.
4. **Treat wounds:**
   - Broken limb: use a **stick** to apply a splint; it heals over time.
   - Cut/open wound: use a **water bottle** or **water bucket** to clean it.
   - Bleeding (cuts and severed stumps): bandage with **string**, **white wool** or **paper**. Cuts must be cleaned before bandaging. Severed limbs never heal.
   - Lesions heal on their own with rest; infected wounds worsen over time.
5. **Custom weapons with lore.** Add a lore line such as `FH: STR 10 | DEX 6 | INT 0 | HANDS 2 | CUT` to any item to define stat requirements, one/two-handed use and a damage class. Vanilla swords, axes, tridents, etc. are automatically classified. Two-handed weapons warn you when your offhand is occupied.
6. **Armor matters.** Armor tiers (leather to netherite) reduce the chance of severing or breaking the hit limb group and can downgrade severe wounds.
7. **Fight mobs strategically.** Zombies, skeletons, spiders and creepers also suffer limb damage; severed limbs weaken them and broken limbs slow them.

---

More Minecraft Bedrock add-on projects by EnderDevelopment: https://github.com/EnderDevelopment

Project page: https://dash.enderdevelopment.com/community/33ca2382-4465-4ed6-b824-ec661de058cf?utm_source=github&utm_medium=readme&utm_campaign=auto_publish&utm_content=33ca2382-4465-4ed6-b824-ec661de058cf
