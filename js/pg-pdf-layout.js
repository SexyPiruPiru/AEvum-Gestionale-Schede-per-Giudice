window.AevumPgPdfLayout = (function () {
    "use strict";

    const JSPDF_CDN_URL = "https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js";

    function safeStr(val, fallback = "") {
        if (val === undefined || val === null) return fallback;
        return String(val).trim();
    }

    function ensureJsPdf() {
        const existing = (window.jspdf && window.jspdf.jsPDF) || window.jsPDF || null;
        if (existing) return Promise.resolve(existing);

        return new Promise((resolve, reject) => {
            const script = document.createElement("script");
            script.src = JSPDF_CDN_URL;
            script.async = true;
            script.onload = () => {
                const loaded = (window.jspdf && window.jspdf.jsPDF) || window.jsPDF || null;
                if (loaded) resolve(loaded);
                else reject(new Error("jsPDF caricato ma non trovato nel contesto globale."));
            };
            script.onerror = () => reject(new Error("Impossibile caricare jsPDF."));
            document.head.appendChild(script);
        });
    }

    function drawHexagon(doc, cx, cy, r, lineWidth = 0.35) {
        const pts = [];
        for (let i = 0; i < 6; i++) {
            const ang = (Math.PI / 180) * (60 * i);
            pts.push([cx + r * Math.cos(ang), cy + r * Math.sin(ang)]);
        }
        doc.setLineWidth(lineWidth);
        doc.setDrawColor(20, 20, 20);
        for (let i = 0; i < 6; i++) {
            const next = pts[(i + 1) % 6];
            doc.line(pts[i][0], pts[i][1], next[0], next[1]);
        }
    }

    function drawDiamond(doc, cx, cy, r, lineWidth = 0.3, fill = false) {
    doc.setLineWidth(lineWidth);
    doc.setDrawColor(20, 20, 20);
    doc.setFillColor(25, 25, 25);
    doc.lines(
        [
            [r, r],
            [-r, r],
            [-r, -r],
            [r, -r]
        ],
        cx,
        cy - r,
        [1, 1],
        fill ? "FD" : "S",
        true
    );
    if (fill) {
        doc.circle(cx, cy, r * 0.45, "F");
    }
}

    function drawTriangle(doc, cx, cy, r, lineWidth = 0.3, fill = false) {
    doc.setLineWidth(lineWidth);
    doc.setDrawColor(20, 20, 20);
    doc.setFillColor(25, 25, 25);
    const h = r * 1.732;
    doc.lines(
        [
            [r, h],
            [-r * 2, 0]
        ],
        cx,
        cy - h * 0.55,
        [1, 1],
        fill ? "FD" : "S",
        true
    );
    if (fill) {
        doc.circle(cx, cy + h * 0.1, r * 0.38, "F");
    }
}

    function drawSectionBanner(doc, x, y, w, h, title) {
        doc.setFillColor(45, 45, 45);
        doc.setDrawColor(20, 20, 20);
        doc.setLineWidth(0.35);
        doc.rect(x, y, w, h, "FD");
        doc.setTextColor(255, 255, 255);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(8.0);
        doc.text(String(title || "").toUpperCase(), x + w / 2, y + h / 2 + 2.4, { align: "center" });
        doc.setTextColor(15, 15, 15);
    }

    function drawRoundedBox(doc, x, y, w, h, radius = 2.5, lineWidth = 0.35) {
        doc.setDrawColor(20, 20, 20);
        doc.setLineWidth(lineWidth);
        doc.roundedRect(x, y, w, h, radius, radius, "S");
    }

    function drawLabeledLines(doc, x, y, w, label, valueText = "", maxLines = 3, lineStep = 4.2, reserveBottomLabel = "") {
        doc.setFont("helvetica", "bold");
        doc.setFontSize(7.2);
        doc.setTextColor(20, 20, 20);
        doc.text(label, x, y);

        const labelW = doc.getTextWidth(label) + 1.5;
        doc.setDrawColor(120, 120, 120);
        doc.setLineWidth(0.22);
        doc.line(x + labelW, y + 0.5, x + w, y + 0.5);

        const effectiveMaxLines = reserveBottomLabel ? Math.max(1, maxLines - 1) : maxLines;

        if (valueText) {
            doc.setFont("helvetica", "normal");
            doc.setFontSize(7.2);
            const firstLineW = Math.max(10, w - labelW - 1);
            const firstLines = doc.splitTextToSize(valueText, firstLineW);
            if (firstLines.length > 0) {
                doc.text(firstLines[0], x + labelW + 0.5, y - 0.2);
            }
            const restText = valueText.slice(firstLines[0] ? firstLines[0].length : 0).trim();
            if (restText && effectiveMaxLines > 1) {
                const extraLines = doc.splitTextToSize(restText, w - 1);
                for (let i = 0; i < Math.min(extraLines.length, effectiveMaxLines - 1); i++) {
                    doc.text(extraLines[i], x + 0.5, y + (i + 1) * lineStep - 1.0);
                }
            }
        }

        for (let i = 1; i < maxLines; i++) {
            const ly = y + i * lineStep;
            doc.setDrawColor(135, 135, 135);
            doc.setLineWidth(0.2);
            doc.line(x, ly + 0.5, x + w, ly + 0.5);
        }

        if (reserveBottomLabel) {
            const botY = y + (maxLines - 1) * lineStep - 0.4;
            doc.setFont("helvetica", "italic");
            doc.setFontSize(6.3);
            doc.setTextColor(40, 40, 40);
            doc.text(reserveBottomLabel, x, botY);
            doc.setTextColor(15, 15, 15);
        }
    }

    function normalizePgData(raw = {}) {
        const cleanSelect = (val) => {
            const s = safeStr(val);
            return (!s || s === "-" || s === "custom") ? "" : s;
        };

        const resMap = {};
        const resKeys = (window.AevumData && window.AevumData.RES_KEYS) || ["VIG", "RIF", "INT", "PRE"];
        resKeys.forEach((k) => {
            const arr = (raw.res && Array.isArray(raw.res[k])) ? raw.res[k] : [];
            const b = parseInt(arr[0], 10) || 0;
            const a = parseInt(arr[1], 10) || 0;
            const m = parseInt(arr[2], 10) || 0;
            const al = parseInt(arr[3], 10) || 0;
            const hasAny = [arr[0], arr[1], arr[2], arr[3]].some((v) => safeStr(v) !== "");
            resMap[k] = {
                base: safeStr(arr[0]),
                armor: safeStr(arr[1]),
                mastery: safeStr(arr[2]),
                alchemy: safeStr(arr[3]),
                total: hasAny ? String(b + a + m + al) : "",
                spent: safeStr(arr[4])
            };
        });

        const formatWeapon = (prefix) => {
            const name = safeStr(raw[`${prefix}_name`]);
            const dmg = safeStr(raw[`${prefix}_damage`]);
            const type = safeStr(raw[`${prefix}_type`]);
            const rng = safeStr(raw[`${prefix}_range`]);
            const intg = safeStr(raw[`${prefix}_integrity`]);
            const crit = safeStr(raw[`${prefix}_crit`]);
            const mod1 = safeStr(raw[`${prefix}_mod1`]);
            const mod2 = safeStr(raw[`${prefix}_mod2`]);

            const parts = [];
            if (name) parts.push(name);
            const meta = [];
            if (dmg) meta.push(`Danno: ${dmg}`);
            if (type) meta.push(`Tipo: ${type}`);
            if (rng) meta.push(`Gittata: ${rng}`);
            if (intg) meta.push(`Int.: ${intg}`);
            if (crit) meta.push(`Crit.: ${crit}`);
            if (meta.length) parts.push(meta.join(" | "));
            if (mod1) parts.push(`Mod. 1: ${mod1}`);
            if (mod2) parts.push(`Mod. 2: ${mod2}`);
            return parts.join("\n");
        };

        const formatAmmo = () => {
            if (!Array.isArray(raw.ammo_list)) return "";
            return raw.ammo_list
                .map((a) => {
                    const t = safeStr(a && a.type);
                    const q = safeStr(a && a.qty);
                    if (!t && !q) return "";
                    return q ? `${t || "Munizione"} (${q})` : t;
                })
                .filter(Boolean)
                .join(", ");
        };

        const formatArmorPart = (key) => {
            const acc1 = safeStr(raw[`armor_${key}_acc1`]);
            const eff1 = safeStr(raw[`armor_${key}_eff1`]);
            const acc2 = safeStr(raw[`armor_${key}_acc2`]);
            const eff2 = safeStr(raw[`armor_${key}_eff2`]);
            const lines = [];
            if (acc1 || eff1) lines.push(`${acc1}${eff1 ? ` (${eff1})` : ""}`);
            if (acc2 || eff2) lines.push(`${acc2}${eff2 ? ` (${eff2})` : ""}`);
            return lines.join(" / ");
        };

        const scType = safeStr(raw.armor_shield_cloak_type, "Scudo");
        const scLines = [];
        if (scType === "Cappa") {
            const c1 = safeStr(raw.armor_cloak_acc1);
            const ce1 = safeStr(raw.armor_cloak_eff1);
            const c2 = safeStr(raw.armor_cloak_acc2);
            const ce2 = safeStr(raw.armor_cloak_eff2);
            if (c1 || ce1) scLines.push(`${scType}: ${c1}${ce1 ? ` (${ce1})` : ""}`);
            if (c2 || ce2) scLines.push(`${c2}${ce2 ? ` (${ce2})` : ""}`);
        } else {
            const dmg = safeStr(raw.armor_sc_dmg);
            const tp = safeStr(raw.armor_sc_tp);
            const rng = safeStr(raw.armor_sc_rng);
            const acc = safeStr(raw.armor_sc_acc);
            const eff = safeStr(raw.armor_sc_eff);
            const stats = [dmg && `Danni ${dmg}`, tp, rng && `Port. ${rng}`].filter(Boolean).join(", ");
            if (stats) scLines.push(`${scType} [${stats}]`);
            if (acc || eff) scLines.push(`${acc}${eff ? ` (${eff})` : ""}`);
        }

        const formatPocket = (list) => {
            if (!Array.isArray(list)) return "";
            return list
                .map((it) => {
                    const n = safeStr(it && it.name);
                    const e = safeStr(it && it.enc);
                    if (!n && !e) return "";
                    return e !== "" ? `${n} [${e}]` : n;
                })
                .filter(Boolean)
                .join(", ");
        };

        const capSel = safeStr(raw.reagent_max_cap_select, "10");
        const reagentCap = capSel === "custom" ? safeStr(raw.reagent_max_cap_custom) : capSel;

        return {
            name: safeStr(raw.name),
            level: safeStr(raw.level),
            species: cleanSelect(raw.species_val) || cleanSelect(raw.species_select),
            size: safeStr(raw.size),
            origin: cleanSelect(raw.origin_val) || cleanSelect(raw.origin_select),
            originQuestion: safeStr(raw.origin_domanda),
            competence: safeStr(raw.competence),
            vocation: cleanSelect(raw.vocation_val) || cleanSelect(raw.vocation_select),
            privileges: safeStr(raw.vocation_privilegi),
            title: safeStr(raw.character_title),
            clessTot: safeStr(raw.cless_tot),
            clessSpent: safeStr(raw.cless_spese),
            movBase: safeStr(raw.movimento_base),
            movCurrent: safeStr(raw.movimento_att),
            portrait: safeStr(raw.portrait),
            skills: raw.skills || {},
            res: resMap,
            bodyPoints: parseInt(raw.body_points, 10) || 0,
            debuffsState: raw.debuffs_state || {},
            mindCurr: safeStr(raw.mind_curr),
            mindMax: safeStr(raw.mind_max),
            madnessList: Array.isArray(raw.madness_list) ? raw.madness_list : [],
            mainWeapon: formatWeapon("w1"),
            secondaryWeapon: formatWeapon("w2"),
            ammo: formatAmmo(),
            armor: {
                copricapo: formatArmorPart("head"),
                busto: formatArmorPart("chest"),
                bracciali: formatArmorPart("arms"),
                gambali: formatArmorPart("legs"),
                "scudo/cappa": scLines.join(" — ")
            },
            armorIntegrity: {
                copricapo: safeStr(raw.armor_head_int),
                busto: safeStr(raw.armor_chest_int),
                bracciali: safeStr(raw.armor_arms_int),
                gambali: safeStr(raw.armor_legs_int),
                "scudo/cappa": safeStr(raw.armor_sc_int)
            },
            sidePocket: formatPocket(raw.side_pocket_list),
            centralPocket: formatPocket(raw.central_pocket_list),
            auri: safeStr(raw.auri),
            crune: safeStr(raw.crune),
            placche: safeStr(raw.placche),
            masteries: Array.isArray(raw.mastery_list) ? raw.mastery_list : [],
            reagentCap,
            reagents: Array.isArray(raw.reagents) ? raw.reagents : [],
            artificeBloodline: cleanSelect(raw.artifice_bloodline),
            artificeSafeLv: safeStr(raw.artifice_safe_lv),
            artifices: Array.isArray(raw.artifices) ? raw.artifices : [],
            note: safeStr(raw.note)
        };
    }

    function renderPage1(doc, rawPg = {}) {
        const pg = normalizePgData(rawPg);
        const margin = 8;
        const pageW = 210;
        const contentW = pageW - margin * 2; // 194mm

        // --- BLOCCO SUPERIORE: NOME, SPECIE/TAGLIA, ORIGINE/VOCAZIONE | CLESSIDRE & IMMAGINE | ABILITÀ ---
        const topH = 88;
        const leftTopW = 63;
        const midTopW = 58;
        const rightTopW = contentW - leftTopW - midTopW; // 73mm

        const lx = margin;
        const ly = margin;

        drawSectionBanner(doc, lx, ly, leftTopW * 0.72, 5.5, "NOME PERSONAGGIO");
        doc.setFont("helvetica", "bold");
        doc.setFontSize(6.5);
        doc.text("Livello", lx + leftTopW * 0.74, ly + 3.8);
        drawRoundedBox(doc, lx + leftTopW * 0.73, ly + 4.3, leftTopW * 0.27, 5.2, 1.5);
        if (pg.level) {
            doc.setFontSize(8);
            doc.text(pg.level, lx + leftTopW * 0.865, ly + 7.8, { align: "center" });
        }

        drawRoundedBox(doc, lx, ly + 5.8, leftTopW * 0.71, 6.2, 1.5);
        if (pg.name) {
            doc.setFont("helvetica", "bold");
            doc.setFontSize(8.2);
            doc.text(doc.splitTextToSize(pg.name, leftTopW * 0.71 - 4)[0] || "", lx + 2, ly + 9.8);
        }

        const identityBoxY = ly + 12.6;
        const identityBoxH = topH - 12.6;
        drawRoundedBox(doc, lx, identityBoxY, leftTopW, identityBoxH, 2.5);

        doc.setFont("helvetica", "bold");
        doc.setFontSize(7.2);
        doc.text("Specie:", lx + 2, identityBoxY + 4.2);
        doc.text("Taglia:", lx + leftTopW * 0.52, identityBoxY + 4.2);
        if (pg.species) {
            doc.setFont("helvetica", "normal");
            doc.text(pg.species, lx + 12.5, identityBoxY + 4.2);
        }
        if (pg.size) {
            doc.setFont("helvetica", "normal");
            doc.text(pg.size, lx + leftTopW * 0.52 + 11, identityBoxY + 4.2);
        }

        const originCombined = [pg.origin, pg.originQuestion].filter(Boolean).join(" — ");
        drawLabeledLines(doc, lx + 2, identityBoxY + 11.5, leftTopW - 4, "Origine:", originCombined, 3, 4.2, "Domanda del Musafir:");
        drawLabeledLines(doc, lx + 2, identityBoxY + 26.5, leftTopW - 4, "Competenza:", pg.competence, 3, 4.2);

        const vocCombined = [pg.vocation, pg.title && `(${pg.title})`, pg.privileges].filter(Boolean).join(" ");
        drawLabeledLines(doc, lx + 2, identityBoxY + 42.5, leftTopW - 4, "Vocazione:", vocCombined, 3, 4.2, "Privilegi:");

        // Colonna centrale superiore: Clessidre + Ritratto
        const mx = margin + leftTopW + 1.5;
        const midW = midTopW - 1.5;
        drawSectionBanner(doc, mx, ly, midW, 5.5, "CLESSIDRE");

        const hgX = mx + midW * 0.5;
        const hgTopY = ly + 8.5;
        doc.setDrawColor(20, 20, 20);
        doc.setLineWidth(0.45);
        doc.line(hgX - 6, hgTopY, hgX + 6, hgTopY);
        doc.line(hgX - 6, hgTopY + 10, hgX + 6, hgTopY + 10);
        doc.line(hgX - 5, hgTopY, hgX + 5, hgTopY + 10);
        doc.line(hgX + 5, hgTopY, hgX - 5, hgTopY + 10);

        doc.setFont("helvetica", "bold");
        doc.setFontSize(7.2);
        doc.text("Totali", mx + 5, ly + 11.5);
        doc.text("Spesi", mx + midW - 14, ly + 15.5);

        if (pg.clessTot) {
            doc.setFont("helvetica", "normal");
            doc.setFontSize(7.5);
            doc.text(pg.clessTot, mx + 5, ly + 15.2);
        }
        if (pg.clessSpent) {
            doc.setFont("helvetica", "normal");
            doc.setFontSize(7.5);
            doc.text(pg.clessSpent, mx + midW - 14, ly + 19.0);
        }

        const portraitY = ly + 20;
        const portraitH = topH - 20;
        drawRoundedBox(doc, mx, portraitY, midW, portraitH, 2.5);

        let portraitDrawn = false;
        if (pg.portrait && pg.portrait.startsWith("data:image/")) {
            try {
                const format = pg.portrait.includes("image/png") ? "PNG" : "JPEG";
                doc.addImage(pg.portrait, format, mx + 1.5, portraitY + 1.5, midW - 3, portraitH - 3);
                portraitDrawn = true;
            } catch (_) {
                portraitDrawn = false;
            }
        }
        if (!portraitDrawn) {
            doc.setFont("helvetica", "normal");
            doc.setFontSize(8.5);
            doc.setTextColor(95, 95, 95);
            doc.text("Immagine Personaggio", mx + midW / 2, portraitY + portraitH / 2 + 1, { align: "center" });
            doc.setTextColor(15, 15, 15);
        }

        // Colonna destra superiore: Abilità
        const rx = margin + leftTopW + midTopW + 1.5;
        const rw = rightTopW - 1.5;
        drawSectionBanner(doc, rx, ly, rw, 5.5, "ABILITÀ");

        const diceLabels = ["D4", "D6", "D8", "D10", "D12"];
        const diceStartX = rx + rw - 27;
        doc.setFont("helvetica", "bold");
        doc.setFontSize(5.5);
        diceLabels.forEach((lbl, idx) => {
            doc.text(lbl, diceStartX + idx * 5.2, ly + 8.2, { align: "center" });
        });

        const skillGroups = [
            { area: "VIGORE", skills: ["IMPETO", "CONDUZIONE", "FERMEZZA"] },
            { area: "RIFLESSI", skills: ["ACROBAZIA", "FURTIVITÀ", "MANI ABILI", "PERCEZIONE"] },
            { area: "INTUITO", skills: ["ALCHIMIA", "CULTISMO", "MEDICINA", "INGEGNERIA", "SOPRAVVIVENZA", "ESPERTO LOCALE"] },
            { area: "PRESTIGIO", skills: ["SOTTERFUGIO", "INTIMORIRE", "INFLUENZA"] }
        ];

        const lookupSkillLevel = (upperName) => {
            for (const [k, v] of Object.entries(pg.skills || {})) {
                if (String(k).toUpperCase() === upperName) return parseInt(v, 10) || 0;
            }
            return 0;
        };

        let skY = ly + 9.8;
        const rowH = 4.65;

        skillGroups.forEach((grp) => {
            const grpH = grp.skills.length * rowH;
            drawRoundedBox(doc, rx, skY, rw, grpH, 1.8, 0.3);

            doc.setFont("helvetica", "bold");
            doc.setFontSize(6.2);
            doc.text(grp.area, rx + 2.8, skY + grpH / 2 + 1.5, { angle: 90, align: "center" });

            grp.skills.forEach((skName, sIdx) => {
                const ry = skY + sIdx * rowH + 2.8;
                doc.setFont("helvetica", "bold");
                doc.setFontSize(6.2);
                doc.text(skName, rx + 6.2, ry);

                const activeLv = lookupSkillLevel(skName);
                diceLabels.forEach((_, dIdx) => {
                    const dx = diceStartX + dIdx * 5.2;
                    drawDiamond(doc, dx, ry - 0.9, 1.65, 0.28, (dIdx + 1) === activeLv);
                });
            });

            skY += grpH + 1.0;
        });

        // --- BLOCCO CENTRALE: RESISTENZE (SINISTRA) & SALUTE MENTALE (DESTRA) ---
        const midSecY = margin + topH + 2.2;
        const resW = 96;
        const mentX = margin + resW + 3;
        const mentW = contentW - resW - 3;

        drawSectionBanner(doc, margin, midSecY, resW, 5.5, "RESISTENZE");
        const stats = [
            { code: "VIG", label: "VIG" },
            { code: "RIF", label: "RIF" },
            { code: "INT", label: "INT" },
            { code: "PRE", label: "PRE" }
        ];
        const colsHeader = ["Base", "Armatura", "Maestria", "Alchimia"];

        stats.forEach((st, idx) => {
            const sy = midSecY + 8.5 + idx * 12.2;
            const rObj = pg.res[st.code] || {};
            const vals = [rObj.base, rObj.armor, rObj.mastery, rObj.alchemy];

            colsHeader.forEach((ch, cIdx) => {
                const cx = margin + 9 + cIdx * 16.5;
                doc.setFont("helvetica", "normal");
                doc.setFontSize(5.8);
                doc.text(ch, cx, sy - 2.2, { align: "center" });
                drawHexagon(doc, cx, sy + 2.2, 4.2, 0.32);
                if (vals[cIdx]) {
                    doc.setFont("helvetica", "bold");
                    doc.setFontSize(6.8);
                    doc.text(vals[cIdx], cx, sy + 3.2, { align: "center" });
                }
                doc.setFont("helvetica", "bold");
                doc.setFontSize(7.5);
                doc.text(cIdx < 3 ? "+" : "=", cx + 8.2, sy + 3.2, { align: "center" });
            });

            drawHexagon(doc, margin + 75, sy + 2.2, 4.5, 0.45);
            if (rObj.total) {
                doc.setFont("helvetica", "bold");
                doc.setFontSize(7.0);
                doc.text(rObj.total, margin + 75, sy + 3.2, { align: "center" });
            }

            doc.setFont("helvetica", "bold");
            doc.setFontSize(7.2);
            doc.text(st.label, margin + 82.5, sy + 3.2);
            doc.setFont("helvetica", "normal");
            doc.setFontSize(6);
            doc.text(rObj.spent ? `Spe:${rObj.spent}` : "Spesi", margin + 89.5, sy + 3.2);
        });

        // Movimento Base / Temporaneo
        const movY = midSecY + 55.5;
        drawSectionBanner(doc, margin + 62, movY, 26, 4.8, "MOVIMENTO");
        doc.setFont("helvetica", "bold");
        doc.setFontSize(5.8);
        doc.text(pg.movBase ? `BASE: ${pg.movBase}` : "BASE", margin + 75, movY + 7.2, { align: "center" });
        drawRoundedBox(doc, margin + 88, movY + 2, 14, 5.5, 1.5, 0.3);
        doc.setFontSize(5.5);
        doc.text(pg.movCurrent || "Temporaneo", margin + 95, movY + 4.3, { align: "center" });

        // Salute Mentale + Scariche di Follia
        drawSectionBanner(doc, mentX, midSecY, mentW, 5.5, "SALUTE MENTALE");
        doc.setFont("helvetica", "bold");
        doc.setFontSize(7.2);
        const mindSummary = (pg.mindCurr || pg.mindMax) ? `PUNTI MENTE (${pg.mindCurr || "?"}/${pg.mindMax || "?"})` : "PUNTI MENTE";
        doc.text(mindSummary, mentX + mentW / 2, midSecY + 9.2, { align: "center" });

        for (let i = 0; i < 12; i++) {
            const px = mentX + 18 + i * 5.6;
            doc.setFillColor(20, 20, 20);
            doc.circle(px, midSecY + 12.6, 1.8, "F");
        }

        doc.setFillColor(20, 20, 20);
        doc.rect(mentX + mentW - 18, midSecY + 8.5, 18, 4.5, "F");
        doc.setTextColor(255, 255, 255);
        doc.setFontSize(5.5);
        doc.text("Bonus Jawara", mentX + mentW - 9, midSecY + 11.4, { align: "center" });
        doc.setTextColor(15, 15, 15);

        doc.setFont("helvetica", "bold");
        doc.setFontSize(7.2);
        doc.text("SCARICHE DI FOLLIA", mentX + mentW / 2, midSecY + 18.5, { align: "center" });
        doc.setFontSize(5.8);
        doc.text("Grado", mentX + 4, midSecY + 21.5);

        const madnessHeights = [10, 12, 12, 10, 10];
        let mY = midSecY + 23;
        madnessHeights.forEach((mh, idx) => {
            doc.setDrawColor(110, 110, 110);
            doc.setLineWidth(0.25);
            doc.line(mentX + 10, mY, mentX + mentW, mY);
            doc.setTextColor(20, 20, 20);
            doc.setFont("helvetica", "bold");
            doc.setFontSize(7.5);
            doc.circle(mentX + 5.5, mY + mh * 0.45, 2.5, "S");
            doc.text(String(idx + 1), mentX + 5.5, mY + mh * 0.45 + 1.2, { align: "center" });

            const mText = safeStr(pg.madnessList[idx]);
            if (mText) {
                doc.setFont("helvetica", "normal");
                doc.setFontSize(6.5);
                const lines = doc.splitTextToSize(mText, mentW - 13);
                doc.text(lines.slice(0, 2), mentX + 11.5, mY + 3.6);
            }
            mY += mh;
        });

        // --- BLOCCO INFERIORE: SALUTE FISICA / PUNTI CORPO ---
        const physY = midSecY + 63;
        drawSectionBanner(doc, margin, physY, resW, 5.2, "SALUTE FISICA");
        doc.setFont("helvetica", "bold");
        doc.setFontSize(7.2);
        doc.text(`PUNTI CORPO (${pg.bodyPoints}/60)`, margin + resW / 2, physY + 8.4, { align: "center" });

        const legY = physY + 12.2;
        const legItems = [
            { type: "tri", label: "Ferita", x: margin + 6 },
            { type: "dia", label: "Avvelenamento", x: margin + 23 },
            { type: "tri", label: "Malattia", x: margin + 45 },
            { type: "dia", label: "Termico", x: margin + 63 },
            { type: "tri", label: "Esausto", x: margin + 80 }
        ];
        legItems.forEach((it) => {
            if (it.type === "tri") drawTriangle(doc, it.x, legY, 1.5, 0.28);
            else drawDiamond(doc, it.x, legY, 1.6, 0.28);
            doc.setFont("helvetica", "normal");
            doc.setFontSize(5.5);
            doc.text(it.label, it.x + 2.5, legY + 0.8);
        });

        for (let row = 0; row < 5; row++) {
            const rTop = physY + 15 + row * 12.6;
            drawRoundedBox(doc, margin + 5, rTop, resW - 6, 10.5, 4.5, 0.35);

            doc.setFont("helvetica", "bold");
            doc.setFontSize(7.5);
            doc.circle(margin + 3.5, rTop + 4.2, 2.5, "S");
            doc.text(String(row + 1), margin + 3.5, rTop + 5.2, { align: "center" });
            doc.setFontSize(5.2);
            doc.text("grado indebolimento", margin + 1.5, rTop + 8.8);

            for (let c = 0; c < 10; c++) {
                const dotIdx = row * 10 + c + 1;
                const cx = margin + 10.5 + c * 5.2;
                doc.setLineWidth(0.32);
                doc.setFillColor(25, 25, 25);
                doc.circle(cx, rTop + 4.8, 1.9, dotIdx <= pg.bodyPoints ? "FD" : "S");
            }

            const iconTypes = ["tri", "dia", "tri", "dia", "tri"];
            iconTypes.forEach((tp, iIdx) => {
                const ix = margin + 65.5 + iIdx * 5.2;
                const active = Boolean(pg.debuffsState[`r${row}_c${iIdx}`]);
                if (tp === "tri") drawTriangle(doc, ix, rTop + 4.8, 1.8, 0.3, active);
                else drawDiamond(doc, ix, rTop + 4.8, 1.9, 0.3, active);
            });
        }

        const botBarY = physY + 79.5;
        for (let i = 0; i < 6; i++) {
            doc.setFillColor(20, 20, 20);
            doc.circle(margin + 6 + i * 5.2, botBarY, 1.6, "F");
        }
        drawSectionBanner(doc, margin + 38, botBarY - 2.8, 56, 5.2, "6 - MORTE");

        const foilStartX = mentX + 10;
        drawSectionBanner(doc, foilStartX, botBarY - 2.8, 54, 5.2, "6 - FOLLIA");
        for (let i = 0; i < 6; i++) {
            doc.setFillColor(20, 20, 20);
            doc.circle(foilStartX + 57 + i * 5.0, botBarY, 1.55, "F");
        }
    }

    function renderPage2(doc, rawPg = {}) {
        const pg = normalizePgData(rawPg);
        doc.addPage();
        const margin = 8;
        const pageW = 210;
        const contentW = pageW - margin * 2; // 194mm
        const colGap = 4;
        const colW = (contentW - colGap) / 2; // 95mm per colonna
        const leftX = margin;
        const rightX = margin + colW + colGap;

        // --- SEZIONE 1: ARMI (SINISTRA) & ARMATURA (DESTRA) ---
        const topRowY = margin;
        drawSectionBanner(doc, leftX, topRowY, colW, 5.5, "ARMI");

        const weapons = [
            { title: "ARMA PRINCIPALE", y: topRowY + 7.5, h: 36, data: pg.mainWeapon },
            { title: "ARMA SECONDARIA", y: topRowY + 46, h: 31, data: pg.secondaryWeapon },
            { title: "MUNIZIONI", y: topRowY + 79.5, h: 17.5, data: pg.ammo }
        ];

        weapons.forEach((w) => {
            doc.setFont("helvetica", "bold");
            doc.setFontSize(6.8);
            doc.text(w.title, leftX, w.y);
            drawRoundedBox(doc, leftX, w.y + 1.5, colW, w.h, 3.2, 0.35);
            if (w.data) {
                doc.setFont("helvetica", "normal");
                doc.setFontSize(7.0);
                const lines = doc.splitTextToSize(w.data, colW - 6);
                doc.text(lines.slice(0, 5), leftX + 3, w.y + 6);
            }
        });

        drawSectionBanner(doc, rightX, topRowY, colW, 5.5, "ARMATURA");
        const armorSlots = ["COPRICAPO", "BUSTO", "BRACCIALI", "GAMBALI", "SCUDO/CAPPA"];
        armorSlots.forEach((slot, idx) => {
            const key = slot.toLowerCase();
            const ay = topRowY + 7.5 + idx * 18.2;
            doc.setFont("helvetica", "bold");
            doc.setFontSize(6.8);
            doc.text(slot, rightX, ay);

            doc.setFont("helvetica", "normal");
            doc.setFontSize(6.5);
            doc.text("Integrità", rightX + colW - 22, ay);
            drawRoundedBox(doc, rightX + colW - 11.5, ay - 3.2, 11.5, 4.5, 1.5, 0.3);
            if (pg.armorIntegrity[key]) {
                doc.setFont("helvetica", "bold");
                doc.setFontSize(6.5);
                doc.text(pg.armorIntegrity[key], rightX + colW - 5.75, ay - 0.1, { align: "center" });
            }

            drawRoundedBox(doc, rightX, ay + 1.8, colW, 13.5, 3.0, 0.35);
            if (pg.armor[key]) {
                doc.setFont("helvetica", "normal");
                doc.setFontSize(6.8);
                const lines = doc.splitTextToSize(pg.armor[key], colW - 5);
                doc.text(lines.slice(0, 3), rightX + 2.5, ay + 6.0);
            }
        });

        // --- SEZIONE 2: EQUIPAGGIAMENTO + DENARO (SINISTRA) & MAESTRIE (DESTRA) ---
        const midRowY = topRowY + 101;
        drawSectionBanner(doc, leftX, midRowY, colW, 5.5, "EQUIPAGGIAMENTO");

        doc.setFont("helvetica", "bold");
        doc.setFontSize(6.8);
        doc.text("Tasca Laterali", leftX, midRowY + 8.8);
        drawRoundedBox(doc, leftX, midRowY + 10.2, colW, 13.5, 3.0, 0.35);
        if (pg.sidePocket) {
            doc.setFont("helvetica", "normal");
            doc.setFontSize(6.8);
            doc.text(doc.splitTextToSize(pg.sidePocket, colW - 5).slice(0, 3), leftX + 2.5, midRowY + 14.2);
        }

        doc.setFont("helvetica", "bold");
        doc.setFontSize(6.8);
        doc.text("Tasca Centrale", leftX, midRowY + 27.2);
        drawRoundedBox(doc, leftX, midRowY + 28.6, colW, 30.5, 3.0, 0.35);
        if (pg.centralPocket) {
            doc.setFont("helvetica", "normal");
            doc.setFontSize(6.8);
            doc.text(doc.splitTextToSize(pg.centralPocket, colW - 5).slice(0, 7), leftX + 2.5, midRowY + 32.6);
        }

        // Denaro
        const moneyY = midRowY + 62;
        const coinItems = [
            { label: "Auri", val: pg.auri },
            { label: "Crune", val: pg.crune },
            { label: "Placche", val: pg.placche }
        ];
        coinItems.forEach((ci, idx) => {
            const cx = leftX + 26 + idx * 23;
            doc.setFont("helvetica", "bold");
            doc.setFontSize(6.2);
            doc.text(ci.label, cx + 8.5, moneyY + 1.2, { align: "center" });
            drawRoundedBox(doc, cx, moneyY + 2.2, 17, 5.2, 1.5, 0.3);
            if (ci.val) {
                doc.setFont("helvetica", "normal");
                doc.setFontSize(6.8);
                doc.text(ci.val, cx + 8.5, moneyY + 5.7, { align: "center" });
            }
        });
        drawSectionBanner(doc, leftX, moneyY + 3.2, 24, 5.2, "DENARO");

        // Maestrie a destra
        drawSectionBanner(doc, rightX, midRowY, colW, 5.5, "MAESTRIE");
        drawRoundedBox(doc, rightX, midRowY + 7.5, colW, 63.5, 3.0, 0.35);
        if (pg.masteries.length > 0) {
            doc.setFont("helvetica", "normal");
            doc.setFontSize(6.8);
            const mText = pg.masteries
                .map((m) => {
                    if (typeof m === "string") return `• ${m}`;
                    const n = safeStr(m && m.name);
                    const t = safeStr(m && m.type);
                    const c = safeStr(m && m.cost);
                    return `• ${n || "Maestria"}${t ? ` [${t}]` : ""}${c ? ` (${c})` : ""}`;
                })
                .join("\n");
            const wrappedM = doc.splitTextToSize(mText, colW - 6);
            doc.text(wrappedM.slice(0, 15), rightX + 3, midRowY + 12.2);
        }

        // --- SEZIONE 3: BORSA DEI REAGENTI (SINISTRA) & ARTIFICI (DESTRA) ---
        const botRowY = midRowY + 75.5;
        const botH = 297 - botRowY - margin;

        drawSectionBanner(doc, leftX + 12, botRowY, colW - 24, 5.2, "BORSA DEI REAGENTI");
        doc.setFont("helvetica", "bold");
        doc.setFontSize(6.5);
        doc.text("Capienza", leftX + colW - 21, botRowY + 8.2);
        drawRoundedBox(doc, leftX + colW - 10, botRowY + 5.2, 10, 4.5, 1.5, 0.3);
        if (pg.reagentCap) {
            doc.setFont("helvetica", "normal");
            doc.setFontSize(6.5);
            doc.text(pg.reagentCap, leftX + colW - 5, botRowY + 8.2, { align: "center" });
        }

        const reagTableY = botRowY + 10.5;
        const reagTableH = botH - 10.5;
        const qtyColW = 14;
        const reagMainW = colW - qtyColW;

        doc.setFont("helvetica", "bold");
        doc.setFontSize(6.5);
        doc.text("reagenti alchemici / miscele", leftX + reagMainW / 2, reagTableY + 3.2, { align: "center" });
        doc.text("q.tà", leftX + reagMainW + qtyColW / 2, reagTableY + 3.2, { align: "center" });

        drawRoundedBox(doc, leftX, reagTableY + 4.5, colW, reagTableH - 4.5, 3.0, 0.35);
        doc.line(leftX + reagMainW, reagTableY + 1, leftX + reagMainW, reagTableY + reagTableH);
        doc.line(leftX, reagTableY + 4.5, leftX + colW, reagTableY + 4.5);

        if (pg.reagents.length > 0) {
            doc.setFont("helvetica", "normal");
            doc.setFontSize(6.8);
            let ry = reagTableY + 8.5;
            const maxRy = reagTableY + reagTableH - 2;
            for (const r of pg.reagents) {
                if (ry > maxRy) break;
                const rName = safeStr(r && r.name);
                const rQty = safeStr(r && r.qty);
                if (!rName && !rQty) continue;
                doc.text(doc.splitTextToSize(rName, reagMainW - 4)[0] || "", leftX + 2.5, ry);
                if (rQty) doc.text(rQty, leftX + reagMainW + qtyColW / 2, ry, { align: "center" });
                ry += 4.2;
            }
        }

        // Artifici a destra
        drawSectionBanner(doc, rightX + 12, botRowY, colW - 24, 5.2, "ARTIFICI");

        const artMetaY = botRowY + 9.2;
        doc.setFont("helvetica", "bold");
        doc.setFontSize(6.5);
        doc.text("Linea di Sangue", rightX, artMetaY);
        drawRoundedBox(doc, rightX + 22, artMetaY - 3.2, 27, 4.5, 1.5, 0.3);

        doc.text("Artifici Sicuri LV.", rightX + 51, artMetaY);
        drawRoundedBox(doc, rightX + 76, artMetaY - 3.2, 19, 4.5, 1.5, 0.3);

        if (pg.artificeBloodline) {
            doc.setFont("helvetica", "normal");
            doc.setFontSize(6.5);
            doc.text(pg.artificeBloodline, rightX + 23.5, artMetaY - 0.1);
        }
        if (pg.artificeSafeLv) {
            doc.setFont("helvetica", "normal");
            doc.setFontSize(6.5);
            doc.text(pg.artificeSafeLv, rightX + 85.5, artMetaY - 0.1, { align: "center" });
        }

        const artTableY = botRowY + 10.5;
        const artTableH = botH - 10.5;
        const nameArtW = colW * 0.45;
        const lvArtW = 11;
        const reagArtW = colW - nameArtW - lvArtW;

        doc.setFont("helvetica", "bold");
        doc.setFontSize(6.5);
        doc.text("Nome Artificio", rightX + nameArtW / 2, artTableY + 3.2, { align: "center" });
        doc.text("LV.", rightX + nameArtW + lvArtW / 2, artTableY + 3.2, { align: "center" });
        doc.text("Reagenti Alchemici", rightX + nameArtW + lvArtW + reagArtW / 2, artTableY + 3.2, { align: "center" });

        drawRoundedBox(doc, rightX, artTableY + 4.5, colW, artTableH - 4.5, 3.0, 0.35);
        doc.line(rightX + nameArtW, artTableY + 1, rightX + nameArtW, artTableY + artTableH);
        doc.line(rightX + nameArtW + lvArtW, artTableY + 1, rightX + nameArtW + lvArtW, artTableY + artTableH);
        doc.line(rightX, artTableY + 4.5, rightX + colW, artTableY + 4.5);

        if (pg.artifices.length > 0) {
            doc.setFont("helvetica", "normal");
            doc.setFontSize(6.5);
            let ay = artTableY + 8.5;
            const maxAy = artTableY + artTableH - 2;
            for (const art of pg.artifices) {
                if (ay > maxAy) break;
                const aName = safeStr(art && art.name);
                const aLv = safeStr(art && art.level);
                const aReag = safeStr(art && art.reagents);
                if (!aName && !aLv && !aReag) continue;
                doc.text(doc.splitTextToSize(aName, nameArtW - 3)[0] || "", rightX + 2.0, ay);
                if (aLv) doc.text(aLv, rightX + nameArtW + lvArtW / 2, ay, { align: "center" });
                if (aReag) doc.text(doc.splitTextToSize(aReag, reagArtW - 3)[0] || "", rightX + nameArtW + lvArtW + 2.0, ay);
                ay += 4.2;
            }
        }
    }

    async function generateCharacterPdf(pg = {}, options = {}) {
        const opts = options && typeof options === "object" ? options : {};
        const JsPdfCtor = await ensureJsPdf();

        const doc = new JsPdfCtor({
            orientation: "portrait",
            unit: "mm",
            format: "a4"
        });

        if (!doc || typeof doc.save !== "function") {
             throw new Error("Impossibile inizializzare il documento PDF.");
        }

        renderPage1(doc, pg);
        renderPage2(doc, pg);

        if (opts.save !== false) {
            const safeName = (safeStr(pg && pg.name, "Scheda_PG_Aevum") || "Scheda_PG_Aevum")
                .replace(/[^\w\-]+/g, "_");
            doc.save(`${safeName}.pdf`);
        }

        return doc;
    }

    async function exportPdf(pg = {}, options = {}) {
        const opts = options && typeof options === "object" ? options : {};
        try {
            return await generateCharacterPdf(pg, opts);
        } catch (err) {
            if (window.AevumApp && typeof window.AevumApp.showToast === "function") {
                window.AevumApp.showToast(err.message || "Errore durante l'esportazione del PDF.", "error");
            }
            throw err;
        }
    }

    return {
        renderPage1,
        renderPage2,
        generateCharacterPdf,
        export: exportPdf
    };
})();