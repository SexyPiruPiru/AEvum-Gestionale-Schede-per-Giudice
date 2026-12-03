window.AevumCreatureSheet = {
    portraitBase64: "",
    isHydrating: false,
    isOrderingKnowledge: false,
    activeForm: "comune",
    formsCache: {
        comune: null,
        elite: null,
        rex: null
    },
    savedFormsFlags: {
        comune: false,
        elite: false,
        rex: false
    },

    LAYERED_FIELDS: [
        "size", "lethality", "maneuversPerRound", "movement", "languages", "habitat",
        "vulnerabilities", "tolerances", "immunities", "description",
        "pcCurr", "pcMax", "pmCurr", "pmMax", "conditions", "resistances", "dice",
        "lootRolls", "maneuvers", "peculiarities", "loot", "knowledge",
        "morphology", "loreExtra", "gmNotes"
    ],

    escAttr(str) {
        return String(str || "").replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
    },

    escHtml(str) {
        return String(str || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    },

    cloneObj(obj) {
        return JSON.parse(JSON.stringify(obj));
    },

    getEvolvedLethality(baseLethality, steps) {
        const val = String(baseLethality || "2").trim();
        if (val === "Innocuo" || val === "Mortale") return null;
        const num = parseInt(val, 10);
        if (isNaN(num) || num < 1 || num > 10) return null;
        const target = num + steps;
        if (target === 11) return "Mortale";
        if (target > 11) return null;
        return String(target);
    },

    parseMaxPcFromRange(pcRange) {
        const str = String(pcRange || "").trim();
        const matches = [...str.matchAll(/(\d+)/g)].map((m) => parseInt(m[1], 10));
        if (!matches.length) return null;
        return Math.max(...matches);
    },

    parseMinVulnFromRange(vulnSpec) {
        const str = String(vulnSpec ?? "").trim();
        const matches = [...str.matchAll(/(\d+)/g)].map((m) => parseInt(m[1], 10));
        if (!matches.length) return null;
        return Math.min(...matches);
    },

    countListedVulnerabilities(vulnText) {
        const str = String(vulnText || "").trim();
        if (!str) return 0;
        const knownTypes = [
            "Corrosivo", "Infezione", "Contundente", "Perforante",
            "Gelo", "Tagliente", "Folgorante", "Tossico", "Ustione"
        ];
        const lower = str.toLowerCase();
        const matched = knownTypes.filter((t) => lower.includes(t.toLowerCase()));
        if (matched.length > 0) return matched.length;
        return str.split(/[,;/\n]+/).map((s) => s.trim()).filter(Boolean).length;
    },

    getFormAvailability(baseLethality, savedFlags) {
        const rexLeth = this.getEvolvedLethality(baseLethality, 1);

        const elitePossible = true;
        const rexPossible = rexLeth !== null;

        const eliteUnlocked = Boolean(savedFlags.comune);
        const rexUnlocked = rexPossible && Boolean(savedFlags.comune) && Boolean(savedFlags.elite);

        return {
            eliteLeth: baseLethality,
            rexLeth,
            elitePossible,
            rexPossible,
            eliteUnlocked,
            rexUnlocked
        };
    },

    extractLayerFromRecord(rec) {
        const layer = {};
        this.LAYERED_FIELDS.forEach((k) => {
            if (rec && rec[k] !== undefined) {
                layer[k] = this.cloneObj(rec[k]);
            }
        });
        return layer;
    },

    resolveEffectiveLayer(formKey) {
        const base = this.formsCache.comune ? this.cloneObj(this.formsCache.comune) : {};
        if (formKey === "comune") return base;

        const eliteMerged = { ...base, ...(this.formsCache.elite ? this.cloneObj(this.formsCache.elite) : {}) };
        if (formKey === "elite") return eliteMerged;

        return { ...eliteMerged, ...(this.formsCache.rex ? this.cloneObj(this.formsCache.rex) : {}) };
    },

    computeDeltaLayer(effectiveData, parentEffectiveData) {
        const delta = {};
        this.LAYERED_FIELDS.forEach((k) => {
            const currStr = JSON.stringify(effectiveData[k] ?? null);
            const parentStr = JSON.stringify(parentEffectiveData[k] ?? null);
            if (currStr !== parentStr) {
                delta[k] = this.cloneObj(effectiveData[k]);
            }
        });
        return delta;
    },

    render(container, draftData, isSavedInDb, isDirty) {
        this.isOrderingKnowledge = false;
        const titleName = (draftData.name && draftData.name.trim()) ? draftData.name.trim() : "Nuova Creatura";

        container.innerHTML = `
            <div class="sheet-header-bar">
                <h2 class="sheet-header-title">
                    <span class="cat-badge creature">Creatura</span>
                    <span id="sheetTitleText">${this.escHtml(titleName)}</span>
                    <span class="status-badge ${isDirty ? "unsaved" : (isSavedInDb ? "saved" : "")}" id="saveStatusBadge">
                        ${isDirty ? "Modifiche non salvate" : (isSavedInDb ? "Salvata" : "Bozza")}
                    </span>
                </h2>
                <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
                    <button type="button" class="btn btn-secondary btn-sm" onclick="AevumApp.duplicateActiveCreature()">⧉ Duplica</button>
                    <button type="button" class="btn btn-secondary btn-sm" id="btnPromptRex" onclick="AevumCreatureSheet.openAiPromptModal('rex')">👑 Prompt IA (Rex)</button>
                    <button type="button" class="btn btn-danger btn-sm" onclick="AevumApp.requestDeleteActive()">🗑 Elimina</button>
                    <button type="button" class="btn btn-success btn-sm" onclick="AevumApp.saveActiveTab()">💾 Salva Scheda</button>
                </div>
            </div>

            <!-- 1. IDENTITÀ & LETALITÀ (TABELLA 26.1) -->
            <div class="section-title">1. Identità, Classificazione &amp; Letalità</div>
            <div class="section-collapse-content">
                <div class="card-box">
                    <div class="info-layout">
                        <div class="info-fields">
                            <div class="row">
                                <div class="field-group" style="flex:2; min-width:180px;">
                                    <label>Nome Creatura:</label>
                                    <input type="text" id="c_name" placeholder="" style="flex:1;" oninput="AevumCreatureSheet.edited()">
                                </div>
                                <div class="field-group" style="flex:1.5; min-width:160px;">
                                    <label>Nome Scientifico:</label>
                                    <input type="text" id="c_epithet" placeholder="Nome latino" style="flex:1;" oninput="AevumCreatureSheet.edited()">
                                </div>
                            </div>

                            <div class="row">
                                <div class="field-group">
                                    <label>Tipo:</label>
                                    <input type="text" id="c_category" list="phylumSuggestions" placeholder="Es: Bestia" style="width:155px;" oninput="AevumCreatureSheet.edited()">
                                    <datalist id="phylumSuggestions">
                                        <option value="Assemblato"></option>
                                        <option value="Bestia"></option>
                                        <option value="Civilizzato"></option>
                                        <option value="Drago"></option>
                                        <option value="Infuso"></option>
                                        <option value="Morbo"></option>
                                        <option value="Ritornato"></option>
                                    </datalist>
                                </div>
                                <div class="field-group">
                                    <label>Taglia:</label>
                                    <select id="c_size" onchange="AevumCreatureSheet.edited(); AevumCreatureSheet.updateGuide();">
                                        <option value="-">- Seleziona -</option>
                                        <option value="Minuscola">Minuscola</option>
                                        <option value="Piccola">Piccola</option>
                                        <option value="Media">Media</option>
                                        <option value="Grande">Grande</option>
                                        <option value="Enorme">Enorme</option>
                                        <option value="Mastodontica">Mastodontica</option>
                                        <option value="Colossale">Colossale</option>
                                    </select>
                                </div>
                                <div class="field-group">
                                    <label>Letalità:</label>
                                    <select id="c_lethality" class="mono-input" onchange="AevumCreatureSheet.onLethalityChanged()">
                                        <option value="Innocuo">Innocuo</option>
                                        <option value="1">1</option>
                                        <option value="2">2</option>
                                        <option value="3">3</option>
                                        <option value="4">4</option>
                                        <option value="5">5</option>
                                        <option value="6">6</option>
                                        <option value="7">7</option>
                                        <option value="8">8</option>
                                        <option value="9">9</option>
                                        <option value="10">10</option>
                                        <option value="Mortale">Mortale</option>
                                    </select>
                                </div>
                                <div class="field-group">
                                    <label>Manovre:</label>
                                    <input type="text" id="c_maneuvers_round" class="mono-input" placeholder="" style="width:62px; text-align:center;" oninput="AevumCreatureSheet.edited()">
                                </div>
                                <div class="field-group">
                                    <label for="c_form_selector">Forma:</label>
                                    <select id="c_form_selector" onchange="AevumCreatureSheet.switchForm(this.value)">
                                        <option value="comune">Comune</option>
                                        <option value="elite">Elite</option>
                                        <option value="rex">Rex</option>
                                    </select>
                                </div>
                            </div>

                            <div class="row">
                                <div class="field-group" style="flex:1; min-width:200px;">
                                    <label>Movimento [Base]:</label>
                                    <input type="text" id="c_movement" placeholder="" style="flex:1;" oninput="AevumCreatureSheet.edited()">
                                </div>
                                <div class="field-group" style="flex:1; min-width:160px;">
                                    <label>Linguaggi:</label>
                                    <input type="text" id="c_languages" placeholder="" style="flex:1;" oninput="AevumCreatureSheet.edited()">
                                </div>
                                <div class="field-group" style="flex:1; min-width:160px;">
                                    <label>Habitat / Regione:</label>
                                    <input type="text" id="c_habitat" placeholder="" style="flex:1;" oninput="AevumCreatureSheet.edited()">
                                </div>
                            </div>

                            <div class="row">
                                <div class="field-group" style="flex:1; min-width:200px;">
                                    <label>Tolleranze:</label>
                                    <input type="text" id="c_tol" placeholder="" style="flex:1;" oninput="AevumCreatureSheet.edited()">
                                </div>
                                <div class="field-group" style="flex:1; min-width:200px;">
                                    <label>Vulnerabilità:</label>
                                    <input type="text" id="c_vuln" placeholder="" style="flex:1;" oninput="AevumCreatureSheet.edited()">
                                </div>
                                <div class="field-group" style="flex:1; min-width:200px;">
                                    <label>Immunità:</label>
                                    <input type="text" id="c_imm" placeholder="" style="flex:1;" oninput="AevumCreatureSheet.edited()">
                                </div>
                            </div>

                            <div style="margin-top:10px;">
                                <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:6px;">
                                    <label for="c_description" style="font-weight:600; color:var(--text-primary);">Descrizione Creatura:</label>
                                    <button type="button" class="btn btn-sm" onclick="AevumCreatureSheet.openAiPromptModal('current')">Genera Prompt IA</button>
                                </div>
                                <textarea id="c_description" rows="3" placeholder="Descrivi l'aspetto, il comportamento e l'idea alla base della creatura. Premendo il pulsante 'Genera Prompt IA' verrà generato un prompt da inviare ad una IA per aiutarti a dare vita alla creatura che hai in mente. ATTENZIONE: il prompt è pensato per una IA che non conosce il gioco e nonostante vengano forniti elementi della Tabella 26.1 e di gioco, la risposta dell'IA è da controllare e adattare alle regole." oninput="AevumCreatureSheet.edited()"></textarea>
                            </div>
                        </div>

                        <div class="portrait-container">
                            <div class="portrait-preview" id="portraitPreview">
                                <span class="portrait-placeholder">Nessuna Illustrazione</span>
                            </div>
                            <input type="file" id="portraitInput" accept="image/*" style="display:none;" onchange="AevumCreatureSheet.handlePortrait(event)">
                            <div style="display:flex; gap:6px; width:100%;">
                                <button type="button" class="btn btn-secondary btn-sm" style="flex:1;" onclick="document.getElementById('portraitInput').click()">Carica</button>
                                <button type="button" class="btn btn-danger btn-sm" onclick="AevumCreatureSheet.removePortrait()">🗑</button>
                            </div>
                        </div>
                    </div>

                    <div class="lethality-guide">
                        <div class="lethality-guide-header">
                            <span>Riferimento Tabella 26.1 — Letalità <span id="guideLethalityLabel" class="mono">2</span> · Forma <span id="guideFormLabel" class="mono">Comune</span></span>
                            <span id="guideResCheck" class="mono">Resistenze: 0 / 64</span>
                        </div>
                        <div class="guide-pills-grid" id="guideStatsGrid"></div>
                    </div>
                </div>
            </div>

            <!-- 2. VITALITÀ, RESISTENZE & DADI ABILITÀ -->
            <div class="section-title">2. Statistiche</div>
            <div class="section-collapse-content">
                <div class="two-col-grid" style="margin-bottom:14px;">
                    <div class="card-box" style="margin-bottom:0;">
                        <h4>Punti Corpo, Punti Mente &amp; Condizioni</h4>
                        <div class="hp-readout">
                            <div class="field-group">
                                <label>PC Attuali:</label>
                                <input type="number" id="c_pc_curr" class="mono-input" style="width:70px; text-align:center;" oninput="AevumCreatureSheet.edited(); AevumCreatureSheet.updateHpBar();"> /
                                <label>Max:</label>
                                <input type="number" id="c_pc_max" class="mono-input" style="width:70px; text-align:center;" oninput="AevumCreatureSheet.edited(); AevumCreatureSheet.updateHpBar();">
                            </div>
                            <div class="field-group">
                                <label>PM Attuali:</label>
                                <input type="number" id="c_pm_curr" class="mono-input" style="width:60px; text-align:center;" oninput="AevumCreatureSheet.edited();"> /
                                <label>Max:</label>
                                <input type="number" id="c_pm_max" class="mono-input" style="width:60px; text-align:center;" oninput="AevumCreatureSheet.edited();">
                            </div>
                        </div>

                        <div class="hp-bar-track"><div class="hp-bar-fill" id="hpBarFill"></div></div>

                        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:10px;">
                            <span id="hpPercentText" class="mono" style="font-size:12px; color:var(--text-secondary);">PC: 0 / 0</span>
                            <div style="display:flex; gap:5px; flex-wrap:wrap;">
                                <button type="button" class="btn-mini dmg" onclick="AevumCreatureSheet.adjustHp(-20)">-20</button>
                                <button type="button" class="btn-mini dmg" onclick="AevumCreatureSheet.adjustHp(-10)">-10</button>
                                <button type="button" class="btn-mini dmg" onclick="AevumCreatureSheet.adjustHp(-5)">-5</button>
                                <button type="button" class="btn-mini dmg" onclick="AevumCreatureSheet.adjustHp(-1)">-1</button>
                                <button type="button" class="btn-mini" onclick="AevumCreatureSheet.fullHeal()">Max</button>
                            </div>
                        </div>

                        <label style="display:block; margin-bottom:4px;">Condizioni / Indebolimenti in gioco:</label>
                        <div class="conditions-grid" id="conditionsGrid"></div>
                    </div>

                    <div class="card-box" style="margin-bottom:0;">
                        <h4>
                            <span>Resistenze</span>
                            <span class="mono" style="font-size:12px; color:var(--accent-aether);">Somma: <span id="resTotalDisplay">0</span></span>
                        </h4>
                        <div id="resContainer"></div>
                    </div>
                </div>

                <div class="card-box">
                    <h4>Dadi Abilità</h4>
                    <div class="macro-dice-grid" id="macroDiceGrid"></div>
                </div>
            </div>

            <!-- 3. MANOVRE & PECULIARITÀ -->
            <div class="section-title">3. Manovre &amp; Peculiarità</div>
            <div class="section-collapse-content">
                <div class="card-box">
                    <h4>
                        <span>Manovre</span>
                        <button type="button" class="btn btn-sm" onclick="AevumCreatureSheet.addManeuver(); AevumCreatureSheet.edited();">+ Manovra</button>
                    </h4>
                    <div id="maneuversList" style="display:grid; grid-template-columns:repeat(auto-fill, minmax(290px, 1fr)); gap:10px; align-items:stretch;"></div>
                </div>

                <div class="card-box">
                    <h4>
                        <span>Peculiarità</span>
                        <button type="button" class="btn btn-sm" onclick="AevumCreatureSheet.addPeculiarity(); AevumCreatureSheet.edited();">+ Peculiarità</button>
                    </h4>
                    <div id="peculiaritiesList" style="display:grid; grid-template-columns:repeat(auto-fill, minmax(290px, 1fr)); gap:10px; align-items:stretch;"></div>
                </div>
            </div>

            <!-- 4. RICOMPENSE & CONOSCENZE -->
            <div class="section-title">4. Ricompense &amp; Conoscenze</div>
            <div class="section-collapse-content">
                <div class="card-box" style="margin-bottom:12px;">
                    <h4>
                        <span>Ricompense (Tabella %)</span>
                        <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap;">
                            <input type="text" id="c_loot_rolls" class="mono-input" placeholder="X3" style="width:52px; padding:4px 6px; font-size:12px; text-align:center;" oninput="AevumCreatureSheet.edited()">
                            <button type="button" class="btn btn-secondary btn-sm" onclick="AevumCreatureSheet.rollLoot()">🎲 1d100</button>
                            <button type="button" class="btn btn-sm" onclick="AevumCreatureSheet.addLoot(); AevumCreatureSheet.edited();">+ Voce</button>
                        </div>
                    </h4>
                    <div id="lootRollResult" style="display:none; margin-bottom:10px; padding:8px 10px; border-radius:var(--radius-sm); background:var(--accent-gold-dim); border:1px solid rgba(212,163,89,0.4); font-size:12.5px;"></div>
                    <div id="lootList" style="display:grid; grid-template-columns:repeat(auto-fill, minmax(260px, 1fr)); gap:8px; align-items:stretch;"></div>
                </div>

                <div class="card-box" style="margin-bottom:0;">
                    <h4>
                        <span>Conoscenze &amp; Punto Debole</span>
                        <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap;">
                            <button type="button" class="btn btn-secondary btn-sm" id="btnOrderKnowledge" onclick="AevumCreatureSheet.toggleKnowledgeOrderMode()">↕ Ordina Conoscenze</button>
                            <button type="button" class="btn btn-sm" onclick="AevumCreatureSheet.addKnowledge(); AevumCreatureSheet.edited();">+ Conoscenza</button>
                        </div>
                    </h4>
                    <div id="knowledgeList" style="display:grid; grid-template-columns:repeat(auto-fill, minmax(290px, 1fr)); gap:10px; align-items:stretch;"></div>
                </div>
            </div>

            <!-- 5. MORFOLOGIA, ETOLOGIA & NOTE -->
            <div class="section-title">5. Morfologia, Etologia &amp; Note</div>
            <div class="section-collapse-content">
                <div class="card-box">
                    <div style="margin-bottom:10px;">
                        <label>Morfologia ed Etologia:</label>
                        <textarea id="c_morphology" rows="3" oninput="AevumCreatureSheet.edited()"></textarea>
                    </div>
                    <div style="margin-bottom:10px;">
                        <label>Approfondimenti / Leggende / Curiosità:</label>
                        <textarea id="c_lore_extra" rows="3" oninput="AevumCreatureSheet.edited()"></textarea>
                    </div>
                    <div>
                        <label>Note del Giudice:</label>
                        <textarea id="c_gm_notes" rows="3" oninput="AevumCreatureSheet.edited()"></textarea>
                    </div>
                </div>
            </div>

            <div class="save-bar">
                <span style="font-size:12.5px; color:var(--text-secondary);">Scheda Creatura salvata localmente nel browser (strati Comune · Elite · Rex).</span>
                <button type="button" class="btn btn-success" onclick="AevumApp.saveActiveTab()">💾 Salva Creatura</button>
            </div>
        `;

        this.buildStaticSubgrids();
        window.AevumApp.bindCollapsibles(container);
        this.hydrate(draftData, isSavedInDb);
    },

    buildStaticSubgrids() {
        const condGrid = document.getElementById("conditionsGrid");
        condGrid.innerHTML = "";
        window.AevumData.CONDITIONS_LIST.forEach((lbl, idx) => {
            const chip = document.createElement("div");
            chip.className = "cond-chip";
            chip.dataset.condIdx = idx;
            chip.textContent = lbl;
            chip.onclick = () => {
                chip.classList.toggle("active");
                this.edited();
            };
            condGrid.appendChild(chip);
        });

        const resContainer = document.getElementById("resContainer");
        resContainer.innerHTML = "";
        window.AevumData.RES_KEYS.forEach((key) => {
            const row = document.createElement("div");
            row.className = "res-row";
            row.innerHTML = `
                <label>${key}</label>
                <input type="text" id="res_${key}_base" placeholder="Base" oninput="AevumCreatureSheet.calcRes(); AevumCreatureSheet.edited();"> +
                <input type="text" id="res_${key}_mod" placeholder="Mod" oninput="AevumCreatureSheet.calcRes(); AevumCreatureSheet.edited();"> =
                <span class="mono" id="res_${key}_tot" style="font-weight:700; color:var(--accent-aether); min-width:34px; text-align:center;">0</span>
                <span style="font-size:11px; color:var(--text-muted);">Spesi:</span>
                <input type="text" id="res_${key}_spent" placeholder="0" oninput="AevumCreatureSheet.edited();">
            `;
            resContainer.appendChild(row);
        });

        const diceGrid = document.getElementById("macroDiceGrid");
        diceGrid.innerHTML = "";
        const optsHtml = window.AevumData.CREATURE_DICE_OPTIONS.map((d) => `<option value="${d}">${d}</option>`).join("");
        window.AevumData.MACRO_AREAS.forEach((area) => {
            const card = document.createElement("div");
            card.className = "macro-dice-card";
            card.innerHTML = `
                <span class="macro-dice-title">${area}</span>
                <select id="dice_${area}" class="mono-input" onchange="AevumCreatureSheet.edited()">${optsHtml}</select>
            `;
            diceGrid.appendChild(card);
        });
    },

    onLethalityChanged() {
        this.updateGuide();
        this.updateFormControlsUI();
        this.edited();
    },

    updateFormControlsUI() {
        const baseLeth = this.activeForm === "comune"
            ? document.getElementById("c_lethality").value
            : ((this.formsCache.comune && this.formsCache.comune.lethality) || document.getElementById("c_lethality").value);

        const avail = this.getFormAvailability(baseLeth, this.savedFormsFlags);
        const sel = document.getElementById("c_form_selector");
        if (sel) {
            const optElite = sel.querySelector('option[value="elite"]');
            const optRex = sel.querySelector('option[value="rex"]');
            if (optElite) {
                optElite.disabled = !avail.eliteUnlocked;
                optElite.textContent = avail.eliteUnlocked
                    ? `Elite (Let. ${avail.eliteLeth})`
                    : "Elite (Salva Comune)";
            }
            if (optRex) {
                optRex.disabled = !avail.rexUnlocked;
                optRex.textContent = avail.rexUnlocked
                    ? `Rex (Let. ${avail.rexLeth})`
                    : (!avail.rexPossible
                        ? "Rex (Non disp.)"
                        : (!this.savedFormsFlags.comune ? "Rex (Salva Comune)" : "Rex (Salva Elite)"));
            }
            sel.value = this.activeForm;
        }

        const btnRex = document.getElementById("btnPromptRex");
        if (btnRex) {
            const canUseRexPrompt = this.activeForm === "rex" && Boolean(this.savedFormsFlags.elite) && avail.rexPossible;
            btnRex.disabled = !canUseRexPrompt;
            btnRex.style.opacity = canUseRexPrompt ? "1" : "0.45";
            if (!avail.rexPossible) {
                btnRex.title = "Non disponibile per creature Innocuo o Mortale";
            } else if (!this.savedFormsFlags.elite) {
                btnRex.title = "Salva prima la Forma Elite e seleziona la Forma Rex per attivare il prompt";
            } else if (this.activeForm !== "rex") {
                btnRex.title = `Seleziona la Forma Rex (Letalità ${avail.rexLeth}) per attivare il prompt`;
            } else {
                btnRex.title = `Genera Prompt IA per Forma Rex (Letalità ${avail.rexLeth})`;
            }
        }

        const formLabels = { comune: "Comune", elite: "Elite", rex: "Rex" };
        const formLbl = document.getElementById("guideFormLabel");
        if (formLbl) formLbl.textContent = formLabels[this.activeForm] || "Comune";
    },

    switchForm(targetForm) {
        if (targetForm === this.activeForm) return;
        const baseLeth = this.activeForm === "comune"
            ? document.getElementById("c_lethality").value
            : ((this.formsCache.comune && this.formsCache.comune.lethality) || "2");
        const avail = this.getFormAvailability(baseLeth, this.savedFormsFlags);

        if (targetForm === "elite" && !avail.eliteUnlocked) {
            document.getElementById("c_form_selector").value = this.activeForm;
            window.AevumApp.showToast("Salva prima la Forma Comune per sbloccare la Forma Elite.", "info");
            return;
        }
        if (targetForm === "rex" && !avail.rexUnlocked) {
            document.getElementById("c_form_selector").value = this.activeForm;
            let msg = "Salva prima la Forma Elite per sbloccare la Forma Rex.";
            if (!avail.rexPossible) {
                msg = "La Forma Rex non è disponibile per questa Letalità.";
            } else if (!this.savedFormsFlags.comune) {
                msg = "Salva prima la Forma Comune e poi la Forma Elite per sbloccare la Forma Rex.";
            }
            window.AevumApp.showToast(msg, "info");
            return;
        }

        this.syncCurrentDomIntoCache();

        const table = window.AevumData.LETHALITY_TABLE || {};
        const lethInfo = table[baseLeth] || table["2"];

        this.activeForm = targetForm;
        const effective = this.resolveEffectiveLayer(targetForm);
        let didAutoUpdateElite = false;

        if (targetForm === "elite") {
            effective.lethality = baseLeth;
            if (lethInfo) {
                const maxPc = this.parseMaxPcFromRange(lethInfo.pc);
                if (maxPc !== null) {
                    const prevPcMax = String(effective.pcMax ?? "");
                    const prevPcCurr = String(effective.pcCurr ?? "");
                    effective.pcMax = String(maxPc);
                    effective.pcCurr = String(maxPc);
                    if (prevPcMax !== effective.pcMax || prevPcCurr !== effective.pcCurr) {
                        didAutoUpdateElite = true;
                    }
                }

                const minVuln = this.parseMinVulnFromRange(lethInfo.vuln);
                const currentVulnCount = this.countListedVulnerabilities(effective.vulnerabilities);
                if (minVuln === 0) {
                    if (effective.vulnerabilities) {
                        effective.vulnerabilities = "";
                        didAutoUpdateElite = true;
                    }
                } else if (minVuln !== null && currentVulnCount > minVuln) {
                    window.alert(
                        `Forma Elite (Letalità ${baseLeth}): la Tabella 26.1 prevede un minimo di ${minVuln} vulnerabilità (attualmente impostate: ${currentVulnCount}).\n\nRicorda di ridurre manualmente le vulnerabilità nel campo apposito fino al minimo previsto.`
                    );
                }
            }
        } else if (targetForm === "rex") {
            effective.lethality = avail.rexLeth || effective.lethality;
        }

        this.isHydrating = true;
        this.applyLayerToDom(effective);
        this.updateFormControlsUI();
        this.isHydrating = false;

        if (didAutoUpdateElite) {
            this.edited();
        }
        window.AevumApp.snapshotActiveTab();
    },

    syncCurrentDomIntoCache() {
        const currentEffective = this.collectLayerFromDom();
        if (this.activeForm === "comune") {
            this.formsCache.comune = currentEffective;
        } else if (this.activeForm === "elite") {
            const comuneEff = this.resolveEffectiveLayer("comune");
            this.formsCache.elite = this.computeDeltaLayer(currentEffective, comuneEff);
        } else if (this.activeForm === "rex") {
            const eliteEff = this.resolveEffectiveLayer("elite");
            this.formsCache.rex = this.computeDeltaLayer(currentEffective, eliteEff);
        }
    },

    markCurrentFormSaved() {
        this.syncCurrentDomIntoCache();
        if (this.activeForm === "comune") {
            this.savedFormsFlags.comune = true;
        } else if (this.activeForm === "elite") {
            this.savedFormsFlags.comune = true;
            this.savedFormsFlags.elite = true;
        } else if (this.activeForm === "rex") {
            this.savedFormsFlags.comune = true;
            this.savedFormsFlags.elite = true;
            this.savedFormsFlags.rex = true;
        }
        this.updateFormControlsUI();
    },

    calcRes() {
        let total = 0;
        window.AevumData.RES_KEYS.forEach((key) => {
            const b = parseInt(document.getElementById(`res_${key}_base`).value, 10) || 0;
            const m = parseInt(document.getElementById(`res_${key}_mod`).value, 10) || 0;
            const sum = b + m;
            document.getElementById(`res_${key}_tot`).textContent = sum;
            total += sum;
        });
        document.getElementById("resTotalDisplay").textContent = total;
        this.updateGuide();
    },

    updateGuide() {
        const lethVal = document.getElementById("c_lethality").value;
        const info = window.AevumData.LETHALITY_TABLE[lethVal] || window.AevumData.LETHALITY_TABLE["2"];
        document.getElementById("guideLethalityLabel").textContent = lethVal;

        const currentRes = parseInt(document.getElementById("resTotalDisplay").textContent, 10) || 0;
        const checkEl = document.getElementById("guideResCheck");
        if (info.resSum !== null) {
            const diff = currentRes - info.resSum;
            checkEl.textContent = `Resistenze: ${currentRes} / ${info.resSum} (${diff >= 0 ? "+" : ""}${diff})`;
            checkEl.style.color = diff === 0 ? "#67d39c" : "var(--warning)";
        } else {
            checkEl.textContent = `Resistenze: ${currentRes} (Mortale)`;
            checkEl.style.color = "#67d39c";
        }

        document.getElementById("guideStatsGrid").innerHTML = `
            <div class="guide-stat-box"><span class="guide-stat-label">PC Consigliati</span><span class="guide-stat-val">${info.pc}</span></div>
            <div class="guide-stat-box"><span class="guide-stat-label">Danni / Turno</span><span class="guide-stat-val">${info.dpt}</span></div>
            <div class="guide-stat-box"><span class="guide-stat-label">Abilità 1° / 2°</span><span class="guide-stat-val">${info.d1} · ${info.d2}</span></div>
            <div class="guide-stat-box"><span class="guide-stat-label">Abilità 3° / 4°</span><span class="guide-stat-val">${info.d3} · ${info.d4}</span></div>
            <div class="guide-stat-box"><span class="guide-stat-label">Tol · Vul · Imm</span><span class="guide-stat-val">${info.tol} · ${info.vuln} · ${info.imm}</span></div>
            <div class="guide-stat-box"><span class="guide-stat-label">Manovre / P.Debole</span><span class="guide-stat-val">${info.man} · ${info.weak}</span></div>
            <div class="guide-stat-box"><span class="guide-stat-label">Taglia Max</span><span class="guide-stat-val">${info.size}</span></div>
        `;
    },

    updateHpBar() {
        const curr = parseInt(document.getElementById("c_pc_curr").value, 10) || 0;
        const max = parseInt(document.getElementById("c_pc_max").value, 10) || 0;
        const fill = document.getElementById("hpBarFill");
        const txt = document.getElementById("hpPercentText");
        if (max <= 0) {
            fill.style.width = "0%";
            txt.textContent = `PC: ${curr} / 0`;
            return;
        }
        const pct = Math.max(0, Math.min(100, (curr / max) * 100));
        fill.style.width = `${pct}%`;
        fill.style.background = pct <= 25
            ? "linear-gradient(90deg, #c93b3b, #e05a5a)"
            : (pct <= 55 ? "linear-gradient(90deg, #d4a359, #e09f3e)" : "linear-gradient(90deg, #38b076, #4ea8de)");
        txt.textContent = `PC: ${curr} / ${max} (${Math.round(pct)}%)`;
    },

    adjustHp(delta) {
        const el = document.getElementById("c_pc_curr");
        el.value = Math.max(0, (parseInt(el.value, 10) || 0) + delta);
        this.updateHpBar();
        this.edited();
    },

    fullHeal() {
        const max = parseInt(document.getElementById("c_pc_max").value, 10) || 0;
        if (max > 0) {
            document.getElementById("c_pc_curr").value = max;
            this.updateHpBar();
            this.edited();
        }
    },

    async handlePortrait(e) {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        const compressed = await window.AevumStorage.compressImageFile(file, { maxSide: 640, quality: 0.82 });
        if (!compressed) return;
        this.portraitBase64 = compressed;
        this.updatePortraitUI();
        this.edited();
    },

    removePortrait() {
        this.portraitBase64 = "";
        const inp = document.getElementById("portraitInput");
        if (inp) inp.value = "";
        this.updatePortraitUI();
        if (!this.isHydrating) this.edited();
    },

    updatePortraitUI() {
        const preview = document.getElementById("portraitPreview");
        if (!preview) return;
        preview.innerHTML = this.portraitBase64
            ? `<img src="${this.portraitBase64}" alt="Illustrazione">`
            : `<span class="portrait-placeholder">Nessuna Illustrazione</span>`;
    },

    addManeuver(data = {}) {
        const container = document.getElementById("maneuversList");
        const card = document.createElement("div");
        card.className = "sub-card maneuver-item";
        card.style.margin = "0";
        card.style.display = "flex";
        card.style.flexDirection = "column";
        card.style.gap = "8px";
        const t = data.type || "MANOVRA [ATTACCO]";
        card.innerHTML = `
            <div class="sub-card-top">
                <input type="text" class="m-name" placeholder="Nome Manovra" value="${this.escAttr(data.name)}" style="flex:1.5; min-width:130px; font-weight:600;" oninput="AevumCreatureSheet.edited()">
                <select class="m-type" onchange="AevumCreatureSheet.edited()">
                    <option value="MANOVRA [ATTACCO]" ${t === "MANOVRA [ATTACCO]" ? "selected" : ""}>MANOVRA [ATTACCO]</option>
                    <option value="MANOVRA [MAESTRIA]" ${t === "MANOVRA [MAESTRIA]" ? "selected" : ""}>MANOVRA [MAESTRIA]</option>
                    <option value="MANOVRA [LOTTA]" ${t === "MANOVRA [LOTTA]" ? "selected" : ""}>MANOVRA [LOTTA]</option>
                    <option value="Contrasto" ${t === "Contrasto" ? "selected" : ""}>Contrasto</option>
                    <option value="Sinergia" ${t === "Sinergia" ? "selected" : ""}>Sinergia</option>
                </select>
                <button type="button" class="btn btn-danger btn-sm" onclick="this.closest('.maneuver-item').remove(); AevumCreatureSheet.edited();">🗑</button>
            </div>
            <div class="row" style="margin:0; gap:6px; flex-wrap:wrap;">
                <input type="text" class="m-range" placeholder="Portata / Gittata" value="${this.escAttr(data.range)}" style="flex:1; min-width:110px;" oninput="AevumCreatureSheet.edited()">
                <input type="text" class="m-damage" placeholder="Danni" value="${this.escAttr(data.damage)}" style="flex:1; min-width:110px;" oninput="AevumCreatureSheet.edited()">
                <input type="text" class="m-crit" placeholder="Risultato Critico" value="${this.escAttr(data.crit)}" style="flex:1; min-width:110px;" oninput="AevumCreatureSheet.edited()">
            </div>
            <textarea class="m-desc" rows="2" placeholder="Descrizione" oninput="AevumCreatureSheet.edited()">${this.escHtml(data.desc)}</textarea>
        `;
        container.appendChild(card);
    },

    addPeculiarity(data = {}) {
        const container = document.getElementById("peculiaritiesList");
        const card = document.createElement("div");
        card.className = "sub-card pec-item";
        card.style.margin = "0";
        card.style.display = "flex";
        card.style.flexDirection = "column";
        card.style.gap = "8px";
        card.innerHTML = `
            <div class="sub-card-top">
                <input type="text" class="p-name" placeholder="Nome Peculiarità" value="${this.escAttr(data.name)}" style="flex:1; font-weight:600;" oninput="AevumCreatureSheet.edited()">
                <button type="button" class="btn btn-danger btn-sm" onclick="this.closest('.pec-item').remove(); AevumCreatureSheet.edited();">🗑</button>
            </div>
            <textarea class="p-desc" rows="2" placeholder="Descrizione" oninput="AevumCreatureSheet.edited()">${this.escHtml(data.desc)}</textarea>
        `;
        container.appendChild(card);
    },

    addLoot(data = {}) {
        const container = document.getElementById("lootList");
        const card = document.createElement("div");
        card.className = "sub-card loot-item";
        card.style.cssText = "margin:0; padding:8px 10px; display:flex; flex-direction:column; gap:6px; border-radius:var(--radius-sm, 6px); background:rgba(255,255,255,0.02); border:1px solid var(--border-subtle, rgba(255,255,255,0.08));";
        card.innerHTML = `
            <div style="display:flex; align-items:center; gap:6px; justify-content:space-between;">
                <div style="display:inline-flex; align-items:center; gap:3px; flex:0 0 auto;">
                    <input type="text" class="l-range mono-input" placeholder="1-50" value="${this.escAttr(data.range)}" style="width:66px; text-align:center;" oninput="AevumCreatureSheet.edited()">
                    <span class="mono" style="font-size:11.5px; color:var(--text-muted);">%</span>
                </div>
                <input type="text" class="l-val mono-input" placeholder="Valore" value="${this.escAttr(data.value)}" style="flex:1; min-width:68px; max-width:110px; text-align:center;" oninput="AevumCreatureSheet.edited()">
                <button type="button" class="btn btn-danger btn-sm" style="flex:0 0 auto;" onclick="this.closest('.loot-item').remove(); AevumCreatureSheet.edited();">🗑</button>
            </div>
            <input type="text" class="l-item" placeholder="Oggetto / Reagente" value="${this.escAttr(data.item)}" style="width:100%; font-weight:600;" oninput="AevumCreatureSheet.edited()">
            <textarea class="l-note" rows="2" placeholder="Descrizione / Note / Effetto" style="width:100%; resize:vertical;" oninput="AevumCreatureSheet.edited()">${this.escHtml(data.note)}</textarea>
        `;
        container.appendChild(card);
    },

    rollLoot() {
        const roll = Math.floor(Math.random() * 100) + 1;
        const box = document.getElementById("lootRollResult");
        const rows = Array.from(document.querySelectorAll("#lootList .loot-item")).map((el) => ({
            range: el.querySelector(".l-range").value.trim(),
            item: el.querySelector(".l-item").value.trim(),
            val: el.querySelector(".l-val").value.trim()
        }));

        let found = "Nessuna fascia corrispondente.";
        for (const r of rows) {
            const m = r.range.match(/(\d+)\s*[-–]\s*(\d+)/);
            if (m && roll >= parseInt(m[1], 10) && roll <= parseInt(m[2], 10)) {
                found = `<strong>${this.escHtml(r.item || "Ricompensa")}</strong>${r.val ? ` (${this.escHtml(r.val)})` : ""}`;
                break;
            }
        }
        box.style.display = "block";
        box.innerHTML = `Tiro <strong>1d100 = <span class="mono" style="color:var(--accent-gold);">${roll}</span></strong> → ${found}`;
    },

    toggleKnowledgeOrderMode() {
        this.isOrderingKnowledge = !this.isOrderingKnowledge;
        const btn = document.getElementById("btnOrderKnowledge");
        if (btn) {
            btn.textContent = this.isOrderingKnowledge ? "✓ Fine Ordinamento" : "↕ Ordina Conoscenze";
            btn.classList.toggle("btn-success", this.isOrderingKnowledge);
            btn.classList.toggle("btn-secondary", !this.isOrderingKnowledge);
        }
        this.updateKnowledgeOrderUI();
    },

    updateKnowledgeOrderUI() {
        const cards = Array.from(document.querySelectorAll("#knowledgeList .know-item"));
        cards.forEach((card, idx) => {
            const controls = card.querySelector(".know-order-controls");
            if (controls) {
                controls.style.display = this.isOrderingKnowledge ? "inline-flex" : "none";
                const upBtn = controls.querySelector(".know-move-up");
                const downBtn = controls.querySelector(".know-move-down");
                if (upBtn) upBtn.disabled = idx === 0;
                if (downBtn) downBtn.disabled = idx === cards.length - 1;
            }
            card.style.outline = this.isOrderingKnowledge ? "1px dashed var(--accent-gold)" : "";
        });
    },

    moveKnowledgeItem(cardEl, direction) {
        if (!cardEl || !cardEl.parentElement) return;
        const parent = cardEl.parentElement;
        if (direction < 0 && cardEl.previousElementSibling) {
            parent.insertBefore(cardEl, cardEl.previousElementSibling);
            this.updateKnowledgeOrderUI();
            this.edited();
        } else if (direction > 0 && cardEl.nextElementSibling) {
            parent.insertBefore(cardEl.nextElementSibling, cardEl);
            this.updateKnowledgeOrderUI();
            this.edited();
        }
    },

    addKnowledge(data = {}) {
        const container = document.getElementById("knowledgeList");
        const card = document.createElement("div");
        card.className = "sub-card know-item";
        card.style.margin = "0";
        card.style.display = "flex";
        card.style.flexDirection = "column";
        card.style.gap = "8px";
        const diff = data.difficulty || "Semplice";
        card.innerHTML = `
            <div class="sub-card-top">
                <span class="know-order-controls" style="display:${this.isOrderingKnowledge ? "inline-flex" : "none"}; gap:4px; align-items:center;">
                    <button type="button" class="btn btn-secondary btn-sm know-move-up" title="Sposta su" onclick="AevumCreatureSheet.moveKnowledgeItem(this.closest('.know-item'), -1)">↑</button>
                    <button type="button" class="btn btn-secondary btn-sm know-move-down" title="Sposta giù" onclick="AevumCreatureSheet.moveKnowledgeItem(this.closest('.know-item'), 1)">↓</button>
                </span>
                <input type="text" class="k-title" placeholder="Titolo Conoscenza" value="${this.escAttr(data.title)}" style="flex:1.4; min-width:130px; font-weight:600;" oninput="AevumCreatureSheet.edited()">
                <select class="k-diff" onchange="AevumCreatureSheet.edited()">
                    <option value="Semplice" ${diff === "Semplice" ? "selected" : ""}>Semplice</option>
                    <option value="Media" ${diff === "Media" ? "selected" : ""}>Media</option>
                    <option value="Difficile" ${diff === "Difficile" ? "selected" : ""}>Difficile</option>
                    <option value="Ardua" ${diff === "Ardua" ? "selected" : ""}>Ardua</option>
                    <option value="Eroica" ${diff === "Eroica" ? "selected" : ""}>Eroica</option>
                </select>
                <button type="button" class="btn btn-danger btn-sm" onclick="this.closest('.know-item').remove(); AevumCreatureSheet.updateKnowledgeOrderUI(); AevumCreatureSheet.edited();">🗑</button>
            </div>
            <div class="field-group" style="margin:0;">
                <label>Abilità:</label>
                <input type="text" class="k-skill" placeholder="[Abilità]" value="${this.escAttr(data.skill)}" style="flex:1;" oninput="AevumCreatureSheet.edited()">
            </div>
            <textarea class="k-quote" rows="2" placeholder="Estratto narrativo" oninput="AevumCreatureSheet.edited()">${this.escHtml(data.quote)}</textarea>
            <textarea class="k-benefit" rows="2" placeholder="Beneficio" oninput="AevumCreatureSheet.edited()">${this.escHtml(data.benefit)}</textarea>
        `;
        container.appendChild(card);
        this.updateKnowledgeOrderUI();
    },

    collectLayerFromDom() {
        const conditions = Array.from(document.querySelectorAll("#conditionsGrid .cond-chip.active"))
            .map((el) => parseInt(el.dataset.condIdx, 10));

        const resistances = {};
        window.AevumData.RES_KEYS.forEach((key) => {
            resistances[key] = {
                base: document.getElementById(`res_${key}_base`).value.trim(),
                mod: document.getElementById(`res_${key}_mod`).value.trim(),
                spent: document.getElementById(`res_${key}_spent`).value.trim()
            };
        });

        const dice = {};
        window.AevumData.MACRO_AREAS.forEach((area) => {
            const noteEl = document.getElementById(`dice_${area}_note`);
            dice[area] = {
                die: document.getElementById(`dice_${area}`).value,
                note: noteEl ? noteEl.value.trim() : ""
            };
        });

        const maneuvers = Array.from(document.querySelectorAll("#maneuversList .maneuver-item")).map((el) => ({
            name: el.querySelector(".m-name").value.trim(),
            type: el.querySelector(".m-type").value,
            range: el.querySelector(".m-range").value.trim(),
            damage: el.querySelector(".m-damage").value.trim(),
            crit: el.querySelector(".m-crit").value.trim(),
            desc: el.querySelector(".m-desc").value.trim()
        })).filter((m) => m.name || m.damage || m.desc);

        const peculiarities = Array.from(document.querySelectorAll("#peculiaritiesList .pec-item")).map((el) => ({
            name: el.querySelector(".p-name").value.trim(),
            desc: el.querySelector(".p-desc").value.trim()
        })).filter((p) => p.name || p.desc);

        const loot = Array.from(document.querySelectorAll("#lootList .loot-item")).map((el) => ({
            range: el.querySelector(".l-range").value.trim(),
            item: el.querySelector(".l-item").value.trim(),
            value: el.querySelector(".l-val").value.trim(),
            note: el.querySelector(".l-note").value.trim()
        })).filter((l) => l.range || l.item || l.value || l.note);

        const knowledge = Array.from(document.querySelectorAll("#knowledgeList .know-item")).map((el) => ({
            title: el.querySelector(".k-title").value.trim(),
            difficulty: el.querySelector(".k-diff").value,
            skill: el.querySelector(".k-skill").value.trim(),
            quote: el.querySelector(".k-quote").value.trim(),
            benefit: el.querySelector(".k-benefit").value.trim()
        })).filter((k) => k.title || k.quote || k.benefit);

        return {
            size: document.getElementById("c_size").value,
            lethality: document.getElementById("c_lethality").value,
            maneuversPerRound: document.getElementById("c_maneuvers_round").value.trim(),
            movement: document.getElementById("c_movement").value.trim(),
            languages: document.getElementById("c_languages").value.trim(),
            habitat: document.getElementById("c_habitat").value.trim(),
            vulnerabilities: document.getElementById("c_vuln").value.trim(),
            tolerances: document.getElementById("c_tol").value.trim(),
            immunities: document.getElementById("c_imm").value.trim(),
            description: document.getElementById("c_description").value,
            pcCurr: document.getElementById("c_pc_curr").value.trim(),
            pcMax: document.getElementById("c_pc_max").value.trim(),
            pmCurr: document.getElementById("c_pm_curr").value.trim(),
            pmMax: document.getElementById("c_pm_max").value.trim(),
            conditions,
            resistances,
            dice,
            lootRolls: document.getElementById("c_loot_rolls").value.trim(),
            maneuvers,
            peculiarities,
            loot,
            knowledge,
            morphology: document.getElementById("c_morphology").value,
            loreExtra: document.getElementById("c_lore_extra").value,
            gmNotes: document.getElementById("c_gm_notes").value
        };
    },

    collectData(existingId) {
        this.syncCurrentDomIntoCache();
        const baseComune = this.formsCache.comune || this.collectLayerFromDom();

        return {
            id: existingId,
            entityType: "creature",
            name: document.getElementById("c_name").value.trim(),
            epithet: document.getElementById("c_epithet").value.trim(),
            category: document.getElementById("c_category").value.trim(),
            portrait: this.portraitBase64,
            ...this.cloneObj(baseComune),
            activeForm: this.activeForm,
            savedForms: this.cloneObj(this.savedFormsFlags),
            formsData: {
                comune: this.cloneObj(baseComune),
                elite: this.formsCache.elite ? this.cloneObj(this.formsCache.elite) : null,
                rex: this.formsCache.rex ? this.cloneObj(this.formsCache.rex) : null
            }
        };
    },

    applyLayerToDom(d) {
        document.getElementById("c_size").value = d.size || "-";
        document.getElementById("c_lethality").value = d.lethality || "2";
        document.getElementById("c_maneuvers_round").value = d.maneuversPerRound || "";
        document.getElementById("c_movement").value = d.movement || "";
        document.getElementById("c_languages").value = d.languages || "";
        document.getElementById("c_habitat").value = d.habitat || "";
        document.getElementById("c_vuln").value = d.vulnerabilities || "";
        document.getElementById("c_tol").value = d.tolerances || "";
        document.getElementById("c_imm").value = d.immunities || "";
        document.getElementById("c_description").value = d.description || "";

        document.getElementById("c_pc_curr").value = d.pcCurr ?? "";
        document.getElementById("c_pc_max").value = d.pcMax ?? "";
        document.getElementById("c_pm_curr").value = d.pmCurr ?? "";
        document.getElementById("c_pm_max").value = d.pmMax ?? "";
        this.updateHpBar();

        const condSet = new Set(d.conditions || []);
        document.querySelectorAll("#conditionsGrid .cond-chip").forEach((chip) => {
            chip.classList.toggle("active", condSet.has(parseInt(chip.dataset.condIdx, 10)));
        });

        window.AevumData.RES_KEYS.forEach((key) => {
            const r = (d.resistances && d.resistances[key]) || {};
            document.getElementById(`res_${key}_base`).value = r.base ?? "";
            document.getElementById(`res_${key}_mod`).value = r.mod ?? "";
            document.getElementById(`res_${key}_spent`).value = r.spent ?? "";
        });
        this.calcRes();

        window.AevumData.MACRO_AREAS.forEach((area) => {
            const sk = (d.dice && d.dice[area]) || {};
            document.getElementById(`dice_${area}`).value = sk.die || "—";
            const noteEl = document.getElementById(`dice_${area}_note`);
            if (noteEl) noteEl.value = sk.note || "";
        });

        document.getElementById("c_loot_rolls").value = d.lootRolls || "";

        const manCont = document.getElementById("maneuversList");
        manCont.innerHTML = "";
        if (d.maneuvers && d.maneuvers.length) d.maneuvers.forEach((m) => this.addManeuver(m));
        else this.addManeuver();

        const pecCont = document.getElementById("peculiaritiesList");
        pecCont.innerHTML = "";
        if (d.peculiarities && d.peculiarities.length) d.peculiarities.forEach((p) => this.addPeculiarity(p));
        else this.addPeculiarity();

        const lootCont = document.getElementById("lootList");
        lootCont.innerHTML = "";
        if (d.loot && d.loot.length) d.loot.forEach((l) => this.addLoot(l));
        else this.addLoot();

        const knowCont = document.getElementById("knowledgeList");
        knowCont.innerHTML = "";
        if (d.knowledge && d.knowledge.length) d.knowledge.forEach((k) => this.addKnowledge(k));
        else this.addKnowledge();

        document.getElementById("c_morphology").value = d.morphology || "";
        document.getElementById("c_lore_extra").value = d.loreExtra || "";
        document.getElementById("c_gm_notes").value = d.gmNotes || "";
    },

    hydrate(c, isSavedInDb = false) {
        this.isHydrating = true;
        const d = c || {};

        document.getElementById("c_name").value = d.name || "";
        document.getElementById("c_epithet").value = d.epithet || "";
        document.getElementById("c_category").value = d.category || "";

        this.portraitBase64 = d.portrait || "";
        this.updatePortraitUI();

        const fd = d.formsData || {};
        this.formsCache = {
            comune: fd.comune ? this.cloneObj(fd.comune) : this.extractLayerFromRecord(d),
            elite: fd.elite ? this.cloneObj(fd.elite) : null,
            rex: fd.rex ? this.cloneObj(fd.rex) : null
        };

        const sf = d.savedForms || {};
        this.savedFormsFlags = {
            comune: Boolean(sf.comune || isSavedInDb),
            elite: Boolean(sf.elite),
            rex: Boolean(sf.rex)
        };

        const requestedForm = d.activeForm || "comune";
        const baseLeth = (this.formsCache.comune && this.formsCache.comune.lethality) || d.lethality || "2";
        const avail = this.getFormAvailability(baseLeth, this.savedFormsFlags);

        if (requestedForm === "rex" && avail.rexUnlocked) {
            this.activeForm = "rex";
        } else if (requestedForm === "elite" && avail.eliteUnlocked) {
            this.activeForm = "elite";
        } else {
            this.activeForm = "comune";
        }

        const effective = this.resolveEffectiveLayer(this.activeForm);
        this.applyLayerToDom(effective);
        this.updateFormControlsUI();

        this.isHydrating = false;
    },

    getEvolutionContext(steps) {
        const sharedName = document.getElementById("c_name").value.trim();
        const sharedEpithet = document.getElementById("c_epithet").value.trim();
        const sharedCategory = document.getElementById("c_category").value.trim();
        const currentLayer = this.collectLayerFromDom();

        const baseComune = this.activeForm === "comune"
            ? currentLayer
            : this.resolveEffectiveLayer("comune");

        const targetLethality = this.getEvolvedLethality(baseComune.lethality, steps);
        if (!targetLethality) return null;

        const sourceLayer = this.activeForm === "elite"
            ? currentLayer
            : this.resolveEffectiveLayer("elite");

        const targetData = {
            name: sharedName,
            epithet: sharedEpithet,
            category: sharedCategory,
            ...sourceLayer,
            lethality: targetLethality
        };

        const table = window.AevumData.LETHALITY_TABLE || {};
        const targetInfo = table[targetLethality] || table["2"];
        const baseInfo = table[baseComune.lethality] || table["2"];

        return {
            steps,
            baseComune,
            sourceLayer,
            targetData,
            baseLethality: baseComune.lethality,
            sourceLethality: sourceLayer.lethality,
            targetLethality,
            baseInfo,
            targetInfo
        };
    },

    buildRexAiPromptText() {
        const ctx = this.getEvolutionContext(1);
        if (!ctx) return "";

        const {
            sourceLayer: d,
            baseLethality,
            targetLethality,
            baseInfo,
            targetInfo
        } = ctx;

        const sharedName = document.getElementById("c_name")?.value.trim() || d.name || "[Non indicato]";
        const sharedEpithet = document.getElementById("c_epithet")?.value.trim() || d.epithet || "[Non indicato]";
        const sharedCategory = document.getElementById("c_category")?.value.trim() || d.category || "[Non indicato]";

        const table = window.AevumData?.LETHALITY_TABLE || {};
        const bInfo = baseInfo || table[baseLethality] || {};
        const tInfo = targetInfo || table[targetLethality] || {};

        const rarityTable = window.AevumData?.LETHALITY_LOOT_RARITY_TABLE || {};
        const targetRarityInfo = rarityTable[targetLethality] || null;
        const rexAllowedRarity = targetRarityInfo?.allowed || "A, B, C, D, E, F, Unica";
        const rexMaxRarity = targetRarityInfo?.maxRarity || "Unica";

        const lootRollsBySize = {
            "Minuscola": "X1",
            "Piccola": "X2",
            "Media": "X3",
            "Grande": "X5",
            "Enorme": "X6",
            "Mastodontica": "X8",
            "Colossale": "X10"
        };
        const defaultLootRolls = lootRollsBySize[d.size] || "X3";

        const rulesObj = window.AevumData?.RULES_REFERENCE_FOR_AI || {};

        const contextBlob = [
            sharedName, sharedEpithet, sharedCategory,
            d.size, d.movement, d.languages, d.habitat,
            d.vulnerabilities, d.tolerances, d.immunities,
            d.description, d.morphology, d.loreExtra, d.gmNotes,
            ...(d.maneuvers || []).map((m) => `${m.name || ""} ${m.type || ""} ${m.damage || ""} ${m.crit || ""} ${m.desc || ""}`),
            ...(d.peculiarities || []).map((p) => `${p.name || ""} ${p.desc || ""}`)
        ].filter(Boolean).join(" ").toLowerCase();

        const selectedRules = [...(rulesObj.core || [])];
        (rulesObj.contextual || []).forEach((rule) => {
            if (Array.isArray(rule.keywords) && rule.keywords.some((kw) => contextBlob.includes(kw))) {
                selectedRules.push(rule.text);
            }
        });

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
    },

    buildAiPromptText(mode = "current") {
        if (mode === "rex") {
            return this.buildRexAiPromptText();
        }

        const layer = this.collectLayerFromDom();
        const d = {
            name: document.getElementById("c_name").value.trim(),
            epithet: document.getElementById("c_epithet").value.trim(),
            category: document.getElementById("c_category").value.trim(),
            ...layer
        };

        const table = window.AevumData.LETHALITY_TABLE || {};
        const info = table[d.lethality] || table["2"];
        const rarityTable = window.AevumData.LETHALITY_LOOT_RARITY_TABLE || {};
        const lootRarityInfo = rarityTable[d.lethality] || rarityTable["2"] || {
            allowed: "A, B, C",
            maxRarity: "C",
            note: "Rarità consentite: A, B o C (massimo C)."
        };
        const rulesObj = window.AevumData.RULES_REFERENCE_FOR_AI || {};
        const phylaList = window.AevumData.PHYLUM_LIST || [];
        const phylumNotes = window.AevumData.PHYLUM_NOTES || {};

        const contextBlob = [
            d.name, d.epithet, d.category, d.movement, d.habitat,
            d.vulnerabilities, d.tolerances, d.immunities, d.description,
            ...d.maneuvers.map((m) => `${m.name} ${m.desc} ${m.crit} ${m.damage}`),
            ...d.peculiarities.map((p) => `${p.name} ${p.desc}`)
        ].filter(Boolean).join(" ").toLowerCase();

        const selectedRules = [...(rulesObj.core || [])];
        (rulesObj.contextual || []).forEach((rule) => {
            if (rule.keywords.some((kw) => contextBlob.includes(kw))) {
                selectedRules.push(rule.text);
            }
        });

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

        const lootRollsBySize = {
            "Minuscola": "X1",
            "Piccola": "X2",
            "Media": "X3",
            "Grande": "X5",
            "Enorme": "X6",
            "Mastodontica": "X8",
            "Colossale": "X10"
        };
        const defaultLootRolls = lootRollsBySize[d.size] || "X3";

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
- Indebolimenti del sistema: Ferita, Termico, Malattia, Avvelenamento, Esausto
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
E. Ricompense (Tabella % — tiri: ${d.lootRolls || defaultLootRolls}): fasce percentuali continue e non sovrapposte da 1% a 100%, ciascuna con Intervallo %, Oggetto / Reagente, Rarità (un singolo grado scelto esclusivamente tra: ${lootRarityInfo.allowed}; non superare mai ${lootRarityInfo.maxRarity} ed evita combinazioni con slash tipo E/F), Valore (Basso / Medio/Basso / Medio / Medio/Alto / Alto / Molto Alto) e, per le voci più rare (entro ${lootRarityInfo.maxRarity}), Effetto.
F Conoscenze & Punto Debole (lista Conoscenze: Semplice, Media, Difficile, Ardua, Eroica): genera Conoscenze fino a "${info.weak}". Non tutte conferiscono un effetto meccanico o una nuova capacità/manovra: le voci prima del Punto Debole contengono spesso indizi tattici nascosti nel racconto da cogliere e interpretare. Il Punto Debole a "${info.weak}" è una meccanica o informazione unica, sbloccabile solo in questo modo e non deve presentare le vulnerabilità della creatura perchè già conosciute. Per ogni voce indica:
  - Titolo, Difficoltà (fino a "${info.weak}")
  - Estratto narrativo (con eventuali indizi tattici impliciti), Fonte
  - Bonus (ometti se non difficoltà "${info.weak}"; oppure inseriesci effetto/capacità/manovra/costrasto/evento unico)
G Morfologia ed Etologia, Approfondimenti / Leggende / Curiosità e suggerimenti per Master (tattica e gestione in scontro)`;
    },

    openAiPromptModal(mode = "current") {
        if (mode === "rex") {
            const baseLeth = this.activeForm === "comune"
                ? document.getElementById("c_lethality").value
                : ((this.formsCache.comune && this.formsCache.comune.lethality) || document.getElementById("c_lethality").value);
            const avail = this.getFormAvailability(baseLeth, this.savedFormsFlags);
            if (!avail.rexPossible) {
                window.AevumApp.showToast("La Forma Rex non è disponibile per la Letalità attuale.", "info");
                return;
            }
            if (!this.savedFormsFlags.elite || this.activeForm !== "rex") {
                window.AevumApp.showToast("Salva prima la Forma Elite e seleziona la Forma Rex per generare il prompt.", "info");
                return;
            }
        }

        const promptText = this.buildAiPromptText(mode);
        if (!promptText) {
            window.AevumApp.showToast("Questa forma non è disponibile per la Letalità attuale.", "info");
            return;
        }
        const modal = document.getElementById("aiPromptModal");
        const textarea = document.getElementById("aiPromptTextarea");
        const copyBtn = document.getElementById("copyAiPromptBtn");
        const modalTitle = modal ? modal.querySelector("h3") : null;
        if (!modal || !textarea) return;

        if (modalTitle) {
            if (mode === "rex") modalTitle.textContent = "👑 Prompt IA — Forma Rex (Letalità +1)";
            else modalTitle.textContent = "✨ Prompt IA per Scheda Creatura";
        }

        textarea.value = promptText;
        if (copyBtn) copyBtn.textContent = "📋 Copia Prompt";
        modal.classList.add("open");
    },

    closeAiPromptModal() {
        const modal = document.getElementById("aiPromptModal");
        if (modal) modal.classList.remove("open");
    },

    async copyAiPrompt() {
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
    },

    edited() {
        if (this.isHydrating) return;
        window.AevumApp.onActiveSheetEdited();
    }
};