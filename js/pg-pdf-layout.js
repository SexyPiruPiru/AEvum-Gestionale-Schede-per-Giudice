/* ============================================================================
   ÆVUM — ESPORTAZIONE PDF DELLA SCHEDA PG
   Riproduce la scheda cartacea: pagina 1 (identità, abilità, resistenze, salute),
   pagina 2 (armi, armatura, equipaggiamento, maestrie, reagenti, artifici) e poi
   tante pagine quante servono per: contenuti che non entrano nei riquadri,
   dettaglio di tutti gli Artifici/Miscele (a tessere) e Note.

   Come è organizzato il file:
     1. config / layout / colors ... impostazioni e misure dei riquadri
     2. sanitizeText ................ pulizia dei testi (font standard PDF)
     3. createKit ................... primitive di disegno e di impaginazione testo
     4. drawPage1 / drawPage2 ....... le due pagine "da scheda"
     5. drawFlowPages ............... pagine aggiuntive (continuazioni, artifici, note)
     6. export ...................... assembla il PDF e avvia il download

   Le misure sono in "unità di disegno": lo spazio è 826 x 1168, cioè il modello
   A4 ridotto. Origine in alto a sinistra, y verso il basso (1 unità ≈ 0,72 pt).
   ============================================================================ */
window.AevumPgPdfLayout = {
    config: {
        sections: {
            artificeTiles: true,   // dettaglio artifici/miscele a tessere
            notes: true            // sezione Note
        }
    },

    layout: {
        designW: 826,
        designH: 1168,
        pageW: 595.28,
        pageH: 841.89,
        // pagine aggiuntive
        flow: { left: 30, right: 796, top: 36, bottom: 1126, footerY: 1150 },
        // dimensione dei caratteri (pt): [massimo, minimo] per i testi che si adattano al riquadro
        fit: { max: 9, min: 5.8, step: 0.4 }
    },

    colors: {
        ink: [0.07, 0.07, 0.08],
        muted: [0.38, 0.38, 0.41],
        faint: [0.66, 0.66, 0.68],
        line: [0.04, 0.04, 0.04],
        banner: [0.44, 0.44, 0.44],      // grigio dei titoli (#707070 nel modello)
        bannerText: [0.97, 0.97, 0.97],
        bar: [0.03, 0.03, 0.03],         // barre nere (Morte / Follia / Punti Mente)
        white: [1, 1, 1],
        tileBg: [0.975, 0.975, 0.98],
        chipBg: [0.90, 0.90, 0.92],
        accent: [0.42, 0.42, 0.45]
    },

    DEBUFF_ORDER: ["Ferita", "Avvelenamento", "Malattia", "Termico", "Esausto"],

    /* ------------------------------------------------------------------
       2. PULIZIA DEI TESTI
          I font standard del PDF (Times, Helvetica) accettano solo Latin-1:
          accenti italiani ok, emoji e simboli speciali vengono sostituiti.
       ------------------------------------------------------------------ */
    clean(val) {
        return String(val ?? "")
            .replace(/\r\n?/g, "\n")
            .replace(/[\u2018\u2019]/g, "'")
            .replace(/[\u201C\u201D]/g, '"')
            .replace(/[\u2013\u2014]/g, "-")
            .replace(/\u2026/g, "...")
            .replace(/\u2022/g, "\xB7")
            .replace(/\u2192/g, "->")
            .replace(/\u2265/g, ">=")
            .replace(/\u2264/g, "<=")
            .replace(/[^\x20-\x7E\xA0-\xFF\n]/g, "");
    },

    sanitizeText(val) {
        return this.clean(val).replace(/\s+/g, " ").trim();
    },

    toInt(v) {
        const n = parseInt(String(v ?? "").trim(), 10);
        return Number.isFinite(n) ? n : null;
    },

    pick(selectVal, customVal) {
        const v = selectVal === "custom" ? customVal : selectVal;
        return v && v !== "-" ? this.sanitizeText(v) : "";
    },

    /* ------------------------------------------------------------------
       3. KIT DI DISEGNO
          Tutte le coordinate sono in unità di disegno (y verso il basso).
          I corpi dei caratteri sono in punti (pt).
       ------------------------------------------------------------------ */
    createKit(pdfDoc, fonts) {
        const self = this;
        const { rgb, degrees } = window.PDFLib;
        const L = this.layout;
        const C = this.colors;
        const U = L.pageW / L.designW;
        const PH = L.pageH;
        const col = (a) => rgb(a[0], a[1], a[2]);
        const X = (x) => x * U;
        const Y = (y) => PH - y * U;
        const kit = { U, page: null, C, fonts };

        kit.newPage = () => {
            kit.page = pdfDoc.addPage([L.pageW, L.pageH]);
            return kit.page;
        };

        /* ---------- forme ---------- */
        kit.path = (d, { fill, stroke, lw = 1 } = {}) => {
            const o = { x: 0, y: PH, scale: U };
            if (fill) o.color = col(fill);
            if (stroke) {
                o.borderColor = col(stroke);
                o.borderWidth = lw;
            }
            if (!fill && !stroke) return;
            kit.page.drawSvgPath(d, o);
        };

        kit.rrPath = (x, y, w, h, r = 10, r2) => {
            const rt = Math.min(r, w / 2, h / 2);
            const rb = Math.min(r2 === undefined ? r : r2, w / 2, h / 2);
            const k = 0.5523;
            return `M ${x + rt} ${y} L ${x + w - rt} ${y} C ${x + w - rt + rt * k} ${y} ${x + w} ${y + rt - rt * k} ${x + w} ${y + rt} ` +
                `L ${x + w} ${y + h - rb} C ${x + w} ${y + h - rb + rb * k} ${x + w - rb + rb * k} ${y + h} ${x + w - rb} ${y + h} ` +
                `L ${x + rb} ${y + h} C ${x + rb - rb * k} ${y + h} ${x} ${y + h - rb + rb * k} ${x} ${y + h - rb} ` +
                `L ${x} ${y + rt} C ${x} ${y + rt - rt * k} ${x + rt - rt * k} ${y} ${x + rt} ${y} Z`;
        };
        kit.rrect = (x, y, w, h, o = {}) => kit.path(kit.rrPath(x, y, w, h, o.r ?? 10, o.r2), { lw: 1.5, ...o });
        kit.rect = (x, y, w, h, o = {}) => kit.path(`M ${x} ${y} L ${x + w} ${y} L ${x + w} ${y + h} L ${x} ${y + h} Z`, { lw: 1.5, ...o });
        kit.poly = (pts, o = {}) => kit.path("M " + pts.map((p) => `${p[0]} ${p[1]}`).join(" L ") + " Z", o);
        kit.ellipsePath = (cx, cy, rx, ry) =>
            `M ${cx - rx} ${cy} A ${rx} ${ry} 0 0 1 ${cx + rx} ${cy} A ${rx} ${ry} 0 0 1 ${cx - rx} ${cy} Z`;
        kit.circle = (cx, cy, r, o = {}) => kit.path(kit.ellipsePath(cx, cy, r, r), { lw: 1.4, ...o });
        kit.ellipse = (cx, cy, rx, ry, o = {}) => kit.path(kit.ellipsePath(cx, cy, rx, ry), { lw: 1.4, ...o });
        kit.line = (x1, y1, x2, y2, { color = C.line, lw = 1, dash } = {}) => {
            kit.page.drawLine({
                start: { x: X(x1), y: Y(y1) },
                end: { x: X(x2), y: Y(y2) },
                thickness: lw * U,
                color: col(color),
                ...(dash ? { dashArray: dash.map((v) => v * U) } : {})
            });
        };

        // esagono con vertici a sinistra/destra (punti corpo)
        kit.hexPts = (cx, cy, w) => {
            const h = w * 0.866;
            return [[cx - w / 2, cy], [cx - w / 4, cy - h / 2], [cx + w / 4, cy - h / 2], [cx + w / 2, cy], [cx + w / 4, cy + h / 2], [cx - w / 4, cy + h / 2]];
        };
        kit.hex = (cx, cy, w, o = {}) => kit.poly(kit.hexPts(cx, cy, w), { lw: 1.3, ...o });
        // esagono con vertici in alto/basso (casella del totale delle resistenze)
        kit.hexTall = (cx, cy, w, h, o = {}) => kit.poly([[cx, cy - h / 2], [cx + w / 2, cy - h / 4], [cx + w / 2, cy + h / 4], [cx, cy + h / 2], [cx - w / 2, cy + h / 4], [cx - w / 2, cy - h / 4]], { lw: 1.4, ...o });

        // dadi: 0 d4 triangolo, 1 d6 quadrato, 2 d8 rombo, 3 d10 pentagono, 4 d12 esagono
        kit.dice = (idx, cx, cy, s, o = {}) => {
            const opt = { lw: 1.2, ...o };
            if (idx === 0) kit.poly([[cx, cy - s * 0.58], [cx + s * 0.62, cy + s * 0.46], [cx - s * 0.62, cy + s * 0.46]], opt);
            else if (idx === 1) kit.rrect(cx - s * 0.5, cy - s * 0.5, s, s, { r: 1.5, ...opt });
            else if (idx === 2) kit.poly([[cx, cy - s * 0.62], [cx + s * 0.62, cy], [cx, cy + s * 0.62], [cx - s * 0.62, cy]], opt);
            else if (idx === 3) kit.poly([[cx, cy - s * 0.6], [cx + s * 0.6, cy - s * 0.16], [cx + s * 0.37, cy + s * 0.52], [cx - s * 0.37, cy + s * 0.52], [cx - s * 0.6, cy - s * 0.16]], opt);
            else kit.poly([[cx, cy - s * 0.6], [cx + s * 0.52, cy - s * 0.3], [cx + s * 0.52, cy + s * 0.3], [cx, cy + s * 0.6], [cx - s * 0.52, cy + s * 0.3], [cx - s * 0.52, cy - s * 0.3]], opt);
        };

        kit.shield = (cx, cy, w, h, o = {}) => {
            const x0 = cx - w / 2, x1 = cx + w / 2, top = cy - h / 2, bot = cy + h / 2;
            kit.path(`M ${x0} ${top} L ${x1} ${top} L ${x1} ${top + h * 0.55} C ${x1} ${top + h * 0.82} ${cx + w * 0.2} ${top + h * 0.93} ${cx} ${bot} ` +
                `C ${cx - w * 0.2} ${top + h * 0.93} ${x0} ${top + h * 0.82} ${x0} ${top + h * 0.55} Z`, { lw: 1.4, ...o });
        };

        kit.banner = (text, x, y, w, h = 22, o = {}) => {
            const c = Math.min(h * 0.5, 13);
            kit.poly([[x, y + h / 2], [x + c, y], [x + w - c, y], [x + w, y + h / 2], [x + w - c, y + h], [x + c, y + h]], { fill: C.banner, stroke: C.line, lw: 1.1 });
            const size = o.size ?? Math.min(13.5, h * 0.58);
            const label = self.sanitizeText(String(text).toUpperCase());
            if (!label) return;
            // spaziatura tra le lettere: riempie circa il 72% dello spazio utile, come nel modello
            const natural = kit.w(label, "tr", size);
            const target = (w - 2 * c) * 0.72;
            const track = natural < target ? Math.min(2.6, (target - natural) / Math.max(1, label.length - 1)) : 0;
            const by = y + h / 2 + (size * 0.33) / U;
            if (!track) kit.text(label, x + w / 2, by, { f: "tr", size, color: C.bannerText, align: "center", maxW: w - 2 * c });
            else {
                let cx = x + w / 2 - (natural + track * (label.length - 1)) / 2;
                for (const ch of label) {
                    kit.text(ch, cx, by, { f: "tr", size, color: C.bannerText });
                    cx += kit.w(ch, "tr", size) + track;
                }
            }
        };

        /* ---------- testo ---------- */
        kit.w = (str, f, size) => fonts[f].widthOfTextAtSize(str, size) / U;
        kit.lh = (size) => (size * 1.22) / U;
        kit.asc = (size) => (size * 0.8) / U;

        // riduce il corpo (fino al 72%) e poi tronca con "..."
        kit.fitText = (str, f, size, maxW) => {
            let s = size;
            let t = str;
            while (s > size * 0.72 && kit.w(t, f, s) > maxW) s -= 0.25;
            if (kit.w(t, f, s) > maxW) {
                while (t.length > 1 && kit.w(t + "...", f, s) > maxW) t = t.slice(0, -1);
                t += "...";
            }
            return { t, s };
        };

        // testo su una riga; y = linea di base. Restituisce la larghezza usata
        kit.text = (str, x, y, { f = "sr", size = 8, color = C.ink, align = "left", maxW } = {}) => {
            let t = self.sanitizeText(str);
            if (!t) return 0;
            let s = size;
            if (maxW) {
                const r = kit.fitText(t, f, size, maxW);
                t = r.t;
                s = r.s;
            }
            const w = kit.w(t, f, s);
            const x0 = align === "center" ? x - w / 2 : align === "right" ? x - w : x;
            kit.page.drawText(t, { x: X(x0), y: Y(y), size: s, font: fonts[f], color: col(color) });
            return w;
        };

        // testo verticale (si legge dal basso verso l'alto), centrato in (cx, cy); runs = [{t, f, size}]
        kit.vtext = (cx, cy, runs, color = C.ink, maxLen) => {
            let total = runs.reduce((a, r) => a + kit.w(r.t, r.f, r.size), 0);
            if (maxLen && total > maxLen) {
                const k = maxLen / total;
                runs = runs.map((r) => ({ ...r, size: r.size * k }));
                total = maxLen;
            }
            const cap = (Math.max(...runs.map((r) => r.size)) * 0.66) / U;
            let pos = cy + total / 2;
            runs.forEach((r) => {
                kit.page.drawText(r.t, { x: X(cx + cap / 2), y: Y(pos), size: r.size, font: fonts[r.f], color: col(color), rotate: degrees(90) });
                pos -= kit.w(r.t, r.f, r.size);
            });
        };

        /* ---------- a capo e impaginazione ---------- */
        // segs = [{t, f, c}] -> righe; ogni riga = [{t, f, c}]
        kit.wrap = (segs, size, maxW) => {
            const lines = [];
            let cur = [];
            let curW = 0;
            const trimEnd = () => {
                const last = cur[cur.length - 1];
                if (last) last.t = last.t.replace(/ +$/, "");
            };
            const push = () => {
                lines.push(cur);
                cur = [];
                curW = 0;
            };
            const add = (t, f, c) => {
                const last = cur[cur.length - 1];
                if (last && last.f === f && last.c === c) last.t += t;
                else cur.push({ t, f, c });
                curW += kit.w(t, f, size);
            };
            segs.forEach((seg) => {
                const f = seg.f || "sr";
                const c = seg.c || C.ink;
                self.clean(seg.t).split("\n").forEach((part, pi) => {
                    if (pi > 0) push();
                    part.split(/( +)/).forEach((tok) => {
                        if (tok === "") return;
                        if (/^ +$/.test(tok)) {
                            if (cur.length) add(tok, f, c);
                            return;
                        }
                        const tw = kit.w(tok, f, size);
                        if (curW + tw > maxW && cur.length) {
                            trimEnd();
                            push();
                        }
                        if (tw > maxW) {
                            let chunk = "";
                            for (const ch of tok) {
                                if (chunk && kit.w(chunk + ch, f, size) > maxW) {
                                    add(chunk, f, c);
                                    push();
                                    chunk = "";
                                }
                                chunk += ch;
                            }
                            if (chunk) add(chunk, f, c);
                        } else add(tok, f, c);
                    });
                });
            });
            if (cur.length || !lines.length) push();
            return lines;
        };

        kit.drawRuns = (runs, x, baseY, size) => {
            let cx = x;
            runs.forEach((r) => {
                if (!r.t) return;
                kit.page.drawText(r.t, { x: X(cx), y: Y(baseY), size, font: fonts[r.f], color: col(r.c) });
                cx += kit.w(r.t, r.f, size);
            });
        };

        // entry = { paras: [{ segs, indent?, scale? }] }
        kit.layoutEntry = (entry, size, w) => {
            const lines = [];
            entry.paras.forEach((p) => {
                const indent = p.indent || 0;
                const psize = size * (p.scale || 1);
                kit.wrap(p.segs, psize, w - indent).forEach((runs) => lines.push({ runs, size: psize, indent, h: kit.lh(psize) }));
            });
            return { lines, h: lines.reduce((a, l) => a + l.h, 0) };
        };

        // dispone le entry in 1 o più colonne dentro box {w,h}; ciò che non entra va in `leftover`
        kit.pack = (entries, box, size, { cols = 1, gapX = 10, gapY = 3 } = {}) => {
            const cw = (box.w - gapX * (cols - 1)) / cols;
            const columns = Array.from({ length: cols }, () => ({ items: [], y: 0 }));
            const laid = entries.map((e) => kit.layoutEntry(e, size, cw));
            const leftover = [];
            let ci = 0;
            let stopped = false;
            laid.forEach((lay, i) => {
                if (stopped) {
                    leftover.push(i);
                    return;
                }
                const place = (c, trunc) => {
                    const col_ = columns[c];
                    const y = col_.y + (col_.items.length ? gapY : 0);
                    let lines = lay.lines;
                    let h = lay.h;
                    if (trunc) {
                        let acc = 0;
                        lines = [];
                        for (const ln of lay.lines) {
                            if (acc + ln.h > box.h) break;
                            lines.push(ln);
                            acc += ln.h;
                        }
                        if (lines.length) {
                            const last = lines[lines.length - 1];
                            lines[lines.length - 1] = { ...last, runs: [...last.runs, { t: " ...", f: "sr", c: C.muted }] };
                        }
                        h = acc;
                    }
                    col_.items.push({ y, lines });
                    col_.y = y + h;
                };
                const fits = (c) => columns[c].y + (columns[c].items.length ? gapY : 0) + lay.h <= box.h + 0.01;
                if (fits(ci)) return place(ci, false);
                if (ci < cols - 1) {
                    ci += 1;
                    if (fits(ci)) return place(ci, false);
                }
                // non entra nemmeno in una colonna vuota
                const anyPlaced = columns.some((c) => c.items.length);
                if (!anyPlaced) {
                    place(0, true);
                    leftover.push(i);
                } else leftover.push(i);
                stopped = true;
            });
            return { columns, cw, gapX, leftover };
        };

        // prova corpi sempre più piccoli finché tutto entra; altrimenti usa il minimo
        kit.fit = (entries, box, opts = {}) => {
            const F = L.fit;
            const max = opts.max ?? F.max;
            const min = opts.min ?? F.min;
            let res = null;
            for (let s = max; s >= min - 1e-6; s -= F.step) {
                res = kit.pack(entries, box, s, opts);
                res.size = s;
                if (!res.leftover.length) break;
            }
            return res;
        };

        kit.drawPacked = (res, box) => {
            res.columns.forEach((c, ci) => {
                const x0 = box.x + ci * (res.cw + res.gapX);
                c.items.forEach((it) => {
                    let y = box.y + it.y;
                    it.lines.forEach((ln) => {
                        kit.drawRuns(ln.runs, x0 + ln.indent, y + kit.asc(ln.size), ln.size);
                        y += ln.h;
                    });
                });
            });
        };

        // adatta + disegna; restituisce le entry rimaste fuori (per le pagine di continuazione)
        kit.fitAndDraw = (entries, box, opts = {}) => {
            if (!entries.length) return [];
            const res = kit.fit(entries, box, opts);
            kit.drawPacked(res, box);
            return res.leftover.map((i) => entries[i]);
        };

        // immagine contenuta nel riquadro, centrata
        kit.imageContain = (img, bx, by, bw, bh) => {
            const s = Math.min((bw * U) / img.width, (bh * U) / img.height);
            const w = img.width * s;
            const h = img.height * s;
            kit.page.drawImage(img, { x: X(bx) + (bw * U - w) / 2, y: Y(by + bh) + (bh * U - h) / 2, width: w, height: h });
        };

        return kit;
    },

    // scorciatoie per costruire entry di testo
    seg(t, f = "sr", c) {
        return { t, f, c: c || this.colors.ink };
    },
    entry(...paras) {
        return { paras };
    },

    /* ------------------------------------------------------------------
       ICONE DEGLI INDEBOLIMENTI (disegnate a mano con linee e forme semplici)
       ------------------------------------------------------------------ */
    drawGlyph(kit, kind, cx, cy, s, color, bg) {
        const o = { fill: color };
        if (kind === 0) {            // Ferita: goccia
            kit.path(`M ${cx} ${cy - s} L ${cx + s * 0.62} ${cy + s * 0.15} C ${cx + s * 0.62} ${cy + s * 0.85} ${cx - s * 0.62} ${cy + s * 0.85} ${cx - s * 0.62} ${cy + s * 0.15} Z`, o);
        } else if (kind === 1) {     // Avvelenamento: teschio
            kit.circle(cx, cy - s * 0.15, s * 0.72, o);
            kit.rect(cx - s * 0.35, cy + s * 0.4, s * 0.7, s * 0.5, { fill: color, lw: 0.1, stroke: color });
            kit.circle(cx - s * 0.28, cy - s * 0.2, s * 0.2, { fill: bg });
            kit.circle(cx + s * 0.28, cy - s * 0.2, s * 0.2, { fill: bg });
        } else if (kind === 2) {     // Malattia: batterio (bacillo con ciglia e flagello)
            const ang = (-28 * Math.PI) / 180;
            const rot = (x, y) => [cx + x * Math.cos(ang) - y * Math.sin(ang), cy + x * Math.sin(ang) + y * Math.cos(ang)];
            const L = s * 1.7, r = s * 0.4;
            const P = (x, y) => rot(x, y).map((v) => v.toFixed(2)).join(" ");
            // ciglia lungo i lati
            [-0.45, 0, 0.45].forEach((k) => {
                const x = (L / 2 - r) * k * 1.6;
                kit.line(...rot(x, -r), ...rot(x, -r - s * 0.3), { color, lw: 0.9 });
                kit.line(...rot(x, r), ...rot(x, r + s * 0.3), { color, lw: 0.9 });
            });
            // flagello ondulato dal lato destro
            kit.path(`M ${P(L / 2, 0)} C ${P(L / 2 + s * 0.35, -s * 0.45)} ${P(L / 2 + s * 0.6, s * 0.4)} ${P(L / 2 + s * 0.95, 0)}`, { stroke: color, lw: 1 });
            // corpo
            kit.path(`M ${P(-L / 2 + r, -r)} L ${P(L / 2 - r, -r)} A ${r} ${r} 0 0 1 ${P(L / 2 - r, r)} L ${P(-L / 2 + r, r)} A ${r} ${r} 0 0 1 ${P(-L / 2 + r, -r)} Z`, { fill: color });
            const d1 = rot(-s * 0.3, 0), d2 = rot(s * 0.3, 0);
            kit.circle(d1[0], d1[1], s * 0.13, { fill: bg });
            kit.circle(d2[0], d2[1], s * 0.13, { fill: bg });
        } else if (kind === 3) {     // Termico: sole e fiocco di neve separati da un taglio a 45 gradi
            const R = s * 0.95;
            kit.line(cx - R * 0.78, cy + R * 0.78, cx + R * 0.78, cy - R * 0.78, { color, lw: 0.9 });
            // sole (metà alta a sinistra)
            const sx = cx - R * 0.36, sy = cy - R * 0.36;
            kit.circle(sx, sy, R * 0.2, { fill: color });
            for (let k = 0; k < 8; k++) {
                const a = (Math.PI / 4) * k;
                kit.line(sx + Math.cos(a) * R * 0.3, sy + Math.sin(a) * R * 0.3, sx + Math.cos(a) * R * 0.46, sy + Math.sin(a) * R * 0.46, { color, lw: 0.9 });
            }
            // fiocco di neve (metà bassa a destra)
            const fx = cx + R * 0.36, fy = cy + R * 0.36;
            for (let k = 0; k < 3; k++) {
                const a = (Math.PI / 3) * k + Math.PI / 6;
                const dx = Math.cos(a) * R * 0.42, dy = Math.sin(a) * R * 0.42;
                kit.line(fx - dx, fy - dy, fx + dx, fy + dy, { color, lw: 0.9 });
                // puntine alle estremità
                [-1, 1].forEach((sg) => {
                    const ex = fx + dx * sg, ey = fy + dy * sg;
                    [-0.6, 0.6].forEach((t) => {
                        const ba = a + (sg > 0 ? Math.PI : 0) + t;
                        kit.line(ex, ey, ex + Math.cos(ba) * R * 0.15, ey + Math.sin(ba) * R * 0.15, { color, lw: 0.7 });
                    });
                });
            }
        } else {                     // Esausto: omino stilizzato accasciato e sudato
            const lw = 1.25;
            kit.circle(cx + s * 0.42, cy - s * 0.5, s * 0.27, { fill: color });                       // testa china in avanti
            kit.path(`M ${cx + s * 0.22} ${cy - s * 0.25} C ${cx - s * 0.3} ${cy - s * 0.15} ${cx - s * 0.42} ${cy + s * 0.15} ${cx - s * 0.2} ${cy + s * 0.4}`, { stroke: color, lw: lw + 0.3 }); // schiena curva
            kit.path(`M ${cx + s * 0.1} ${cy - s * 0.2} C ${cx + s * 0.3} ${cy + s * 0.05} ${cx + s * 0.1} ${cy + s * 0.3} ${cx + s * 0.28} ${cy + s * 0.55}`, { stroke: color, lw });  // braccio penzoloni
            kit.path(`M ${cx - s * 0.2} ${cy + s * 0.4} L ${cx + s * 0.05} ${cy + s * 0.65} L ${cx - s * 0.1} ${cy + s * 0.98}`, { stroke: color, lw });  // gamba piegata
            kit.path(`M ${cx - s * 0.2} ${cy + s * 0.4} L ${cx - s * 0.5} ${cy + s * 0.7} L ${cx - s * 0.62} ${cy + s * 0.98}`, { stroke: color, lw });  // altra gamba
            kit.path(`M ${cx + s * 0.88} ${cy - s * 0.72} L ${cx + s * 0.8} ${cy - s * 0.5} C ${cx + s * 0.8} ${cy - s * 0.36} ${cx + s * 0.96} ${cy - s * 0.36} ${cx + s * 0.96} ${cy - s * 0.5} Z`, { fill: color }); // goccia di sudore
        }
    },

    // cervello visto di lato (icona della sesta Scarica di Follia)
    drawBrain(kit, cx, cy, s, color, bg) {
        const N = 10, rx = s * 0.95, ry = s * 0.72;
        const pt = (i, k = 1) => {
            const a = (Math.PI * 2 * i) / N - Math.PI / 2;
            return [cx + rx * k * Math.cos(a), cy + ry * k * Math.sin(a)];
        };
        let d = `M ${pt(0).join(" ")}`;
        for (let i = 0; i < N; i++) {
            const c = pt(i + 0.5, 1.28), e = pt(i + 1);
            d += ` Q ${c.join(" ")} ${e.join(" ")}`;
        }
        kit.path(d + " Z", { fill: color, stroke: color, lw: 0.8 });
        // cervelletto e tronco
        kit.ellipse(cx + s * 0.55, cy + s * 0.78, s * 0.38, s * 0.22, { fill: color });
        kit.rect(cx + s * 0.05, cy + s * 0.65, s * 0.2, s * 0.6, { fill: color, stroke: color, lw: 0.4 });
        // solco centrale e circonvoluzioni, in colore di fondo
        const g = { stroke: bg, lw: 0.9 };
        kit.path(`M ${cx - s * 0.05} ${cy - s * 0.7} C ${cx + s * 0.25} ${cy - s * 0.35} ${cx - s * 0.2} ${cy - s * 0.05} ${cx + s * 0.1} ${cy + s * 0.3}`, g);
        kit.path(`M ${cx - s * 0.7} ${cy - s * 0.1} C ${cx - s * 0.5} ${cy - s * 0.35} ${cx - s * 0.35} ${cy + s * 0.05} ${cx - s * 0.15} ${cy - s * 0.1}`, g);
        kit.path(`M ${cx - s * 0.6} ${cy + s * 0.3} C ${cx - s * 0.4} ${cy + s * 0.1} ${cx - s * 0.25} ${cy + s * 0.5} ${cx - s * 0.02} ${cy + s * 0.4}`, g);
        kit.path(`M ${cx + s * 0.3} ${cy - s * 0.5} C ${cx + s * 0.55} ${cy - s * 0.3} ${cx + s * 0.4} ${cy - s * 0.05} ${cx + s * 0.7} ${cy + s * 0.05}`, g);
        kit.path(`M ${cx + s * 0.35} ${cy + s * 0.3} C ${cx + s * 0.55} ${cy + s * 0.15} ${cx + s * 0.7} ${cy + s * 0.4} ${cx + s * 0.85} ${cy + s * 0.25}`, g);
    },

    drawDebuffTriangle(kit, idx, cx, cy, active, scale = 1) {
        const C = this.colors;
        const w = 38 * scale, h = 28.5 * scale;
        const up = idx % 2 === 0;
        const pts = up
            ? [[cx, cy - h / 2], [cx + w / 2, cy + h / 2], [cx - w / 2, cy + h / 2]]
            : [[cx - w / 2, cy - h / 2], [cx + w / 2, cy - h / 2], [cx, cy + h / 2]];
        kit.poly(pts, { fill: active ? C.ink : C.white, stroke: C.line, lw: 1.2 });
        this.drawGlyph(kit, idx, cx, cy + (up ? 4.2 : -3.6) * scale, 9.2 * scale, active ? C.white : C.ink, active ? C.ink : C.white);
    },

    /* ------------------------------------------------------------------
       4a. PAGINA 1 — identità, abilità, resistenze, salute
       ------------------------------------------------------------------ */
    drawPage1(kit, d, ctx) {
        const C = this.colors;
        const U = kit.U;
        const data = window.AevumData;
        const mid = (cy, size) => cy + (size * 0.33) / U;
        const inkLine = { stroke: C.line, lw: 1.5 };

        /* ----- Nome e livello ----- */
        kit.banner("Nome Personaggio", 28, 11, 200, 21);
        kit.poly([[14, 53], [24, 41], [303, 41], [312, 53], [303, 65], [24, 65]], { fill: C.white, ...inkLine });
        kit.path("M 250 41 L 240 53 L 250 65", { stroke: C.line, lw: 1.4 });
        kit.text("Livello", 281, 35, { f: "tr", size: 9, align: "center" });
        kit.text(d.name, 32, mid(53, 15), { f: "tb", size: 15, maxW: 200 });
        kit.text(d.level, 281, mid(53, 13), { f: "sb", size: 13, align: "center", maxW: 44 });

        /* ----- Specie, taglia, titolo ----- */
        kit.text("Specie:", 22, 82.5, { f: "tb", size: 9.5 });
        const speciesW = 22 + kit.w("Specie: ", "tb", 9.5);
        kit.text(this.pick(d.species_select, d.species_val), speciesW, 82.5, { f: "sb", size: 9.5, maxW: 150 - speciesW });
        kit.text("Taglia:", 154, 82.5, { f: "tb", size: 9.5 });
        kit.rrect(14, 84, 279, 80, { r: 14, ...inkLine });
        const title = this.sanitizeText(d.character_title);
        if (title) {
            ctx.leftovers.push(...kit.fitAndDraw([this.entry({ segs: [this.seg("Titolo: ", "tb", C.muted), this.seg(title, "si")] })], { x: 24, y: 92, w: 261, h: 64 }, { max: 10, min: 6.5 }).map((e) => ({ title: "Titolo", entries: [e] })));
        }

        /* ----- Origine ----- */
        kit.text("Origine:", 22, 179.5, { f: "tb", size: 9.5 });
        const originX = 22 + kit.w("Origine: ", "tb", 9.5);
        kit.text(this.pick(d.origin_select, d.origin_val), originX, 179.5, { f: "sb", size: 9.5, maxW: 285 - originX });
        kit.rrect(14, 182, 279, 138, { r: 14, ...inkLine });
        kit.text("Domanda del Musafir:", 24, 197, { f: "tr", size: 9.5 });
        kit.line(24, 199.5, 140, 199.5, { lw: 0.9 });
        const domanda = this.clean(d.origin_domanda).trim();
        if (domanda) {
            const left = kit.fitAndDraw([this.entry({ segs: [this.seg(domanda, "si")] })], { x: 24, y: 205, w: 262, h: 52 }, { max: 9, min: 6 });
            if (left.length) ctx.leftovers.push({ title: "Domanda del Musafir", entries: left });
        }
        kit.line(20, 259, 287, 259, { lw: 0.9 });
        kit.text("Competenza:", 24, 274, { f: "tr", size: 9.5 });
        kit.line(24, 276.5, 100, 276.5, { lw: 0.9 });

        /* ----- Vocazione e privilegi ----- */
        kit.text("Vocazione:", 22, 336.5, { f: "tb", size: 9.5 });
        const vocX = 22 + kit.w("Vocazione: ", "tb", 9.5);
        kit.text(this.pick(d.vocation_select, d.vocation_val), vocX, 336.5, { f: "sb", size: 9.5, maxW: 285 - vocX });
        kit.rrect(14, 338, 279, 132, { r: 14, ...inkLine });
        kit.text("Privilegi:", 24, 357, { f: "tr", size: 9.5 });
        kit.line(24, 359.5, 78, 359.5, { lw: 0.9 });
        const privilegi = this.clean(d.vocation_privilegi).trim();
        if (privilegi) {
            const left = kit.fitAndDraw([this.entry({ segs: [this.seg(privilegi)] })], { x: 24, y: 365, w: 262, h: 98 }, { max: 9, min: 6 });
            if (left.length) ctx.leftovers.push({ title: "Privilegi", entries: left });
        }

        /* ----- Clessidre ----- */
        kit.banner("Clessidre", 358, 5, 160, 27);
        kit.rrect(416, 44, 54, 7, { r: 2.5, fill: C.white, stroke: C.line, lw: 1.3 });
        kit.rrect(416, 102, 54, 7, { r: 2.5, fill: C.white, stroke: C.line, lw: 1.3 });
        kit.path("M 421 51 L 465 51 C 462 62 452 70 443 76.5 C 434 70 424 62 421 51 Z", { stroke: C.line, lw: 1.3 });
        kit.path("M 443 76.5 C 452 83 462 91 465 102 L 421 102 C 424 91 434 83 443 76.5 Z", { fill: C.line, stroke: C.line, lw: 1.3 });
        kit.text("Totali", 365, 66, { f: "tb", size: 11 });
        kit.text(d.cless_tot, 384, 92, { f: "sb", size: 15, align: "center", maxW: 44 });
        kit.text("Spesi", 473, 94, { f: "tb", size: 11 });
        kit.text(d.cless_spese, 491, 120, { f: "sb", size: 15, align: "center", maxW: 44 });

        /* ----- Ritratto ----- */
        kit.rect(314, 122, 222, 350, { stroke: C.line, lw: 1.6 });
        if (ctx.portrait) kit.imageContain(ctx.portrait, 318, 126, 214, 342);
        else kit.text("Immagine Personaggio", 425, 142, { f: "sr", size: 11, color: C.faint, align: "center" });

        /* ----- Movimento base ----- */
        kit.banner("", 382, 475, 96, 23);
        kit.text("MOVIMENTO", 430, 485, { f: "tr", size: 7.6, color: C.bannerText, align: "center" });
        kit.text("BASE", 430, 494.5, { f: "tr", size: 7.6, color: C.bannerText, align: "center" });
        kit.rrect(376, 507, 94, 34, { r: 10, fill: C.white, ...inkLine });
        kit.rrect(445, 506, 66, 35, { r: 9, fill: C.white, stroke: C.line, lw: 1.3 });
        kit.text("Temporaneo", 478, 516, { f: "tr", size: 7.2, align: "center", color: C.muted });
        kit.text(d.movimento_base, 410, mid(525, 13), { f: "sb", size: 13, align: "center", maxW: 56 });
        kit.text(d.movimento_att, 478, mid(530, 11), { f: "sb", size: 11, align: "center", maxW: 54 });

        /* ----- Abilità ----- */
        kit.banner("Abilità", 622, 8, 123, 22);
        ["D4", "D6", "D8", "D10", "D12"].forEach((lbl, i) => kit.text(lbl, 717 + i * 20, 49, { f: "tb", size: 7.2, align: "center" }));
        // [y casella, altezza, y prima riga, y ultima riga] misurati sul modello
        const catBoxes = [[55, 83, 70.5, 117.5], [143, 99, 157.5, 228], [247, 143, 261.5, 365.5], [392, 88, 407.5, 454.5]];
        Object.entries(data.SKILLS_BY_CATEGORY).forEach(([cat, skills], ci) => {
            const [by, bh, firstY, lastY] = catBoxes[ci] || [55, 83, 70, 118];
            kit.rrect(554, by, 254, bh, { r: 16, fill: C.white, ...inkLine });
            const name = cat.toUpperCase();
            kit.vtext(571, by + bh / 2, [{ t: name.slice(0, 3), f: "tr", size: 17 }, { t: name.slice(3), f: "tr", size: 11.5 }], C.ink, bh - 12);
            skills.forEach((sk, si) => {
                const y = skills.length === 1 ? (firstY + lastY) / 2 : firstY + (si * (lastY - firstY)) / (skills.length - 1);
                kit.text(sk.toUpperCase(), 592, mid(y, 8.2) + 4.3, { f: "tb", size: 8.2, maxW: 118 });
                const lvl = (d.skills && d.skills[sk]) || 0;
                for (let k = 0; k < 5; k++) kit.dice(k, 717 + k * 20, y, 13.5, { fill: lvl === k + 1 ? C.ink : C.white, stroke: C.line });
            });
        });

        /* ----- Resistenze ----- */
        kit.banner("Resistenze", 120, 487, 135, 24);
        data.RES_KEYS.forEach((key, i) => {
            const c = 558.3 + 65 * i;
            const row = (d.res && d.res[key]) || [];
            const nums = [0, 1, 2, 3].map((k) => this.toInt(row[k]));
            const total = nums.some((n) => n !== null) ? nums.reduce((a, n) => a + (n || 0), 0) : null;
            kit.poly([[14, c], [24, c - 13], [356, c - 13], [366, c], [356, c + 13], [24, c + 13]], { fill: C.white, stroke: C.line, lw: 1.4 });
            ["Base", "Armatura", "Maestria", "Alchimia"].forEach((lbl, k) => kit.text(lbl, [53, 112.5, 174, 228][k], c - 24, { f: "tr", size: 8, color: C.muted, align: "center" }));
            kit.shield(42, c, 54, 35, { fill: C.white, stroke: C.line });
            kit.shield(114, c, 28, 36, { fill: C.white, stroke: C.line });
            // pergamena
            kit.rect(157, c - 16, 30, 32, { fill: C.white, stroke: C.line, lw: 1.3 });
            kit.ellipse(172, c - 17, 16, 4, { fill: C.white, stroke: C.line, lw: 1.3 });
            kit.ellipse(172, c + 17, 16, 4, { fill: C.white, stroke: C.line, lw: 1.3 });
            // ampolla/sfera
            kit.ellipse(230, c, 14, 18, { fill: C.white, stroke: C.line });
            kit.poly([[218, c - 16], [224, c - 22], [229, c - 17], [223, c - 11]], { fill: C.white, stroke: C.line, lw: 1.1 });
            ["+", "+", "+"].forEach((s, k) => kit.text(s, [83, 143, 198][k], c + 6, { f: "sr", size: 17, align: "center" }));
            kit.text("=", 256, c + 6, { f: "sr", size: 17, align: "center" });
            kit.hexTall(282.5, c, 32.5, 35, { fill: C.white, stroke: C.line, lw: 1.5 });
            kit.text(key, 284, c - 20, { f: "tb", size: 15, align: "center" });
            kit.text("Spesi", 326, c - 19, { f: "tr", size: 8, color: C.muted, align: "center" });
            nums.forEach((n, k) => kit.text(n === null ? row[k] : String(n), [42, 114, 172, 230][k], mid(c + 1, 11), { f: "sb", size: 11, align: "center", maxW: k === 0 ? 40 : 20 }));
            if (total !== null) kit.text(String(total), 283, mid(c, 12), { f: "sb", size: 12, align: "center", maxW: 26 });
            kit.text(row[4], 328, mid(c, 11), { f: "sb", size: 11, align: "center", maxW: 44 });
        });

        /* ----- Salute mentale ----- */
        kit.banner("Salute Mentale", 530, 510, 190, 24);
        kit.text("PUNTI MENTE", 625, 551, { f: "tb", size: 10, align: "center" });
        const mMax = this.toInt(d.mind_max);
        const mCur = this.toInt(d.mind_curr);
        const mTotal = mMax !== null ? Math.max(mMax, 0) : 10;
        const mNow = mCur !== null ? Math.max(mCur, 0) : mTotal;
        if (mMax !== null || mCur !== null) kit.text(`${mCur ?? mNow} / ${mTotal}`, 712, 551, { f: "sb", size: 9.5, align: "center" });
        kit.poly([[443, 573], [453, 559.5], [745, 559.5], [745, 586.5], [453, 586.5]], { fill: C.bar });
        kit.rrect(742, 553, 66, 38, { r: 11, fill: C.bar });
        for (let i = 0; i < 10; i++) {
            const filled = i < mNow;
            kit.circle(472.5 + 27.4 * i, 573, 8.4, { fill: filled ? C.white : undefined, stroke: filled ? undefined : C.white, lw: 1.2 });
        }
        const bonusFilled = mTotal > 10 && mNow > 10;
        kit.text("Bonus Jawara", 778.5, 562.5, { f: "tr", size: 6.4, color: C.white, align: "center" });
        kit.circle(778.5, 576, 7.8, { fill: bonusFilled || mTotal <= 10 ? C.white : undefined, stroke: bonusFilled || mTotal <= 10 ? undefined : C.white, lw: 1.2 });

        /* ----- Scariche di follia ----- */
        kit.text("Grado", 436, 609, { f: "tr", size: 8, color: C.muted });
        kit.text("SCARICHE DI FOLLIA", 625, 610, { f: "tb", size: 10.5, align: "center" });
        const fixedMad = "Rilassati. Sei nelle mani del Giudice, ora";
        const mad = (d.madness_list || []).map((m) => this.clean(m).trim());
        const sixth = mad.some((m) => m === fixedMad);
        const grades = mad.filter((m) => m !== fixedMad).slice(0, 5);
        kit.rrect(436, 625, 379, 504, { r: 26, r2: 0, fill: C.white, ...inkLine });
        const mSep = [625, 700.5, 791.5, 897.5, 1003.5, 1127];   // righe del riquadro, misurate sul modello
        for (let i = 0; i < 5; i++) {
            if (i > 0) kit.line(437, mSep[i], 814, mSep[i], { lw: 1.4 });
            if (grades[i]) {
                const left = kit.fitAndDraw([this.entry({ segs: [this.seg(grades[i])] })], { x: 472, y: mSep[i] + 8, w: 334, h: mSep[i + 1] - mSep[i] - 14 }, { max: 9, min: 6 });
                if (left.length) ctx.leftovers.push({ title: `Scarica di Follia - Grado ${i + 1}`, entries: left });
            }
        }
        for (let i = 0; i < 5; i++) {
            const cy = mSep[i] + (i === 0 ? 7 : 9);
            kit.circle(451, cy, 14.5, { fill: C.white, stroke: C.line, lw: 1.3 });
            kit.text(String(i + 1), 451, cy + 6, { f: "tr", size: 17, align: "center" });
        }
        kit.path(kit.rrPath(436, 1127, 379, 31.5, 0, 15), { fill: C.bar });
        kit.hex(459, 1142.8, 42, { fill: C.white, stroke: C.bar, lw: 1 });
        this.drawBrain(kit, 459, 1140.2, 11.2, C.bar, C.white);
        kit.text("6 - FOLLIA", 494, 1149, { f: "tr", size: 16, color: C.white });
        if (sixth) kit.text(fixedMad, 808, 1147, { f: "ti", size: 8, color: C.white, align: "right", maxW: 190 });

        /* ----- Salute fisica ----- */
        kit.banner("Salute Fisica", 115, 784, 198, 22.5);
        kit.text("PUNTI CORPO", 214, 823.5, { f: "tb", size: 10.5, align: "center" });
        const legendX = [43, 102, 203, 265, 337];
        this.DEBUFF_ORDER.forEach((name, i) => {
            this.drawDebuffTriangle(kit, i, legendX[i], 837.5, false, 0.62);
            kit.text(name, legendX[i] + 11, 841.5, { f: "tr", size: 8, color: C.muted });
        });
        const filledBody = Math.max(0, parseInt(d.body_points, 10) || 0);
        const deb = d.debuffs_state || {};
        for (let r = 0; r < 5; r++) {
            const top = 851.5 + 53 * r;
            const cy = 864.5 + 53 * r;
            kit.rrect(18, top, 408, 47, { r: 16, r2: 12, fill: C.white, ...inkLine });
            kit.circle(27.5, top + 24, 13.5, { fill: C.white, stroke: C.line, lw: 1.3 });
            kit.text(String(r + 1), 27.5, top + 30, { f: "tr", size: 17, align: "center" });
            for (let k = 0; k < 10; k++) {
                const on = r * 10 + k + 1 <= filledBody;
                kit.hex(52.3 + 25.3 * k, cy, 26.5, { fill: on ? C.ink : C.white, stroke: C.line, lw: 1.2 });
            }
            for (let k = 0; k < 5; k++) this.drawDebuffTriangle(kit, k, 312 + 22.5 * k, top + 14.2, Boolean(deb[`r${r}_c${k}`]));
            kit.text("grado indebolimento", 48, top + 38.5, { f: "sr", size: 8.4, color: C.faint });
        }
        kit.path(kit.rrPath(14, 1127, 412, 31.5, 15, 0), { fill: C.bar });
        for (let k = 0; k < 10; k++) {
            const on = 50 + k + 1 <= filledBody;
            kit.hex(36.2 + 25.3 * k, 1142.8, 20, { fill: on ? C.white : undefined, stroke: on ? undefined : C.white, lw: 1.2 });
        }
        kit.text("6 - MORTE", 283, 1149, { f: "tr", size: 14, color: C.white });
        const dead = Boolean(deb.r5_skull);
        kit.hex(404, 1142.8, 44, { fill: dead ? C.ink : C.white, stroke: C.white, lw: dead ? 2 : 1 });
        this.drawGlyph(kit, 1, 404, 1141.5, 11, dead ? C.white : C.bar, dead ? C.ink : C.white);
    },

    /* ------------------------------------------------------------------
       4b. PAGINA 2 — armi, armatura, equipaggiamento, maestrie, reagenti, artifici
       ------------------------------------------------------------------ */
    // "Etichetta: valore" con filetto sotto il valore
    drawField(kit, label, value, x, y, w) {
        const C = this.colors;
        kit.text(label, x, y, { f: "tr", size: 8.5, color: C.muted });
        const lw = kit.w(label + " ", "tr", 8.5);
        kit.line(x + lw - 1, y + 2.2, x + w, y + 2.2, { color: C.faint, lw: 0.6 });
        kit.text(value, x + lw + 1, y - 0.5, { f: "sb", size: 9.5, maxW: w - lw - 2 });
    },

    drawWeapon(kit, d, prefix, label, box, ctx) {
        const C = this.colors;
        const v = (k) => this.sanitizeText(d[`${prefix}_${k}`]);
        kit.text(label.toUpperCase(), 40, box.y - 5, { f: "tb", size: 10.5 });
        kit.rrect(box.x, box.y, box.w, box.h, { r: 20, fill: C.white, stroke: C.line, lw: 1.6 });
        const px = box.x + 17;
        const pw = box.w - 34;
        const half = pw / 2 - 6;
        this.drawField(kit, "Nome:", v("name"), px, box.y + 25, pw - 88);
        kit.text("Integrità:", box.x + box.w - 58, box.y + 25, { f: "tr", size: 8.5, color: C.muted, align: "right" });
        kit.rrect(box.x + box.w - 54, box.y + 11, 38, 20, { r: 6, fill: C.white, stroke: C.line, lw: 1.1 });
        kit.text(v("integrity"), box.x + box.w - 35, box.y + 25, { f: "sb", size: 9.5, align: "center", maxW: 32 });
        this.drawField(kit, "Danno:", v("damage"), px, box.y + 47, half);
        this.drawField(kit, "Tipo:", v("type"), px + half + 12, box.y + 47, half);
        this.drawField(kit, "Gittata:", v("range"), px, box.y + 67, half);
        this.drawField(kit, "Critico:", v("crit"), px + half + 12, box.y + 67, half);
        [1, 2].forEach((n, i) => {
            const mx = px + i * (half + 12);
            kit.text(`Modifica ${n}:`, mx, box.y + 90, { f: "tr", size: 8.5, color: C.muted });
            const txt = this.clean(d[`${prefix}_mod${n}`]).trim();
            if (!txt) return;
            const left = kit.fitAndDraw([this.entry({ segs: [this.seg(txt)] })], { x: mx, y: box.y + 95, w: half, h: box.h - 95 - 14 }, { max: 8.5, min: 5.8 });
            if (left.length) ctx.leftovers.push({ title: `${label} - Modifica ${n}`, entries: left });
        });
    },

    drawArmorPart(kit, label, intVal, entries, geo, ctx, title) {
        const C = this.colors;
        const [boxY, boxH] = geo;
        kit.text(label.toUpperCase(), 463, boxY - 1.5, { f: "tb", size: 9 });
        kit.text("Integrità", 760, boxY - 3.5, { f: "tr", size: 9.5, color: C.muted, align: "right" });
        kit.rrect(767, boxY - 19, 38, 19, { r: 6, fill: C.white, stroke: C.line, lw: 1.2 });
        kit.text(intVal, 786, boxY - 5.5, { f: "sb", size: 9.5, align: "center", maxW: 32 });
        kit.rrect(453, boxY, 359, boxH, { r: 17, fill: C.white, stroke: C.line, lw: 1.6 });
        const left = kit.fitAndDraw(entries, { x: 466, y: boxY + 9, w: 333, h: boxH - 16 }, { max: 8.8, min: 5.8, gapY: 2 });
        if (left.length) ctx.leftovers.push({ title: `Armatura - ${title || label}`, entries: left });
    },

    accEntry(n, acc, eff) {
        const C = this.colors;
        const a = this.sanitizeText(acc);
        const e = this.sanitizeText(eff);
        if (!a && !e) return null;
        return this.entry({ segs: [this.seg(n ? `Acc. ${n}: ` : "Acc.: ", "tb", C.muted), this.seg(a || "-", "sb"), this.seg("   Effetto: ", "tb", C.muted), this.seg(e || "-")] });
    },

    drawPage2(kit, d, ctx) {
        const C = this.colors;
        const U = kit.U;
        const data = window.AevumData;
        const mid = (cy, size) => cy + (size * 0.33) / U;
        const v = (k) => this.sanitizeText(d[k]);

        /* ----- Armi e munizioni ----- */
        kit.banner("Armi", 107, 16, 170, 24);
        this.drawWeapon(kit, d, "w1", "Arma Principale", { x: 19, y: 72, w: 356, h: 178 }, ctx);
        this.drawWeapon(kit, d, "w2", "Arma Secondaria", { x: 19, y: 278, w: 356, h: 178 }, ctx);
        kit.text("MUNIZIONI", 40, 480.5, { f: "tb", size: 10.5 });
        kit.rrect(19, 484, 356, 65, { r: 18, fill: C.white, stroke: C.line, lw: 1.6 });
        const ammo = (d.ammo_list || []).map((a) => this.entry({ segs: [this.seg(this.sanitizeText(a.type) || "-", "sb"), this.seg(a.qty !== "" && a.qty != null ? `   x${this.sanitizeText(a.qty)}` : "", "sr", C.muted)] }));
        const ammoLeft = kit.fitAndDraw(ammo, { x: 33, y: 492, w: 328, h: 49 }, { max: 9, min: 5.8, cols: 2, gapY: 1.5 });
        if (ammoLeft.length) ctx.leftovers.push({ title: "Munizioni", entries: ammoLeft, cols: 2 });

        /* ----- Armatura ----- */
        kit.banner("Armatura", 554, 10, 138, 24);
        const parts = [
            ["Copricapo", "head", [57, 79]],
            ["Busto", "chest", [164, 79]],
            ["Bracciali", "arms", [271, 79]],
            ["Gambali", "legs", [379, 79]]
        ];
        parts.forEach(([label, key, geo]) => {
            const entries = [this.accEntry(1, d[`armor_${key}_acc1`], d[`armor_${key}_eff1`]), this.accEntry(2, d[`armor_${key}_acc2`], d[`armor_${key}_eff2`])].filter(Boolean);
            this.drawArmorPart(kit, label, v(`armor_${key}_int`), entries, geo, ctx);
        });
        const isCloak = d.armor_shield_cloak_type === "Cappa";
        const scEntries = [];
        if (isCloak) {
            scEntries.push(this.accEntry(1, d.armor_cloak_acc1, d.armor_cloak_eff1), this.accEntry(2, d.armor_cloak_acc2, d.armor_cloak_eff2));
        } else {
            const dmg = v("armor_sc_dmg"), tp = v("armor_sc_tp"), rng = v("armor_sc_rng");
            if (dmg || tp || rng) {
                scEntries.push(this.entry({ segs: [this.seg("Scudo   ", "tb"), this.seg("Danni: ", "tb", C.muted), this.seg(dmg || "-", "sb"), this.seg("   Tipo: ", "tb", C.muted), this.seg(tp || "-", "sb"), this.seg("   Portata: ", "tb", C.muted), this.seg(rng || "-", "sb")] }));
            }
            scEntries.push(this.accEntry(null, d.armor_sc_acc, d.armor_sc_eff));
        }
        this.drawArmorPart(kit, "Scudo/Cappa", v("armor_sc_int"), scEntries.filter(Boolean), [487, 64], ctx, isCloak ? "Cappa" : "Scudo");

        /* ----- Equipaggiamento e denaro ----- */
        kit.banner("Equipaggiamento", 116, 571, 174, 19);
        const pockets = [
            ["Tasca Laterale", "side", d.side_pocket_list, { x: 14, y: 605, w: 357, h: 52 }, 601],
            ["Tasca Centrale", "central", d.central_pocket_list, { x: 14, y: 675, w: 357, h: 152 }, 671]
        ];
        pockets.forEach(([label, kind, list, box, ly]) => {
            kit.text(label, 20, ly, { f: "tb", size: 9 });
            const sum = (list || []).reduce((a, it) => a + (parseFloat(it.enc) || 0), 0);
            const limit = data.POCKET_LIMITS[kind];
            kit.text(`Ingombro: ${sum} / ${limit}`, 365, ly, { f: "tr", size: 8.5, color: sum > limit ? C.ink : C.muted, align: "right" });
            kit.rrect(box.x, box.y, box.w, box.h, { r: 14, fill: C.white, stroke: C.line, lw: 1.5 });
            const entries = (list || []).map((it) => this.entry({ segs: [this.seg(this.sanitizeText(it.name) || "-"), this.seg(it.enc !== "" && it.enc != null ? `  (${this.sanitizeText(it.enc)})` : "", "sr", C.muted)] }));
            const left = kit.fitAndDraw(entries, { x: box.x + 12, y: box.y + 8, w: box.w - 24, h: box.h - 14 }, { max: 9, min: 5.8, cols: 2, gapY: 1.5 });
            if (left.length) ctx.leftovers.push({ title: label, entries: left, cols: 2 });
        });
        kit.rrect(38, 840, 105, 25, { r: 12, fill: C.white, stroke: C.line, lw: 1.4 });
        kit.text("DENARO", 84, mid(852.5, 12), { f: "tr", size: 12, align: "center" });
        [["Auri", d.auri, 128, 196, 165], ["Crune", d.crune, 193, 262, 227], ["Placche", d.placche, 259, 348, 299]].forEach(([lbl, val, x0, x1, lx]) => {
            kit.poly([[x0, 852], [x0 + 7, 843], [x1, 843], [x1, 861], [x0 + 7, 861]], { fill: C.white, stroke: C.line, lw: 1.3 });
            kit.text(lbl, lx, 841, { f: "tb", size: 8.5, align: "center" });
            kit.text(val, (x0 + x1) / 2 + 4, mid(852, 10), { f: "sb", size: 10, align: "center", maxW: x1 - x0 - 16 });
        });

        /* ----- Maestrie ----- */
        kit.banner("Maestrie", 541, 568, 149, 22);
        const masteries = d.mastery_list || [];
        const costSum = masteries.reduce((a, m) => a + (parseFloat(m.cost) || 0), 0);
        if (masteries.length) kit.text(`Totale Costo: ${costSum}`, 806, 586, { f: "tr", size: 8.5, color: C.muted, align: "right" });
        kit.rrect(397, 596, 415, 253, { r: 16, fill: C.white, stroke: C.line, lw: 1.6 });
        const masteryEntries = masteries.map((m) => this.masteryEntry(m));
        const mastLeft = kit.fitAndDraw(masteryEntries, { x: 410, y: 606, w: 390, h: 232 }, { max: 8.6, min: 5.8, gapY: 3.5 });
        if (mastLeft.length) ctx.leftovers.push({ title: "Maestrie", entries: mastLeft });

        /* ----- Borsa dei reagenti ----- */
        kit.banner("Borsa dei Reagenti", 118, 891, 177, 24);
        const reagents = d.reagents || [];
        const capRaw = d.reagent_max_cap_select === "custom" ? d.reagent_max_cap_custom : d.reagent_max_cap_select;
        const capNum = this.toInt(capRaw);
        const rSum = reagents.reduce((a, r) => a + (parseFloat(r.qty) || 0), 0);
        kit.text("Capienza", 341, 892, { f: "tb", size: 9, align: "center" });
        kit.rrect(312, 895, 59, 20, { r: 8, fill: C.white, stroke: C.line, lw: 1.3 });
        if (reagents.length || capNum !== null) kit.text(`${rSum} / ${capNum !== null ? capNum : "-"}`, 341.5, mid(905, 9.5), { f: "sb", size: 9.5, align: "center", maxW: 52 });
        kit.rrect(17, 921, 360, 232, { r: 15, fill: C.white, stroke: C.line, lw: 1.6 });
        kit.line(18, 940, 376, 940, { lw: 1.4 });
        kit.line(339, 921, 339, 1153, { lw: 1.4 });
        kit.text("reagenti alchemici / miscele", 203, 938, { f: "tb", size: 9.5, align: "center" });
        kit.text("q.ta", 358, 938, { f: "tb", size: 9.5, align: "center" });
        if (reagents.length) {
            const box = { x: 26, y: 945, w: 305, h: 203 };
            const entries = reagents.map((r) => this.entry({ segs: [this.seg(this.sanitizeText(r.name) || "-", "sr")] }));
            const res = kit.fit(entries, box, { max: 9, min: 5.8, gapY: 2.4 });
            kit.drawPacked(res, box);
            res.columns[0].items.forEach((it, i) => {
                const q = this.sanitizeText(reagents[i].qty);
                const y = box.y + it.y;
                kit.text(q, 358, y + kit.asc(res.size), { f: "sb", size: res.size, align: "center", maxW: 32 });
                if (i < res.columns[0].items.length - 1) kit.line(20, y + it.lines.reduce((a, l) => a + l.h, 0) + 1.2, 374, y + it.lines.reduce((a, l) => a + l.h, 0) + 1.2, { color: C.faint, lw: 0.4 });
            });
            if (res.leftover.length) ctx.leftovers.push({ title: "Borsa dei Reagenti", entries: res.leftover.map((i) => this.entry({ segs: [this.seg(this.sanitizeText(reagents[i].name) || "-"), this.seg(reagents[i].qty !== "" ? `   x${this.sanitizeText(reagents[i].qty)}` : "", "sr", C.muted)] })), cols: 2 });
        }

        /* ----- Artifici (elenco sintetico; il dettaglio è nelle pagine seguenti) ----- */
        kit.banner("Artifici", 548, 878, 142, 22);
        kit.text("Linea di Sangue", 415, 919, { f: "tb", size: 9 });
        kit.rrect(515, 904, 121, 21, { r: 8, fill: C.white, stroke: C.line, lw: 1.3 });
        kit.text(this.pick(d.artifice_bloodline, ""), 575.5, mid(914.5, 9.5), { f: "sb", size: 9.5, align: "center", maxW: 112 });
        kit.text("Artifici Sicuri LV.", 645, 919, { f: "tb", size: 9 });
        kit.rrect(750, 904, 60, 21, { r: 8, fill: C.white, stroke: C.line, lw: 1.3 });
        kit.text(d.artifice_safe_lv, 780, mid(914.5, 9.5), { f: "sb", size: 9.5, align: "center", maxW: 50 });
        kit.rrect(406, 930, 403, 218, { r: 15, fill: C.white, stroke: C.line, lw: 1.6 });
        kit.line(407, 950, 808, 950, { lw: 1.4 });
        kit.line(622, 930, 622, 1148, { lw: 1.4 });
        kit.line(648, 930, 648, 1148, { lw: 1.4 });
        kit.text("Nome Artificio", 515, 946.5, { f: "tb", size: 9.5, align: "center" });
        kit.text("LV.", 635, 946.5, { f: "tb", size: 9.5, align: "center" });
        kit.text("Reagenti Alchemici", 728, 946.5, { f: "tb", size: 9.5, align: "center" });
        this.drawArtificeTable(kit, d.artifices || [], { x: 406, y: 953, h: 191 });
    },

    masteryEntry(m) {
        const C = this.colors;
        const name = this.sanitizeText(m.name) || "(senza nome)";
        const type = this.sanitizeText(m.type);
        const cost = this.sanitizeText(m.cost);
        const path = this.sanitizeText(m.path);
        const effect = this.clean(m.effect).trim();
        const paras = [{ segs: [this.seg(name, "sb"), this.seg(type ? `  [${type}]` : "", "si", C.muted), this.seg(cost ? `   Costo: ${cost}` : "", "sr", C.muted), this.seg(path ? `   ${path}` : "", "si", C.muted)] }];
        if (effect) paras.push({ segs: [this.seg(effect)], indent: 7 });
        return this.entry(...paras);
    },

    drawArtificeTable(kit, arts, box) {
        const C = this.colors;
        if (!arts.length) return;
        const cols = { name: { x: box.x + 8, w: 207 }, lv: { cx: 635 }, reag: { x: 653, w: 150 } };
        const layout = (size, limitH) => {
            const rows = [];
            let y = 0;
            for (let i = 0; i < arts.length; i++) {
                const a = arts[i];
                const nl = kit.wrap([this.seg(this.sanitizeText(a.name) || "(senza nome)", "sb")], size, cols.name.w);
                const rl = kit.wrap([this.seg(this.sanitizeText(a.reagents) || "-", "sr")], size, cols.reag.w);
                const h = Math.max(nl.length, rl.length) * kit.lh(size) + 4;
                if (y + h > limitH) break;
                rows.push({ a, nl, rl, y, h });
                y += h;
            }
            return rows;
        };
        let size = 8.6;
        let rows = layout(size, box.h);
        while (rows.length < arts.length && size > 5.8) {
            size -= 0.4;
            rows = layout(size, box.h);
        }
        const hidden = arts.length - rows.length;
        if (hidden > 0) rows = layout(size, box.h - 11);
        rows.forEach((r, i) => {
            const y = box.y + r.y;
            if (i > 0) kit.line(407, y, 808, y, { color: C.faint, lw: 0.5 });
            r.nl.forEach((runs, k) => kit.drawRuns(runs, cols.name.x, y + 2 + kit.asc(size) + k * kit.lh(size), size));
            r.rl.forEach((runs, k) => kit.drawRuns(runs, cols.reag.x, y + 2 + kit.asc(size) + k * kit.lh(size), size));
            kit.text(r.a.level, cols.lv.cx, y + 2 + kit.asc(size), { f: "sb", size, align: "center", maxW: 22 });
        });
        const remaining = arts.length - rows.length;
        if (remaining > 0) kit.text(`+ altri ${remaining} nel dettaglio (pagine seguenti)`, 802, 1143, { f: "si", size: 7.5, color: C.muted, align: "right" });
    },

    /* ------------------------------------------------------------------
       5. PAGINE AGGIUNTIVE
          - continuazioni: ciò che non entra nei riquadri delle pagine 1-2
          - artifici e miscele a tessere (come nella scheda dell'app)
          - note
       ------------------------------------------------------------------ */
    buildTile(kit, art, w) {
        const C = this.colors;
        const pad = 9;
        const iw = w - pad * 2;
        const rows = [];
        const isMixture = art.kind === "mixture";
        const name = this.sanitizeText(art.name) || (isMixture ? "Miscela senza nome" : "Artificio senza nome");

        // intestazione: nome + etichette (livello, tipo speciale, celato)
        const nameLines = kit.wrap([this.seg(name, "sb")], 10.5, iw);
        const chips = [isMixture ? "Miscela" : "Artificio"];
        if (art.level) chips.push(`LV. ${this.sanitizeText(art.level)}`);
        if (art.special_type === "special_reagent") chips.push("Reagente Speciale");
        else if (art.special_type === "artifact") chips.push("Artefatto");
        if (art.is_concealed) chips.push("Celato");
        const nameH = nameLines.length * kit.lh(10.5);
        rows.push({
            h: nameH + (chips.length ? 16 : 0) + 3,
            draw: (x, y) => {
                nameLines.forEach((runs, k) => kit.drawRuns(runs, x, y + kit.asc(10.5) + k * kit.lh(10.5), 10.5));
                let cx = x;
                const cy = y + nameH + 2;
                chips.forEach((c) => {
                    const tw = kit.w(c, "tb", 6.8) + 9;
                    kit.rrect(cx, cy, tw, 11.5, { r: 5.5, fill: C.chipBg, stroke: C.faint, lw: 0.6 });
                    kit.text(c, cx + tw / 2, cy + 8.2, { f: "tb", size: 6.8, align: "center" });
                    cx += tw + 4;
                });
            }
        });

        // dati tecnici in due colonne
        const meta = [
            ["Tempo di Creazione", art.creation_time], ["Manifestazione", art.manifestation],
            ["Esaurimento", art.exhaustion], ["Catalizzatore (PC/PM)", art.catalyst],
            ["Reagenti Alchemici", art.reagents], ["Contenitore", art.container]
        ];
        const colW = (iw - 10) / 2;
        for (let i = 0; i < meta.length; i += 2) {
            const cells = [meta[i], meta[i + 1]].map(([label, val]) => ({ label, lines: kit.wrap([this.seg(this.sanitizeText(val) || "-")], 8, colW) }));
            const h = Math.max(...cells.map((c) => 10 + c.lines.length * kit.lh(8))) + 3;
            rows.push({
                h,
                draw: (x, y) => cells.forEach((c, k) => {
                    const cx = x + k * (colW + 10);
                    kit.text(c.label.toUpperCase(), cx, y + 6.2, { f: "tb", size: 6.2, color: C.muted, maxW: colW });
                    c.lines.forEach((runs, n) => kit.drawRuns(runs, cx, y + 10 + kit.asc(8) + n * kit.lh(8), 8));
                })
            });
        }

        // descrizione dell'effetto
        const desc = this.clean(art.description).trim();
        if (desc) {
            rows.push({ h: 6, draw: (x, y) => kit.line(x, y + 2, x + iw, y + 2, { color: C.faint, lw: 0.6 }) });
            kit.wrap([this.seg(desc)], 8.2, iw).forEach((runs) => rows.push({ h: kit.lh(8.2), draw: (x, y) => kit.drawRuns(runs, x, y + kit.asc(8.2), 8.2) }));
        }

        // incrementi alchemici
        (art.increments || []).forEach((inc) => {
            const cost = this.sanitizeText(inc.cost);
            rows.push({ h: 6, draw: () => {} });
            rows.push({
                h: kit.lh(7),
                draw: (x, y) => {
                    kit.rect(x - 4.5, y - 0.5, 1.6, kit.lh(7) + 1, { fill: C.accent });
                    kit.text("INCREMENTO ALCHEMICO" + (cost ? `  -  Costo: ${cost}` : ""), x, y + kit.asc(7), { f: "tb", size: 7, color: C.muted, maxW: iw });
                }
            });
            kit.wrap([this.seg(this.clean(inc.effect).trim())], 8, iw - 2).forEach((runs) => rows.push({
                h: kit.lh(8),
                draw: (x, y) => {
                    kit.rect(x - 4.5, y - 0.5, 1.6, kit.lh(8) + 1, { fill: C.accent });
                    kit.drawRuns(runs, x, y + kit.asc(8), 8);
                }
            }));
        });
        return { rows, pad };
    },

    drawFlowPages(kit, d, ctx, cfg) {
        const C = this.colors;
        const F = this.layout.flow;
        const W = F.right - F.left;
        const pageH = F.bottom - F.top;
        let started = false;
        const flow = { y: F.top };
        const newPage = () => {
            kit.newPage();
            flow.y = F.top;
            started = true;
        };
        const ensure = (h) => {
            if (!started || flow.y + h > F.bottom) newPage();
        };
        const section = (title) => {
            ensure(90);   // il titolo non resta mai solo in fondo alla pagina
            const bw = Math.max(190, kit.w(title.toUpperCase(), "tr", 13) + 70);
            kit.banner(title, F.left + (W - bw) / 2, flow.y, bw, 24);
            flow.y += 36;
        };

        // elenco di entry (testo con stili) in 1 o più colonne, con cambio pagina
        const drawEntries = (entries, cols = 1, size = 9) => {
            const gap = 12;
            const cw = (W - gap * (cols - 1)) / cols;
            for (let i = 0; i < entries.length; i += cols) {
                const group = entries.slice(i, i + cols).map((e) => kit.layoutEntry(e, size, cw));
                const h = Math.max(...group.map((g) => g.h));
                if (h <= pageH) {
                    ensure(h + 4);
                    group.forEach((g, c) => {
                        let y = flow.y;
                        g.lines.forEach((ln) => {
                            kit.drawRuns(ln.runs, F.left + c * (cw + gap) + ln.indent, y + kit.asc(ln.size), ln.size);
                            y += ln.h;
                        });
                    });
                    flow.y += h + 5;
                } else {
                    group.forEach((g) => g.lines.forEach((ln) => {
                        ensure(ln.h);
                        kit.drawRuns(ln.runs, F.left + ln.indent, flow.y + kit.asc(ln.size), ln.size);
                        flow.y += ln.h;
                    }));
                    flow.y += 5;
                }
            }
        };

        // riquadro con contenuto a righe che può continuare sulla pagina dopo
        const drawLinesBoxed = (lines, size, opts = {}) => {
            const lh = kit.lh(size);
            let idx = 0;
            while (idx < lines.length) {
                ensure(lh + 16);
                let h = 8;
                const start = idx;
                while (idx < lines.length && flow.y + h + lh + 8 <= F.bottom) {
                    h += lh;
                    idx++;
                }
                if (idx === start) {
                    newPage();
                    continue;
                }
                const boxH = h + 8;
                kit.rrect(F.left, flow.y, W, boxH, { r: 10, fill: C.white, stroke: C.line, lw: 1.3 });
                for (let k = start; k < idx; k++) {
                    const y = flow.y + 8 + (k - start) * lh;
                    if (lines[k].length) kit.drawRuns(lines[k], F.left + 12, y + kit.asc(size), size);
                }
                flow.y += boxH + 10;
                if (idx < lines.length) newPage();
            }
        };

        /* ----- continuazioni ----- */
        ctx.leftovers.forEach((lo) => {
            section(`${lo.title} - continua`);
            drawEntries(lo.entries, lo.cols || 1, 9);
            flow.y += 6;
        });

        /* ----- artifici e miscele ----- */
        const arts = d.artifices || [];
        if (cfg.sections.artificeTiles && arts.length) {
            section("Artifici e Miscele");
            const gap = 12;
            const tw = (W - gap) / 2;
            const frame = (x, y, w, h) => kit.rrect(x, y, w, h, { r: 8, fill: C.tileBg, stroke: C.muted, lw: 1 });
            const total = (t) => t.rows.reduce((a, r) => a + r.h, 0) + t.pad * 2;
            let i = 0;
            while (i < arts.length) {
                const A = this.buildTile(kit, arts[i], tw);
                const B = arts[i + 1] ? this.buildTile(kit, arts[i + 1], tw) : null;
                const hA = total(A);
                const hB = B ? total(B) : 0;
                if (hA <= pageH && hB <= pageH) {
                    const h = Math.max(hA, hB);
                    ensure(h);
                    [[A, 0], [B, 1]].forEach(([t, c]) => {
                        if (!t) return;
                        const x = F.left + c * (tw + gap);
                        frame(x, flow.y, tw, h);
                        let y = flow.y + t.pad;
                        t.rows.forEach((r) => {
                            r.draw(x + t.pad, y);
                            y += r.h;
                        });
                    });
                    flow.y += h + 10;
                    i += B ? 2 : 1;
                } else {
                    // tessera molto lunga: larghezza piena, spezzata fra più pagine
                    const T = this.buildTile(kit, arts[i], W);
                    let idx = 0;
                    while (idx < T.rows.length) {
                        ensure(T.rows[idx].h + T.pad * 2);
                        let h = T.pad;
                        const start = idx;
                        while (idx < T.rows.length && flow.y + h + T.rows[idx].h + T.pad <= F.bottom) {
                            h += T.rows[idx].h;
                            idx++;
                        }
                        if (idx === start) {
                            if (flow.y === F.top) idx++;
                            else {
                                newPage();
                                continue;
                            }
                            h += T.rows[start].h;
                        }
                        frame(F.left, flow.y, W, h + T.pad);
                        let y = flow.y + T.pad;
                        for (let k = start; k < idx; k++) {
                            T.rows[k].draw(F.left + T.pad, y);
                            y += T.rows[k].h;
                        }
                        flow.y += h + T.pad + 10;
                        if (idx < T.rows.length) newPage();
                    }
                    i += 1;
                }
            }
            flow.y += 4;
        }

        /* ----- note ----- */
        if (cfg.sections.notes) {
            section("Note");
            const text = this.clean(d.note).trim();
            if (text) {
                const lines = kit.wrap([this.seg(text)], 9, W - 24);
                drawLinesBoxed(lines, 9);
            } else {
                // riquadro vuoto con righe guida, da compilare a mano
                const lh = kit.lh(9) * 1.25;
                const n = Math.max(6, Math.min(16, Math.floor((F.bottom - flow.y - 20) / lh)));
                ensure(n * lh + 16);
                const boxH = n * lh + 10;
                kit.rrect(F.left, flow.y, W, boxH, { r: 10, fill: C.white, stroke: C.line, lw: 1.3 });
                for (let k = 1; k <= n - 1; k++) kit.line(F.left + 12, flow.y + 6 + k * lh, F.right - 12, flow.y + 6 + k * lh, { color: C.faint, lw: 0.5 });
                flow.y += boxH + 10;
            }
        }
    },

    drawFooters(kit, pdfDoc, d) {
        const pages = pdfDoc.getPages();
        const name = this.sanitizeText(d.name) || "Scheda PG";
        pages.forEach((p, i) => {
            if (i < 2) return;
            kit.page = p;
            kit.text(`${name}  \xB7  \xC6vum: I Frammenti dell'Anima  \xB7  pag. ${i + 1} / ${pages.length}`, this.layout.designW / 2, this.layout.flow.footerY, { f: "tr", size: 8, color: this.colors.muted, align: "center" });
        });
    },

    /* ------------------------------------------------------------------
       RITRATTO: JPEG/PNG diretti; altri formati convertiti in PNG
       ------------------------------------------------------------------ */
    async loadPortrait(pdfDoc, dataUrl) {
        if (!dataUrl || !String(dataUrl).startsWith("data:image/")) return null;
        try {
            const isPng = dataUrl.startsWith("data:image/png");
            const isJpg = /^data:image\/jpe?g/.test(dataUrl);
            if (isPng || isJpg) {
                const bytes = await fetch(dataUrl).then((r) => r.arrayBuffer());
                return isPng ? await pdfDoc.embedPng(bytes) : await pdfDoc.embedJpg(bytes);
            }
            const png = await new Promise((resolve, reject) => {
                const img = new Image();
                img.onload = () => {
                    const c = document.createElement("canvas");
                    c.width = img.naturalWidth;
                    c.height = img.naturalHeight;
                    c.getContext("2d").drawImage(img, 0, 0);
                    resolve(c.toDataURL("image/png"));
                };
                img.onerror = reject;
                img.src = dataUrl;
            });
            return await pdfDoc.embedPng(await fetch(png).then((r) => r.arrayBuffer()));
        } catch (err) {
            console.warn("Ritratto non incluso nel PDF:", err);
            return null;
        }
    },

    /* ------------------------------------------------------------------
       6. ESPORTAZIONE
       ------------------------------------------------------------------ */
    async export(d, overrideOptions = null) {
        if (!window.PDFLib) {
            if (window.AevumApp) window.AevumApp.showToast("Libreria pdf-lib non caricata.", "error");
            return;
        }
        const cfg = {
            ...this.config,
            ...(overrideOptions || {}),
            sections: { ...this.config.sections, ...((overrideOptions && overrideOptions.sections) || {}) }
        };

        try {
            const { PDFDocument, StandardFonts } = window.PDFLib;
            const pdfDoc = await PDFDocument.create();
            const fonts = {
                sr: await pdfDoc.embedFont(StandardFonts.Helvetica),
                sb: await pdfDoc.embedFont(StandardFonts.HelveticaBold),
                si: await pdfDoc.embedFont(StandardFonts.HelveticaOblique),
                tr: await pdfDoc.embedFont(StandardFonts.TimesRoman),
                tb: await pdfDoc.embedFont(StandardFonts.TimesRomanBold),
                ti: await pdfDoc.embedFont(StandardFonts.TimesRomanItalic)
            };
            const kit = this.createKit(pdfDoc, fonts);
            const ctx = { leftovers: [], portrait: await this.loadPortrait(pdfDoc, d.portrait) };

            kit.newPage();
            this.drawPage1(kit, d, ctx);
            kit.newPage();
            this.drawPage2(kit, d, ctx);
            this.drawFlowPages(kit, d, ctx, cfg);
            this.drawFooters(kit, pdfDoc, d);

            pdfDoc.setTitle(`${this.sanitizeText(d.name) || "Scheda PG"} - Aevum`);
            pdfDoc.setCreator("Aevum Gestore");

            const outBytes = await pdfDoc.save();
            const blob = new Blob([outBytes], { type: "application/pdf" });
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            const safeName = (d.name || "Scheda_PG").replace(/[^\w\-]+/g, "_");
            a.href = url;
            a.download = `${safeName}_Aevum.pdf`;
            document.body.appendChild(a);
            a.click();
            a.remove();
            setTimeout(() => URL.revokeObjectURL(url), 1500);
        } catch (err) {
            console.error(err);
            if (window.AevumApp) window.AevumApp.showToast(`Errore export PDF: ${err.message}`, "error");
        }
    }
};
