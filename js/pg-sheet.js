window.AevumPgSheet = {
    skillState: {},
    bodyPointsCount: 0,
    debuffsState: {},
    portraitBase64: "",
    isHydrating: false,
    artificesData: [],
    _artificeModalState: null,

    escAttr(str) {
        return String(str || "").replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
    },

    escHtml(str) {
        return String(str || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    },

    render(container, draftData, isSavedInDb, isDirty) {
        const titleName = (draftData.name && draftData.name.trim()) ? draftData.name.trim() : "Nuovo PG";

        const speciesOpts = window.AevumData.SPECIES_LIST.map((s) => `<option value="${s}">${s}</option>`).join("");
        const originOpts = window.AevumData.ORIGINS_LIST.map((o) => `<option value="${this.escAttr(o)}">${this.escHtml(o)}</option>`).join("");
        const vocOpts = window.AevumData.VOCATIONS_LIST.map((v) => `<option value="${this.escAttr(v)}">${this.escHtml(v)}</option>`).join("");
        const bloodOpts = window.AevumData.BLOODLINES_LIST.map((b) => `<option value="${b}">${b}</option>`).join("");

        container.innerHTML = `
            <div class="sheet-header-bar">
                <h2 class="sheet-header-title">
                    <span class="cat-badge pg" id="pgRoleBadge">PG</span>
                    <span id="sheetTitleText">${this.escHtml(titleName)}</span>
                    <span class="status-badge ${isDirty ? "unsaved" : (isSavedInDb ? "saved" : "")}" id="saveStatusBadge">
                        ${isDirty ? "Modifiche non salvate" : (isSavedInDb ? "Salvato" : "Bozza")}
                    </span>
                </h2>
                <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
                    <button type="button" class="btn btn-secondary btn-sm" onclick="AevumPgSheet.exportPdf()">🖨️ Esporta PDF</button>
                    <button type="button" class="btn btn-danger btn-sm" onclick="AevumApp.requestDeleteActive()">🗑 Elimina</button>
                    <button type="button" class="btn btn-success btn-sm" onclick="AevumApp.saveActiveTab()">💾 Salva Scheda</button>
                </div>
            </div>

            <!-- 1. INFORMAZIONI GENERALI -->
            <div class="section-title">1. Informazioni Generali</div>
            <div class="section-collapse-content">
                <div class="card-box">
                    <div class="info-layout">
                        <div class="info-fields">
                            <div class="row">
                                <div class="field-group" style="flex:2; min-width:180px;">
                                    <label>Nome:</label>
                                    <input type="text" id="name" style="flex:1; min-width:130px;" oninput="AevumPgSheet.edited()">
                                </div>
                                <div class="field-group">
                                    <label>Specie:</label>
                                    <select id="species_select" onchange="AevumPgSheet.toggleCustom('species'); AevumPgSheet.edited();">
                                        <option value="-">- Seleziona -</option>
                                        ${speciesOpts}
                                        <option value="custom">Personalizzata...</option>
                                    </select>
                                    <input type="text" id="species_custom" style="width:120px; display:none;" placeholder="Specie..." oninput="AevumPgSheet.edited()">
                                </div>
                                <div class="field-group">
                                    <label>Livello:</label>
                                    <input type="text" id="level" class="mono-input" style="width:52px; text-align:center;" oninput="AevumPgSheet.edited()">
                                </div>
                            </div>

                            <div class="row">
                                <div class="field-group">
                                    <label>Clessidre (Tot / Spese):</label>
                                    <input type="text" id="cless_tot" class="mono-input" style="width:48px; text-align:center;" oninput="AevumPgSheet.edited()"> /
                                    <input type="text" id="cless_spese" class="mono-input" style="width:48px; text-align:center;" oninput="AevumPgSheet.edited()">
                                </div>
                                <div class="field-group">
                                    <label>Movimento (Base / Attuale):</label>
                                    <input type="text" id="movimento_base" class="mono-input" style="width:62px; text-align:center;" placeholder="Base" oninput="AevumPgSheet.edited()"> /
                                    <input type="text" id="movimento_att" class="mono-input" style="width:62px; text-align:center;" placeholder="Att." oninput="AevumPgSheet.edited()">
                                </div>
                            </div>

                            <div class="row">
                                <div class="field-group" style="flex:1; min-width:240px;">
                                    <label>Origine:</label>
                                    <select id="origin_select" style="flex:1; min-width:180px;" onchange="AevumPgSheet.toggleCustom('origin'); AevumPgSheet.edited();">
                                        <option value="-">- Seleziona Origine -</option>
                                        ${originOpts}
                                        <option value="custom">Personalizzata...</option>
                                    </select>
                                    <input type="text" id="origin_custom" style="width:180px; display:none;" placeholder="Specifica origine..." oninput="AevumPgSheet.edited()">
                                </div>
                            </div>

                            <div style="margin-bottom:10px;">
                                <label>Domanda del Musafir:</label>
                                <textarea id="origin_domanda" rows="2" oninput="AevumPgSheet.edited()"></textarea>
                            </div>

                            <div class="row">
                                <div class="field-group">
                                    <label>Vocazione:</label>
                                    <select id="vocation_select" onchange="AevumPgSheet.toggleCustom('vocation'); AevumPgSheet.edited();">
                                        <option value="-">- Seleziona Vocazione -</option>
                                        ${vocOpts}
                                        <option value="custom">Personalizzata...</option>
                                    </select>
                                    <input type="text" id="vocation_custom" style="width:170px; display:none;" placeholder="Specifica vocazione..." oninput="AevumPgSheet.edited()">
                                </div>
                                <div class="field-group" style="flex:1; min-width:180px;">
                                    <label>Titolo:</label>
                                    <input type="text" id="character_title" style="flex:1;" placeholder="Titolo del personaggio..." oninput="AevumPgSheet.edited()">
                                </div>
                            </div>

                            <div>
                                <label>Privilegi:</label>
                                <textarea id="vocation_privilegi" rows="2" oninput="AevumPgSheet.edited()"></textarea>
                            </div>
                        </div>

                        <div class="portrait-container">
                            <div class="portrait-preview" id="portraitPreview">
                                <span class="portrait-placeholder">Nessun Ritratto</span>
                            </div>
                            <input type="file" id="portraitInput" accept="image/*" style="display:none;" onchange="AevumPgSheet.handlePortrait(event)">
                            <div style="display:flex; gap:6px; width:100%;">
                                <button type="button" class="btn btn-secondary btn-sm" style="flex:1;" onclick="document.getElementById('portraitInput').click()">Carica</button>
                                <button type="button" class="btn btn-danger btn-sm" onclick="AevumPgSheet.removePortrait()">🗑</button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <!-- 2. ABILITÀ -->
            <div class="section-title">2. Abilità e Dadi Associati</div>
            <div class="section-collapse-content">
                <div class="card-box">
                    <div class="skills-grid" id="skillsContainer"></div>
                </div>
            </div>

            <!-- 3. RESISTENZE, PUNTI CORPO E PUNTI MENTE -->
            <div class="section-title">3. Resistenze, Punti Corpo e Punti Mente</div>
            <div class="section-collapse-content">
                <div class="res-body-grid">
                    <div class="card-box" style="margin-bottom:0;">
                        <h4>
                            <span>Resistenze (B+A+M+Al = Tot / Spesi)</span>
                            <span class="mono" style="font-size:12px;">Tot: <span id="totalResSum" style="color:var(--accent-aether);">0</span></span>
                        </h4>
                        <div id="resContainer"></div>
                    </div>

                    <div class="card-box" style="margin-bottom:0;">
                        <h4>
                            <span>Punti Corpo (60 Max) &amp; Indebolimenti</span>
                            <span class="mono" style="font-size:12px; color:var(--accent-aether);"><span id="bodyPointsReadout">0</span> / 60</span>
                        </h4>
                        <div id="bodyPointsContainer"></div>
                    </div>
                </div>

                <div class="card-box">
                    <h4>Punti Mente &amp; Scariche di Follia</h4>
                    <div class="row">
                        <label>Punti Mente (Att / Max):</label>
                        <input type="text" id="mind_curr" class="mono-input" style="width:52px; text-align:center;" oninput="AevumPgSheet.edited()"> /
                        <input type="text" id="mind_max" class="mono-input" style="width:52px; text-align:center;" oninput="AevumPgSheet.edited()">
                    </div>
                    <div style="margin-top:12px; border-top:1px solid var(--border-subtle); padding-top:10px;">
                        <label style="font-weight:600; color:var(--text-primary);">Scariche di Follia (Max 6):</label>
                        <div id="madnessList" style="margin-top:6px;"></div>
                        <button type="button" class="btn btn-secondary btn-sm" id="addMadnessBtn" style="margin-top:8px;" onclick="AevumPgSheet.addMadnessRow(); AevumPgSheet.edited();">+ Aggiungi Scarica di Follia</button>
                    </div>
                </div>
            </div>

            <!-- 4. COMBATTIMENTO ED EQUIPAGGIAMENTO -->
            <div class="section-title">4. Combattimento ed Equipaggiamento</div>
            <div class="section-collapse-content">
                ${this.renderWeaponBox("Arma Principale", "w1")}
                ${this.renderWeaponBox("Arma Secondaria", "w2")}

                <div class="card-box">
                    <h4>
                        <span>Munizioni</span>
                        <button type="button" class="btn btn-sm" onclick="AevumPgSheet.addAmmoRow(); AevumPgSheet.edited();">+ Munizioni</button>
                    </h4>
                    <div id="ammoList" class="ammo-grid"></div>
                </div>

                ${this.renderArmorBox()}

                <div class="card-box">
                    <h4>Equipaggiamento &amp; Tasche</h4>
                    <div class="two-col-grid">
                        <div style="background:var(--bg-card); border:1px solid var(--border); padding:12px; border-radius:var(--radius-sm);">
                            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
                                <strong>Tasca Laterale</strong>
                                <span class="mono" style="font-size:12px;">Ingombro: <span id="sidePocketSum" style="color:var(--accent-aether);">0</span> / ${window.AevumData.POCKET_LIMITS.side}</span>
                            </div>
                            <div id="sidePocketList"></div>
                            <button type="button" class="btn btn-secondary btn-sm" style="margin-top:6px;" onclick="AevumPgSheet.addPocketRow('side'); AevumPgSheet.edited();">+ Oggetto</button>
                        </div>

                        <div style="background:var(--bg-card); border:1px solid var(--border); padding:12px; border-radius:var(--radius-sm);">
                            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
                                <strong>Tasca Centrale</strong>
                                <span class="mono" style="font-size:12px;">Ingombro: <span id="centralPocketSum" style="color:var(--accent-aether);">0</span> / ${window.AevumData.POCKET_LIMITS.central}</span>
                            </div>
                            <div id="centralPocketList"></div>
                            <button type="button" class="btn btn-secondary btn-sm" style="margin-top:6px;" onclick="AevumPgSheet.addPocketRow('central'); AevumPgSheet.edited();">+ Oggetto</button>
                        </div>
                    </div>
                </div>
            </div>

            <!-- 5. MAESTRIE -->
            <div class="section-title">5. Maestrie</div>
            <div class="section-collapse-content">
                <div class="card-box">
                    <h4>
                        <span>Elenco Maestrie</span>
                        <span class="mono" style="font-size:12px;">Totale Costo: <span id="masterySum" style="color:var(--accent-aether);">0</span></span>
                    </h4>
                    <div id="masteryList" style="display:grid; grid-template-columns:repeat(auto-fit, minmax(290px, 1fr)); gap:10px; align-items:stretch;"></div>
                    <button type="button" class="btn btn-sm" style="width:100%; margin-top:6px;" onclick="AevumPgSheet.addMasteryRow(); AevumPgSheet.edited();">+ Aggiungi Maestria</button>
                </div>
            </div>

            <!-- 6. DENARO, REAGENTI & ARTIFICI -->
            <div class="section-title">6. Denaro, Borsa dei Reagenti &amp; Artifici</div>
            <div class="section-collapse-content">
                <div class="card-box">
                    <h4>Denaro</h4>
                    <div class="row">
                        <div class="field-group"><label>Auri:</label><input type="text" id="auri" class="mono-input" style="width:85px;" oninput="AevumPgSheet.edited()"></div>
                        <div class="field-group"><label>Crune:</label><input type="text" id="crune" class="mono-input" style="width:85px;" oninput="AevumPgSheet.edited()"></div>
                        <div class="field-group"><label>Placche:</label><input type="text" id="placche" class="mono-input" style="width:85px;" oninput="AevumPgSheet.edited()"></div>
                    </div>
                </div>

                <div class="card-box" style="margin-bottom:12px;">
                    <h4>
                        <span>Borsa dei Reagenti</span>
                        <span class="mono" style="font-size:11.5px; display:flex; align-items:center; gap:5px;">
                            Cap: <span id="reagentSum" style="color:var(--accent-aether);">0</span> /
                            <select id="reagentMaxCap_select" style="padding:2px 4px; font-size:11.5px;" onchange="AevumPgSheet.toggleCustom('reagentCap'); AevumPgSheet.edited();">
                                <option value="10">10</option>
                                <option value="20">20</option>
                                <option value="30">30</option>
                                <option value="custom">Custom</option>
                            </select>
                            <input type="number" id="reagentMaxCap_custom" style="width:52px; padding:2px 4px; display:none;" oninput="AevumPgSheet.edited()">
                        </span>
                    </h4>
                    <div id="reagentsList" class="ammo-grid" style="display:grid; grid-template-columns:repeat(auto-fill, minmax(220px, 1fr)); gap:8px;"></div>
                    <button type="button" class="btn btn-secondary btn-sm" style="margin-top:6px;" onclick="AevumPgSheet.addReagentRow(); AevumPgSheet.edited();">+ Reagente</button>
                </div>

                <div class="card-box" style="margin-bottom:0;">
                    <h4>Artifici &amp; Miscele</h4>
                    <div class="row">
                        <div class="field-group">
                            <label>Linea di Sangue:</label>
                            <select id="artifice_bloodline" onchange="AevumPgSheet.edited()">
                                <option value="-">- Seleziona -</option>
                                ${bloodOpts}
                            </select>
                        </div>
                        <div class="field-group">
                            <label>Sicuri LV.:</label>
                            <input type="text" id="artifice_safe_lv" class="mono-input" style="width:52px; text-align:center;" oninput="AevumPgSheet.edited()">
                        </div>
                    </div>
                    <div id="artificesList" class="artifices-tiles-grid" style="display:grid; grid-template-columns:repeat(auto-fill, minmax(300px, 1fr)); gap:10px; align-items:start;"></div>
                    <div style="display:flex; gap:8px; flex-wrap:wrap; margin-top:8px;">
                        <button type="button" class="btn btn-secondary btn-sm" onclick="AevumPgSheet.openArtificeModal(null);">+ Aggiungi Artificio / Miscela</button>
                        <button type="button" class="btn btn-sm" onclick="AevumPgSheet.openArtificeGeneratorModal();">Crea Nuovo Artificio/Miscela</button>
                    </div>
                </div>
            </div>

            <!-- 7. NOTE -->
            <div class="section-title">7. Note</div>
            <div class="section-collapse-content">
                <div class="card-box">
                    <textarea id="note" rows="4" oninput="AevumPgSheet.edited()"></textarea>
                </div>
            </div>

            <div class="save-bar">
                <span style="font-size:12.5px; color:var(--text-secondary);">Scheda PG/PNG salvata localmente nel browser.</span>
                <div style="display:flex; gap:8px; flex-wrap:wrap;">
                    <button type="button" class="btn btn-success" onclick="AevumApp.saveActiveTab()">💾 Salva Scheda</button>
                </div>
            </div>
        `;

        this.buildStaticSubgrids();
        window.AevumApp.bindCollapsibles(container);
        this.hydrate(draftData);
    },

    renderWeaponBox(title, prefix) {
        return `
            <div class="card-box">
                <h4>${title}</h4>
                <div class="row" style="flex-wrap:nowrap; gap:8px;">
                    <div class="field-group" style="flex:1 1 0; min-width:0;">
                        <label style="flex-shrink:0;">Nome:</label>
                        <input type="text" id="${prefix}_name" style="flex:1 1 0; min-width:0; width:100%;" oninput="AevumPgSheet.edited()">
                    </div>
                    <div class="field-group" style="flex:2 1 0; min-width:0; gap:6px;">
                        <div class="field-group" style="flex:1 1 0; min-width:0;">
                            <label style="flex-shrink:0;">Danno:</label>
                            <input type="text" id="${prefix}_damage" style="flex:1 1 0; min-width:0; width:100%;" oninput="AevumPgSheet.edited()">
                        </div>
                        <div class="field-group" style="flex:1 1 0; min-width:0;">
                            <label style="flex-shrink:0;">Gittata:</label>
                            <input type="text" id="${prefix}_range" style="flex:1 1 0; min-width:0; width:100%;" oninput="AevumPgSheet.edited()">
                        </div>
                        <div class="field-group" style="flex:1 1 0; min-width:0;">
                            <label style="flex-shrink:0;">Integrità:</label>
                            <input type="text" id="${prefix}_integrity" class="mono-input" style="flex:1 1 0; min-width:0; width:100%;" oninput="AevumPgSheet.edited()">
                        </div>
                    </div>
                </div>
                <div class="row" style="flex-wrap:nowrap; gap:8px;">
                    <div class="field-group" style="flex:1 1 0; min-width:0;">
                        <label style="flex-shrink:0;">Tipo:</label>
                        <input type="text" id="${prefix}_type" style="flex:1 1 0; min-width:0; width:100%;" oninput="AevumPgSheet.edited()">
                    </div>
                    <div class="field-group" style="flex:2 1 0; min-width:0;">
                        <label style="flex-shrink:0;">Critico:</label>
                        <input type="text" id="${prefix}_crit" style="flex:1 1 0; min-width:0; width:100%;" oninput="AevumPgSheet.edited()">
                    </div>
                </div>
                <div class="row" style="align-items:flex-start;">
                    <div style="flex:1; min-width:180px;"><label>Modifica 1:</label><textarea id="${prefix}_mod1" rows="2" oninput="AevumPgSheet.edited()"></textarea></div>
                    <div style="flex:1; min-width:180px;"><label>Modifica 2:</label><textarea id="${prefix}_mod2" rows="2" oninput="AevumPgSheet.edited()"></textarea></div>
                </div>
            </div>
        `;
    },

    renderArmorBox() {
        const parts = [
            { label: "Copricapo", key: "head" },
            { label: "Busto", key: "chest" },
            { label: "Bracciali", key: "arms" },
            { label: "Gambali", key: "legs" }
        ];
        const partsHtml = parts.map((p) => `
            <div class="row">
                <label style="width:74px; font-weight:700; color:var(--text-primary);">${p.label}:</label>
                <label>Int.:</label><input type="text" id="armor_${p.key}_int" class="mono-input" style="width:52px;" oninput="AevumPgSheet.edited()">
                <label>Acc. 1:</label><input type="text" id="armor_${p.key}_acc1" style="width:105px;" oninput="AevumPgSheet.edited()">
                <label>Effetto:</label><input type="text" id="armor_${p.key}_eff1" style="flex:1; min-width:120px;" oninput="AevumPgSheet.edited()">
            </div>
            <div class="row" style="margin-left:78px;">
                <label>Acc. 2:</label><input type="text" id="armor_${p.key}_acc2" style="width:105px;" oninput="AevumPgSheet.edited()">
                <label>Effetto:</label><input type="text" id="armor_${p.key}_eff2" style="flex:1; min-width:120px;" oninput="AevumPgSheet.edited()">
            </div>
            <hr style="border:0; border-top:1px solid var(--border-subtle); margin:8px 0;">
        `).join("");

        return `
            <div class="card-box">
                <h4>Armatura e Protezioni</h4>
                ${partsHtml}
                <div class="row">
                    <label style="font-weight:700; color:var(--text-primary);">Scudo/Cappa:</label>
                    <select id="armor_shield_cloak_type" onchange="AevumPgSheet.toggleShieldCloak(); AevumPgSheet.edited();">
                        <option value="Scudo">Scudo</option>
                        <option value="Cappa">Cappa</option>
                    </select>
                    <label>Int.:</label><input type="text" id="armor_sc_int" class="mono-input" style="width:52px;" oninput="AevumPgSheet.edited()">
                    <span id="shieldFields" class="field-group">
                        <label>Danni:</label><input type="text" id="armor_sc_dmg" style="width:55px;" oninput="AevumPgSheet.edited()">
                        <label>Tipo:</label><input type="text" id="armor_sc_tp" style="width:75px;" oninput="AevumPgSheet.edited()">
                        <label>Portata:</label><input type="text" id="armor_sc_rng" style="width:75px;" oninput="AevumPgSheet.edited()">
                    </span>
                </div>
                <div id="shieldAccRow" class="row">
                    <label>Accessorio:</label><input type="text" id="armor_sc_acc" style="width:125px;" oninput="AevumPgSheet.edited()">
                    <label>Effetto:</label><input type="text" id="armor_sc_eff" style="flex:1; min-width:140px;" oninput="AevumPgSheet.edited()">
                </div>
                <div id="cloakAccContainer" style="display:none; flex-direction:column; gap:8px;">
                    <div class="row">
                        <label>Acc. 1:</label><input type="text" id="armor_cloak_acc1" style="width:125px;" oninput="AevumPgSheet.edited()">
                        <label>Effetto 1:</label><input type="text" id="armor_cloak_eff1" style="flex:1; min-width:140px;" oninput="AevumPgSheet.edited()">
                    </div>
                    <div class="row">
                        <label>Acc. 2:</label><input type="text" id="armor_cloak_acc2" style="width:125px;" oninput="AevumPgSheet.edited()">
                        <label>Effetto 2:</label><input type="text" id="armor_cloak_eff2" style="flex:1; min-width:140px;" oninput="AevumPgSheet.edited()">
                    </div>
                </div>
            </div>
        `;
    },

    buildStaticSubgrids() {
        const skillsContainer = document.getElementById("skillsContainer");
        skillsContainer.innerHTML = "";
        for (const [cat, skills] of Object.entries(window.AevumData.SKILLS_BY_CATEGORY)) {
            const catDiv = document.createElement("div");
            catDiv.className = "skill-category";
            catDiv.innerHTML = `<h4>${cat}</h4>`;
            skills.forEach((sk) => {
                this.skillState[sk] = 0;
                const row = document.createElement("div");
                row.className = "skill-row";
                const diceHtml = window.AevumData.DICE_SVG.map((svg, idx) =>
                    `<span onclick="AevumPgSheet.setDiceLevel('${sk}', ${idx + 1})">${svg}</span>`
                ).join("");
                row.innerHTML = `<span>${sk}</span><div class="dice-group" id="dice_group_${sk}">${diceHtml}</div>`;
                catDiv.appendChild(row);
            });
            skillsContainer.appendChild(catDiv);
        }

        const resContainer = document.getElementById("resContainer");
        resContainer.innerHTML = "";
        window.AevumData.RES_KEYS.forEach((r) => {
            const div = document.createElement("div");
            div.className = "res-row";
            div.innerHTML = `
                <label>${r}:</label>
                <input type="text" id="res_${r}_1" placeholder="B" oninput="AevumPgSheet.calcResSum('${r}'); AevumPgSheet.edited();"> +
                <input type="text" id="res_${r}_2" placeholder="A" oninput="AevumPgSheet.calcResSum('${r}'); AevumPgSheet.edited();"> +
                <input type="text" id="res_${r}_3" placeholder="M" oninput="AevumPgSheet.calcResSum('${r}'); AevumPgSheet.edited();"> +
                <input type="text" id="res_${r}_4" placeholder="Al" oninput="AevumPgSheet.calcResSum('${r}'); AevumPgSheet.edited();"> =
                <input type="text" id="res_${r}_sum" style="font-weight:700; background:var(--bg-slate);" readonly placeholder="Tot"> /
                <input type="text" id="res_${r}_spesi" placeholder="Spe" oninput="AevumPgSheet.edited();">
            `;
            resContainer.appendChild(div);
        });

        const bpContainer = document.getElementById("bodyPointsContainer");
        bpContainer.innerHTML = "";
        for (let r = 0; r < 6; r++) {
            const rowDiv = document.createElement("div");
            rowDiv.className = "body-row";
            for (let d = 1; d <= 10; d++) {
                const dotIndex = r * 10 + d;
                const dot = document.createElement("div");
                dot.className = "body-dot";
                dot.dataset.index = dotIndex;
                dot.onclick = () => this.setBodyPoints(dotIndex);
                rowDiv.appendChild(dot);
            }

            const debuffGroup = document.createElement("div");
            debuffGroup.className = "debuff-group";
            if (r < 5) {
                window.AevumData.DEBUFF_ICONS.forEach((deb, idx) => {
                    const key = `r${r}_c${idx}`;
                    const el = document.createElement("span");
                    el.className = "debuff-icon";
                    el.id = `debuff_${key}`;
                    el.textContent = deb.icon;
                    el.title = `${deb.name} (Riga ${r + 1})`;
                    el.onclick = () => this.toggleDebuff(key);
                    debuffGroup.appendChild(el);
                });
            } else {
                const key = "r5_skull";
                const el = document.createElement("span");
                el.className = "debuff-icon";
                el.id = `debuff_${key}`;
                el.textContent = "💀";
                el.title = "Morte";
                el.onclick = () => this.toggleDebuff(key);
                debuffGroup.appendChild(el);
            }
            rowDiv.appendChild(debuffGroup);
            bpContainer.appendChild(rowDiv);
        }
    },

    toggleCustom(kind) {
        if (kind === "species") {
            document.getElementById("species_custom").style.display =
                document.getElementById("species_select").value === "custom" ? "inline-block" : "none";
        } else if (kind === "origin") {
            document.getElementById("origin_custom").style.display =
                document.getElementById("origin_select").value === "custom" ? "inline-block" : "none";
        } else if (kind === "vocation") {
            document.getElementById("vocation_custom").style.display =
                document.getElementById("vocation_select").value === "custom" ? "inline-block" : "none";
        } else if (kind === "reagentCap") {
            document.getElementById("reagentMaxCap_custom").style.display =
                document.getElementById("reagentMaxCap_select").value === "custom" ? "inline-block" : "none";
        }
    },

    toggleShieldCloak() {
        const type = document.getElementById("armor_shield_cloak_type").value;
        document.getElementById("shieldFields").style.display = type === "Scudo" ? "inline-flex" : "none";
        document.getElementById("shieldAccRow").style.display = type === "Scudo" ? "flex" : "none";
        document.getElementById("cloakAccContainer").style.display = type === "Cappa" ? "flex" : "none";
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
            ? `<img src="${this.portraitBase64}" alt="Ritratto">`
            : `<span class="portrait-placeholder">Nessun Ritratto</span>`;
    },

    calcResSum(r) {
        const v1 = parseInt(document.getElementById(`res_${r}_1`).value, 10) || 0;
        const v2 = parseInt(document.getElementById(`res_${r}_2`).value, 10) || 0;
        const v3 = parseInt(document.getElementById(`res_${r}_3`).value, 10) || 0;
        const v4 = parseInt(document.getElementById(`res_${r}_4`).value, 10) || 0;
        document.getElementById(`res_${r}_sum`).value = v1 + v2 + v3 + v4;
        let total = 0;
        window.AevumData.RES_KEYS.forEach((k) => {
            total += parseInt(document.getElementById(`res_${k}_sum`).value, 10) || 0;
        });
        document.getElementById("totalResSum").textContent = total;
    },

    setBodyPoints(idx) {
        this.bodyPointsCount = (this.bodyPointsCount === idx && idx === 1) ? 0 : idx;
        this.updateBodyPointsUI();
        this.edited();
    },

    updateBodyPointsUI() {
        const dots = document.querySelectorAll("#bodyPointsContainer .body-dot");
        dots.forEach((dot) => {
            const idx = parseInt(dot.dataset.index, 10);
            dot.classList.toggle("filled", idx <= this.bodyPointsCount);
        });
        const ro = document.getElementById("bodyPointsReadout");
        if (ro) ro.textContent = this.bodyPointsCount;
    },

    toggleDebuff(key) {
        this.debuffsState[key] = !this.debuffsState[key];
        this.updateDebuffsUI();
        this.edited();
    },

    updateDebuffsUI() {
        document.querySelectorAll("#bodyPointsContainer .debuff-icon").forEach((icon) => {
            const key = icon.id.replace("debuff_", "");
            icon.classList.toggle("active", Boolean(this.debuffsState[key]));
        });
    },

    setDiceLevel(sk, level) {
        this.skillState[sk] = (this.skillState[sk] === level) ? 0 : level;
        this.updateDiceUI(sk);
        this.edited();
    },

    updateDiceUI(sk) {
        const group = document.getElementById(`dice_group_${sk}`);
        if (!group) return;
        group.querySelectorAll(".dice-icon").forEach((icon, idx) => {
            icon.classList.toggle("active", idx + 1 === this.skillState[sk]);
        });
    },

    addMadnessRow(val = "") {
        const container = document.getElementById("madnessList");
        const rows = container.querySelectorAll(".madness-row");
        if (rows.length >= 6) return;
        const idx = rows.length;
        const div = document.createElement("div");
        div.className = "dynamic-row madness-row";
        if (idx === 5) {
            div.innerHTML = `
                <span class="mono" style="width:45px; color:var(--accent-gold); font-weight:700;">LV. 6</span>
                <span style="flex:1; color:var(--danger); font-style:italic; font-weight:600;">Rilassati. Sei nelle mani del Giudice, ora</span>
                <button type="button" class="btn btn-danger btn-sm" onclick="this.parentElement.remove(); AevumPgSheet.renumberMadness(); AevumPgSheet.edited();">🗑</button>
            `;
        } else {
            div.innerHTML = `
                <span class="mono" style="width:45px; color:var(--accent-gold); font-weight:700;">LV. ${idx + 1}</span>
                <input type="text" placeholder="Descrizione scarica di follia..." value="${this.escAttr(val)}" style="flex:1;" oninput="AevumPgSheet.edited()">
                <button type="button" class="btn btn-danger btn-sm" onclick="this.parentElement.remove(); AevumPgSheet.renumberMadness(); AevumPgSheet.edited();">🗑</button>
            `;
        }
        container.appendChild(div);
        this.renumberMadness();
    },

    renumberMadness() {
        const rows = document.querySelectorAll("#madnessList .madness-row");
        rows.forEach((row, i) => {
            const lbl = row.querySelector("span.mono");
            if (lbl) lbl.textContent = `LV. ${i + 1}`;
        });
        const btn = document.getElementById("addMadnessBtn");
        if (btn) btn.style.display = rows.length >= 6 ? "none" : "inline-flex";
    },

    addAmmoRow(type = "", qty = "") {
        const container = document.getElementById("ammoList");
        const div = document.createElement("div");
        div.className = "dynamic-row";
        div.innerHTML = `
            <button type="button" class="btn btn-danger btn-sm" onclick="this.parentElement.remove(); AevumPgSheet.edited();">🗑</button>
            <input type="text" placeholder="Tipo (es. Frecce)" value="${this.escAttr(type)}" style="flex:1;" oninput="AevumPgSheet.edited()">
            <input type="text" placeholder="Qtà" value="${this.escAttr(qty)}" class="mono-input" style="width:65px; text-align:center;" oninput="AevumPgSheet.edited()">
        `;
        container.appendChild(div);
    },

    addPocketRow(pocketType, name = "", enc = "") {
        const container = document.getElementById(pocketType === "side" ? "sidePocketList" : "centralPocketList");
        const targetType = pocketType === "side" ? "central" : "side";
        const moveTitle = targetType === "central" ? "Sposta in Tasca Centrale" : "Sposta in Tasca Laterale";
        const div = document.createElement("div");
        div.className = "dynamic-row";
        div.innerHTML = `
            <button type="button" class="btn btn-danger btn-sm" onclick="this.parentElement.remove(); AevumPgSheet.calcPocket('${pocketType}'); AevumPgSheet.edited();">🗑</button>
            <button type="button" class="btn btn-secondary btn-sm" title="${moveTitle}" aria-label="${moveTitle}" onclick="AevumPgSheet.movePocketRow(this.parentElement, '${targetType}');">⇄</button>
            <input type="text" placeholder="Oggetto" value="${this.escAttr(name)}" style="flex:1;" oninput="AevumPgSheet.edited()">
            <input type="number" placeholder="Ing." value="${this.escAttr(enc)}" class="mono-input" style="width:72px; text-align:center;" oninput="AevumPgSheet.calcPocket('${pocketType}'); AevumPgSheet.edited();">
        `;
        container.appendChild(div);
        this.calcPocket(pocketType);
    },

    movePocketRow(rowEl, targetPocketType) {
        if (!rowEl || (targetPocketType !== "side" && targetPocketType !== "central")) return;
        const sourceList = rowEl.parentElement;
        const sourcePocketType = sourceList && sourceList.id === "sidePocketList" ? "side" : "central";
        if (sourcePocketType === targetPocketType) return;

        const inputs = rowEl.querySelectorAll("input");
        const name = inputs[0] ? inputs[0].value : "";
        const enc = inputs[1] ? inputs[1].value : "";

        rowEl.remove();
        this.addPocketRow(targetPocketType, name, enc);
        this.calcPocket(sourcePocketType);
        this.calcPocket(targetPocketType);
        this.edited();
    },

    calcPocket(pocketType) {
        const listId = pocketType === "side" ? "sidePocketList" : "centralPocketList";
        const sumId = pocketType === "side" ? "sidePocketSum" : "centralPocketSum";
        const limit = window.AevumData.POCKET_LIMITS[pocketType];
        let total = 0;
        document.querySelectorAll(`#${listId} input[type='number']`).forEach((inp) => {
            total += parseFloat(inp.value) || 0;
        });
        const el = document.getElementById(sumId);
        if (el) {
            el.textContent = total;
            el.style.color = total > limit ? "var(--danger)" : "var(--accent-aether)";
        }
    },

    addMasteryRow(type = "Manovra", name = "", cost = "", effect = "", path = "") {
        const container = document.getElementById("masteryList");
        const card = document.createElement("div");
        card.className = "sub-card mastery-card";
        card.style.margin = "0";
        card.style.display = "flex";
        card.style.flexDirection = "column";
        card.style.gap = "8px";
        const isKnownPath = window.AevumData.MASTERY_PATHS.includes(path);
        const pathOptions = window.AevumData.MASTERY_PATHS.map((p) =>
            `<option value="${this.escAttr(p)}" ${path === p ? "selected" : ""}>${this.escHtml(p)}</option>`
        ).join("");
        const legacyOption = (!isKnownPath && path)
            ? `<option value="${this.escAttr(path)}" selected>${this.escHtml(path)}</option>`
            : "";
        card.innerHTML = `
            <div class="sub-card-top">
                <select class="mastery-type" onchange="AevumPgSheet.edited()">
                    ${window.AevumData.MASTERY_TYPES.map((o) => `<option value="${this.escAttr(o)}" ${type === o ? "selected" : ""}>${this.escHtml(o)}</option>`).join("")}
                </select>
                <input type="text" class="mastery-name" placeholder="Nome Maestria..." value="${this.escAttr(name)}" style="flex:2; min-width:130px; font-weight:600;" oninput="AevumPgSheet.edited()">
                <div class="field-group">
                    <label>Costo:</label>
                    <input type="number" class="mastery-cost mono-input" placeholder="0" value="${this.escAttr(cost)}" style="width:58px; text-align:center;" oninput="AevumPgSheet.calcMasterySum(); AevumPgSheet.edited();">
                </div>
                <button type="button" class="btn btn-danger btn-sm" onclick="this.closest('.mastery-card').remove(); AevumPgSheet.calcMasterySum(); AevumPgSheet.edited();">🗑</button>
            </div>
            <div class="field-group" style="margin:0;">
                <label>Via:</label>
                <select class="mastery-path" style="flex:1;" onchange="AevumPgSheet.edited()">
                    <option value="" ${!path ? "selected" : ""}>- Seleziona Via -</option>
                    ${pathOptions}
                    ${legacyOption}
                </select>
            </div>
            <textarea class="mastery-effect" rows="2" placeholder="Descrizione effetto..." oninput="AevumPgSheet.edited()">${this.escHtml(effect)}</textarea>
        `;
        container.appendChild(card);
        this.calcMasterySum();
    },

    calcMasterySum() {
        let total = 0;
        document.querySelectorAll("#masteryList .mastery-cost").forEach((inp) => {
            total += parseFloat(inp.value) || 0;
        });
        const el = document.getElementById("masterySum");
        if (el) el.textContent = total;
    },

    addReagentRow(name = "", qty = "") {
        const container = document.getElementById("reagentsList");
        const div = document.createElement("div");
        div.className = "dynamic-row";
        div.innerHTML = `
            <button type="button" class="btn btn-danger btn-sm" onclick="this.parentElement.remove(); AevumPgSheet.calcReagentsSum(); AevumPgSheet.edited();">🗑</button>
            <input type="text" placeholder="Reagente" value="${this.escAttr(name)}" style="flex:1;" oninput="AevumPgSheet.edited()">
            <input type="number" placeholder="Qtà" value="${this.escAttr(qty)}" class="mono-input" style="width:68px; text-align:center;" oninput="AevumPgSheet.calcReagentsSum(); AevumPgSheet.edited();">
        `;
        container.appendChild(div);
        this.calcReagentsSum();
    },

    calcReagentsSum() {
        let total = 0;
        document.querySelectorAll("#reagentsList input[type='number']").forEach((inp) => {
            total += parseFloat(inp.value) || 0;
        });
        const el = document.getElementById("reagentSum");
        if (el) el.textContent = total;
    },

    artificeIconImg(filename, alt = "", size = 14) {
        const src = encodeURI(`icons/assets/${filename}`);
        return `<img src="${src}" alt="${this.escAttr(alt)}" style="width:${size}px; height:${size}px; object-fit:contain; display:inline-block; vertical-align:middle; flex-shrink:0;">`;
    },

    normalizeArtifice(raw = {}) {
        const increments = Array.isArray(raw.increments)
            ? raw.increments.map((inc) => ({
                cost: String((inc && inc.cost) || "").trim(),
                effect: String((inc && inc.effect) || "")
            })).filter((inc) => inc.cost || inc.effect.trim())
            : [];

        if (!increments.length && raw.alchemical_increment && String(raw.alchemical_increment).trim()) {
            increments.push({
                cost: "",
                effect: String(raw.alchemical_increment).trim()
            });
        }

        const rawKind = String(raw.kind || raw.entry_type || raw.output_type || "").toLowerCase().trim();
        const kind = (rawKind === "mixture" || rawKind === "miscela") ? "mixture" : "artifice";

        return {
            id: raw.id || ("art_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6)),
            kind,
            name: String(raw.name || "").trim(),
            level: String(raw.level || "").trim(),
            creation_time: String(raw.creation_time || "").trim(),
            manifestation: String(raw.manifestation || "").trim(),
            exhaustion: String(raw.exhaustion || "").trim(),
            catalyst: String(raw.catalyst || "").trim(),
            reagents: String(raw.reagents || "").trim(),
            special_type: String(raw.special_type || "none"),
            is_concealed: Boolean(raw.is_concealed),
            container: String(raw.container || "").trim(),
            description: String(raw.description || ""),
            increments
        };
    },

    setArtificeKind(idx, kind) {
        if (idx < 0 || idx >= this.artificesData.length) return;
        const normalizedKind = kind === "mixture" ? "mixture" : "artifice";
        this.artificesData[idx] = this.normalizeArtifice({
            ...this.artificesData[idx],
            kind: normalizedKind
        });
        this.renderArtificesList();
        this.edited();
    },

    renderArtificesList() {
        const container = document.getElementById("artificesList");
        if (!container) return;

        if (!Array.isArray(this.artificesData) || this.artificesData.length === 0) {
            container.innerHTML = `<div style="grid-column:1 / -1; padding:12px; border:1px dashed var(--border); border-radius:var(--radius-sm); color:var(--text-muted); font-size:12.5px; text-align:center;">Nessun artificio o miscela registrato. Clicca su <strong>+ Aggiungi Artificio / Miscela</strong> per compilarne uno.</div>`;
            return;
        }

        const iconBadge = (filename, label) =>
            `<span title="${this.escAttr(label)}" style="display:inline-flex; align-items:center; justify-content:center; width:20px; height:20px; border-radius:4px; background:rgba(15,23,42,0.72); border:1px solid rgba(255,255,255,0.1); flex-shrink:0;">${this.artificeIconImg(filename, label, 13)}</span>`;

        container.innerHTML = this.artificesData.map((art, idx) => {
            const item = this.normalizeArtifice(art);
            const isMixture = item.kind === "mixture";
            const kindBadge = isMixture
                ? `<span style="display:inline-flex; align-items:center; font-size:10.5px; font-weight:600; padding:2px 7px; border-radius:999px; background:rgba(16,185,129,0.18); color:#6ee7b7; border:1px solid rgba(16,185,129,0.35);">Miscela</span>`
                : `<span style="display:inline-flex; align-items:center; font-size:10.5px; font-weight:600; padding:2px 7px; border-radius:999px; background:rgba(99,102,241,0.18); color:#a5b4fc; border:1px solid rgba(99,102,241,0.35);">Artificio</span>`;

            const specialTag = item.special_type === "special_reagent"
                ? `<span style="display:inline-flex; align-items:center; gap:5px; font-size:10.5px; padding:2px 7px; border-radius:999px; background:rgba(168,85,247,0.18); color:#d8b4fe; border:1px solid rgba(168,85,247,0.35);">${this.artificeIconImg("reagente speciale.svg", "Reagente Speciale", 12)} Reagente Speciale</span>`
                : (item.special_type === "artifact"
                    ? `<span style="display:inline-flex; align-items:center; gap:5px; font-size:10.5px; padding:2px 7px; border-radius:999px; background:rgba(245,158,11,0.18); color:#fcd34d; border:1px solid rgba(245,158,11,0.35);">${this.artificeIconImg("artefatto.svg", "Artefatto", 12)} Artefatto</span>`
                    : "");
            const concealedTag = item.is_concealed
                ? `<span style="display:inline-flex; align-items:center; gap:5px; font-size:10.5px; padding:2px 7px; border-radius:999px; background:rgba(56,189,248,0.16); color:#7dd3fc; border:1px solid rgba(56,189,248,0.32);">${this.artificeIconImg("artifici celati.svg", "Artificio Celato", 12)} Celato</span>`
                : "";

            const metaRows = [
                { icon: "tempo di creazione.svg", label: "Tempo di Creazione", val: item.creation_time || "—" },
                { icon: "manifestazione.svg", label: "Manifestazione", val: item.manifestation || "—" },
                { icon: "esaurimento.svg", label: "Esaurimento", val: item.exhaustion || "—" },
                { icon: "catalizzatore.svg", label: "Catalizzatore (PC/PM)", val: item.catalyst || "—" },
                { icon: "reagenti alchemici.svg", label: "Reagenti Alchemici", val: item.reagents || "—" },
                { icon: "contenitore.svg", label: "Contenitore", val: item.container || "—" }
            ];

            const incrementsHtml = item.increments.length
                ? `<div style="margin-top:10px; padding-top:9px; border-top:1px solid var(--border-subtle); display:flex; flex-direction:column; gap:6px;">
                    ${item.increments.map((inc) => `
                        <div style="background:rgba(255,255,255,0.025); border-left:3px solid var(--accent-gold, #d4af37); padding:7px 10px; border-radius:0 6px 6px 0;">
                            <div style="font-size:11px; font-weight:700; letter-spacing:0.04em; text-transform:uppercase; color:var(--accent-gold, #d4af37); margin-bottom:2px;">
                                Incremento Alchemico${inc.cost ? ` · Costo: <span class="mono">${this.escHtml(inc.cost)}</span>` : ""}
                            </div>
                            ${inc.effect ? `<div style="font-size:12.5px; line-height:1.45; color:var(--text-primary); white-space:pre-line;">${this.escHtml(inc.effect)}</div>` : ""}
                        </div>
                    `).join("")}
                   </div>`
                : "";

            return `
                <div class="artifice-tile" data-art-index="${idx}" style="background:var(--bg-card); border:1px solid var(--border); border-radius:var(--radius-sm, 8px); padding:12px; margin:0;">
                    <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:8px; flex-wrap:wrap; padding-bottom:8px; border-bottom:1px solid var(--border-subtle);">
                        <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap; min-width:0;">
                            <strong style="font-size:14.5px; color:var(--text-primary);">${this.escHtml(item.name || (isMixture ? "Miscela senza nome" : "Artificio senza nome"))}</strong>
                            ${kindBadge}
                            ${item.level ? `<span class="mono" style="font-size:11px; padding:2px 7px; border-radius:5px; background:var(--bg-slate); border:1px solid var(--border); color:var(--accent-aether);">LV. ${this.escHtml(item.level)}</span>` : ""}
                            ${specialTag}
                            ${concealedTag}
                        </div>
                        <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap;">
                            <select aria-label="Tipo voce" style="padding:3px 6px; font-size:11.5px;" onchange="AevumPgSheet.setArtificeKind(${idx}, this.value)">
                                <option value="artifice" ${!isMixture ? "selected" : ""}>Artificio</option>
                                <option value="mixture" ${isMixture ? "selected" : ""}>Miscela</option>
                            </select>
                            <button type="button" class="btn btn-secondary btn-sm" onclick="AevumPgSheet.openArtificeModal(${idx})">✏️ Modifica</button>
                            <button type="button" class="btn btn-danger btn-sm" title="Elimina" onclick="AevumPgSheet.deleteArtifice(${idx})">🗑</button>
                        </div>
                    </div>

                    <div style="display:grid; grid-template-columns:repeat(2, minmax(0, 1fr)); gap:8px 12px; align-items:center; margin-top:9px; font-size:12px;">
                        ${metaRows.map((m) => `
                            <div style="display:flex; align-items:center; gap:6px; min-width:0;">
                                ${iconBadge(m.icon, m.label)}
                                <div style="min-width:0; line-height:1.35; display:flex; align-items:baseline; gap:4px; flex-wrap:wrap;">
                                    <span style="color:var(--text-muted); font-size:11px;">:</span>
                                    <span style="color:var(--text-primary); font-weight:500; word-break:break-word;">${this.escHtml(m.val)}</span>
                                </div>
                            </div>
                        `).join("")}
                    </div>

                    ${item.description ? `
                        <div style="margin-top:10px; padding-top:8px; border-top:1px solid var(--border-subtle); font-size:12.5px; line-height:1.5; color:var(--text-primary); white-space:pre-line;">
                            ${this.escHtml(item.description)}
                        </div>
                    ` : ""}

                    ${incrementsHtml}
                </div>
            `;
        }).join("");
    },

    deleteArtifice(idx) {
        if (idx < 0 || idx >= this.artificesData.length) return;
        this.artificesData.splice(idx, 1);
        this.renderArtificesList();
        this.edited();
    },

    openArtificeModal(editIdx = null) {
        const existingModal = document.getElementById("artificeEditorModal");
        if (existingModal) existingModal.remove();

        const isEdit = typeof editIdx === "number" && editIdx >= 0 && editIdx < this.artificesData.length;
        const base = isEdit ? this.normalizeArtifice(this.artificesData[editIdx]) : this.normalizeArtifice({});

        this._artificeModalState = {
            editIdx: isEdit ? editIdx : null,
            increments: base.increments.length ? base.increments.map((x) => ({ ...x })) : []
        };

        const modal = document.createElement("div");
        modal.id = "artificeEditorModal";
        modal.className = "confirm-backdrop open";
        modal.style.cssText = "position:fixed; inset:0; background:rgba(0,0,0,0.72); display:flex; align-items:center; justify-content:center; z-index:9999; padding:14px; overflow-y:auto;";

        modal.innerHTML = `
            <div style="background:var(--bg-card, #1b1e24); color:var(--text-primary, #f3f4f6); border:1px solid var(--border, rgba(255,255,255,0.16)); border-radius:10px; width:100%; max-width:680px; max-height:90vh; overflow-y:auto; padding:16px; box-shadow:0 18px 45px rgba(0,0,0,0.55);">
                <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; padding-bottom:10px; border-bottom:1px solid var(--border-subtle, rgba(255,255,255,0.1)); margin-bottom:12px;">
                    <h3 style="margin:0; font-size:16px;">${isEdit ? "Modifica Artificio / Miscela" : "Nuovo Artificio / Miscela"}</h3>
                    <button type="button" class="btn btn-secondary btn-sm" onclick="AevumPgSheet.closeArtificeModal()">✕</button>
                </div>

                <datalist id="artCreationTimeOpts"></datalist>
                <datalist id="artManifestationOpts"></datalist>
                <datalist id="artExhaustionOpts"></datalist>
                <datalist id="artCatalystOpts"></datalist>

                <div style="display:flex; flex-direction:column; gap:12px;">
                    <div style="display:flex; align-items:center; gap:10px; width:100%; flex-wrap:wrap;">
                        <div style="display:flex; align-items:center; gap:6px; flex:1 1 200px; min-width:0;">
                            <label for="artModalName" style="flex-shrink:0; margin:0;">Nome:</label>
                            <input type="text" id="artModalName" placeholder="" value="${this.escAttr(base.name)}" style="flex:1 1 auto; min-width:0; width:100%;">
                        </div>

                        <div style="display:flex; align-items:center; gap:6px; flex:0 0 auto;">
                            <label for="artModalKind" style="flex-shrink:0; margin:0;">Tipo:</label>
                            <select id="artModalKind">
                                <option value="artifice" ${base.kind !== "mixture" ? "selected" : ""}>Artificio</option>
                                <option value="mixture" ${base.kind === "mixture" ? "selected" : ""}>Miscela</option>
                            </select>
                        </div>

                        <div style="display:flex; align-items:center; gap:6px; flex:0 0 auto;">
                            <label for="artModalLevel" style="flex-shrink:0; margin:0;">Livello:</label>
                            <input type="text" id="artModalLevel" class="mono-input" placeholder="" value="${this.escAttr(base.level)}" style="width:42px; min-width:0; text-align:center;">
                        </div>
                    </div>

                    <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(195px, 1fr)); gap:12px;">
                        <div class="field-group" style="margin:0;">
                            <label style="display:inline-flex; align-items:center; gap:5px;">${this.artificeIconImg("tempo di creazione.svg", "", 13)} Tempo di Creazione:</label>
                            <input type="text" id="artModalCreationTime" list="artCreationTimeOpts" placeholder="" value="${this.escAttr(base.creation_time)}">
                        </div>
                        <div class="field-group" style="margin:0;">
                            <label style="display:inline-flex; align-items:center; gap:5px;">${this.artificeIconImg("manifestazione.svg", "", 13)} Manifestazione:</label>
                            <input type="text" id="artModalManifestation" list="artManifestationOpts" placeholder="" value="${this.escAttr(base.manifestation)}">
                        </div>
                        <div class="field-group" style="margin:0;">
                            <label style="display:inline-flex; align-items:center; gap:5px;">${this.artificeIconImg("esaurimento.svg", "", 13)} Esaurimento:</label>
                            <input type="text" id="artModalExhaustion" list="artExhaustionOpts" placeholder="" value="${this.escAttr(base.exhaustion)}">
                        </div>
                        <div class="field-group" style="margin:0;">
                            <label style="display:inline-flex; align-items:center; gap:5px;">${this.artificeIconImg("catalizzatore.svg", "", 13)} Catalizzatore (PC / PM):</label>
                            <input type="text" id="artModalCatalyst" list="artCatalystOpts" class="mono-input" placeholder="" value="${this.escAttr(base.catalyst)}">
                        </div>
                        <div class="field-group" style="margin:0;">
                            <label style="display:inline-flex; align-items:center; gap:5px;">${this.artificeIconImg("reagenti alchemici.svg", "", 13)} Reagenti Alchemici:</label>
                            <input type="text" id="artModalReagents" placeholder="" value="${this.escAttr(base.reagents)}">
                        </div>
                        <div class="field-group" style="margin:0;">
                            <label style="display:inline-flex; align-items:center; gap:5px;">${this.artificeIconImg("contenitore.svg", "", 13)} Contenitore:</label>
                            <input type="text" id="artModalContainer" placeholder="" value="${this.escAttr(base.container)}">
                        </div>
                    </div>

                    <div style="display:flex; gap:10px; flex-wrap:wrap; align-items:center; padding:8px 10px; background:rgba(255,255,255,0.03); border:1px solid var(--border-subtle); border-radius:6px; font-size:12px;">
                        <div class="field-group" style="margin:0;">
                            <label>Speciale:</label>
                            <select id="artModalSpecialType">
                                <option value="none" ${base.special_type === "none" ? "selected" : ""}>Standard</option>
                                <option value="special_reagent" ${base.special_type === "special_reagent" ? "selected" : ""}>Reagente Speciale</option>
                                <option value="artifact" ${base.special_type === "artifact" ? "selected" : ""}>Artefatto</option>
                            </select>
                        </div>
                        <label style="display:inline-flex; align-items:center; gap:6px; cursor:pointer; margin-left:auto;">
                            <input type="checkbox" id="artModalConcealed" ${base.is_concealed ? "checked" : ""}>
                            <span style="display:inline-flex; align-items:center; gap:5px;">${this.artificeIconImg("artifici celati.svg", "", 13)} Artificio Celato</span>
                        </label>
                    </div>

                    <div class="field-group" style="margin:0;">
                        <label>Descrizione Effetto:</label>
                        <textarea id="artModalDescription" rows="4" placeholder="">${this.escHtml(base.description)}</textarea>
                    </div>

                    <div style="border-top:1px solid var(--border-subtle); padding-top:10px; display:flex; flex-direction:column; gap:8px;">
                        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
                            <strong style="font-size:13px; color:var(--accent-gold, #d4af37);">Incremento Alchemico</strong>
                            <button type="button" class="btn btn-secondary btn-sm" onclick="AevumPgSheet.addArtificeModalIncrement()">+ Incremento</button>
                        </div>
                        <div id="artModalIncrementsList" style="display:flex; flex-direction:column; gap:8px;"></div>
                    </div>
                </div>

                <div style="display:flex; justify-content:flex-end; gap:8px; margin-top:14px; padding-top:12px; border-top:1px solid var(--border-subtle);">
                    <button type="button" class="btn btn-secondary btn-sm" onclick="AevumPgSheet.closeArtificeModal()">Annulla</button>
                    <button type="button" class="btn btn-success btn-sm" onclick="AevumPgSheet.saveArtificeFromModal()">💾 Conferma</button>
                </div>
            </div>
        `;

        document.body.appendChild(modal);
        this.renderArtificeModalIncrements();
    },

    renderArtificeModalIncrements() {
        const list = document.getElementById("artModalIncrementsList");
        if (!list || !this._artificeModalState) return;
        const items = this._artificeModalState.increments;
        if (!items.length) {
            list.innerHTML = `<div style="font-size:12px; color:var(--text-muted);">Nessun incremento alchemico aggiunto.</div>`;
            return;
        }
        list.innerHTML = items.map((inc, idx) => `
            <div style="border:1px solid var(--border); border-radius:6px; padding:8px; background:rgba(255,255,255,0.02); display:flex; flex-direction:column; gap:6px;">
                <div style="display:flex; gap:8px; align-items:center;">
                    <input type="text" class="mono-input" placeholder="Costo" value="${this.escAttr(inc.cost || "")}" style="width:150px;" oninput="AevumPgSheet._artificeModalState.increments[${idx}].cost = this.value">
                    <span style="font-size:11.5px; color:var(--text-muted); flex:1;">Incremento #${idx + 1}</span>
                    <button type="button" class="btn btn-danger btn-sm" onclick="AevumPgSheet.removeArtificeModalIncrement(${idx})">🗑</button>
                </div>
                <textarea rows="2" placeholder="Effetto dell'incremento alchemico" oninput="AevumPgSheet._artificeModalState.increments[${idx}].effect = this.value">${this.escHtml(inc.effect || "")}</textarea>
            </div>
        `).join("");
    },

    addArtificeModalIncrement() {
        if (!this._artificeModalState) return;
        this._artificeModalState.increments.push({ cost: "", effect: "" });
        this.renderArtificeModalIncrements();
    },

    removeArtificeModalIncrement(idx) {
        if (!this._artificeModalState) return;
        this._artificeModalState.increments.splice(idx, 1);
        this.renderArtificeModalIncrements();
    },

    closeArtificeModal() {
        const modal = document.getElementById("artificeEditorModal");
        if (modal) modal.remove();
        this._artificeModalState = null;
    },

    saveArtificeFromModal() {
        const name = (document.getElementById("artModalName")?.value || "").trim();
        const kind = document.getElementById("artModalKind")?.value || "artifice";
        if (!name) {
            if (window.AevumApp) {
                window.AevumApp.showToast(
                    kind === "mixture" ? "Inserisci il nome della miscela." : "Inserisci il nome dell'artificio.",
                    "error"
                );
            }
            return;
        }

        const incList = (this._artificeModalState && Array.isArray(this._artificeModalState.increments))
            ? this._artificeModalState.increments
                .map((x) => ({ cost: String(x.cost || "").trim(), effect: String(x.effect || "").trim() }))
                .filter((x) => x.cost || x.effect)
            : [];

        const prevId = (this._artificeModalState && typeof this._artificeModalState.editIdx === "number" && this.artificesData[this._artificeModalState.editIdx])
            ? this.artificesData[this._artificeModalState.editIdx].id
            : null;

        const record = this.normalizeArtifice({
            id: prevId,
            kind,
            name,
            level: document.getElementById("artModalLevel")?.value || "",
            creation_time: document.getElementById("artModalCreationTime")?.value || "",
            manifestation: document.getElementById("artModalManifestation")?.value || "",
            exhaustion: document.getElementById("artModalExhaustion")?.value || "",
            catalyst: document.getElementById("artModalCatalyst")?.value || "",
            reagents: document.getElementById("artModalReagents")?.value || "",
            container: document.getElementById("artModalContainer")?.value || "",
            special_type: document.getElementById("artModalSpecialType")?.value || "none",
            is_concealed: Boolean(document.getElementById("artModalConcealed")?.checked),
            description: document.getElementById("artModalDescription")?.value || "",
            increments: incList
        });

        if (this._artificeModalState && typeof this._artificeModalState.editIdx === "number") {
            this.artificesData[this._artificeModalState.editIdx] = record;
        } else {
            this.artificesData.push(record);
        }

        this.closeArtificeModal();
        this.renderArtificesList();
        this.edited();
    },

    collectData(existingId) {
        const speciesSel = document.getElementById("species_select").value;
        const originSel = document.getElementById("origin_select").value;
        const vocationSel = document.getElementById("vocation_select").value;

        const resData = {};
        window.AevumData.RES_KEYS.forEach((r) => {
            resData[r] = [
                document.getElementById(`res_${r}_1`).value,
                document.getElementById(`res_${r}_2`).value,
                document.getElementById(`res_${r}_3`).value,
                document.getElementById(`res_${r}_4`).value,
                document.getElementById(`res_${r}_spesi`).value
            ];
        });

        const madnessList = [];
        document.querySelectorAll("#madnessList .madness-row").forEach((row, idx) => {
            if (idx === 5) madnessList.push("Rilassati. Sei nelle mani del Giudice, ora");
            else {
                const inp = row.querySelector("input");
                if (inp && inp.value.trim()) madnessList.push(inp.value.trim());
            }
        });

        const ammoList = [];
        document.querySelectorAll("#ammoList .dynamic-row").forEach((row) => {
            const inputs = row.querySelectorAll("input");
            if (inputs[0].value || inputs[1].value) ammoList.push({ type: inputs[0].value, qty: inputs[1].value });
        });

        const masteryList = [];
        document.querySelectorAll("#masteryList .mastery-card").forEach((card) => {
            const type = card.querySelector(".mastery-type").value;
            const name = card.querySelector(".mastery-name").value;
            const cost = card.querySelector(".mastery-cost").value;
            const path = card.querySelector(".mastery-path")?.value || "";
            const effect = card.querySelector(".mastery-effect").value;
            if (name || cost || path || effect) masteryList.push({ type, name, cost, path, effect });
        });

        const sidePocketList = [];
        document.querySelectorAll("#sidePocketList .dynamic-row").forEach((row) => {
            const inputs = row.querySelectorAll("input");
            if (inputs[0].value || inputs[1].value) sidePocketList.push({ name: inputs[0].value, enc: inputs[1].value });
        });

        const centralPocketList = [];
        document.querySelectorAll("#centralPocketList .dynamic-row").forEach((row) => {
            const inputs = row.querySelectorAll("input");
            if (inputs[0].value || inputs[1].value) centralPocketList.push({ name: inputs[0].value, enc: inputs[1].value });
        });

        const reagents = [];
        document.querySelectorAll("#reagentsList .dynamic-row").forEach((row) => {
            const inputs = row.querySelectorAll("input");
            if (inputs[0].value || inputs[1].value) reagents.push({ name: inputs[0].value, qty: inputs[1].value });
        });

        const artifices = (this.artificesData || [])
            .map((a) => this.normalizeArtifice(a))
            .filter((a) => a.name || a.description.trim() || a.reagents || a.increments.length > 0);

        return {
            id: existingId,
            entityType: "pg",
            name: document.getElementById("name").value.trim(),
            portrait: this.portraitBase64,
            species_select: speciesSel,
            species_val: speciesSel === "custom" ? document.getElementById("species_custom").value : speciesSel,
            level: document.getElementById("level").value,
            cless_tot: document.getElementById("cless_tot").value,
            cless_spese: document.getElementById("cless_spese").value,
            movimento_base: document.getElementById("movimento_base").value,
            movimento_att: document.getElementById("movimento_att").value,
            origin_select: originSel,
            origin_val: originSel === "custom" ? document.getElementById("origin_custom").value : originSel,
            origin_domanda: document.getElementById("origin_domanda").value,
            vocation_select: vocationSel,
            vocation_val: vocationSel === "custom" ? document.getElementById("vocation_custom").value : vocationSel,
            character_title: document.getElementById("character_title").value,
            vocation_privilegi: document.getElementById("vocation_privilegi").value,
            body_points: this.bodyPointsCount,
            debuffs_state: { ...this.debuffsState },
            mind_curr: document.getElementById("mind_curr").value,
            mind_max: document.getElementById("mind_max").value,
            madness_list: madnessList,
            res: resData,
            w1_name: document.getElementById("w1_name").value,
            w1_damage: document.getElementById("w1_damage").value,
            w1_type: document.getElementById("w1_type").value,
            w1_integrity: document.getElementById("w1_integrity").value,
            w1_range: document.getElementById("w1_range").value,
            w1_crit: document.getElementById("w1_crit").value,
            w1_mod1: document.getElementById("w1_mod1").value,
            w1_mod2: document.getElementById("w1_mod2").value,
            w2_name: document.getElementById("w2_name").value,
            w2_damage: document.getElementById("w2_damage").value,
            w2_type: document.getElementById("w2_type").value,
            w2_integrity: document.getElementById("w2_integrity").value,
            w2_range: document.getElementById("w2_range").value,
            w2_crit: document.getElementById("w2_crit").value,
            w2_mod1: document.getElementById("w2_mod1").value,
            w2_mod2: document.getElementById("w2_mod2").value,
            ammo_list: ammoList,
            armor_head_int: document.getElementById("armor_head_int").value,
            armor_head_acc1: document.getElementById("armor_head_acc1").value,
            armor_head_eff1: document.getElementById("armor_head_eff1").value,
            armor_head_acc2: document.getElementById("armor_head_acc2").value,
            armor_head_eff2: document.getElementById("armor_head_eff2").value,
            armor_chest_int: document.getElementById("armor_chest_int").value,
            armor_chest_acc1: document.getElementById("armor_chest_acc1").value,
            armor_chest_eff1: document.getElementById("armor_chest_eff1").value,
            armor_chest_acc2: document.getElementById("armor_chest_acc2").value,
            armor_chest_eff2: document.getElementById("armor_chest_eff2").value,
            armor_arms_int: document.getElementById("armor_arms_int").value,
            armor_arms_acc1: document.getElementById("armor_arms_acc1").value,
            armor_arms_eff1: document.getElementById("armor_arms_eff1").value,
            armor_arms_acc2: document.getElementById("armor_arms_acc2").value,
            armor_arms_eff2: document.getElementById("armor_arms_eff2").value,
            armor_legs_int: document.getElementById("armor_legs_int").value,
            armor_legs_acc1: document.getElementById("armor_legs_acc1").value,
            armor_legs_eff1: document.getElementById("armor_legs_eff1").value,
            armor_legs_acc2: document.getElementById("armor_legs_acc2").value,
            armor_legs_eff2: document.getElementById("armor_legs_eff2").value,
            armor_shield_cloak_type: document.getElementById("armor_shield_cloak_type").value,
            armor_sc_int: document.getElementById("armor_sc_int").value,
            armor_sc_dmg: document.getElementById("armor_sc_dmg").value,
            armor_sc_tp: document.getElementById("armor_sc_tp").value,
            armor_sc_rng: document.getElementById("armor_sc_rng").value,
            armor_sc_acc: document.getElementById("armor_sc_acc").value,
            armor_sc_eff: document.getElementById("armor_sc_eff").value,
            armor_cloak_acc1: document.getElementById("armor_cloak_acc1").value,
            armor_cloak_eff1: document.getElementById("armor_cloak_eff1").value,
            armor_cloak_acc2: document.getElementById("armor_cloak_acc2").value,
            armor_cloak_eff2: document.getElementById("armor_cloak_eff2").value,
            mastery_list: masteryList,
            side_pocket_list: sidePocketList,
            central_pocket_list: centralPocketList,
            reagent_max_cap_select: document.getElementById("reagentMaxCap_select").value,
            reagent_max_cap_custom: document.getElementById("reagentMaxCap_custom").value,
            artifice_bloodline: document.getElementById("artifice_bloodline").value,
            artifice_safe_lv: document.getElementById("artifice_safe_lv").value,
            auri: document.getElementById("auri").value,
            crune: document.getElementById("crune").value,
            placche: document.getElementById("placche").value,
            note: document.getElementById("note").value,
            skills: { ...this.skillState },
            reagents,
            artifices
        };
    },

    async exportPdf(overrideOptions = null) {
        if (!window.AevumPgPdfLayout || typeof window.AevumPgPdfLayout.export !== "function") {
            if (window.AevumApp) window.AevumApp.showToast("Modulo layout PDF non caricato.", "error");
            return;
        }
        const activeId = window.AevumApp && window.AevumApp.activeTabId ? window.AevumApp.activeTabId : null;
        const data = this.collectData(activeId);
        await window.AevumPgPdfLayout.export(data, overrideOptions);
    },

    hydrate(c) {
        this.isHydrating = true;
        const d = c || {};

        document.getElementById("name").value = d.name || "";
        document.getElementById("level").value = d.level || "";
        this.portraitBase64 = d.portrait || "";
        this.updatePortraitUI();

        const specSel = document.getElementById("species_select");
        const specCust = document.getElementById("species_custom");
        if (d.species_select === "custom") {
            specSel.value = "custom"; specCust.style.display = "inline-block"; specCust.value = d.species_val || "";
        } else {
            specSel.value = d.species_select || "-"; specCust.style.display = "none";
        }

        document.getElementById("cless_tot").value = d.cless_tot || "";
        document.getElementById("cless_spese").value = d.cless_spese || "";
        document.getElementById("movimento_base").value = d.movimento_base || "";
        document.getElementById("movimento_att").value = d.movimento_att || "";

        const origSel = document.getElementById("origin_select");
        const origCust = document.getElementById("origin_custom");
        if (d.origin_select === "custom") {
            origSel.value = "custom"; origCust.style.display = "inline-block"; origCust.value = d.origin_val || "";
        } else {
            origSel.value = d.origin_select || "-"; origCust.style.display = "none";
        }
        document.getElementById("origin_domanda").value = d.origin_domanda || "";

        const vocSel = document.getElementById("vocation_select");
        const vocCust = document.getElementById("vocation_custom");
        if (d.vocation_select === "custom") {
            vocSel.value = "custom"; vocCust.style.display = "inline-block"; vocCust.value = d.vocation_val || "";
        } else {
            vocSel.value = d.vocation_select || "-"; vocCust.style.display = "none";
        }
        document.getElementById("character_title").value = d.character_title || "";
        document.getElementById("vocation_privilegi").value = d.vocation_privilegi || "";

        this.bodyPointsCount = d.body_points || 0;
        this.updateBodyPointsUI();

        this.debuffsState = { ...(d.debuffs_state || {}) };
        this.updateDebuffsUI();

        document.getElementById("mind_curr").value = d.mind_curr || "";
        document.getElementById("mind_max").value = d.mind_max || "";

        const madnessCont = document.getElementById("madnessList");
        madnessCont.innerHTML = "";
        if (d.madness_list && d.madness_list.length) {
            d.madness_list.forEach((m) => this.addMadnessRow(m));
        }
        this.renumberMadness();

        window.AevumData.RES_KEYS.forEach((k) => {
            const vals = (d.res && d.res[k]) || ["", "", "", "", ""];
            document.getElementById(`res_${k}_1`).value = vals[0] || "";
            document.getElementById(`res_${k}_2`).value = vals[1] || "";
            document.getElementById(`res_${k}_3`).value = vals[2] || "";
            document.getElementById(`res_${k}_4`).value = vals[3] || "";
            document.getElementById(`res_${k}_spesi`).value = vals[4] || "";
            this.calcResSum(k);
        });

        ["w1", "w2"].forEach((w) => {
            document.getElementById(`${w}_name`).value = d[`${w}_name`] || "";
            document.getElementById(`${w}_damage`).value = d[`${w}_damage`] || "";
            document.getElementById(`${w}_type`).value = d[`${w}_type`] || "";
            document.getElementById(`${w}_integrity`).value = d[`${w}_integrity`] || "";
            document.getElementById(`${w}_range`).value = d[`${w}_range`] || "";
            document.getElementById(`${w}_crit`).value = d[`${w}_crit`] || "";
            document.getElementById(`${w}_mod1`).value = d[`${w}_mod1`] || "";
            document.getElementById(`${w}_mod2`).value = d[`${w}_mod2`] || "";
        });

        const ammoCont = document.getElementById("ammoList");
        ammoCont.innerHTML = "";
        if (d.ammo_list && d.ammo_list.length) d.ammo_list.forEach((a) => this.addAmmoRow(a.type, a.qty));
        else this.addAmmoRow();

        ["head", "chest", "arms", "legs"].forEach((part) => {
            document.getElementById(`armor_${part}_int`).value = d[`armor_${part}_int`] || "";
            document.getElementById(`armor_${part}_acc1`).value = d[`armor_${part}_acc1`] || "";
            document.getElementById(`armor_${part}_eff1`).value = d[`armor_${part}_eff1`] || "";
            document.getElementById(`armor_${part}_acc2`).value = d[`armor_${part}_acc2`] || "";
            document.getElementById(`armor_${part}_eff2`).value = d[`armor_${part}_eff2`] || "";
        });

        document.getElementById("armor_shield_cloak_type").value = d.armor_shield_cloak_type || "Scudo";
        document.getElementById("armor_sc_int").value = d.armor_sc_int || "";
        document.getElementById("armor_sc_dmg").value = d.armor_sc_dmg || "";
        document.getElementById("armor_sc_tp").value = d.armor_sc_tp || "";
        document.getElementById("armor_sc_rng").value = d.armor_sc_rng || "";
        document.getElementById("armor_sc_acc").value = d.armor_sc_acc || "";
        document.getElementById("armor_sc_eff").value = d.armor_sc_eff || "";
        document.getElementById("armor_cloak_acc1").value = d.armor_cloak_acc1 || "";
        document.getElementById("armor_cloak_eff1").value = d.armor_cloak_eff1 || "";
        document.getElementById("armor_cloak_acc2").value = d.armor_cloak_acc2 || "";
        document.getElementById("armor_cloak_eff2").value = d.armor_cloak_eff2 || "";
        this.toggleShieldCloak();

        const masteryCont = document.getElementById("masteryList");
        masteryCont.innerHTML = "";
        if (d.mastery_list && d.mastery_list.length) d.mastery_list.forEach((m) => this.addMasteryRow(m.type, m.name, m.cost, m.effect, m.path || ""));
        else this.addMasteryRow();

        const sideCont = document.getElementById("sidePocketList");
        sideCont.innerHTML = "";
        if (d.side_pocket_list && d.side_pocket_list.length) d.side_pocket_list.forEach((p) => this.addPocketRow("side", p.name, p.enc));
        else this.addPocketRow("side");

        const centralCont = document.getElementById("centralPocketList");
        centralCont.innerHTML = "";
        if (d.central_pocket_list && d.central_pocket_list.length) d.central_pocket_list.forEach((p) => this.addPocketRow("central", p.name, p.enc));
        else this.addPocketRow("central");

        const reagCapSel = document.getElementById("reagentMaxCap_select");
        const reagCapCust = document.getElementById("reagentMaxCap_custom");
        if (d.reagent_max_cap_select === "custom") {
            reagCapSel.value = "custom"; reagCapCust.style.display = "inline-block"; reagCapCust.value = d.reagent_max_cap_custom || "";
        } else {
            reagCapSel.value = d.reagent_max_cap_select || "10"; reagCapCust.style.display = "none";
        }

        document.getElementById("artifice_bloodline").value = d.artifice_bloodline || "-";
        document.getElementById("artifice_safe_lv").value = d.artifice_safe_lv || "";
        document.getElementById("auri").value = d.auri || "";
        document.getElementById("crune").value = d.crune || "";
        document.getElementById("placche").value = d.placche || "";
        document.getElementById("note").value = d.note || "";

        for (const sk in this.skillState) {
            this.skillState[sk] = (d.skills && d.skills[sk]) || 0;
            this.updateDiceUI(sk);
        }

        const reagCont = document.getElementById("reagentsList");
        reagCont.innerHTML = "";
        if (d.reagents && d.reagents.length) d.reagents.forEach((r) => this.addReagentRow(r.name, r.qty));
        else this.addReagentRow();

        this.artificesData = Array.isArray(d.artifices)
            ? d.artifices.map((a) => this.normalizeArtifice(a))
            : [];
        this.renderArtificesList();

        this.calcReagentsSum();
        this.calcMasterySum();
        this.isHydrating = false;
    },

    edited() {
        if (this.isHydrating) return;
        window.AevumApp.onActiveSheetEdited();
    },

    openArtificeGeneratorModal() {
        const existing = document.getElementById("artificePromptCreatorModal");
        if (existing) existing.remove();

        const data = window.AevumData || {};
        const defaultBlood = document.getElementById("artifice_bloodline")?.value;
        const initialBlood = (defaultBlood && defaultBlood !== "-")
            ? defaultBlood
            : ((data.BLOODLINES_LIST && data.BLOODLINES_LIST[0]) || "Elementalismo");

        const bloodOpts = (data.BLOODLINES_LIST || []).map((b) =>
            `<option value="${this.escAttr(b)}" ${b === initialBlood ? "selected" : ""}>${this.escHtml(b)}</option>`
        ).join("");

        const levelOpts = (data.ARTIFICE_LEVELS || ["1", "2", "3", "4", "5", "6"]).map((lv) =>
            `<option value="${this.escAttr(lv)}">Livello ${this.escHtml(lv)}</option>`
        ).join("");

        const modal = document.createElement("div");
        modal.id = "artificePromptCreatorModal";
        modal.className = "modal-backdrop open";
        modal.onclick = (ev) => {
            if (ev.target === modal) this.closeArtificeGeneratorModal();
        };

        modal.innerHTML = `
            <div class="modal-card" style="max-width: 620px;">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
                    <h3 style="margin:0;">✨ Crea Nuovo Artificio / Miscela</h3>
                    <button type="button" class="btn btn-secondary btn-sm" onclick="AevumPgSheet.closeArtificeGeneratorModal()">✕</button>
                </div>
                <p style="margin-bottom:12px; font-size:12.5px; color:var(--text-secondary);">
                    Seleziona se generare un <strong>Artificio</strong> o una <strong>Miscela</strong>, imposta <strong>Livello</strong>, <strong>Linea di Sangue</strong> e descrivi l'<strong>Effetto</strong> come linea guida.
                </p>

                <div style="display:flex; flex-direction:column; gap:12px;">
                    <div class="row" style="margin:0; gap:10px; flex-wrap:wrap;">
                        <div class="field-group" style="flex:1; min-width:170px;">
                            <label for="genOutputType">Output:</label>
                            <select id="genOutputType" style="flex:1;">
                                <option value="artifice">Artificio</option>
                                <option value="mixture">Miscela</option>
                            </select>
                        </div>

                        <div class="field-group" style="flex:1; min-width:150px;">
                            <label for="genArtificeLevel">Livello:</label>
                            <select id="genArtificeLevel" style="flex:1;">
                                ${levelOpts}
                            </select>
                        </div>

                        <div class="field-group" style="flex:1.4; min-width:180px;">
                            <label for="genArtificeBloodline">Linea di Sangue:</label>
                            <select id="genArtificeBloodline" style="flex:1;">
                                ${bloodOpts}
                            </select>
                        </div>
                    </div>

                    <div class="field-group" style="flex-direction:column; align-items:stretch; gap:6px;">
                        <label for="genArtificeEffect">Effetto (linea guida):</label>
                        <textarea id="genArtificeEffect" rows="4" placeholder=""></textarea>
                    </div>
                </div>

                <div class="modal-actions" style="margin-top:14px;">
                    <button type="button" class="btn btn-secondary btn-sm" onclick="AevumPgSheet.closeArtificeGeneratorModal()">Annulla</button>
                    <button type="button" class="btn btn-success btn-sm" onclick="AevumPgSheet.generateArtificeOrMixturePrompt()">✨ Genera Prompt IA</button>
                </div>
            </div>
        `;

        document.body.appendChild(modal);
    },

    closeArtificeGeneratorModal() {
        const modal = document.getElementById("artificePromptCreatorModal");
        if (modal) modal.remove();
    },

    generateArtificeOrMixturePrompt() {
        if (!window.AevumPrompts || !window.AevumPrompts.artificeOrMixture) {
            if (window.AevumApp) window.AevumApp.showToast("Modulo ai-prompts.js non caricato.", "error");
            return;
        }

        const outputType = document.getElementById("genOutputType")?.value || "artifice";
        const level = document.getElementById("genArtificeLevel")?.value || "1";
        const bloodline = document.getElementById("genArtificeBloodline")?.value || "Elementalismo";
        const effectGuideline = document.getElementById("genArtificeEffect")?.value || "";

        const promptText = window.AevumPrompts.artificeOrMixture.build({
            outputType,
            level,
            bloodline,
            effectGuideline
        });

        this.closeArtificeGeneratorModal();

        const titles = window.AevumPrompts.titles;
        window.AevumPrompts.openModal(outputType === "mixture" ? titles.mixture : titles.artifice, promptText);
    }
};
