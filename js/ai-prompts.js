/* ============================================================================
   ÆVUM — TUTTI I PROMPT PER L'IA
   Questo è l'unico file da modificare per cambiare il testo di un prompt.
   Le tabelle di regole/dati usate dai prompt sono in data.js.

   Indice:
     1. titles ............. titoli della finestra "Copia Prompt"
     2. rules .............. regole di riferimento citate nei prompt creatura
     3. artificeOrMixture .. prompt per Artifici e Miscele   (scheda PG)
     4. creature ........... prompt Creatura e prompt Rex     (scheda Creatura)
     5. openModal / closeModal / copyToClipboard
                             finestra "Copia Prompt" condivisa da tutte le schede

   Le schede raccolgono i dati dal DOM e li passano ai builder: i builder qui
   sotto non leggono mai la pagina, ricevono solo dati e restituiscono testo.
   ============================================================================ */
window.AevumPrompts = {
    /* ------------------------------------------------------------------
       1. TITOLI DELLA FINESTRA
       ------------------------------------------------------------------ */
    titles: {
        creature: "✨ Prompt IA per Scheda Creatura",
        creatureRex: "👑 Prompt IA — Forma Rex (Letalità +1)",
        artifice: "Prompt IA — Nuovo Artificio",
        mixture: "Prompt IA — Nuova Miscela"
    },

    /* ------------------------------------------------------------------
       2. REGOLE DI RIFERIMENTO (prompt creatura e Rex)
          core()      -> regole sempre citate (le liste vengono da data.js)
          contextual  -> citate solo se una parola chiave compare nella scheda
          select(txt) -> restituisce core + le contestuali pertinenti a txt
       ------------------------------------------------------------------ */
    rules: {
        core() {
            const d = window.AevumData;
            return [
                "Vincolo di aderenza alle regole: Non inventare, modificare o aggiungere alcuna regola, condizione, tipo di danno, indebolimento, rarità o meccanica non esplicitamente presente nelle regole fornite; usa esclusivamente quanto indicato in questo prompt.",
                "Dadi Abilità Creature: Una creatura ha un unico Dado Abilità per ciascuna Resistenza (VIG, RIF, INT, PRE) vedendo assegnati i dadi più alti alle aree più forti.",
                "Tolleranze, Vulnerabilità e Immunità: Tolleranza = la creatura è più resistente a danni o condizioni di quel tipo; Vulnerabilità = la creatura è più vulnerabile a danni o condizioni di quel tipo; Immunità = non subisce danni o condizioni di quel tipo.",
                "Manovre: Una creatura può compiere più MANOVRE [ATTACCO] nello stesso Round/Turno solo se hanno nomi diversi.",
                "Phylum del sistema: Scegli quello più coerente con la descrizione tra " + d.PHYLUM_LIST.join(", ") + ".",
                "DPT: Somma i danni base (esclusi i critici) delle manovre d'attacco fino al limite di manovre per turno (rispettando il vincolo di nomi diversi); le manovre di lotta o controllo che non infliggono danno non contribuiscono al DPT.",
                "Punti Mente: Quando una creatura termina i punti mente impazzisce e non è più in grado di combattere. Decretalo autonomamente in base alle competenze mentali e alla letalità.",
                "Condizioni: un bersaglio può subire le condizioni Assordato, Inabile (simile a svenire), Intimorito (malus verso chi incute timore), Prono, Sanguinante, Sensibilità alla luce, Spaventato (forte malus verso la paura), Stordito (meno malus di Inabile), Trattenuto, Vista Assente, Vista Ostacolata (malus alla vista).",
                "La griglia di gioco è esagonale e conta 1 metro per esagono.",
                "Tipi di danno del sistema: " + d.DAMAGE_TYPES.join(", "),
                "Tipi di Indebolimento: In base alle particolarità di una creatura essa presenterà uno o più tipi di indebolimento nei suoi attacchi che causano danno: " + d.DEBUFF_TYPES.join(", ") + ".",
                "Rarità Ricompense per Letalità: Assegna un singolo grado di rarità per fascia (mai combinazioni tipo 'E/F') senza superare la Rarità Massima consentita dalla Letalità della creatura. Più fasce possono avere ricompese di pari Rarità.",
                "Tipi di Manovra disponibili: MANOVRA [ATTACCO] (azione offensiva), MANOVRA [MAESTRIA] (azione offensiva che sfrutta una capacità/Maestria della creatura), MANOVRA [LOTTA] (manovra che avvia una lotta tra creatura Dominante e Sottomessa), Contrasto (azione che si attiva in specifiche condizioni nel turno avversario), Sinergia (abilità di comandare sottoposti)"
            ];
        },

        contextual: [
            {
                id: "terreno",
                keywords: ["terreno impervio", "terreno instabile", "terreno scivoloso", "palude", "sabbi", "nuotare", "scalare", "scavare", "volare"],
                text: "Movimento e Terreno: Eventuali movimenti speciali includono Nuotare, Scalare, Scavare, Volare."
            },
            {
                id: "grapple_control",
                keywords: ["lotta", "afferrare", "trascinare", "trattenuto", "prono", "sbilanciare", "immobilizzare", "appendici", "tentacoli"],
                text: "Lotta: Le creature che possiedono arti superiori o appendici per afferrare e lottare possono presentare MANOVRA [LOTTA] ed essere in una situazione di lotta corpo a corpo. Durante una situazione di lotta la creatura può trascinare l'avversario, attaccarlo con armi leggere o naturali o usare specifiche manovre in base alle sue caratteristiche morfologiche (es. lanciarlo, ferirlo, applicargli una condizione, effettuare un attacco speciale)."
            },
            {
                id: "sensi",
                keywords: ["visione notturna", "visione termica", "vista cieca", "percezione tellurica", "ecolocalizzazione", "vibrazioni", "oscurità", "buio", "notte"],
                text: "Tipi di sensi: In base alle particolarità di una creatura essa presenterà uno o più tipi di sensi: Visione Notturna, Visione Termica, Vista Cieca (mediante particolari ricettori), Percezione Tellurica (captazione delle vibrazioni)."
            },
            {
                id: "armor_rule",
                keywords: ["armatura", "corazza", "scudo", "piastre", "carapace", "guscio"],
                text: "Armatura e Punti Resistenza: Se la creatura ha pezzi d'armatura che aumentano i PR, indica il valore totale e tra parentesi l'armatura e il valore da sottrarre al totale nel caso in cui l'armatura venga spezzata."
            }
        ],

        select(contextBlob) {
            const selected = this.core();
            this.contextual.forEach((rule) => {
                if (Array.isArray(rule.keywords) && rule.keywords.some((kw) => contextBlob.includes(kw))) {
                    selected.push(rule.text);
                }
            });
            return selected;
        }
    },

    /* ------------------------------------------------------------------
       3. ARTIFICI E MISCELE
       ------------------------------------------------------------------ */
    artificeOrMixture: {
        build({
            outputType = "artifice", // "artifice" | "mixture"
            level = "1",
            bloodline = "Elementalismo",
            effectGuideline = ""
        }) {
            const data = window.AevumData || {};
            const isMixture = outputType === "mixture";
            const lvKey = data.ARTIFICE_LEVELS && data.ARTIFICE_LEVELS.includes(String(level))
                ? String(level)
                : "1";
            const bloodKey = data.BLOODLINES_LIST && data.BLOODLINES_LIST.includes(bloodline)
                ? bloodline
                : ((data.BLOODLINES_LIST && data.BLOODLINES_LIST[0]) || "Elementalismo");

            const constraints = (data.BLOODLINE_ALCHEMY_CONSTRAINTS && data.BLOODLINE_ALCHEMY_CONSTRAINTS[bloodKey]) || {
                roleTitle: "",
                allowed: [],
                forbidden: [],
                damageTypes: []
            };

            const allowedText = constraints.allowed.length
                ? constraints.allowed.map((item) => `  - ${item}`).join("\n")
                : "  - Coerenti con la Linea di Sangue selezionata.";

            const forbiddenText = constraints.forbidden.length
                ? constraints.forbidden.map((item) => `  - ${item}`).join("\n")
                : "  - Tutto ciò che esula dalla Linea di Sangue selezionata.";

            const bloodDamageTypes = constraints.damageTypes.length
                ? constraints.damageTypes.join(", ")
                : "Nessuno specifico (valuta in base all'effetto e alle tabelle)";

            const rarityInfo = (data.ARTIFICE_RARITY_BY_LEVEL && data.ARTIFICE_RARITY_BY_LEVEL[lvKey])
                || { rarity: "A", note: "" };
            const catalystVal = (data.ARTIFICE_CATALYST_BY_LEVEL && data.ARTIFICE_CATALYST_BY_LEVEL[lvKey]) || "M";
            const exhaustionVal = (data.ARTIFICE_EXHAUSTION_BY_LEVEL && data.ARTIFICE_EXHAUSTION_BY_LEVEL[lvKey]) || "1d2 Round";
            const clessidreVal = (data.MIXTURE_CLESSIDRE_BY_LEVEL && data.MIXTURE_CLESSIDRE_BY_LEVEL[lvKey]) || 1;
            const areaLimits = (data.ARTIFICE_AREA_LIMITS_BY_LEVEL && data.ARTIFICE_AREA_LIMITS_BY_LEVEL[lvKey])
                || { sphereOrConeMax: "0m", coneMax: "0m", lineMax: "3m" };

            const damageResist = (
                data.ARTIFICE_DAMAGE_RESIST_BY_LEVEL_AND_BLOODLINE &&
                data.ARTIFICE_DAMAGE_RESIST_BY_LEVEL_AND_BLOODLINE[bloodKey] &&
                data.ARTIFICE_DAMAGE_RESIST_BY_LEVEL_AND_BLOODLINE[bloodKey][lvKey]
            ) || { pc: 18, pr: 8 };

            const tiers = (data.ARTIFICE_EFFECT_TIERS_BY_BLOODLINE && data.ARTIFICE_EFFECT_TIERS_BY_BLOODLINE[bloodKey])
                || { mildMinLevel: 1, mediumMinLevel: 3, severeMinLevel: 5 };

            const lvNum = parseInt(lvKey, 10) || 1;
            const allowedTiers = [];
            if (lvNum >= tiers.mildMinLevel) {
                allowedTiers.push(`Effetti Lievi (disponibile da Lv. ${tiers.mildMinLevel}): ${(data.ARTIFICE_EFFECT_LISTS?.mild || []).join(", ")}`);
            }
            if (lvNum >= tiers.mediumMinLevel) {
                allowedTiers.push(`Effetti Medi (disponibile da Lv. ${tiers.mediumMinLevel}): ${(data.ARTIFICE_EFFECT_LISTS?.medium || []).join(", ")}`);
            }
            if (lvNum >= tiers.severeMinLevel) {
                allowedTiers.push(`Effetti Gravi (disponibile da Lv. ${tiers.severeMinLevel}): ${(data.ARTIFICE_EFFECT_LISTS?.severe || []).join(", ")}`);
            }
            const tiersText = allowedTiers.length
                ? allowedTiers.map((t) => `  - ${t}`).join("\n")
                : "  - Nessun effetto di condizione/potenziamento sbloccato a questo livello.";

            const bloodReagents = (
                data.BLOODLINE_REAGENTS &&
                data.BLOODLINE_REAGENTS[bloodKey] &&
                data.BLOODLINE_REAGENTS[bloodKey][lvKey]
            ) || [];
            const bloodReagentsText = bloodReagents.length
                ? bloodReagents.map((r) => `  - ${r.reagent} (${r.effect})`).join("\n")
                : "  - Scegli reagenti coerenti con la rarità richiesta o proponine di nuovi di pari rarità.";

            const containersList = (data.MIXTURE_CONTAINERS_BY_LEVEL && data.MIXTURE_CONTAINERS_BY_LEVEL[lvKey]) || [];
            const containerSection = isMixture
                ? `- Contenitore (Solo Miscele — Livello ${lvKey}): scegli o ispira da [${containersList.join(", ")}] (oppure proponi un contenitore equivalente di pari valore monetario).`
                : "- Contenitore: non richiesto per un Artificio standard (indica '—' o un supporto/innesto solo se rilevante).";

            const creationTimeRule = isMixture
                ? `Miscela di Livello ${lvKey}: Tempo di Creazione espresso in Clessidre -> ${clessidreVal} ${clessidreVal === 1 ? "Clessidra" : "Clessidre"}.`
                : `Artificio di Livello ${lvKey}: se infligge danni/condizioni o dà bonus/malus, Tempo di Creazione = MANOVRA[ALCHIMIA]; se la manifestazione non è istantanea, molto estesa nel tempo (es. trappola, comunicazione, spionaggio, blocco oggetti) ha tempi di creazione espressi in minuti (1/2/5/10/15) in base alla durata dell'effetto.`;

            const incRule = (data.ARTIFICE_INCREMENTS_BY_LEVEL && data.ARTIFICE_INCREMENTS_BY_LEVEL[lvKey])
                || { pc: "+1 PC", pm: "+1 PM", reagentTier: rarityInfo.rarity };

            const debuffTypes = (data.DEBUFF_TYPES || []).join(", ");
            const damageTypes = (data.DAMAGE_TYPES || []).join(", ");
            const red = data.ARTIFICE_REDUCTIONS || {};
            const areaRedStr = Object.entries(red.areaSphereCone || {}).map(([k, v]) => `${k}: ${v}`).join(", ");
            const lineRedStr = Object.entries(red.areaLine || {}).map(([k, v]) => `${k}: ${v}`).join(", ");
            const rangeRedStr = Object.entries(red.range || {}).map(([k, v]) => `${k}: ${v}`).join(", ");
            const exhRedStr = Object.entries(red.exhaustion || {}).map(([k, v]) => `${k}: ${v}`).join(", ");
            const effRedStr = `Lievi ${red.effects?.mild ?? -2}, Medi ${red.effects?.medium ?? -3}, Gravi ${red.effects?.severe ?? -5}`;

            const targetKindLabel = isMixture ? "MISCELA" : "ARTIFICIO";
            const cleanGuideline = (effectGuideline || "").trim();
            const roleLabel = constraints.roleTitle ? ` (${constraints.roleTitle})` : "";

            const typeDefinitions = data.ARTIFICE_TYPE_DEFINITIONS || {};
            const selectedTypeDef = isMixture
                ? (typeDefinitions.mixture?.definition || "Preparazione alchemica con tempo di creazione in Clessidre e contenitore dedicato.")
                : (typeDefinitions.artifice?.definition || "Manifestazione alchemica legata alla Linea di Sangue e al Livello.");

            return `Sei un Game Designer esperto per il gioco di ruolo "Aevum: I Frammenti dell'Anima".
Crea in italiano la scheda meccanica e narrativa di un/una **${targetKindLabel}** di **Livello ${lvKey}** appartenente alla Linea di Sangue **${bloodKey}**${roleLabel}.

VINCOLI DELLA LINEA DI SANGUE (${bloodKey}):
- **Ammessi**:
${allowedText}
- **Non ammessi**:
${forbiddenText}
- **Tipi di danno tipici/compatibili per ${bloodKey}**: ${bloodDamageTypes}

REGOLA DI PRIORITÀ E COERENZA:
La Linea di Sangue **${bloodKey}** e i suoi vincoli (Ammessi e Non ammessi) **prevalgono sempre** sulla linea guida libera dell'utente. Se la linea guida dell'utente chiede qualcosa di incompatibile con **${bloodKey}** (ad esempio un danno o effetto vietato per questa Linea di Sangue), **non violare i vincoli**: adatta l'idea in modo coerente con **${bloodKey}** e segnala brevemente l'adattamento effettuato.
Inoltre, **anche le condizioni/effetti scelti e l'Incremento Alchemico devono restare sempre coerenti con la Linea di Sangue ${bloodKey}** (e con i limiti del Livello ${lvKey}): non introdurre condizioni, varianti o incrementi tematicamente estranei o vietati per ${bloodKey}. Prima di generare la risposta, verifica che nessun effetto, condizione, danno o incremento violi i vincoli di **${bloodKey}** o del Livello ${lvKey}.

LINEE GUIDA DELL'EFFETTO DESIDERATO DALL'UTENTE:
Usa il testo qui sotto come linea guida narrativa e meccanica per definire l'effetto vero e proprio del/della ${targetKindLabel}, adattandolo alle regole, ai vincoli di **${bloodKey}** e ai parametri del livello:
${cleanGuideline ? `"${cleanGuideline}"` : "[Nessuna descrizione specifica fornita: proponi un effetto coerente con Linea di Sangue, Livello e tipo scelto.]"}

PARAMETRI DI RIFERIMENTO DALLE TABELLE (LIVELLO ${lvKey} — ${bloodKey}):
- Tipologia richiesta: ${targetKindLabel}
- Definizione di ${targetKindLabel}: ${selectedTypeDef}
- Rarità Reagenti richiesta: ${rarityInfo.rarity} (${rarityInfo.note})
- Tempo di Creazione: ${creationTimeRule}
- Artifici Celati: non producono suoni, odori o effetti visivi alla manifestazione; l'unico modo per accorgersene è vedere l'alchimista unire i reagenti
- Manifestazione & Limiti per Livello ${lvKey}:
  * Singolo bersaglio adiacente (Alchimista/Utilizzatore o Creatura/Oggetto/Superficie): nessun limite in base al livello.
  * Più soggetti, singolo soggetto a distanza (oltre l'adiacente) o area: soggetti alle limitazioni e riduzioni previste dalle tabelle per il Livello ${lvKey}.
  * Limiti massimi d'area per Livello ${lvKey}: Sferica/Circolare ${areaLimits.sphereOrConeMax} | Cono ${areaLimits.coneMax} | Linea ${areaLimits.lineMax}
- Esaurimento (danni/condizioni/bonus): ${exhaustionVal} (effetti di utilità possono usare minuti, ore, giorni o essere permanenti)
- Catalizzatore (PC/PM): ${catalystVal}
${containerSection}
- Valori massimi di riferimento (prima delle riduzioni): fino a ${damageResist.pc} PC / ${damageResist.pr} PR
- Effetti/Condizioni sbloccati per ${bloodKey} a Livello ${lvKey}:
${tiersText}
- Reagenti Alchemici di riferimento (${bloodKey}, Livello ${lvKey} / Rarità ${rarityInfo.rarity}):
${bloodReagentsText}
- Tipi di Indebolimento (tabella generale): ${debuffTypes}
- Tipi di Danno (tabella generale): ${damageTypes}
- Riduzioni applicabili a Danni o PR massimi in base a scelta:
  * Condizioni/Effetti: ${effRedStr}
  * Area Sferica/Circolare: ${areaRedStr}
  * Area Linea: ${lineRedStr}
  * Gittata (solo se il bersaglio non è Alchimista/Utilizzatore, non è un bersaglio singolo o non è adiacente): ${rangeRedStr}
  * Esaurimento: ${exhRedStr}
- Incremento Alchemico (Livello ${lvKey}): +%50 Danni/+ 50% Area/+50% Distanza/+1 bersaglio = ${incRule.pc}; +50% Esaurimento/Modifica o Aggiunta Effetto = +1 Reagente (${incRule.reagentTier}); Versione Sinergia (aiuto alleato)/Contrasto (in reazione ad un evento)= ${incRule.pm}.

OUTPUT RICHIESTO:
Restituisci in modo ordinato e pronto per la compilazione in scheda:
1. **Nome** (evocativo e coerente con la Linea di Sangue e il tipo ${targetKindLabel})
2. **Tipo**: ${targetKindLabel} | **Livello**: ${lvKey} | **Linea di Sangue**: ${bloodKey}
3. **Artificio Celato**: Sì / No
4. **Tempo di Creazione**
5. **Manifestazione**
6. **Esaurimento**
7. **Catalizzatore**
8. **Reagenti Alchemici** indicando rarità e reagenti scelti; un solo reagente per ogni rarità.
9. **Contenitore** (obbligatorio se Miscela; ometti campo se Artificio)
10. **Descrizione Effetto** (sviluppando la linea guida dell'utente nel rispetto dei vincoli di ${bloodKey}, con eventuali danni formattati come [Indebolimento / Tipo di Danno], condizioni coerenti con ${bloodKey} e livello, o PR/bonus)
11. **Possibile Incremento Alchemico** (costo e effetto, rigorosamente coerenti con i vincoli di ${bloodKey} e il Livello ${lvKey})`;
        }
    },

    /* ------------------------------------------------------------------
       4. CREATURE
          build(d)                      -> prompt per creare/completare la creatura
          buildRex({ context, shared }) -> prompt per la sola variante Rex (+1 Letalità)
       ------------------------------------------------------------------ */
    creature: {
        build(d) {
            const table = window.AevumData.LETHALITY_TABLE || {};
            const info = table[d.lethality] || table["2"];
            const rarityTable = window.AevumData.LETHALITY_LOOT_RARITY_TABLE || {};
            const lootRarityInfo = rarityTable[d.lethality] || rarityTable["2"] || {
                allowed: "A, B, C",
                maxRarity: "C",
                note: "Rarità consentite: A, B o C (massimo C)."
            };
            const phylaList = window.AevumData.PHYLUM_LIST || [];
            const phylumNotes = window.AevumData.PHYLUM_NOTES || {};

            const contextBlob = [
                d.name, d.epithet, d.category, d.movement, d.habitat,
                d.vulnerabilities, d.tolerances, d.immunities, d.description,
                ...d.maneuvers.map((m) => `${m.name} ${m.desc} ${m.crit} ${m.damage}`),
                ...d.peculiarities.map((p) => `${p.name} ${p.desc}`)
            ].filter(Boolean).join(" ").toLowerCase();

            const selectedRules = window.AevumPrompts.rules.select(contextBlob);

            const catLower = (d.category || "").trim().toLowerCase();
            const matchedPhylum = phylaList.find((p) => p.toLowerCase() === catLower);
            let phylumSection = "";
            if (matchedPhylum && phylumNotes[matchedPhylum]) {
                phylumSection = `\n=== NOTA PHYLUM (${matchedPhylum.toUpperCase()}) ===\n- ${matchedPhylum}: ${phylumNotes[matchedPhylum]}\n`;
            } else if (!d.category && phylaList.length > 0) {
                const notesLines = phylaList
                    .map((p) => phylumNotes[p] ? `- ${p}: ${phylumNotes[p]}` : `- ${p}`)
                    .join("\n");
                phylumSection = `\n=== RIFERIMENTO PHYLUM UFFICIALI ===\n${notesLines}\n`;
            } else if (d.category && !matchedPhylum) {
                selectedRules.unshift(
                    `Tipo indicato in scheda: "${d.category}". Mantieni questa dicitura e indica anche quale Phylum ufficiale (o combinazione, es. Ritornato/Morbo) tra [${phylaList.join(", ")}] sia più aderente.`
                );
            }

            const identityLines = [
                `- Nome Creatura: ${d.name || "[Da inventare — mantieni vuoto/da proporre se non già fissato]"}`,
                `- Nome Scientifico: ${d.epithet || "[Da inventare in latino]"}`,
                `- Tipo (Phylum): ${d.category || (`[Da definire scegliendo tra: ${phylaList.join(", ")}]`)}`,
                `- Taglia: ${d.size !== "-" ? d.size : `[Da definire — Max consigliata: ${info.size}]`}`,
                `- Letalità: ${d.lethality}`,
                `- Manovre per Round: ${d.maneuversPerRound || info.man}`,
                `- Movimento [Base]: ${d.movement || "[Da definire, es. 6m]"}`,
                `- Linguaggi: ${d.languages || "Nessuno"}`,
                `- Habitat / Regione: ${d.habitat || "[Da definire]"}`
            ].join("\n");

            const resValues = window.AevumData.RES_KEYS.map((k) => {
                const b = parseInt(d.resistances[k]?.base, 10) || 0;
                const m = parseInt(d.resistances[k]?.mod, 10) || 0;
                return { key: k, b, m, tot: b + m };
            });
            const totalResSet = resValues.reduce((acc, r) => acc + r.tot, 0);
            const resLine = totalResSet > 0
                ? resValues.map((r) => `${r.key}: ${r.tot} (Base ${r.b}${r.m ? `, Mod ${r.m >= 0 ? "+" : ""}${r.m}` : ""})`).join(" | ")
                : `[Da ripartire su VIG, RIF, INT, PRE — Somma totale target: ${info.resSum !== null ? info.resSum : "Libera (Mortale)"}]`;

            const defaultLootRolls = (window.AevumData.LOOT_ROLLS_BY_SIZE || {})[d.size] || "X3";

            const setDice = window.AevumData.MACRO_AREAS
                .map((area) => ({ area, die: d.dice[area]?.die || "—", note: d.dice[area]?.note || "" }))
                .filter((x) => x.die !== "—" || x.note);
            const diceLine = setDice.length > 0
                ? setDice.map((x) => `${x.area}: ${x.die}${x.note ? ` (${x.note})` : ""}`).join(" | ") + ` [Completa le aree mancanti rispettando lo schema ${info.d1} / ${info.d2} / ${info.d3} / ${info.d4}]`
                : `[Da assegnare a Vigore, Riflessi, Intuito, Prestigio secondo lo schema 1°/2°/3°/4°: ${info.d1} / ${info.d2} / ${info.d3} / ${info.d4}]`;

            const existingBlocks = [];
            if (d.maneuvers.length > 0) {
                existingBlocks.push("Manovre già inserite:\n" + d.maneuvers.map((m) =>
                    `- ${m.name || "Senza nome"} [${m.type}]${m.range ? ` | Portata: ${m.range}` : ""}${m.damage ? ` | Danni: ${m.damage}` : ""}${m.crit ? ` | Critico: ${m.crit}` : ""}${m.desc ? ` — ${m.desc}` : ""}`
                ).join("\n"));
            }
            if (d.peculiarities.length > 0) {
                existingBlocks.push("Peculiarità già inserite:\n" + d.peculiarities.map((p) =>
                    `- ${p.name || "Tratto"}: ${p.desc || ""}`
                ).join("\n"));
            }
            if (d.loot.length > 0) {
                existingBlocks.push(`Ricompense già inserite (Tiri: ${d.lootRolls || defaultLootRolls}):\n` + d.loot.map((l) =>
                    `- ${l.range || "?"}: ${l.item || "?"}${l.value ? ` (${l.value})` : ""}${l.note ? ` — ${l.note}` : ""}`
                ).join("\n"));
            }
            if (d.knowledge.length > 0) {
                existingBlocks.push("Conoscenze già inserite:\n" + d.knowledge.map((k) =>
                    `- ${k.title || "Voce"} [${k.difficulty}${k.skill ? ` - ${k.skill}` : ""}]: ${k.benefit || k.quote || ""}`
                ).join("\n"));
            }
            const existingSection = existingBlocks.length > 0
                ? `\n=== ELEMENTI GIÀ PRESENTI IN SCHEDA (MANTIENI E COMPLETA) ===\n${existingBlocks.join("\n\n")}\n`
                : "";

            return `Sei un Game Designer esperto per il gioco di ruolo "Aevum: I Frammenti dell'Anima".
Crea o completa in italiano la scheda meccanica e narrativa di questa creatura rispettando i parametri impostati, le regole del sistema e i vincoli di coerenza riportati di seguito.
Non modificare i valori già compilati dall'utente se non per segnalare eventuali incoerenze rispetto ai parametri scelti.

=== REGOLE DI RIFERIMENTO PERTINENTI ===
${selectedRules.map((r) => `- ${r}`).join("\n")}
${phylumSection}
=== PARAMETRI TARGET (TABELLA 26.1 — LETALITÀ ${d.lethality}) ===
- PC Consigliati: ${info.pc} | Danni per Turno (DPT): ${info.dpt}
- Somma Resistenze: ${info.resSum !== null && info.resSum !== undefined ? info.resSum : "Libera (Mortale)"}
- Dadi Abilità (1° / 2° / 3° / 4°): ${info.d1} / ${info.d2} / ${info.d3} / ${info.d4}
- Tolleranze / Vulnerabilità / Immunità: ${info.tol} / ${info.vuln} / ${info.imm}
- Manovre per Round: ${info.man} | Difficoltà Punto Debole: ${info.weak} | Taglia Max: ${info.size}

=== IDENTITÀ & DESCRIZIONE CREATURA ===
${identityLines}
- Descrizione Creatura:
${d.description && d.description.trim() ? d.description.trim() : "[Nessuna descrizione inserita: generane una coerente con i parametri sopra]"}

=== PARAMETRI MECCANICI ===
- Punti Corpo (PC Max): ${d.pcMax || `[Imposta entro ${info.pc}]`} | Punti Mente (PM Max): ${d.pmMax || "[Da definire]"}
- Resistenze: ${resLine}
- Dadi Abilità: ${diceLine}
- Indebolimenti del sistema: ${window.AevumData.DEBUFF_TYPES.join(", ")}
- Vulnerabilità: ${d.vulnerabilities || `[Scegli ${info.vuln} tipi di danno coerenti dall'elenco Tipi di danno del sistema]`}
- Tolleranze: ${d.tolerances || `[Scegli ${info.tol} tipi di danno coerenti dall'elenco Tipi di danno del sistema]`}
- Immunità: ${d.immunities || (String(info.imm) === "0" ? "Nessuna (0 consigliate per questa Letalità)" : `[Scegli ${info.imm} tipi di danno coerenti dall'elenco Tipi di danno del sistema]`)}
${existingSection}
=== OUTPUT RICHIESTO ===
Restituisci la scheda in modo ordinato, con etichette chiare e pronto per la trascrizione nella scheda:
A. Identità: completa Nome Creatura, Nome Scientifico, Tipo, Taglia, Letalità, Manovre, Movimento [Base], Linguaggi, Habitat / Regione, Vulnerabilità, Tolleranze, Immunità.
B. Statistiche: indica PC Max, PM Max, Resistenze (VIG, RIF, INT, PRE con somma totale verificata) e Dadi Abilità (Vigore, Riflessi, Intuito, Prestigio).
C. Manovre: elenca ogni manovra con un nome univoco e questi campi esatti:
   - Nome Manovra
   - Tipo di Manovra
   - Portata / Gittata
   - Danni (coerenti con DPT ${info.dpt}, indicando quantità e abbinando un Indebolimento + un Tipo di Danno del sistema, es. "12 danni [Ferita / Tagliente]")
   - Risultato Critico
   - Descrizione / Effetto
D. Peculiarità: 2–4 voci brevi (2–4 righe ciascuna, senza etichette tipo "Passiva"/"Attiva"). Ogni voce ha un nome evocativo, un innesco chiaro ("Fintanto che...", "Al termine del Turno...", "Entro Xm...") e un effetto meccanico preciso.
E. Ricompense (Tabella % — tiri: ${d.lootRolls || defaultLootRolls}): fasce percentuali continue e non sovrapposte da 1% a 100%, ciascuna con Intervallo %, Oggetto / Reagente, Rarità (un singolo grado scelto esclusivamente tra: ${lootRarityInfo.allowed}; non superare mai ${lootRarityInfo.maxRarity} ed evita combinazioni con slash tipo E/F), Valore (Basso/Medio-Basso/Medio/Medio-Alto/Alto/Molto Alto) e, per le voci più rare (entro ${lootRarityInfo.maxRarity}), Effetto.
F Conoscenze & Punto Debole (lista Conoscenze: Semplice, Media, Difficile, Ardua, Eroica): genera Conoscenze fino a "${info.weak}". Non tutte conferiscono un effetto meccanico o una nuova capacità/manovra: le voci prima del Punto Debole contengono spesso indizi tattici nascosti nel racconto da cogliere e interpretare. Il Punto Debole a "${info.weak}" è una meccanica o informazione unica, sbloccabile solo in questo modo e non deve presentare le vulnerabilità della creatura perchè già conosciute. Per ogni voce indica:
  - Titolo, Difficoltà (fino a "${info.weak}")
  - Estratto narrativo (con eventuali indizi tattici impliciti), Fonte
  - Bonus (ometti se non difficoltà "${info.weak}"; oppure inseriesci effetto/capacità/manovra/costrasto/evento unico)
G Morfologia ed Etologia, Approfondimenti / Leggende / Curiosità e suggerimenti per Master (tattica e gestione in scontro)`;
        },

        buildRex({ context, shared }) {
            const {
                sourceLayer: d,
                baseLethality,
                targetLethality,
                baseInfo,
                targetInfo
            } = context;

            const sharedName = shared.name || d.name || "[Non indicato]";
            const sharedEpithet = shared.epithet || d.epithet || "[Non indicato]";
            const sharedCategory = shared.category || d.category || "[Non indicato]";

            const table = window.AevumData?.LETHALITY_TABLE || {};
            const bInfo = baseInfo || table[baseLethality] || {};
            const tInfo = targetInfo || table[targetLethality] || {};

            const rarityTable = window.AevumData?.LETHALITY_LOOT_RARITY_TABLE || {};
            const targetRarityInfo = rarityTable[targetLethality] || null;
            const rexAllowedRarity = targetRarityInfo?.allowed || "A, B, C, D, E, F, Unica";
            const rexMaxRarity = targetRarityInfo?.maxRarity || "Unica";

            const defaultLootRolls = (window.AevumData.LOOT_ROLLS_BY_SIZE || {})[d.size] || "X3";

            const contextBlob = [
                sharedName, sharedEpithet, sharedCategory,
                d.size, d.movement, d.languages, d.habitat,
                d.vulnerabilities, d.tolerances, d.immunities,
                d.description, d.morphology, d.loreExtra, d.gmNotes,
                ...(d.maneuvers || []).map((m) => `${m.name || ""} ${m.type || ""} ${m.damage || ""} ${m.crit || ""} ${m.desc || ""}`),
                ...(d.peculiarities || []).map((p) => `${p.name || ""} ${p.desc || ""}`)
            ].filter(Boolean).join(" ").toLowerCase();

            const selectedRules = window.AevumPrompts.rules.select(contextBlob);

            const resKeys = window.AevumData?.RES_KEYS || ["VIG", "RIF", "INT", "PRE"];
            const resDetails = resKeys.map((k) => {
                const b = parseInt(d.resistances?.[k]?.base, 10) || 0;
                const m = parseInt(d.resistances?.[k]?.mod, 10) || 0;
                return { key: k, tot: b + m };
            });
            const baseResSum = resDetails.reduce((acc, r) => acc + r.tot, 0);
            const resLine = resDetails.map((r) => `${r.key}: ${r.tot}`).join(" | ");

            const macroAreas = window.AevumData?.MACRO_AREAS || ["Vigore", "Riflessi", "Intuito", "Prestigio"];
            const diceLine = macroAreas
                .map((area) => `${area}: ${d.dice?.[area]?.die || "—"}${d.dice?.[area]?.note ? ` (${d.dice[area].note})` : ""}`)
                .join(" | ");

            const formatListOrNone = (arr, formatter, emptyLabel = "Nessuno/a presente") =>
                (arr && arr.length > 0) ? arr.map(formatter).join("\n") : `- ${emptyLabel}`;

            const baseManeuversText = formatListOrNone(
                d.maneuvers,
                (m) => `  • ${m.name || "Senza nome"} [${m.type || "MANOVRA [ATTACCO]"}] | Portata: ${m.range || "-"} | Danni: ${m.damage || "-"} | Critico: ${m.crit || "-"} | Effetto: ${m.desc || "-"}`
            );

            const basePeculiaritiesText = formatListOrNone(
                d.peculiarities,
                (p) => `  • ${p.name || "Tratto"}: ${p.desc || "-"}`
            );

            const baseLootText = formatListOrNone(
                d.loot,
                (l) => `  • [${l.range || "?"}] ${l.item || "?"}${l.value ? ` (${l.value})` : ""}${l.note ? ` — ${l.note}` : ""}`
            );

            const baseKnowledgeText = formatListOrNone(
                d.knowledge,
                (k) => `  • [${k.difficulty || "?"}${k.skill ? ` - ${k.skill}` : ""}] ${k.title || "Voce"}: ${k.benefit || k.quote || "-"}`
            );

            const rarityConstraintLine = targetRarityInfo
                ? `- Rarità Ricompense consentite per Letalità ${targetLethality}: ${targetRarityInfo.allowed} (Max: ${targetRarityInfo.maxRarity}) — ${targetRarityInfo.note}`
                : `- Rarità Ricompense: assegna un singolo grado di rarità per fascia coerente con la Letalità ${targetLethality}.`;

            return `Sei un Game Designer esperto per il gioco di ruolo "Aevum: I Frammenti dell'Anima".
Devi generare in italiano l'aggiornamento per la variante REX (evoluzione +1 Letalità: da ${baseLethality} a ${targetLethality}) a partire dalla creatura base fornita.

VINCOLO FONDAMENTALE DI OUTPUT:
Restituisci SOLAMENTE le modifiche e le aggiunte rispetto alla creatura base.
Non riscrivere per intero le sezioni o le voci che rimangono invariate: per ogni campo o voce modificata indica chiaramente cosa cambia (es. "Valore base → Nuovo valore") e elenca separatamente solo le nuove aggiunte. Se una sezione non ha modifiche o aggiunte rispetto alla base, scrivi esplicitamente "Nessuna modifica o aggiunta rispetto alla base."

=== REGOLE DI RIFERIMENTO PERTINENTI ===
${(selectedRules || []).map((r) => `- ${r}`).join("\n")}
${rarityConstraintLine}
=== CONFRONTO PARAMETRI (TABELLA 26.1) ===
- Creatura Base (Letalità ${baseLethality}): PC ${bInfo.pc ?? "-"} | DPT ${bInfo.dpt ?? "-"} | Somma Res. ${bInfo.resSum ?? "Libera"} | Dadi ${bInfo.d1 ?? "-"}/${bInfo.d2 ?? "-"}/${bInfo.d3 ?? "-"}/${bInfo.d4 ?? "-"} | Tol/Vul/Imm ${bInfo.tol ?? "-"}/${bInfo.vuln ?? "-"}/${bInfo.imm ?? "-"} | Manovre ${bInfo.man ?? "-"} | P. Debole ${bInfo.weak ?? "-"} | Taglia Max ${bInfo.size ?? "-"}
- Target REX (Letalità ${targetLethality}): PC ${tInfo.pc ?? "-"} | DPT ${tInfo.dpt ?? "-"} | Somma Res. ${tInfo.resSum ?? "Libera"} | Dadi ${tInfo.d1 ?? "-"}/${tInfo.d2 ?? "-"}/${tInfo.d3 ?? "-"}/${tInfo.d4 ?? "-"} | Tol/Vul/Imm ${tInfo.tol ?? "-"}/${tInfo.vuln ?? "-"}/${tInfo.imm ?? "-"} | Manovre ${tInfo.man ?? "-"} | P. Debole ${tInfo.weak ?? "-"} | Taglia Max ${tInfo.size ?? "-"}

=== DATI CREATURA BASE (RIFERIMENTO DI PARTENZA) ===
- Nome Creatura (invariato): ${sharedName}
- Nome Scientifico (invariato): ${sharedEpithet}
- Tipo / Phylum (invariato): ${sharedCategory}
- Taglia attuale: ${d.size || "-"} | Letalità base: ${baseLethality} | Manovre/Round base: ${d.maneuversPerRound || bInfo.man || "-"}
- Movimento [Base]: ${d.movement || "-"} | Linguaggi: ${d.languages || "-"} | Habitat / Regione: ${d.habitat || "-"}
- Vulnerabilità base: ${d.vulnerabilities || "-"} | Tolleranze base: ${d.tolerances || "-"} | Immunità base: ${d.immunities || "-"}
- PC Max base: ${d.pcMax || "-"} | PM Max base: ${d.pmMax || "-"}
- Resistenze base (Somma: ${baseResSum}): ${resLine}
- Dadi Abilità base: ${diceLine}
- Tiri Ricompense base: ${d.lootRolls || "-"}
- Descrizione base: ${d.description?.trim() || "-"}
- Morfologia ed Etologia base: ${d.morphology?.trim() || "-"}
- Approfondimenti / Leggende / Curiosità base: ${d.loreExtra?.trim() || "-"}
- Note del Giudice base: ${d.gmNotes?.trim() || "-"}
- Manovre base:
${baseManeuversText}
- Peculiarità base:
${basePeculiaritiesText}
- Ricompense base:
${baseLootText}
- Conoscenze base:
${baseKnowledgeText}

=== OUTPUT RICHIESTO (SOLO MODIFICHE E AGGIUNTE PER FORMA REX) ===
Restituisci in modo ordinato e pronto per la trascrizione nella scheda SOLO ciò che cambia o si aggiunge rispetto alla creatura base (Letalità ${baseLethality} → ${targetLethality}):
A. Identità (Solo Modifiche): indica unicamente i campi di identità che cambiano rispetto alla base (es. Letalità: ${baseLethality} → ${targetLethality}, Taglia, Manovre/Round, Movimento [Base], Linguaggi, Habitat / Regione, Vulnerabilità, Tolleranze, Immunità, Descrizione). Ometti i campi invariati.
B. Statistiche (Solo Modifiche): indica unicamente i valori numerici o i dadi modificati rispetto alla base (PC Max, PM Max, Resistenze VIG/RIF/INT/PRE con somma totale verificata rispetto al target ${tInfo.resSum ?? "Libera"}, Dadi Abilità Vigore/Riflessi/Intuito/Prestigio).
C. Manovre (Modifiche e Nuove Aggiunte): per le manovre base modificate indica solo i campi che cambiano ("valore base → nuovo valore", con Danni coerenti con DPT ${tInfo.dpt ?? "-"} e formato tipo "12 danni [Ferita / Tagliente]"); elenca separatamente le nuove manovre Rex con Nome Manovra, Tipo di Manovra, Portata / Gittata, Danni, Risultato Critico e Descrizione / Effetto.
D. Peculiarità (Modifiche e Nuove Aggiunte): indica solo le peculiarità modificate o aggiunte (2–4 voci brevi complessive o nuove, 2–4 righe ciascuna, senza etichette tipo "Passiva"/"Attiva"), ciascuna con nome evocativo, innesco chiaro ("Fintanto che...", "Al termine del Turno...", "Entro Xm...") ed effetto meccanico preciso.
E. Ricompense (Modifiche / Aggiornamento Tabella % — Tiri: ${d.lootRolls || defaultLootRolls}): indica solo le modifiche/aggiunte o la tabella % aggiornata (1%–100% continua e non sovrapposta, se rivista per Rex) con Intervallo %, Oggetto / Reagente, Rarità (un singolo grado scelto esclusivamente tra: ${rexAllowedRarity}; non superare mai ${rexMaxRarity} ed evita combinazioni con slash tipo E/F), Valore (Basso / Medio/Basso / Medio / Medio/Alto / Alto / Molto Alto) e, per le voci più rare (entro ${rexMaxRarity}), Effetto.
F. Conoscenze & Punto Debole (Modifiche e Nuove Aggiunte): indica solo le voci aggiunte o aggiornate fino alla difficoltà "${tInfo.weak ?? "Difficile"}", includendo l'eventuale aggiornamento/aggiunta del Punto Debole a "${tInfo.weak ?? "Difficile"}". Per ciascuna voce indica:
   - Titolo, Difficoltà (fino a "${tInfo.weak ?? "Difficile"}")
   - Estratto narrativo (con eventuali indizi tattici impliciti), Fonte
   - Bonus (ometti se non difficoltà "${tInfo.weak ?? "Difficile"}"; oppure inserisci effetto/capacità/manovra/contrasto/evento unico)
G. Morfologia, Lore & Note del Giudice (Solo Aggiunte / Variazioni Rex): aggiunte o sfumature specifiche della variante Rex su Morfologia ed Etologia, Approfondimenti / Leggende / Curiosità e suggerimenti per il Master (tattica e gestione in scontro).`;
        }
    },

    /* ------------------------------------------------------------------
       5. FINESTRA "COPIA PROMPT" (il markup è in index.html)
       ------------------------------------------------------------------ */
    openModal(title, text) {
        const modal = document.getElementById("aiPromptModal");
        const textarea = document.getElementById("aiPromptTextarea");
        const copyBtn = document.getElementById("copyAiPromptBtn");
        if (!modal || !textarea) return;

        const titleEl = modal.querySelector("h3");
        if (titleEl && title) titleEl.textContent = title;
        textarea.value = text;
        if (copyBtn) copyBtn.textContent = "📋 Copia Prompt";
        modal.classList.add("open");
    },

    closeModal() {
        const modal = document.getElementById("aiPromptModal");
        if (modal) modal.classList.remove("open");
    },

    async copyToClipboard() {
        const textarea = document.getElementById("aiPromptTextarea");
        const copyBtn = document.getElementById("copyAiPromptBtn");
        if (!textarea) return;
        try {
            await navigator.clipboard.writeText(textarea.value);
        } catch {
            textarea.select();
            document.execCommand("copy");
        }
        if (copyBtn) copyBtn.textContent = "✓ Copiato!";
        window.AevumApp.showToast("Prompt IA copiato negli appunti!", "success");
    }
};
