/* ============================================================================
   ÆVUM — TABELLE E DATI DI GIOCO
   Qui stanno tutte le tabelle, gli elenchi e le regole numeriche usate dall'app.
   I testi dei prompt per l'IA NON sono qui: si trovano in ai-prompts.js
   (che però legge queste tabelle).

   Sezioni (nell'ordine in cui compaiono):
     · PG ................. abilità, dadi, indebolimenti, specie, origini, vocazioni
     · LETALITÀ ........... Tabella 26.1 e rarità delle ricompense, Phylum
     · CREATURE ........... dadi, resistenze, condizioni, tipi di danno/indebolimento,
                            taglie, letalità, tipi di manovra, difficoltà conoscenze,
                            tiri ricompense per taglia
     · MAESTRIE ........... tipi di maestria e Vie
     · ARTIFICI/MISCELE ... tabelle per Livello e per Linea di Sangue, reagenti
   ============================================================================ */
window.AevumData = {
    SKILLS_BY_CATEGORY: {
        "Vigore": ["Impeto", "Conduzione", "Fermezza"],
        "Riflessi": ["Acrobazia", "Furtività", "Mani Abili", "Percezione"],
        "Intuito": ["Alchimia", "Cultismo", "Medicina", "Ingegneria", "Sopravvivenza", "Esperto Locale"],
        "Prestigio": ["Sotterfugio", "Intimorire", "Influenza"]
    },

    DICE_SVG: [
        '<svg class="dice-icon" viewBox="0 0 100 100" title="d4"><polygon points="50,15 90,85 10,85"/></svg>',
        '<svg class="dice-icon" viewBox="0 0 100 100" title="d6"><rect x="15" y="15" width="70" height="70" rx="6"/></svg>',
        '<svg class="dice-icon" viewBox="0 0 100 100" title="d8"><polygon points="50,10 90,50 50,90 10,50"/></svg>',
        '<svg class="dice-icon" viewBox="0 0 100 100" title="d10"><polygon points="50,10 90,38 75,85 25,85 10,38"/></svg>',
        '<svg class="dice-icon" viewBox="0 0 100 100" title="d12"><polygon points="50,10 85,30 85,70 50,90 15,70 15,30"/></svg>'
    ],

    DEBUFF_ICONS: [
        { icon: "🩸Ferita", name: "Ferita" },
        { icon: "🧪Veleno", name: "Avvelenamento" },
        { icon: "☢️Malattia", name: "Malattia" },
        { icon: "🔥Termico", name: "Termico" },
        { icon: "🪫Esausto", name: "Esausto" }
    ],

    SPECIES_LIST: ["Jawara", "Licas", "Mezzelfo", "Mezzorco", "Nano", "Umano"],

    ORIGINS_LIST: [
        "Cacciatore di Stelle", "Ciò che Abita l'Oltremondo", "Dannatamente Troppo Curioso",
        "Eureka!!!", "Il Fuoco della Vendetta", "Il Furto Perfetto", "Il Richiamo dell'Artista",
        "Il Vero Potere", "Intrighi a Corte", "La Cura", "La Gente deve Sapere",
        "La Leggenda del Mare", "La Ricerca del Sapere", "Legami di Sangue",
        "Linguaggi Antichi", "Oltre il Velo dell'Acqua", "Oltre le Terre Conosciute",
        "Quando la Fede Vacilla", "Sulla Strada Polverosa", "Sulle Tracce della Preda",
        "Un Ottimo Affare", "Una Nuova Casa", "Uno Strano Linguaggio"
    ],

    VOCATIONS_LIST: [
        "L'Anima Solitaria", "L'Aristocratico", "L'Artista", "Il Campione",
        "Il Criminale", "Il Curielita", "L'Esploratore", "Il Fabbricante",
        "L'Investigatore", "Il Mercante", "Il Mercenario", "Il Miliziano",
        "Il Ricercatore", "Il Sacerdote", "Lo Sciacallo", "Lo Spirito Libero"
    ],

    BLOODLINES_LIST: [
        "Chiromanzia", "Distorsione", "Elementalismo", "Entropia", "Morfismo", "Trasmutazione"
    ],

    //tabella 26.1
    LETHALITY_TABLE: {
        "Innocuo": { pc: "5–15", dpt: "10", resSum: 16, d1: "1d4", d2: "1d4", d3: "—", d4: "—", tol: "0", vuln: "2–3", imm: "0", man: "1", weak: "Semplice", size: "Media" },
        "1":       { pc: "15–20", dpt: "15", resSum: 32, d1: "1d4", d2: "1d4", d3: "—", d4: "—", tol: "0", vuln: "2–3", imm: "0", man: "1", weak: "Semplice", size: "Media" },
        "2":       { pc: "21–40", dpt: "25", resSum: 64, d1: "1d6", d2: "1d4", d3: "1d4", d4: "—", tol: "0", vuln: "2–3", imm: "0", man: "2", weak: "Media", size: "Media" },
        "3":       { pc: "41–60", dpt: "35", resSum: 80, d1: "1d6", d2: "1d4", d3: "1d4", d4: "—", tol: "0", vuln: "2", imm: "0", man: "2", weak: "Media", size: "Grande" },
        "4":       { pc: "61–80", dpt: "45", resSum: 96, d1: "1d8", d2: "1d6", d3: "1d4", d4: "—", tol: "1", vuln: "2", imm: "0", man: "2", weak: "Difficile", size: "Grande" },
        "5":       { pc: "81–100", dpt: "55", resSum: 112, d1: "1d8", d2: "1d6", d3: "1d6", d4: "1d4", tol: "1", vuln: "1–2", imm: "0", man: "3", weak: "Difficile", size: "Enorme" },
        "6":       { pc: "101–120", dpt: "65", resSum: 168, d1: "1d10", d2: "1d8", d3: "1d6", d4: "1d4", tol: "2", vuln: "1–2", imm: "1", man: "3", weak: "Ardua", size: "Enorme" },
        "7":       { pc: "121–140", dpt: "75", resSum: 184, d1: "1d10", d2: "1d8", d3: "1d8", d4: "1d6", tol: "2", vuln: "1", imm: "1", man: "3", weak: "Ardua", size: "Mastodontica" },
        "8":       { pc: "141–160", dpt: "80", resSum: 192, d1: "1d12", d2: "1d10", d3: "1d8", d4: "1d6", tol: "3", vuln: "1", imm: "3", man: "3", weak: "Eroica", size: "Mastodontica" },
        "9":       { pc: "161–180", dpt: "85", resSum: 224, d1: "1d12", d2: "1d10", d3: "1d10", d4: "1d8", tol: "3", vuln: "0–1", imm: "2", man: "3", weak: "Eroica", size: "Colossale" },
        "10":      { pc: "181–200", dpt: "90", resSum: 248, d1: "1d12", d2: "1d12", d3: "1d10", d4: "1d8", tol: "4", vuln: "0–1", imm: "2", man: "3", weak: "Eroica", size: "Colossale" },
        "Mortale": { pc: "200+", dpt: "95+", resSum: null, d1: "1d12+", d2: "1d12", d3: "1d10+", d4: "1d8+", tol: "4+", vuln: "0–1", imm: "2–3+", man: "3+", weak: "Eroica", size: "Colossale" }
    },

    //tabella rarità ricompense
    LETHALITY_LOOT_RARITY_TABLE: {
        "Innocuo": { maxRarity: "A", allowed: "A", note: "Solo materiali comunissimi/base (Rarità A)." },
        "1":       { maxRarity: "B", allowed: "A, B", note: "Rarità consentite: A o B (massimo B)." },
        "2":       { maxRarity: "C", allowed: "A, B, C", note: "Rarità consentite: A, B o C (massimo C; vietate D, E, F e Unica)." },
        "3":       { maxRarity: "C", allowed: "A, B, C", note: "Rarità consentite: A, B o C (massimo C; vietate D, E, F e Unica)." },
        "4":       { maxRarity: "D", allowed: "A, B, C, D", note: "Rarità consentite: fino a D (vietate E, F e Unica)." },
        "5":       { maxRarity: "D", allowed: "A, B, C, D", note: "Rarità consentite: fino a D (vietate E, F e Unica)." },
        "6":       { maxRarity: "E", allowed: "A, B, C, D, E", note: "Rarità consentite: fino a E (vietate F e Unica)." },
        "7":       { maxRarity: "E", allowed: "A, B, C, D, E", note: "Rarità consentite: fino a E (vietate F e Unica)." },
        "8":       { maxRarity: "F", allowed: "A, B, C, D, E, F", note: "Rarità consentite: fino a F (vietata Unica)." },
        "9":       { maxRarity: "F", allowed: "A, B, C, D, E, F", note: "Rarità consentite: fino a F (vietata Unica)." },
        "10":      { maxRarity: "F", allowed: "A, B, C, D, E, F", note: "Rarità consentite: fino a F (vietata Unica)." },
        "Mortale": { maxRarity: "Unica", allowed: "A, B, C, D, E, F, Unica", note: "Rarità consentite: da A fino a F, più 'Unica' (esclusiva della letalità Mortale)." }
    },

    PHYLUM_LIST: [
        "Assemblato", "Bestia", "Civilizzato", "Drago", "Infuso", "Morbo", "Ritornato"
    ],

    PHYLUM_NOTES: {
        "Assemblato": "Frutto della tecnologia dell'Impero mosso da Frammenti di Ævum; rari esemplari con Memoria a liquido manifestano semi-coscienza legata all'Ævum.",
        "Bestia": "Creature invertebrate o vertebrate con vita solitaria o di branco, dagli animali comuni ai più singolari.",
        "Civilizzato": "Creature evolute in comunità strutturate con conoscenze anche basilari e uso di attrezzi.",
        "Drago": "Creature antiche: in quiescenza il corpo diventa casa del nuovo Drago che rinasce dalle sue carni mantenendo il patrimonio genetico.",
        "Infuso": "Creature nate o modificate dalla convivenza con i Frammenti dell'Ævum, spesso con capacità affini all'alchimia.",
        "Morbo": "Microrganismi simbiotici legati a un altro Phylum che mutano l'ospite: caratteristiche, manovre, peculiarità e conoscenze coesistono, ma in caso di incongruenze prevale il Morbo.",
        "Ritornato": "Creature aberranti nate da errori che hanno permesso ad alcune anime di tornare sul piano dei vivi dall'Oltremondo."
    },

    CREATURE_DICE_OPTIONS: ["—", "1d4", "1d6", "1d8", "1d10", "1d12", "1d20"],
    MACRO_AREAS: ["Vigore", "Riflessi", "Intuito", "Prestigio"],
    RES_KEYS: ["VIG", "RIF", "INT", "PRE"],
    CONDITIONS_LIST: [
        "Assordato", "Inabile", "Intimorito", "Prono", "Sanguinante", "Sensibilità alla luce",
        "Spaventato", "Stordito", "Trattenuto", "Vista Assente", "Vista Ostacolata"
    ],

    // Tipi di danno e di indebolimento del sistema (usati da creature, artifici e prompt IA)
    DAMAGE_TYPES: [
        "Corrosivo", "Infezione", "Contundente", "Perforante",
        "Gelo", "Tagliente", "Folgorante", "Tossico", "Ustione"
    ],
    DEBUFF_TYPES: ["Ferita", "Termico", "Malattia", "Avvelenamento", "Esausto"],

    // Opzioni delle schede Creatura
    SIZE_LIST: ["Minuscola", "Piccola", "Media", "Grande", "Enorme", "Mastodontica", "Colossale"],
    LETHALITY_LIST: ["Innocuo", "1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "Mortale"],
    MANEUVER_TYPES: ["MANOVRA [ATTACCO]", "MANOVRA [MAESTRIA]", "MANOVRA [LOTTA]", "Contrasto", "Sinergia"],
    KNOWLEDGE_DIFFICULTIES: ["Semplice", "Media", "Difficile", "Ardua", "Eroica"],

    // Numero di tiri sulla tabella ricompense in base alla Taglia
    LOOT_ROLLS_BY_SIZE: {
        "Minuscola": "X1",
        "Piccola": "X2",
        "Media": "X3",
        "Grande": "X5",
        "Enorme": "X6",
        "Mastodontica": "X8",
        "Colossale": "X10"
    },

    // Ingombro massimo delle tasche del PG
    POCKET_LIMITS: { side: 8, central: 22 },

    // Opzioni delle Maestrie del PG
    MASTERY_TYPES: ["Manovra", "Sinergia", "Contrasto", "Attiva", "Passiva"],
    MASTERY_PATHS: [
        "Via della Sapienza",
        "Via dell'Autorevolezza",
        "Via del Maglio e dell'Incudine",
        "Via dell'Ultimo Baluardo",
        "Via del Maestro d'Armi",
        "Via del Duellante",
        "Via della Lama Leggera",
        "Via della Furia",
        "Via della Guardia di Lancia",
        "Via del Tiratore",
        "Via del Sangue e della Polvere",
        "Via del Cavaliere",
        "Via della Sentinella",
        "Via dell'Avventuriero"
    ],

    // Tabelle creazione Artifici e Miscele
    ARTIFICE_LEVELS: ["1", "2", "3", "4", "5", "6"],

    // Definizioni di Artificio e Miscela in base al campo selezionato
    ARTIFICE_TYPE_DEFINITIONS: {
        artifice: {
            label: "Artificio",
            definition: "Un Artificio è una manifestazione alchemica effettuata sul momento da un individuo e quindi non richiede un contenitore di miscela per la conservazione. È legata ad una Linea di Sangue e a un Livello."
        },
        mixture: {
            label: "Miscela",
            definition: "Una Miscela è una preparazione alchemica precedentemente effettuata e conservata in un contenitore di miscela dedicato (es. fiala, ampolla, capsula). Una Miscela può essere usata anche da chi non l'ha creata. È legata a una Linea di Sangue e a un Livello del creatore."
        }
    },

    ARTIFICE_RARITY_BY_LEVEL: {
        "1": { rarity: "A", note: "Valore reagenti: Basso" },
        "2": { rarity: "B", note: "Valore reagenti: Medio-Basso" },
        "3": { rarity: "C", note: "Valore reagenti: Medio" },
        "4": { rarity: "D + A", note: "Valore reagenti: Medio-Alto + Basso" },
        "5": { rarity: "E + B", note: "Valore reagenti: Alto + Medio-Basso" },
        "6": { rarity: "F + C", note: "Valore reagenti: Molto Alto + Medio" }
    },

    MIXTURE_CLESSIDRE_BY_LEVEL: {
        "1": 1,
        "2": 1,
        "3": 2,
        "4": 2,
        "5": 3,
        "6": 3
    },

    ARTIFICE_CATALYST_BY_LEVEL: {
        "1": "1",
        "2": "1",
        "3": "2",
        "4": "2",
        "5": "3",
        "6": "3"
    },

    ARTIFICE_EXHAUSTION_BY_LEVEL: {
        "1": "1d2 Round",
        "2": "1d2 Round",
        "3": "1d4 Round",
        "4": "1d4 Round",
        "5": "1d6 Round",
        "6": "1d6 Round"
    },

    ARTIFICE_AREA_LIMITS_BY_LEVEL: {
        "1": { sphereOrConeMax: "0m", coneMax: "0m", lineMax: "3m" },
        "2": { sphereOrConeMax: "1m", coneMax: "2m", lineMax: "3m" },
        "3": { sphereOrConeMax: "2m", coneMax: "3m", lineMax: "6m" },
        "4": { sphereOrConeMax: "3m", coneMax: "4m", lineMax: "9m" },
        "5": { sphereOrConeMax: "4m", coneMax: "5m", lineMax: "12m" },
        "6": { sphereOrConeMax: "6m", coneMax: "6m", lineMax: "15m" }
    },

    MIXTURE_CONTAINERS_BY_LEVEL: {
        "1": [
            "Fiala di Vetro", "Ampolla d'Acciaio", "Fiala con Sfere di Silicio",
            "Ampolla di Cristallo", "Fiala di Vetro Ambrato"
        ],
        "2": [
            "Fiala di Vetro", "Ampolla d'Acciaio", "Fiala con Sfere di Silicio",
            "Ampolla di Cristallo", "Fiala di Vetro Ambrato"
        ],
        "3": [
            "Contagocce", "Fiala di Vetro Termico", "Fiala in Ævum",
            "Siringa Alchemica", "Fiala a Doppia camera"
        ],
        "4": [
            "Contagocce", "Fiala di Vetro Termico", "Fiala in Ævum",
            "Siringa Alchemica", "Fiala a Doppia camera"
        ],
        "5": [
            "Ampolla in Acciaio con Sifone", "Ampolla Fotocromatica", "Capsula Solubile",
            "Fiala Isolante", "Barattolo Autosigillante", "ExoTeca"
        ],
        "6": [
            "Ampolla in Acciaio con Sifone", "Ampolla Fotocromatica", "Capsula Solubile",
            "Fiala Isolante", "Barattolo Autosigillante", "ExoTeca"
        ]
    },

    ARTIFICE_EFFECT_TIERS_BY_BLOODLINE: {
        "Distorsione": {
            mildMinLevel: 1,
            mediumMinLevel: 3,
            severeMinLevel: 5
        },
        "Chiromanzia": {
            mildMinLevel: 1,
            mediumMinLevel: 3,
            severeMinLevel: 5
        },
        "Morfismo": {
            mildMinLevel: 1,
            mediumMinLevel: 2,
            severeMinLevel: 4
        },
        "Trasmutazione": {
            mildMinLevel: 1,
            mediumMinLevel: 2,
            severeMinLevel: 4
        },
        "Elementalismo": {
            mildMinLevel: 1,
            mediumMinLevel: 3,
            severeMinLevel: 5
        },
        "Entropia": {
            mildMinLevel: 1,
            mediumMinLevel: 3,
            severeMinLevel: 5
        }
    },

    ARTIFICE_EFFECT_LISTS: {
        mild: [
            "Vista Ostacolata", "Sensibilità alla Luce", "Assordato",
            "Prono", "Intimorito", "Sanguinante",
            "Buona Sorte", "Mala Sorte", "Tolleranza"
        ],
        medium: [
            "Vista Assente", "Trattenuto", "Spaventato",
            "Incremento e Decremento di Dado", "Vulnerabilità"
        ],
        severe: [
            "Inabile", "Stordito", "Immunità"
        ]
    },

    ARTIFICE_DAMAGE_RESIST_BY_LEVEL_AND_BLOODLINE: {
        "Distorsione": {
            "1": { pc: 18, pr: 12 },
            "2": { pc: 22, pr: 24 },
            "3": { pc: 28, pr: 32 },
            "4": { pc: 32, pr: 40 },
            "5": { pc: 36, pr: 48 },
            "6": { pc: 40, pr: 60 }
        },
        "Chiromanzia": {
            "1": { pc: 18, pr: 12 },
            "2": { pc: 22, pr: 24 },
            "3": { pc: 28, pr: 32 },
            "4": { pc: 32, pr: 40 },
            "5": { pc: 36, pr: 48 },
            "6": { pc: 40, pr: 60 }
        },
        "Morfismo": {
            "1": { pc: 20, pr: 8 },
            "2": { pc: 26, pr: 16 },
            "3": { pc: 32, pr: 24 },
            "4": { pc: 38, pr: 32 },
            "5": { pc: 44, pr: 40 },
            "6": { pc: 50, pr: 48 }
        },
        "Trasmutazione": {
            "1": { pc: 20, pr: 8 },
            "2": { pc: 26, pr: 16 },
            "3": { pc: 32, pr: 24 },
            "4": { pc: 38, pr: 32 },
            "5": { pc: 44, pr: 40 },
            "6": { pc: 50, pr: 48 }
        },
        "Elementalismo": {
            "1": { pc: 22, pr: 8 },
            "2": { pc: 30, pr: 12 },
            "3": { pc: 38, pr: 20 },
            "4": { pc: 44, pr: 24 },
            "5": { pc: 52, pr: 28 },
            "6": { pc: 60, pr: 32 }
        },
        "Entropia": {
            "1": { pc: 22, pr: 8 },
            "2": { pc: 30, pr: 12 },
            "3": { pc: 38, pr: 20 },
            "4": { pc: 44, pr: 24 },
            "5": { pc: 52, pr: 28 },
            "6": { pc: 60, pr: 32 }
        }
    },

    ARTIFICE_REDUCTIONS: {
        effects: { mild: -2, medium: -3, severe: -5 },
        areaSphereCone: { "1m": -2, "2m": -4, "3m": -6, "4m": -8, "5m": -10, "6m": -12 },
        areaLine: { "3m": -1, "6m": -2, "9m": -3, "12m": -4, "15m": -5 },
        range: { "2m": -1, "3-4m": -2, "5-6m": -3, "7-8m": -4, "9-10m": -5, "11-12m": -6, "13-14m": -7, "15-16m": -8 },
        exhaustion: { "1d2 Round": -1, "1d4 Round": -3, "1d6 Round": -5 }
    },

    ARTIFICE_INCREMENTS_BY_LEVEL: {
        "1": { pc: "+1 PC", pm: "+1 PM", reagentTier: "A" },
        "2": { pc: "+1 PC", pm: "+1 PM", reagentTier: "B" },
        "3": { pc: "+2 PC", pm: "+2 PM", reagentTier: "C" },
        "4": { pc: "+2 PC", pm: "+2 PM", reagentTier: "D" },
        "5": { pc: "+3 PC", pm: "+3 PM", reagentTier: "E" },
        "6": { pc: "+3 PC", pm: "+3 PM", reagentTier: "F" }
    },

    // Vincoli tematici e tipi di danno per Linea di Sangue (Artifici e Miscele)
    BLOODLINE_ALCHEMY_CONSTRAINTS: {
        "Distorsione": {
            roleTitle: "Manipolatore",
            allowed: [
                "Soggiogare la mente e modificare il pensiero altrui",
                "Creare allucinazioni, illusioni di luce, alterazione dei sensi o ammaliamento",
                "Creare veleni e tossine coerenti con la linea di sangue e le tabelle"
            ],
            forbidden: [
                "Manipolare direttamente elementi naturali come fuoco/ustioni, vento, fulmini/elettricità o ghiaccio",
                "Alterare strutturalmente materia inorganica (metallo, roccia, vetro) o materia organica (tessuti, carne, sangue)",
                "Fornire percezione extrasensoriale o preveggenza tipica della Chiromanzia"
            ],
            damageTypes: ["Tossico", "Infezione"]
        },
        "Trasmutazione": {
            roleTitle: "Trasmutatore",
            allowed: [
                "Plasmare e modificare la materia inorganica (pietra, roccia, metallo, vetro, terra) cambiando forma, peso, stato o utilità",
                "Generare vibrazioni/esplosioni o corrosione legate alla materia inorganica"
            ],
            forbidden: [
                "Modificare direttamente materia organica vivente o non vivente (carne, sangue, tessuti, vegetazione)",
                "Creare allucinazioni o manipolazione mentale (ambito Distorsione)",
                "Fornire preveggenza o percezione extrasensoriale (ambito Chiromanzia)"
            ],
            damageTypes: ["Contundente", "Perforante", "Tagliente", "Corrosivo"]
        },
        "Entropia": {
            roleTitle: "Entropista",
            allowed: [
                "Piegare le forze invisibili dell'ambiente, campi magnetici, vibrazioni sonore/onde d'urto ed energia elettrostatica",
                "Generare onde o effetti entropici distruttivi o disgregatori"
            ],
            forbidden: [
                "Creare allucinazioni mentali o soggiogamento psichico (ambito Distorsione)",
                "Alterare materia organica/biologica (ambito Morfismo)",
                "Fornire preveggenza o percezione extrasensoriale (ambito Chiromanzia)"
            ],
            damageTypes: ["Folgorante", "Contundente"]
        },
        "Morfismo": {
            roleTitle: "Morfista",
            allowed: [
                "Modificare e plasmare materia organica (carne, sangue, tessuti, articolazioni, organi, vegetazione, esseri viventi o resti organici)",
                "Applicare potenziamenti o alterazioni biologiche/organiche"
            ],
            forbidden: [
                "Plasmare materia inorganica come roccia, metallo o vetro (ambito Trasmutazione)",
                "Creare allucinazioni o controllo mentale (ambito Distorsione)",
                "Manipolare elementi naturali come fuoco, fulmini o vento (ambito Elementalismo)"
            ],
            damageTypes: ["Infezione", "Tossico", "Tagliente", "Perforante", "Contundente"]
        },
        "Elementalismo": {
            roleTitle: "Elementalista",
            allowed: [
                "Controllare e modellare elementi naturali e intangibili come fuoco/combustioni, vento, elettricità/folgore e gelo",
                "Manifestare effetti di energia elementale"
            ],
            forbidden: [
                "Creare allucinazioni o manipolazione mentale (ambito Distorsione)",
                "Alterare materia organica/biologica come mutazione di carne o sangue (ambito Morfismo)",
                "Fornire preveggenza o lettura del futuro (ambito Chiromanzia)"
            ],
            damageTypes: ["Ustione", "Folgorante", "Gelo"]
        },
        "Chiromanzia": {
            roleTitle: "Chiromante",
            allowed: [
                "Estendere i sensi oltre la normalità, manipolare luce e ombre/tenebre",
                "Percepire o individuare una creatura specifica, intuire o prevedere un'azione imminente"
            ],
            forbidden: [
                "Creare allucinazioni mentali invasive o soggiogamento del pensiero (ambito Distorsione)",
                "Trasformare materia organica (ambito Morfismo) o materia inorganica (ambito Trasmutazione)",
                "Controllare elementi naturali come fuoco, fulmini o gelo (ambito Elementalismo)"
            ],
            damageTypes: ["Folgorante", "Ustione"]
        }
    },

    // Reagenti Alchemici per Linea di Sangue (Tab. 26.2.1 e 26.2.2)
    BLOODLINE_REAGENTS: {
        "Distorsione": {
            "1": [
                { reagent: "Spore Fungine", effect: "Distorsione della Realtà" },
                { reagent: "Cera d'Api", effect: "Ammaliamento" },
                { reagent: "Malerbe Essiccate", effect: "Effetti Velenosi e Tossici" },
                { reagent: "Polline", effect: "Alterazione dei Sensi" }
            ],
            "2": [
                { reagent: "Trito d'Erbe Amare", effect: "Distorsione della Realtà / Ammaliamento" },
                { reagent: "Nettare Concentrato", effect: "Effetti Velenosi e Tossici" },
                { reagent: "Bava di Rospo", effect: "Alterazione dei Sensi" },
                { reagent: "Macerato di Falene", effect: "Alterazione dei Sensi" }
            ],
            "3": [
                { reagent: "Bava di Lumaca", effect: "Distorsione della Realtà" },
                { reagent: "Cristalli di Miele", effect: "Ammaliamento" },
                { reagent: "Estratto di Malerbe / Pungiglione di Vespa", effect: "Effetti Velenosi e Tossici" },
                { reagent: "Distillato Alcolico", effect: "Alterazione dei Sensi" }
            ],
            "4": [
                { reagent: "Zinco", effect: "Distorsione della Realtà" },
                { reagent: "Fiori Allucinogeni", effect: "Ammaliamento" },
                { reagent: "Veleno di Serpe", effect: "Effetti Velenosi e Tossici" },
                { reagent: "Funghi Psicotici", effect: "Alterazione dei Sensi" }
            ],
            "5": [
                { reagent: "Polvere di Zinco", effect: "Distorsione della Realtà" },
                { reagent: "Boccioli Infusi", effect: "Ammaliamento" },
                { reagent: "Gocce di Mercurio", effect: "Effetti Velenosi e Tossici" },
                { reagent: "Cerebro di Roditore", effect: "Alterazione dei Sensi" }
            ],
            "6": [
                { reagent: "Bacche Psicodegenerative", effect: "Distorsione della Realtà" },
                { reagent: "Macerati", effect: "Ammaliamento" },
                { reagent: "Cristalli d'Arsenico", effect: "Effetti Velenosi e Tossici" },
                { reagent: "Cerebro sotto Spirito", effect: "Alterazione dei Sensi" }
            ]
        },
        "Chiromanzia": {
            "1": [
                { reagent: "Scheggia di Vetro", effect: "Manipolare la Luce" },
                { reagent: "Cenere", effect: "Manipolare le Ombre" },
                { reagent: "Piuma", effect: "Visione e Preveggienza" },
                { reagent: "Foglie da Infusione", effect: "Potenziamento Sensoriale" }
            ],
            "2": [
                { reagent: "Prisma di Quarzo", effect: "Manipolare la Luce" },
                { reagent: "Nerofumo", effect: "Manipolare le Ombre" },
                { reagent: "Radici Disidratate", effect: "Visione e Preveggienza" },
                { reagent: "Trito d'Erbe Officinali", effect: "Potenziamento Sensoriale" }
            ],
            "3": [
                { reagent: "Nastri di Magnesio", effect: "Manipolare la Luce" },
                { reagent: "Pece Vegetale", effect: "Manipolare le Ombre" },
                { reagent: "Bulbo Oculare", effect: "Visione e Preveggienza" },
                { reagent: "Cristalli di Clorofilla", effect: "Potenziamento Sensoriale" }
            ],
            "4": [
                { reagent: "Linfa Bioluminescente", effect: "Manipolare la Luce" },
                { reagent: "Schegge di Alabastro", effect: "Manipolare le Ombre" },
                { reagent: "Incenso Psicoattivo", effect: "Visione e Preveggienza" },
                { reagent: "Latte di Papavero", effect: "Potenziamento Sensoriale" }
            ],
            "5": [
                { reagent: "Polvere di Magnesio", effect: "Manipolare la Luce" },
                { reagent: "Polvere di Alabastro", effect: "Manipolare le Ombre" },
                { reagent: "Estratto di Viscere", effect: "Visione e Preveggienza" },
                { reagent: "Argento Purificato", effect: "Potenziamento Sensoriale" }
            ],
            "6": [
                { reagent: "Diamante", effect: "Manipolare la Luce" },
                { reagent: "Tormalina Nera", effect: "Manipolare le Ombre" },
                { reagent: "Lacrima Purificata", effect: "Visione e Preveggienza" },
                { reagent: "Perle di Giada", effect: "Potenziamento Sensoriale" }
            ]
        },
        "Entropia": {
            "1": [
                { reagent: "Scaglie di Ruggine", effect: "Campi Magnetici" },
                { reagent: "Sale", effect: "Canalizzare Onde d'Urto / Energia / Elettrostatica / Energia Entropica" },
                { reagent: "Peluria sotto Spirito", effect: "Energia / Elettrostatica / Energia Entropica" }
            ],
            "2": [
                { reagent: "Limatura Rugginosa", effect: "Campi Magnetici" },
                { reagent: "Limatura di Alluminio", effect: "Campi Magnetici" },
                { reagent: "Sale Raffinato", effect: "Canalizzare Onde d'Urto" },
                { reagent: "Lana Raffinata", effect: "Energia / Elettrostatica / Energia Entropica" },
                { reagent: "Schegge di Alluminio", effect: "Energia Entropica" }
            ],
            "3": [
                { reagent: "Ferro Grezzo", effect: "Campi Magnetici" },
                { reagent: "Sali di Piombo", effect: "Canalizzare Onde d'Urto" },
                { reagent: "Rame Grezzo", effect: "Energia / Elettrostatica" },
                { reagent: "Polvere di Fosforo", effect: "Energia Entropica" }
            ],
            "4": [
                { reagent: "Limatura di Ferro", effect: "Campi Magnetici" },
                { reagent: "Iridio Grezzo", effect: "Canalizzare Onde d'Urto" },
                { reagent: "Fili di Rame", effect: "Energia Elettrostatica" },
                { reagent: "Fosforo Bianco", effect: "Energia Entropica" }
            ],
            "5": [
                { reagent: "Magnetite", effect: "Campi Magnetici" },
                { reagent: "Fili di Stagno", effect: "Canalizzare Onde d'Urto" },
                { reagent: "Fili d'Argento", effect: "Energia Elettrostatica" },
                { reagent: "Oro Grezzo", effect: "Energia Entropica" }
            ],
            "6": [
                { reagent: "Limatura di Magnetite", effect: "Campi Magnetici" },
                { reagent: "Scaglie di Ossidiana", effect: "Canalizzare Onde d'Urto" },
                { reagent: "Argento Vivo", effect: "Energia Elettrostatica" },
                { reagent: "Polvere d'Oro", effect: "Energia Entropica" }
            ]
        },
        "Trasmutazione": {
            "1": [
                { reagent: "Terra Argillosa", effect: "Trasmutare la Materia" },
                { reagent: "Succhi Gastrici", effect: "Corrosione" },
                { reagent: "Melassa Zuccherina", effect: "Modificare Stato della Materia" },
                { reagent: "Salgemma", effect: "Vibrazioni ed Esplosioni" }
            ],
            "2": [
                { reagent: "Torba", effect: "Trasmutare la Materia" },
                { reagent: "Urina Concentrata", effect: "Corrosione" },
                { reagent: "Gomma Naturale", effect: "Modificare Stato della Materia" },
                { reagent: "Polvere di Salgemma", effect: "Vibrazioni ed Esplosioni" }
            ],
            "3": [
                { reagent: "Calce Aerea", effect: "Trasmutare la Materia" },
                { reagent: "Aceto", effect: "Corrosione" },
                { reagent: "Colla di pesce", effect: "Modificare Stato della Materia" },
                { reagent: "Frammenti di Ghisa", effect: "Vibrazioni ed Esplosioni" }
            ],
            "4": [
                { reagent: "Impasto Amidoso", effect: "Trasmutare la Materia" },
                { reagent: "Olio Ossidico", effect: "Corrosione" },
                { reagent: "Nitrum Flammans", effect: "Modificare Stato della Materia" },
                { reagent: "Schegge di Selce", effect: "Vibrazioni ed Esplosioni" }
            ],
            "5": [
                { reagent: "Cristalli di Potassio", effect: "Trasmutare la Materia" },
                { reagent: "Acque Sulfuree", effect: "Corrosione" },
                { reagent: "Marmo Grezzo", effect: "Modificare Stato della Materia" },
                { reagent: "Frammenti di Ardesia", effect: "Vibrazioni ed Esplosioni" }
            ],
            "6": [
                { reagent: "Cristallo Metamorfico", effect: "Trasmutare la Materia" },
                { reagent: "Gas Putrescenti", effect: "Corrosione" },
                { reagent: "Grani di Marmo", effect: "Modificare Stato della Materia" },
                { reagent: "Perla", effect: "Vibrazioni ed Esplosioni" }
            ]
        },
        "Morfismo": {
            "1": [
                { reagent: "Muco", effect: "Modificare e Proteggere Organi Interni" },
                { reagent: "Polvere d'Ossa", effect: "Modificare e Proteggere Tessuti e Articolazioni" },
                { reagent: "Pulviscolo", effect: "Alterazioni Maligne dell'Organismo" },
                { reagent: "Lombrico Essiccato", effect: "Modificare Materia Organica" }
            ],
            "2": [
                { reagent: "Albume d'Uovo", effect: "Modificare e Proteggere Organi Interni" },
                { reagent: "Pelle Conciata", effect: "Modificare e Proteggere Tessuti e Articolazioni" },
                { reagent: "Acqua Stagnante", effect: "Alterazioni Maligne dell'Organismo" },
                { reagent: "Filamenti di Ragnatela", effect: "Modificare Materia Organica" }
            ],
            "3": [
                { reagent: "Gelatina Vegetale", effect: "Modificare e Proteggere Organi Interni" },
                { reagent: "Estratto Ormonale", effect: "Modificare e Proteggere Tessuti e Articolazioni" },
                { reagent: "Feci Essiccate", effect: "Alterazioni Maligne dell'Organismo" },
                { reagent: "Grasso Disidratato", effect: "Modificare Materia Organica" }
            ],
            "4": [
                { reagent: "Unguento di Licheni", effect: "Modificare e Proteggere Organi Interni" },
                { reagent: "Fegato Disidratato", effect: "Modificare e Proteggere Tessuti e Articolazioni" },
                { reagent: "Saliva Condensata", effect: "Alterazioni Maligne dell'Organismo" },
                { reagent: "Sangue Purificato", effect: "Modificare Materia Organica" }
            ],
            "5": [
                { reagent: "Essudato di Anfibio", effect: "Modificare e Proteggere Organi Interni" },
                { reagent: "Polpa di Midollo", effect: "Modificare e Proteggere Tessuti e Articolazioni" },
                { reagent: "Cuore Putrescente", effect: "Alterazioni Maligne dell'Organismo" },
                { reagent: "Cristalli di Sangue", effect: "Modificare Materia Organica" }
            ],
            "6": [
                { reagent: "Ossa Calcificate", effect: "Modificare e Proteggere Organi Interni" },
                { reagent: "Fluido Cerebrale", effect: "Modificare e Proteggere Tessuti e Articolazioni" },
                { reagent: "Essudato Batterico", effect: "Alterazioni Maligne dell'Organismo" },
                { reagent: "Placenta Crioconservata", effect: "Modificare Materia Organica" }
            ]
        },
        "Elementalismo": {
            "1": [
                { reagent: "Corteccia Essiccata", effect: "Controllo delle Combustioni" },
                { reagent: "Lana Grezza", effect: "Controllo della Folgore e dei Venti" },
                { reagent: "Cristalli di Ghiaccio", effect: "Controllo del Gelo" },
                { reagent: "Coagulo di Sangue", effect: "Energia Elementale" }
            ],
            "2": [
                { reagent: "Carbone", effect: "Controllo delle Combustioni" },
                { reagent: "Resina Naturale", effect: "Controllo della Folgore e dei Venti" },
                { reagent: "Salamoia", effect: "Controllo del Gelo" },
                { reagent: "Sangue in Polvere", effect: "Energia Elementale" }
            ],
            "3": [
                { reagent: "Frammenti di Pirite", effect: "Controllo delle Combustioni" },
                { reagent: "Stagno Fuso", effect: "Controllo della Folgore e dei Venti" },
                { reagent: "Limatura di Argento", effect: "Controllo del Gelo" },
                { reagent: "Plasma Sanguigno", effect: "Energia Elementale" }
            ],
            "4": [
                { reagent: "Aghi di Zolfo", effect: "Controllo delle Combustioni" },
                { reagent: "Arsenico Concentrato", effect: "Controllo della Folgore e dei Venti" },
                { reagent: "Argento Purificato", effect: "Controllo del Gelo" },
                { reagent: "Sangue Infuso", effect: "Energia Elementale" }
            ],
            "5": [
                { reagent: "Salnitro", effect: "Controllo delle Combustioni" },
                { reagent: "Polvere di Nickel", effect: "Controllo della Folgore e dei Venti" },
                { reagent: "Sfere di Piombo", effect: "Controllo del Gelo" },
                { reagent: "Polvere di Sangue Infuso", effect: "Energia Elementale" }
            ],
            "6": [
                { reagent: "Polvere Pirica", effect: "Controllo delle Combustioni" },
                { reagent: "Scaglie di Nickel", effect: "Controllo della Folgore e dei Venti" },
                { reagent: "Piombo Fuso", effect: "Controllo del Gelo" },
                { reagent: "Plasma di Sangue Infuso", effect: "Energia Elementale" }
            ]
        }
    },
};