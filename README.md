# Cell Block Party! (CHEM 1A Chapter 10: Solids and Unit Cells)

Study game for CHEM 1A, matched to OpenStax *Chemistry 2e* 10.5 (The Solid State of Matter) and 10.6 (Lattice Structures in Crystalline Solids). Questions are original; the skills and difficulty follow Tro, *Chemistry: A Molecular Approach* 6e, Chapter 13 (no test-bank items copied). Live at https://itsdrdan.github.io/solids/ (after it is published).

Current version: 1.0

- 1.0 (2026-12-08): first version.

- `index.html`: the whole game (standalone), built from `Study Games/game-template.html` with the Crystal Field Day! engine. Loads the shared `chemparse.v2.js`, `tour.v2.js`, `games/track.js`, `present.js`, `icons.js`, `embed.js` (Canvas height + `ddView`) and `party.v1.js`.
- Modes:
  - 🧂 Types of Solids: classify ionic, metallic, covalent network and molecular solids; match a property description to a type; highest and lowest melting point; ionic melting points from charge and size; why salts shatter, metals bend, graphite conducts; crystalline vs. amorphous; crystal defects (drawn); forms of carbon; n- and p-type doping.
  - 🧊 Cell Builder: a 3-D unit cell you drag to turn (Space-filling toggle, tap an atom to see its 1/8, 1/4, 1/2 or 1 share). Name the cubic cell, count atoms per cell (11 arrangements), coordination number, where atoms touch, a vs. r, packing efficiency, shared atoms, ABAB vs. ABCABC closest packing.
  - 🧮 Cell Math: edge ↔ radius, density from radius, radius from density, identify the metal, atoms per cell (which cubic cell) from density, mass of one cell. 23 metals whose radii match their real densities. Typed answers, 3 sig figs; common mistakes (wrong cell relation, pm not converted to cm, wrong atoms per cell) get their own message.
  - ⚛️ Ionic Crystals: formula from a 3-D unit cell (NaCl, MgO, KBr, CsCl, ZnS, CaF₂, Li₂O, Cu₂O, ReO₃, rutile TiO₂, SrTiO₃, Cu₃Au), coordination numbers, naming rock salt / CsCl / zinc blende / fluorite, counting holes, formula from holes filled, fraction of holes filled, radius ratio rule, ionic edge lengths and densities.
  - 📡 X-ray Lab: a Bragg slider (drag θ until the two reflected waves line up; the extra path 2d sin θ is shown and the detector glows), find θ, d or λ with nλ = 2d sin θ, atomic radius from diffraction, interference and Bragg trends.
  - 🎯 Skill Check: 10 questions (2 types, 2 builder, 3 math, 2 ionic, 1 X-ray) and a study plan.
- Every question has a 💡 hint, a why-explanation and a reason for each wrong choice. Hints link to the closest Dr. Dan video or the OpenStax section.
- Deep links: `?mode=types|build|math|ionic|xray|quiz`.
- Tests: `node tools/check.js [n]` loads the CORE block and re-derives every keyed answer with its own code, reading the numbers back out of each prompt (≈89,000 checks at n = 1500).

Game design and chemistry by ItsDrDan. Code written with AI assistance (Claude) and checked by the author. © ItsDrDan, all rights reserved; free to play, reuse by permission only (see LICENSE).
