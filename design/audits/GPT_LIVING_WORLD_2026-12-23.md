> Word for word, a proposal by GPT that the owner brought in on 2026-12-23. NOT AN INSTRUCTION and not a plan of record. What was taken, put off or refused, phase by phase: `design/REMAINING_WORK.md`, "GPT's directive".

# HUSHFALL — Living World and Final Polish Directive

## 0. Mission

Transform HUSHFALL into a world that appears to exist independently of the player. Preserve the speed, responsiveness, artistic identity and accessibility of the existing shooter while substantially increasing environmental credibility, emergent gameplay, physical interaction, horror and memorable discoveries.

Marrow Quay is the flagship implementation and proving ground. Successful reusable systems should subsequently propagate throughout both campaigns, with individually authored variations appropriate to each location.

### Engineering requirements

- Read AGENTS.md, ARCHITECTURE.md, PRODUCTION_LOG.md, the current design documents and relevant implementation before beginning.
- Audit existing functionality against this directive. Preserve successful implementations and extend them where appropriate.
- Maintain the existing JavaScript, Three.js, p5.js, p5.brush and procedural Web Audio architecture.
- Preserve deterministic gameplay simulation, fixed timesteps, replay compatibility and save integrity.
- Preserve established narrative canon, enemy identities, difficulty settings and movement mechanics.
- Maintain desktop, gamepad and mobile compatibility.
- Prefer inexpensive procedural animation, event-driven interactions, object pooling, instancing and distance-based simulation.
- Keep cosmetic simulation separate from authoritative gameplay simulation.
- Establish performance baselines before introducing additional systems.
- Follow existing authorization requirements for browser and GPU testing.
- Exercise independent engineering judgment. Improve or replace proposed implementation methods when a superior solution exists.
- Never silently discard a requested feature. Record omissions, substitutions and their reasoning.
- Avoid unnecessary dependencies, framework rewrites and architectural overengineering.

---

# PHASE 1 — Living Creatures

**Priority: Critical | Scope: All applicable levels**

## 1.1 Noncombat enemy behaviors

Implement contextual idle behaviors that communicate each creature's purpose, previous humanity and relationship to its surroundings.

| Creature | Suggested behaviors |
|---|---|
| Tollbearer | Remnants of former occupations, adjusting damaged clothing, examining hands, pulling ropes |
| Bellhand | Inspecting cradles, tuning bells, listening against surfaces |
| Gaunt | Scavenging debris, crawling beneath furniture, investigating remains |
| Drone-Gill | Inspecting vents, pipes, water and machinery |
| Chorister | Arranging lesser creatures, practicing synchronized movements |
| Sexton | Examining corpses, recovering discarded bells, tending damaged grafts |
| Warden-Graft | Inspecting entrances, guarding passages, examining structural damage |
| Cantor | Conducting silent rehearsals, directing nearby creatures, interacting with resonance equipment |

Requirements:

- Interrupt behaviors immediately when combat requires it.
- Select behaviors according to available surroundings.
- Prevent synchronized idle animation across unrelated creatures.
- Preserve existing combat detection and encounter balance unless deliberately revised.
- Allow some creatures to interact with one another.
- Avoid obvious repetitive animation loops.
- Ensure distant creatures consume minimal resources.

## 1.2 Residual humanity

Introduce rare, disturbing remnants of human behavior in appropriate grafted enemies.

- Attempting to remove a wedding ring.
- Straightening damaged work clothing.
- Reaching toward a familiar possession.
- Repeating an interrupted occupational movement.
- Briefly resisting the movement of a grafted limb.
- Attempting to comfort another captive.
- Protecting a personal possession.

Keep these moments uncommon, subtle and consistent with established lore.

## 1.3 Creature individuality

Introduce controlled visual variation within enemy archetypes.

- Clothing damage.
- Occupational accessories.
- Missing or damaged equipment.
- Graft placement variations.
- Minor posture and movement differences.
- Regional coloration and environmental contamination.
- Distinctive possessions belonging to former humans.

Maintain immediate recognition of enemy classes and attack telegraphs.

---

# PHASE 2 — Environmental Resonance

**Priority: Critical | Scope: Marrow Quay first, then applicable levels**

## 2.1 Bell propagation

Extend the existing bell system into an environmental event that propagates outward from its source.

Affected objects should react according to distance, material, mass and attachment.

- Water develops expanding disturbances.
- Hanging chains, hooks and ropes vibrate.
- Windows tremble.
- Dust falls from rafters.
- Small loose objects shift.
- Metal surfaces resonate.
- Discarded bells vibrate sympathetically.
- Hanging lamps sway.
- Captives react simultaneously.
- Grafted creatures briefly synchronize.
- Disturbed objects settle at different rates.

Preserve existing bell activation rules and combat readability.

## 2.2 Resonance interactions

Investigate and implement opportunities for players to exploit resonance deliberately.

- Shooting appropriate bells attracts nearby creatures.
- Striking different materials produces recognizable responses.
- Disabling resonance equipment interrupts connected environmental behavior.
- Nearby unsecured objects react to sufficiently powerful impacts.
- Certain enemy behaviors respond to false bell signals.

Establish consistent rules players can discover through experimentation. Prevent accidental encounter activation, progression locks and unlimited farming.

## 2.3 Narrative consistency

Ines cannot perceive the Hush itself.

She can perceive ordinary bells, environmental sound and physical vibration. Audit existing audio and environmental effects against this distinction.

---

# PHASE 3 — Connected Destruction

**Priority: High | Scope: Marrow Quay first, reusable globally**

## 3.1 Secondary consequences

Expand destruction beyond individual objects disappearing or dropping supplies.

| Player action | Expected consequence |
|---|---|
| Destroy hanging lamp | Lamp falls, impacts surroundings and removes its light |
| Sever crane cable | Suspended cargo falls and damages objects or creatures beneath it |
| Destroy supporting shelf | Supported objects collapse |
| Sever mooring rope | Unsecured boat drifts |
| Damage water pipe | Pressurized water escapes |
| Destroy electrical junction | Connected equipment loses power |
| Shoot wooden cover | Splinters and appropriate penetration |
| Destroy glass | Fragments scatter and remaining frame persists |
| Damage machinery | Machinery malfunctions, slows or stops |
| Destroy structural support | Attached lightweight components collapse |
| Strike hanging chains | Chains swing and produce localized sound |
| Shoot suitable containers | Contents escape according to their material |

## 3.2 Explosive environmental objects

Introduce context-appropriate explosive hazards.

- Fuel drums.
- Gas cylinders.
- Industrial pressure vessels.
- Volatile alien growths.
- Damaged electrical equipment.

Give different hazards distinct behaviors, warning signs, blast characteristics and chain reactions.

Avoid distributing identical explosive barrels throughout every environment.

## 3.3 Destruction safeguards

- Preserve mandatory progression routes.
- Protect essential keys, objectives and exits.
- Prevent debris from trapping players or enemies.
- Cap active fragments.
- Allow cosmetic debris to sleep or expire.
- Preserve meaningful destruction throughout the current level.
- Maintain save/load consistency for gameplay-relevant destruction.

---

# PHASE 4 — Environmental Storytelling

**Priority: Critical | Scope: Every level, individually authored**

## 4.1 Interrupted civilization

Make human environments communicate what happened immediately before the catastrophe.

Suggested Marrow Quay details:

- Fish-cleaning station with unfinished work.
- Ferry boarding gate swinging unattended.
- Abandoned cart that crashed through a storefront.
- Kettle boiling dry.
- Printing machinery continuing to produce customs forms.
- Half-painted boat with footprints leading away.
- Malfunctioning warehouse winch.
- Wet footprints terminating beneath a cradle.
- Unfinished meals appropriate to the location.
- Emergency barricades built in haste.
- Evidence of attempted evacuation.
- Work clothing hung beside abandoned equipment.
- Recently damaged doors showing which direction something forced entry.
- A barricade deliberately constructed to imprison people inside.

Every significant storytelling arrangement should communicate an event, relationship, occupation or consequence.

Avoid indiscriminate clutter and repetitive corpse placement.

## 4.2 Environmental continuity

- Match damage to the event that caused it.
- Connect machinery to plausible power sources.
- Give suspended equipment visible attachment points.
- Establish believable loading, storage and transportation routes.
- Place tools where people would actually use them.
- Establish consistent architecture and infrastructure.
- Give buildings recognizable functions.
- Differentiate residential, commercial, industrial, military and alien environments.

## 4.3 Human identity callbacks

Create selected environmental relationships between former inhabitants and grafted creatures.

Examples:

- A photograph of dockworkers whose recognizable clothing appears on nearby Tollbearers.
- A distinctive personal possession matching an abandoned workplace.
- A named locker containing evidence of its owner's occupation.
- A damaged prosthetic visible in both a personal photograph and a transformed enemy.
- A familiar object discovered in an increasingly alien environment.

Allow observant players to make these connections themselves.

---

# PHASE 5 — Living Harbour and Environmental Motion

**Priority: High | Scope: Marrow Quay and appropriate outdoor environments**

## 5.1 Water

- Independent boat movement.
- Vessel displacement and sinking disturbances.
- Ripples from impacts.
- Splashes scaled to object size and velocity.
- Foam around pilings and shorelines.
- Floating debris.
- Disturbed reflections.
- Water dripping from elevated structures.
- Barnacles, tide marks and waterline discoloration.
- Wake effects from moving objects.
- Submerged object visibility appropriate to water conditions.

## 5.2 Shared environmental forces

Implement a lightweight environmental wind system.

Apply consistent directional influence to:

- Flags.
- Clothing.
- Ropes.
- Smoke.
- Fire.
- Hanging signs.
- Loose paper.
- Appropriate vegetation.
- Surface water.
- Hanging equipment.

Allow local shelter and obstruction to reduce environmental movement.

## 5.3 Harbour activity

- Lighthouse beam sweeping through architecture.
- Mooring ropes alternating between tension and slack.
- Distant machinery operating intermittently.
- Unattended equipment cycling.
- Occasional distant environmental movement.
- Water interacting with damaged vessels.
- Mechanical structures responding to weather and resonance.
- Appropriate wildlife behavior, subject to narrative consistency.

## 5.4 Verticality

Expand Marrow Quay's vertical gameplay opportunities.

Investigate:

- Accessible warehouse rafters.
- Elevated loading platforms.
- Crane walkways.
- Rooftop shortcuts.
- Lighthouse access.
- Ship interiors.
- Suspended cargo platforms.
- Lower maintenance passages.
- Additional secret routes.
- Opportunities for enemies to attack from multiple elevations.

Preserve navigation clarity and existing movement capabilities. Verticality should create meaningful tactical choices and discoveries.

---

# PHASE 6 — Acoustic World

**Priority: High | Scope: Global**

## 6.1 Spatial acoustics

Extend the existing procedural audio engine.

- Sound obstruction through walls and closed doors.
- Appropriate filtering when entering or leaving buildings.
- Material-dependent reverberation.
- Distinct gunshot responses in enclosed and open environments.
- Distance-dependent atmospheric attenuation.
- Directional sound from machinery and environmental hazards.
- Localized environmental emitters.
- Appropriate sound transitions between connected spaces.

## 6.2 Material interaction

Extend material-specific audio where missing.

- Wood.
- Hollow wood.
- Stone.
- Hollow masonry.
- Glass.
- Bronze.
- Iron.
- Sheet metal.
- Flesh.
- Grafted tissue.
- Shallow water.
- Deep water.
- Alien growth.

Secret hollow walls should actually sound hollow when struck.

The Pilot's Log already establishes this expectation.

## 6.3 Aftermath

Introduce residual sounds following combat and destruction.

- Rolling casings where appropriate.
- Settling debris.
- Broken equipment.
- Swinging chains.
- Dripping fluids.
- Fading metallic resonance.
- Damaged machinery.
- Distant reactions to combat.

## 6.4 Dynamic silence

Use selective subtraction of environmental audio to create tension.

Maintain the unique narrative significance of the Root Bell finale and avoid compromising important combat cues.

Provide visually readable equivalents for essential audio-dependent information.

---

# PHASE 7 — Physical Combat and Death

**Priority: High | Scope: Global**

## 7.1 Enemy physical reactions

Extend existing impact and death systems.

- Directional impact reactions.
- Weapon-dependent force.
- Location-appropriate injury reactions.
- Heavy impacts affecting balance.
- Bodies responding to nearby walls.
- Bodies falling down stairs and ledges.
- Water entry effects.
- Heavy deaths disturbing nearby lightweight objects.
- Dropped equipment responding to surface inclination.
- Occasional residual movement of damaged grafts.
- Distinct terminal movements appropriate to creature anatomy.

Use procedural techniques, authored animation and simplified collision where full physics would be unnecessarily expensive.

## 7.2 Environmental combat feedback

- Persistent material-appropriate damage within performance budgets.
- Blood interacting appropriately with surfaces and water.
- Debris reacting to nearby explosions.
- Weapon impacts disturbing hanging equipment.
- Muzzle flashes illuminating nearby geometry where supported.
- Smoke responding to environmental conditions.
- Appropriate weapon-specific environmental interactions.

Preserve enemy visibility during intense combat.

---

# PHASE 8 — Player Memory and Persistent Consequences

**Priority: Critical | Scope: Marrow Quay first**

## 8.1 Previous-death cradle

Expand the existing implementation.

Investigate preserving:

- Previous cause of death.
- Visible injury location.
- Equipped weapon.
- Relevant equipment.
- Distinctive appearance.
- Appropriate environmental contamination.

Introduce subtle reactions when the player approaches their previous body.

- Head movement.
- Eye tracking where technically appropriate.
- Attempts to move restrained limbs.
- Recognition of nearby threats.
- Rare attempts to warn the player.

Preserve ambiguity regarding how much consciousness survives grafting.

Avoid forced cinematics, repeated jump scares and exploitable equipment duplication.

## 8.2 Cradle expansion

Audit the twelve additional levels containing decorative pods.

Implement appropriate variations of the working cradle system.

Possible states:

- Newly occupied.
- Dormant.
- Developing.
- Active.
- Damaged.
- Empty.
- Failed graft.
- Previously opened.
- Interrupted transformation.
- Responsive to resonance.

Determine which locations benefit from each state. Avoid turning every cradle into a predictable enemy spawn.

## 8.3 Environmental memory

Where technically appropriate, preserve:

- Destroyed equipment.
- Disabled lighting.
- Opened containers.
- Damaged doors.
- Broken windows.
- Significant enemy remains.
- Altered machinery.
- Player-created shortcuts.
- Previously activated environmental mechanisms.

---

# PHASE 9 — Signature Discoveries

**Priority: Critical | Scope: Individually authored**

## 9.1 The Passenger Count

Implement a connected environmental narrative spanning Marrow Quay, Customs Hall and Campaign 2's reconstructed harbour.

Existing canon:

- Marrow Quay records 212 persons received and processed.
- Customs Hall records 212 received and 424 processed.
- The Hive retains 213 copies, including Ines.
- The reconstructed harbour incorrectly remembers the ferry as operational.

### Marrow Quay

Place a recognizable mechanical brass passenger counter at the ferry boarding gate.

Initial reading: **212**

When Ines crosses the gate for the first time, the mechanical wheels advance.

New reading: **213**

The ferry remains dead in the water.

Visible occupied cradles slowly turn toward the terminal.

No mandatory combat activation. No camera seizure. No explanatory dialogue. No achievement notification.

Prevent repeated counting through backtracking.

### Customs Hall

Reinforce the existing counting and processing narrative through physical machinery, registers and environmental details.

### Campaign 2 — Reconstructed Port Marrow

Reproduce the passenger counter in the reconstructed environment.

Its initial reading is already **213**.

The ferry's engines are running.

Preserve existing dialogue and allow observant players to recognize the discrepancy independently.

## 9.2 Additional discoveries

Design location-specific, optional moments throughout both campaigns that reward observation and experimentation.

Examples:

- A creature continuing its former occupation.
- Machinery responding to an unexpected player action.
- A distant creature retreating before the player arrives.
- A familiar possession appearing somewhere impossible.
- A harmless environmental object revealing an unexpected relationship.
- A secret discovered through sound or physical interaction.
- Evidence that a supposed enemy attempted to protect someone.

Avoid repetitive implementation and unnecessary exposition.

---

# PHASE 10 — Individual Level Identity

**Priority: High | Scope: All 68 maps**

Audit every map for distinctive environmental behavior.

Each map should have a recognizable identity beyond its textures, enemy composition and geometry.

| Location | Signature behavior |
|---|---|
| Marrow Quay | Harbour-wide physical resonance |
| Customs Hall | Automated counting and processing |
| Fishmarket Rows | Melting ice, unattended auction machinery and abandoned commerce |
| Drowned Chandlery | Flooding, floating debris and submerged infrastructure |
| Lighthouse | Moving illumination, optical machinery and distant visibility |
| Salt Works | Crystallization and industrial processing |
| Pulse Foundry | Machinery synchronized with an industrial heartbeat |
| Nerve Cathedral | Connected biological architecture responding to damage |
| Alien environments | Living infrastructure performing recognizable functions |
| Reconstructed Port Marrow | Familiar objects displaying subtly incorrect behavior |
| Root Bell | Progressive loss of environmental synchronization |

These are starting concepts. Inspect the actual maps and established lore before determining individual implementations.

Create reusable systems with authored, location-specific applications.

Do not force every environment to have equivalent levels of activity. Deliberate stillness can be equally effective.

---

# PHASE 11 — Photo Mode

**Priority: Medium | Scope: Global**

Implement a polished photo mode after major visual and environmental systems stabilize.

- Free camera within reasonable bounds.
- Pause simulation.
- Adjustable field of view.
- Adjustable depth of field where performant.
- Exposure controls.
- Time-of-day adjustment where compatible.
- Camera roll.
- HUD visibility controls.
- Weapon visibility controls.
- Optional HUSHFALL watermark.
- High-resolution screenshot export within hardware limits.
- Native color and lighting preservation.
- Keyboard, controller and touch compatibility.

Ensure photo mode cannot alter progression, duplicate resources, corrupt saves or invalidate legitimate score comparisons.

---

# PHASE 12 — Performance, Verification and Quality Control

## 12.1 Performance

- Establish baseline frame times and memory consumption.
- Measure CPU and GPU costs independently where possible.
- Implement distance-based animation updates.
- Sleep inactive physics objects.
- Pool temporary objects and effects.
- Batch compatible rendering operations.
- Limit simultaneous dynamic lights.
- Limit simultaneous audio voices.
- Provide scalable environmental effects.
- Avoid recurring unnecessary memory allocations.
- Prevent performance degradation during extended sessions.
- Preserve gameplay-critical behavior across quality settings.

Target stable 60 FPS on the owner's RTX 3060 Ti at intended desktop settings, with scalable support for weaker hardware and mobile devices.

## 12.2 Regression testing

Verify:

- All 68 maps remain completable.
- Existing campaign progression remains intact.
- Existing difficulty relationships remain intentional.
- Save and load preserve relevant world state.
- Replay determinism remains intact.
- Essential navigation remains readable.
- No new permanent movement traps exist.
- Destruction cannot create progression locks.
- Environmental interactions cannot create unlimited resources.
- Audio remains intelligible during combat.
- New effects preserve enemy telegraphs.
- Mobile and controller functionality remain intact.
- Existing successful visual improvements remain intact.

## 12.3 Living-world acceptance test

For each representative environment, evaluate the following:

1. What happens if the player remains stationary for thirty seconds?
2. What evidence establishes the location's original purpose?
3. What evidence establishes what happened here?
4. What continues operating without player intervention?
5. What can the player manipulate beyond mandatory objectives?
6. Which systems interact with one another?
7. What can observant players discover independently?
8. What changes after combat?
9. What remains changed when the player returns?
10. What makes this location recognizably different from the previous one?

A deliberately motionless environment may pass if its stillness has a clear artistic purpose.

## 12.4 Execution and reporting

Begin with an implementation audit and dependency assessment.

Build Marrow Quay into the reference implementation. Develop shared infrastructure only where it materially benefits subsequent levels.

Complete authorized implementation and verification work autonomously. Maintain an updated implementation ledger distinguishing:

- Already implemented
- Newly implemented
- Automated verification passed
- Visually verified
- Human playtesting required
- Deferred with justification
- Blocked by a specific dependency

Do not claim visual quality based solely on successful compilation, simulation tests or numerical metrics.

Do not automatically propagate unsuccessful experiments across the campaign.

# FINAL CREATIVE DIRECTIVE

The player should feel that they have entered a functioning world during the worst night of its existence.

Every creature had a purpose. Every building served somebody. Every machine was built to accomplish something. Every catastrophic event left evidence. Every extraordinary interaction should follow understandable internal rules.

Protect the speed and pleasure of shooting things. Protect the horror of gradually understanding what those things used to be.

**The ultimate success condition is a player discovering something extraordinary that the game never explicitly told them was possible.**
