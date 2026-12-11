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
        const lower = str.toLowerCase();
        const matched = window.AevumData.DAMAGE_TYPES.filter((t) => lower.includes(t.toLowerCase()));
        if (matched.length > 0) return matched.length;
        return str.split(/[,;/\n]+/).map((s) => s.trim()).filter(Boolean).length;
    },

    getFormAvailability(baseLethality, savedFlags) {
        const rexLeth = this.getEvolvedLethality(baseLethality, 1);

        const rexPossible = rexLeth !== null;

        const eliteUnlocked = Boolean(savedFlags.comune);
        const rexUnlocked = rexPossible && Boolean(savedFlags.comune) && Boolean(savedFlags.elite);

        return {
            eliteLeth: baseLethality,
            rexLeth,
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

        const phylumOpts = window.AevumData.PHYLUM_LIST.map((p) => `<option value="${this.escAttr(p)}"></option>`).join("");
        const sizeOpts = window.AevumData.SIZE_LIST.map((sz) => `<option value="${sz}">${sz}</option>`).join("");
        const lethOpts = window.AevumData.LETHALITY_LIST.map((l) => `<option value="${l}">${l}</option>`).join("");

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
                                    <datalist id="phylumSuggestions">${phylumOpts}</datalist>
                                </div>
                                <div class="field-group">
                                    <label>Taglia:</label>
                                    <select id="c_size" onchange="AevumCreatureSheet.edited(); AevumCreatureSheet.updateGuide();">
                                        <option value="-">- Seleziona -</option>
                                        ${sizeOpts}
                                    </select>
                                </div>
                                <div class="field-group">
                                    <label>Letalità:</label>
                                    <select id="c_lethality" class="mono-input" onchange="AevumCreatureSheet.onLethalityChanged()">
                                        ${lethOpts}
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
        card.style.position = "relative";
        card.style.display = "flex";
        card.style.flexDirection = "column";
        card.style.gap = "8px";
        const t = data.type || "MANOVRA [ATTACCO]";
        card.innerHTML = `
            <button type="button" class="btn btn-danger btn-sm" title="Elimina manovra" aria-label="Elimina manovra" style="position:absolute; top:8px; right:8px;" onclick="this.closest('.maneuver-item').remove(); AevumCreatureSheet.edited();">🗑</button>
            <div style="display:flex; flex-direction:column; gap:6px; padding-right:38px;">
                <input type="text" class="m-name" placeholder="Nome Manovra" value="${this.escAttr(data.name)}" style="width:100%; font-weight:600;" oninput="AevumCreatureSheet.edited()">
                <select class="m-type" style="width:100%;" onchange="AevumCreatureSheet.edited()">
                    ${window.AevumData.MANEUVER_TYPES.map((o) => `<option value="${this.escAttr(o)}" ${t === o ? "selected" : ""}>${this.escHtml(o)}</option>`).join("")}
                </select>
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
                    ${window.AevumData.KNOWLEDGE_DIFFICULTIES.map((o) => `<option value="${this.escAttr(o)}" ${diff === o ? "selected" : ""}>${this.escHtml(o)}</option>`).join("")}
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
        const currentLayer = this.collectLayerFromDom();

        const baseComune = this.activeForm === "comune"
            ? currentLayer
            : this.resolveEffectiveLayer("comune");

        const targetLethality = this.getEvolvedLethality(baseComune.lethality, steps);
        if (!targetLethality) return null;

        const sourceLayer = this.activeForm === "elite"
            ? currentLayer
            : this.resolveEffectiveLayer("elite");

        const table = window.AevumData.LETHALITY_TABLE || {};

        return {
            sourceLayer,
            baseLethality: baseComune.lethality,
            targetLethality,
            baseInfo: table[baseComune.lethality] || table["2"],
            targetInfo: table[targetLethality] || table["2"]
        };
    },

    // Raccoglie i dati dalla scheda; il testo del prompt è in ai-prompts.js
    buildAiPromptText(mode = "current") {
        const name = document.getElementById("c_name").value.trim();
        const epithet = document.getElementById("c_epithet").value.trim();
        const category = document.getElementById("c_category").value.trim();

        if (mode === "rex") {
            const context = this.getEvolutionContext(1);
            if (!context) return "";
            return window.AevumPrompts.creature.buildRex({ context, shared: { name, epithet, category } });
        }

        return window.AevumPrompts.creature.build({
            name,
            epithet,
            category,
            ...this.collectLayerFromDom()
        });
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
        const titles = window.AevumPrompts.titles;
        window.AevumPrompts.openModal(mode === "rex" ? titles.creatureRex : titles.creature, promptText);
    },

    edited() {
        if (this.isHydrating) return;
        window.AevumApp.onActiveSheetEdited();
    }
};