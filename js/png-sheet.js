window.AevumPngSheet = {
    portraitBase64: "",
    isHydrating: false,

    escAttr(str) {
        return String(str || "").replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
    },

    escHtml(str) {
        return String(str || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    },

    render(container, draftData, isSavedInDb, isDirty) {
        const titleName = (draftData.name && draftData.name.trim()) ? draftData.name.trim() : "Nuovo PNG";
        const speciesOpts = window.AevumData.SPECIES_LIST.map((s) => `<option value="${s}">${s}</option>`).join("");
        const diceOpts = window.AevumData.CREATURE_DICE_OPTIONS.map((d) => `<option value="${d}">${d}</option>`).join("");

        container.innerHTML = `
            <div class="sheet-header-bar">
                <h2 class="sheet-header-title">
                    <span class="cat-badge png">PNG</span>
                    <span id="sheetTitleText">${this.escHtml(titleName)}</span>
                    <span class="status-badge ${isDirty ? "unsaved" : (isSavedInDb ? "saved" : "")}" id="saveStatusBadge">
                        ${isDirty ? "Modifiche non salvate" : (isSavedInDb ? "Salvato" : "Bozza")}
                    </span>
                </h2>
                <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
                    <button type="button" class="btn btn-danger btn-sm" onclick="AevumApp.requestDeleteActive()">🗑 Elimina</button>
                    <button type="button" class="btn btn-success btn-sm" onclick="AevumApp.saveActiveTab()">💾 Salva Scheda</button>
                </div>
            </div>

            <!-- 1. IDENTITÀ & DESCRIZIONE -->
            <div class="section-title">1. Identità &amp; Descrizione</div>
            <div class="section-collapse-content">
                <div class="card-box">
                    <div class="info-layout">
                        <div class="info-fields">
                            <div class="row">
                                <div class="field-group" style="flex:2; min-width:190px;">
                                    <label for="png_name">Nome:</label>
                                    <input type="text" id="png_name" style="flex:1; min-width:140px;" placeholder="" oninput="AevumPngSheet.edited()">
                                </div>
                                <div class="field-group">
                                    <label for="png_species_select">Specie:</label>
                                    <select id="png_species_select" onchange="AevumPngSheet.toggleCustomSpecies(); AevumPngSheet.edited();">
                                        <option value="-">- Seleziona -</option>
                                        ${speciesOpts}
                                        <option value="custom">Personalizzata</option>
                                    </select>
                                    <input type="text" id="png_species_custom" style="width:130px; display:none;" placeholder="Specie" oninput="AevumPngSheet.edited()">
                                </div>
                            </div>

                            <div style="margin-top:8px;">
                                <label for="png_description">Descrizione:</label>
                                <textarea id="png_description" rows="4" placeholder="" oninput="AevumPngSheet.edited()"></textarea>
                            </div>
                        </div>

                        <div class="portrait-container">
                            <div class="portrait-preview" id="pngPortraitPreview">
                                <span class="portrait-placeholder">Nessuna Immagine</span>
                            </div>
                            <input type="file" id="pngPortraitInput" accept="image/*" style="display:none;" onchange="AevumPngSheet.handlePortrait(event)">
                            <div style="display:flex; gap:6px; width:100%;">
                                <button type="button" class="btn btn-secondary btn-sm" style="flex:1;" onclick="document.getElementById('pngPortraitInput').click()">Carica</button>
                                <button type="button" class="btn btn-danger btn-sm" onclick="AevumPngSheet.removePortrait()">🗑</button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <!-- 2. DADI ABILITÀ PER MANOVRE -->
            <div class="section-title">2. Dadi Abilità</div>
            <div class="section-collapse-content">
                <div class="card-box">
                    <h4>Dado da lanciare per le manovre basate sull'area</h4>
                    <div class="macro-dice-grid">
                        ${window.AevumData.MACRO_AREAS.map((area) => `
                            <div class="macro-dice-card">
                                <span class="macro-dice-title">${area}</span>
                                <select id="png_dice_${area}" class="mono-input" onchange="AevumPngSheet.edited()">
                                    ${diceOpts}
                                </select>
                            </div>
                        `).join("")}
                    </div>
                </div>
            </div>

            <!-- 3. APPUNTI & DOMANDE GUIDA DEL GIUDICE -->
            <div class="section-title">3. Appunti &amp; Caratterizzazione PNG</div>
            <div class="section-collapse-content">
                <div class="card-box">
                    <div class="two-col-grid" style="margin-bottom:12px;">
                        <div>
                            <label for="png_q_role">1. Ruolo e Occupazione</label>
                            <textarea id="png_q_role" rows="2" placeholder="Chi è nella società e quale funzione svolge?" oninput="AevumPngSheet.edited()"></textarea>
                        </div>
                        <div>
                            <label for="png_q_traits">2. Aspetto e Tratti Distintivi</label>
                            <textarea id="png_q_traits" rows="2" placeholder="Tic, modo di parlare, cicatrici, oggetti distintivi o abitudini" oninput="AevumPngSheet.edited()"></textarea>
                        </div>
                        <div>
                            <label for="png_q_goal">3. Obiettivo Attuale</label>
                            <textarea id="png_q_goal" rows="2" placeholder="Cosa desidera ottenere nell'immediato o nel lungo periodo?" oninput="AevumPngSheet.edited()"></textarea>
                        </div>
                        <div>
                            <label for="png_q_secret">4. Segreto o Debolezza</label>
                            <textarea id="png_q_secret" rows="2" placeholder="Cosa nasconde agli altri o cosa lo rende vulnerabile o ricattabile?" oninput="AevumPngSheet.edited()"></textarea>
                        </div>
                        <div>
                            <label for="png_q_bonds">5. Legami e Fazioni</label>
                            <textarea id="png_q_bonds" rows="2" placeholder="A chi è fedele, chi teme e con quali gruppi o PNG ha rapporti?" oninput="AevumPngSheet.edited()"></textarea>
                        </div>
                        <div>
                            <label for="png_q_hook">6. Atteggiamento verso i PG e Gancio Narrativo</label>
                            <textarea id="png_q_hook" rows="2" placeholder="Come reagisce al gruppo e quale missione, informazione o problema porta in gioco?" oninput="AevumPngSheet.edited()"></textarea>
                        </div>
                    </div>

                    <div>
                        <label for="png_free_notes">Note Libere:</label>
                        <textarea id="png_free_notes" rows="4" placeholder="" oninput="AevumPngSheet.edited()"></textarea>
                    </div>
                </div>
            </div>

            <div class="save-bar">
                <span style="font-size:12.5px; color:var(--text-secondary);">Scheda PNG salvata localmente nel browser.</span>
                <button type="button" class="btn btn-success" onclick="AevumApp.saveActiveTab()">💾 Salva PNG</button>
            </div>
        `;

        window.AevumApp.bindCollapsibles(container);
        this.hydrate(draftData);
    },

    toggleCustomSpecies() {
        const sel = document.getElementById("png_species_select");
        const custom = document.getElementById("png_species_custom");
        if (!sel || !custom) return;
        custom.style.display = sel.value === "custom" ? "inline-block" : "none";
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
        const inp = document.getElementById("pngPortraitInput");
        if (inp) inp.value = "";
        this.updatePortraitUI();
        if (!this.isHydrating) this.edited();
    },

    updatePortraitUI() {
        const preview = document.getElementById("pngPortraitPreview");
        if (!preview) return;
        preview.innerHTML = this.portraitBase64
            ? `<img src="${this.portraitBase64}" alt="Ritratto PNG">`
            : `<span class="portrait-placeholder">Nessuna Immagine</span>`;
    },

    collectData(existingId) {
        const speciesSel = document.getElementById("png_species_select").value;
        const dice = {};
        window.AevumData.MACRO_AREAS.forEach((area) => {
            const el = document.getElementById(`png_dice_${area}`);
            dice[area] = el ? el.value : "—";
        });

        return {
            id: existingId,
            entityType: "png",
            name: document.getElementById("png_name").value.trim(),
            species_select: speciesSel,
            species_val: speciesSel === "custom" ? document.getElementById("png_species_custom").value.trim() : speciesSel,
            description: document.getElementById("png_description").value,
            portrait: this.portraitBase64,
            dice,
            notes_role: document.getElementById("png_q_role").value,
            notes_traits: document.getElementById("png_q_traits").value,
            notes_goal: document.getElementById("png_q_goal").value,
            notes_secret: document.getElementById("png_q_secret").value,
            notes_bonds: document.getElementById("png_q_bonds").value,
            notes_hook: document.getElementById("png_q_hook").value,
            notes_free: document.getElementById("png_free_notes").value
        };
    },

    hydrate(data) {
        this.isHydrating = true;
        const d = data || {};

        document.getElementById("png_name").value = d.name || "";

        const spSel = document.getElementById("png_species_select");
        const spCustom = document.getElementById("png_species_custom");
        if (d.species_select === "custom") {
            spSel.value = "custom";
            spCustom.value = d.species_val || "";
        } else if (d.species_select && window.AevumData.SPECIES_LIST.includes(d.species_select)) {
            spSel.value = d.species_select;
            spCustom.value = "";
        } else if (d.species_val && d.species_val !== "-") {
            if (window.AevumData.SPECIES_LIST.includes(d.species_val)) {
                spSel.value = d.species_val;
                spCustom.value = "";
            } else {
                spSel.value = "custom";
                spCustom.value = d.species_val;
            }
        } else {
            spSel.value = "-";
            spCustom.value = "";
        }
        this.toggleCustomSpecies();

        document.getElementById("png_description").value = d.description || "";
        this.portraitBase64 = d.portrait || "";
        this.updatePortraitUI();

        window.AevumData.MACRO_AREAS.forEach((area) => {
            const el = document.getElementById(`png_dice_${area}`);
            if (!el) return;
            const rawVal = d.dice && d.dice[area];
            const dieVal = typeof rawVal === "object" && rawVal !== null ? (rawVal.die || "—") : (rawVal || "—");
            el.value = window.AevumData.CREATURE_DICE_OPTIONS.includes(dieVal) ? dieVal : "—";
        });

        document.getElementById("png_q_role").value = d.notes_role || "";
        document.getElementById("png_q_traits").value = d.notes_traits || "";
        document.getElementById("png_q_goal").value = d.notes_goal || "";
        document.getElementById("png_q_secret").value = d.notes_secret || "";
        document.getElementById("png_q_bonds").value = d.notes_bonds || "";
        document.getElementById("png_q_hook").value = d.notes_hook || "";
        // Retrocompatibilità se importato da vecchia scheda PG/PNG
        document.getElementById("png_free_notes").value = d.notes_free ?? d.background_notes ?? "";

        this.isHydrating = false;
    },

    edited() {
        if (this.isHydrating) return;
        window.AevumApp.onActiveSheetEdited();
    }
};