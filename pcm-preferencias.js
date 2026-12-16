/**
 * PCM Cepêra — Motor Global Padronizado de Preferências & Espaço do Usuário
 * Único ponto de verdade para TODOS os módulos da Central PCM Cepêra:
 * - Tema Visual (Claro Padrão, Branco Sólido, Escuro Industrial, Alto Contraste)
 * - Modo Tela Leve / Tablet (Alta Performance — Atalho Alt + T)
 * - Cor de Destaque (Accent Color — 5 cores oficiais PCM Cepêra)
 * - Acessibilidade & Leitura (Texto A- / Padrão / A+ / Extra)
 * - Sincronização em tempo real entre Portal (index.html) e todos os módulos
 *   via localStorage (cepera_prefs_<user> / cepera_prefs_guest), evento storage e postMessage.
 */
(function initPcmPreferenciasGlobal() {
    if (window.__PCM_PREFS_GLOBAL_INIT__) return;
    window.__PCM_PREFS_GLOBAL_INIT__ = true;

    const DEFAULTS = {
        tema: "padrao",
        accent: "#0284c7",
        tabletMode: false,
        fontLevel: 0
    };

    const FONT_SIZES = { "-1": "14px", "0": "16px", "1": "18px", "2": "20px" };
    const FONT_SCALES = { "-1": "0.9", "0": "1", "1": "1.12", "2": "1.24" };

    const ACCENTS = [
        { hex: "#0284c7", nome: "Azul" },
        { hex: "#dc2626", nome: "Cepêra" },
        { hex: "#059669", nome: "Esmeralda" },
        { hex: "#4f46e5", nome: "Índigo" },
        { hex: "#0f172a", nome: "Grafite" }
    ];

    const TEMAS = [
        { id: "padrao", label: "Claro Padrão" },
        { id: "solido", label: "Branco Sólido" },
        { id: "dark", label: "Escuro Industrial" },
        { id: "contraste", label: "Alto Contraste" }
    ];

    function safeGet(key) {
        try { return localStorage.getItem(key); } catch (_) { return null; }
    }
    function safeSet(key, val) {
        try { localStorage.setItem(key, val); } catch (_) {}
    }

    function lerUsuarioSessao() {
        const chaves = ["cepera_central_session", "cepera_session", "cepera_user"];
        for (const k of chaves) {
            try {
                const raw = localStorage.getItem(k) || sessionStorage.getItem(k);
                if (!raw) continue;
                const obj = JSON.parse(raw);
                const u = String(obj?.user || obj?.login || obj?.email || obj?.username || "").trim();
                if (u) return { user: u, nome: String(obj?.nome || obj?.name || u).trim() };
            } catch (_) {}
        }
        return null;
    }

    function getChavePrefsUsuario() {
        const s = lerUsuarioSessao();
        return s?.user ? ("cepera_prefs_" + s.user) : "cepera_prefs_guest";
    }

    function normalizarPrefs(raw) {
        const obj = (raw && typeof raw === "object") ? raw : {};
        let tema = String(obj.tema || DEFAULTS.tema).toLowerCase();
        if (tema === "solid") tema = "solido";
        if (tema === "high-contrast") tema = "contraste";
        if (!["padrao", "solido", "dark", "contraste"].includes(tema)) tema = "padrao";
        const fl = Math.max(-1, Math.min(2, Number(obj.fontLevel ?? 0) || 0));
        return {
            ...obj,
            tema,
            accent: String(obj.accent || DEFAULTS.accent),
            tabletMode: Boolean(obj.tabletMode),
            fontLevel: fl
        };
    }

    function carregarPrefsDoStorage() {
        const kUser = getChavePrefsUsuario();
        const s = lerUsuarioSessao();
        const candidatos = [
            safeGet(kUser),
            s?.user ? safeGet("cepera_portal_prefs_" + s.user) : null,
            safeGet("cepera_prefs_guest")
        ];
        for (const raw of candidatos) {
            if (!raw) continue;
            try {
                const parsed = JSON.parse(raw);
                if (parsed && typeof parsed === "object") {
                    return normalizarPrefs(parsed);
                }
            } catch (_) {}
        }
        return { ...DEFAULTS };
    }

    let prefsAtuais = carregarPrefsDoStorage();

    function injetarEstilosGlobaisPrefs() {
        if (document.getElementById("pcmGlobalPrefsStyles")) return;
        const style = document.createElement("style");
        style.id = "pcmGlobalPrefsStyles";
        style.textContent = `
            #pcmGlobalPrefsModal {
                position: fixed;
                inset: 0;
                z-index: 99990;
                background: rgba(15, 23, 42, 0.62);
                backdrop-filter: blur(4px);
                -webkit-backdrop-filter: blur(4px);
                display: flex;
                align-items: center;
                justify-content: center;
                padding: 16px;
                font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
            }
            #pcmGlobalPrefsModal[hidden] { display: none !important; }
            #pcmGlobalPrefsModal .pcm-pref-card {
                width: 100%;
                max-width: 560px;
                max-height: 92vh;
                background: #ffffff;
                color: #0f172a;
                border-radius: 24px;
                border: 1px solid #e2e8f0;
                box-shadow: 0 25px 60px -15px rgba(15, 23, 42, 0.35);
                display: flex;
                flex-direction: column;
                overflow: hidden;
            }
            #pcmGlobalPrefsModal .pcm-pref-head {
                padding: 18px 24px;
                border-bottom: 1px solid #e2e8f0;
                background: #f8fafc;
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 12px;
            }
            #pcmGlobalPrefsModal .pcm-pref-kicker {
                display: block;
                font-size: 10px;
                font-weight: 800;
                letter-spacing: 0.12em;
                text-transform: uppercase;
                color: var(--accent, #0284c7);
            }
            #pcmGlobalPrefsModal .pcm-pref-title {
                margin: 2px 0 0;
                font-size: 17px;
                font-weight: 800;
                color: #0f172a;
                line-height: 1.25;
            }
            #pcmGlobalPrefsModal .pcm-pref-close {
                width: 36px;
                height: 36px;
                border-radius: 999px;
                border: 1px solid #cbd5e1;
                background: #ffffff;
                color: #475569;
                font-weight: 800;
                font-size: 14px;
                cursor: pointer;
                display: flex;
                align-items: center;
                justify-content: center;
                flex-shrink: 0;
            }
            #pcmGlobalPrefsModal .pcm-pref-close:hover { background: #f1f5f9; color: #0f172a; }
            #pcmGlobalPrefsModal .pcm-pref-body {
                padding: 20px 24px;
                overflow-y: auto;
                display: flex;
                flex-direction: column;
                gap: 18px;
                font-size: 13px;
            }
            #pcmGlobalPrefsModal .pcm-pref-box {
                padding: 14px 16px;
                border-radius: 16px;
                background: #f8fafc;
                border: 1px solid #e2e8f0;
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 14px;
            }
            #pcmGlobalPrefsModal .pcm-pref-label {
                display: block;
                font-size: 11px;
                font-weight: 800;
                text-transform: uppercase;
                letter-spacing: 0.06em;
                color: #64748b;
                margin-bottom: 8px;
            }
            #pcmGlobalPrefsModal .pcm-pref-grid-4 {
                display: grid;
                grid-template-columns: repeat(2, minmax(0, 1fr));
                gap: 8px;
            }
            @media (min-width: 520px) {
                #pcmGlobalPrefsModal .pcm-pref-grid-4 { grid-template-columns: repeat(4, minmax(0, 1fr)); }
            }
            #pcmGlobalPrefsModal .pcm-pref-grid-5 {
                display: grid;
                grid-template-columns: repeat(5, minmax(0, 1fr));
                gap: 8px;
            }
            #pcmGlobalPrefsModal .pcm-pref-grid-3 {
                display: grid;
                grid-template-columns: repeat(3, minmax(0, 1fr));
                gap: 8px;
            }
            #pcmGlobalPrefsModal .pcm-pref-btn {
                padding: 10px 8px;
                border-radius: 12px;
                border: 1.5px solid #cbd5e1;
                background: #ffffff;
                color: #334155;
                font-size: 12px;
                font-weight: 800;
                cursor: pointer;
                text-align: center;
                transition: transform 0.12s ease, border-color 0.12s ease, background 0.12s ease;
            }
            #pcmGlobalPrefsModal .pcm-pref-btn:hover { background: #f1f5f9; }
            #pcmGlobalPrefsModal .pcm-pref-btn.is-active {
                background: #0f172a;
                color: #ffffff;
                border-color: #0f172a;
            }
            #pcmGlobalPrefsModal .pcm-pref-toggle {
                padding: 9px 14px;
                border-radius: 12px;
                border: none;
                font-size: 11px;
                font-weight: 800;
                cursor: pointer;
                flex-shrink: 0;
                background: #e2e8f0;
                color: #1e293b;
            }
            #pcmGlobalPrefsModal .pcm-pref-toggle.is-on {
                background: #059669;
                color: #ffffff;
            }
            #pcmGlobalPrefsModal .pcm-pref-accent {
                padding: 10px 4px;
                border-radius: 12px;
                border: 2px solid transparent;
                color: #ffffff;
                font-size: 11px;
                font-weight: 800;
                cursor: pointer;
                text-align: center;
            }
            #pcmGlobalPrefsModal .pcm-pref-accent.is-active {
                box-shadow: 0 0 0 2px #ffffff, 0 0 0 4px #0f172a;
                transform: scale(1.03);
            }
            #pcmGlobalPrefsModal .pcm-pref-foot {
                padding: 14px 24px;
                border-top: 1px solid #e2e8f0;
                background: #f8fafc;
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 10px;
                flex-wrap: wrap;
            }
            #pcmGlobalPrefsModal .pcm-pref-done {
                padding: 9px 22px;
                border-radius: 999px;
                border: none;
                background: #0f172a;
                color: #ffffff;
                font-size: 12px;
                font-weight: 800;
                cursor: pointer;
            }
            #pcmGlobalPrefsModal .pcm-pref-reset {
                padding: 7px 12px;
                border-radius: 10px;
                border: 1px solid #cbd5e1;
                background: #ffffff;
                color: #475569;
                font-size: 11px;
                font-weight: 700;
                cursor: pointer;
            }
            #pcmGlobalPrefsModal .pcm-pref-reset:hover { background: #fee2e2; color: #b91c1c; border-color: #fecaca; }

            /* Tema Escuro no próprio modal global */
            body.theme-dark #pcmGlobalPrefsModal .pcm-pref-card {
                background: #0f172a;
                color: #f8fafc;
                border-color: #334155;
            }
            body.theme-dark #pcmGlobalPrefsModal .pcm-pref-head,
            body.theme-dark #pcmGlobalPrefsModal .pcm-pref-foot,
            body.theme-dark #pcmGlobalPrefsModal .pcm-pref-box {
                background: #1e293b;
                border-color: #334155;
            }
            body.theme-dark #pcmGlobalPrefsModal .pcm-pref-title { color: #f8fafc; }
            body.theme-dark #pcmGlobalPrefsModal .pcm-pref-close,
            body.theme-dark #pcmGlobalPrefsModal .pcm-pref-btn,
            body.theme-dark #pcmGlobalPrefsModal .pcm-pref-reset {
                background: #0f172a;
                color: #e2e8f0;
                border-color: #475569;
            }
            body.theme-dark #pcmGlobalPrefsModal .pcm-pref-btn.is-active {
                background: var(--accent, #0284c7);
                border-color: var(--accent, #0284c7);
                color: #ffffff;
            }
            body.theme-dark #pcmGlobalPrefsModal .pcm-pref-done {
                background: var(--accent, #0284c7);
                color: #ffffff;
            }

            /* Suporte universal para Modo Tablet (Alta Performance) */
            body.tablet-mode *, body.tablet-mode *::before, body.tablet-mode *::after {
                backdrop-filter: none !important;
                -webkit-backdrop-filter: none !important;
                transition-duration: 0.05s !important;
            }
        `;
        document.head.appendChild(style);
    }

    function criarModalGlobalSeNecessario() {
        let modal = document.getElementById("pcmGlobalPrefsModal");
        if (modal) return modal;
        injetarEstilosGlobaisPrefs();
        modal = document.createElement("div");
        modal.id = "pcmGlobalPrefsModal";
        modal.setAttribute("role", "dialog");
        modal.setAttribute("aria-modal", "true");
        modal.hidden = true;
        modal.innerHTML = `
            <div class="pcm-pref-card" onclick="event.stopPropagation()">
                <div class="pcm-pref-head">
                    <div>
                        <span class="pcm-pref-kicker">Preferências Sincronizadas • Toda a Central PCM</span>
                        <h2 class="pcm-pref-title">Preferências &amp; Espaço do Usuário</h2>
                    </div>
                    <button type="button" class="pcm-pref-close" onclick="window.fecharPreferenciasPCM()" aria-label="Fechar">✕</button>
                </div>
                <div class="pcm-pref-body">
                    <div class="pcm-pref-box">
                        <div>
                            <div style="font-weight:800;font-size:13.5px;">Modo Tela Leve / Tablet (Alta Performance)</div>
                            <div style="font-size:11.5px;color:#64748b;margin-top:2px;">Remove desfoque (blur), sombras pesadas e animações para deixar a tela leve em tablets e PCs (Atalho: <strong>Alt + T</strong>).</div>
                        </div>
                        <button type="button" id="pcmPrefBtnTablet" class="pcm-pref-toggle" onclick="window.toggleModoTablet()">DESATIVADO</button>
                    </div>

                    <div>
                        <span class="pcm-pref-label">Tema Visual</span>
                        <div class="pcm-pref-grid-4">
                            ${TEMAS.map(t => `<button type="button" id="pcmPrefTema_${t.id}" class="pcm-pref-btn" onclick="window.definirTemaUsuario('${t.id}')">${t.label}</button>`).join("")}
                        </div>
                    </div>

                    <div>
                        <span class="pcm-pref-label">Cor de Destaque (Accent Color)</span>
                        <div class="pcm-pref-grid-5">
                            ${ACCENTS.map(a => `<button type="button" data-pcm-accent="${a.hex}" class="pcm-pref-accent" style="background:${a.hex}" onclick="window.definirCorDestaque('${a.hex}')">${a.nome}</button>`).join("")}
                        </div>
                    </div>

                    <div style="padding-top:10px;border-top:1px solid #e2e8f0;">
                        <span class="pcm-pref-label">Acessibilidade e Leitura <span id="pcmPrefFontInfo" style="color:var(--accent,#0284c7);margin-left:6px;"></span></span>
                        <div class="pcm-pref-grid-3">
                            <button type="button" class="pcm-pref-btn" onclick="window.alterarFonte(-1)">Texto A-</button>
                            <button type="button" class="pcm-pref-btn" onclick="window.alterarFonte(0)">Padrão</button>
                            <button type="button" class="pcm-pref-btn" onclick="window.alterarFonte(1)">Texto A+</button>
                        </div>
                    </div>
                </div>
                <div class="pcm-pref-foot">
                    <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                        <button type="button" class="pcm-pref-reset" onclick="window.resetarPreferenciasPCM()">Restaurar Padrão</button>
                        <span style="font-size:11px;font-weight:600;color:#64748b;">Sincronizado em todos os módulos (<strong>Alt + U</strong>)</span>
                    </div>
                    <button type="button" class="pcm-pref-done" onclick="window.fecharPreferenciasPCM()">Concluir</button>
                </div>
            </div>
        `;
        modal.addEventListener("click", () => window.fecharPreferenciasPCM());
        document.body.appendChild(modal);
        return modal;
    }

    function atualizarEstadoVisualModalGlobal() {
        const btnTab = document.getElementById("pcmPrefBtnTablet");
        if (btnTab) {
            btnTab.textContent = prefsAtuais.tabletMode ? "ATIVADO" : "DESATIVADO";
            btnTab.classList.toggle("is-on", Boolean(prefsAtuais.tabletMode));
        }
        TEMAS.forEach(t => {
            const el = document.getElementById("pcmPrefTema_" + t.id);
            if (el) el.classList.toggle("is-active", prefsAtuais.tema === t.id);
        });
        document.querySelectorAll("#pcmGlobalPrefsModal [data-pcm-accent]").forEach(el => {
            el.classList.toggle("is-active", el.getAttribute("data-pcm-accent") === prefsAtuais.accent);
        });
        const fInfo = document.getElementById("pcmPrefFontInfo");
        if (fInfo) {
            const labels = { "-1": "Compacto (90%)", "0": "Padrão (100%)", "1": "Grande (112%)", "2": "Extra (124%)" };
            fInfo.textContent = labels[String(prefsAtuais.fontLevel || 0)] || "Padrão (100%)";
        }
    }

    function aplicarPrefsNaPagina(p, { propagar = false } = {}) {
        prefsAtuais = normalizarPrefs(p);
        if (!document.body) return;

        document.body.classList.remove("theme-solid", "theme-solido", "theme-dark", "high-contrast", "theme-contraste", "tablet-mode");
        if (prefsAtuais.tema === "solido") document.body.classList.add("theme-solid", "theme-solido");
        if (prefsAtuais.tema === "dark") document.body.classList.add("theme-dark");
        if (prefsAtuais.tema === "contraste") document.body.classList.add("high-contrast", "theme-contraste");
        if (prefsAtuais.tabletMode) document.body.classList.add("tablet-mode");

        // Compatibilidade com PAINEL-TV.html (usa data-theme="dark"|"light")
        if (document.body.hasAttribute("data-theme") || document.getElementById("btnTemaTv")) {
            document.body.setAttribute("data-theme", prefsAtuais.tema === "dark" ? "dark" : "light");
        }

        document.documentElement.style.setProperty("--accent", prefsAtuais.accent || DEFAULTS.accent);
        document.documentElement.style.setProperty("--font-scale", FONT_SCALES[String(prefsAtuais.fontLevel || 0)] || "1");
        document.documentElement.style.fontSize = FONT_SIZES[String(prefsAtuais.fontLevel || 0)] || "16px";

        atualizarEstadoVisualModalGlobal();

        if (propagar) {
            const kUser = getChavePrefsUsuario();
            const jsonStr = JSON.stringify(prefsAtuais);
            safeSet(kUser, jsonStr);
            safeSet("cepera_prefs_guest", jsonStr);
            safeSet("cepera_central_theme", prefsAtuais.tema === "dark" ? "dark" : "light");

            // Notifica o Portal pai (quando aberto em iframe)
            if (window.parent && window.parent !== window) {
                try {
                    window.parent.postMessage({ type: "CEPERA_PREFS_CHANGED", prefs: { ...prefsAtuais } }, "*");
                } catch (_) {}
            }
            // Propaga para iframes filhos (quando rodando no index.html)
            document.querySelectorAll("iframe").forEach(fr => {
                try {
                    if (fr.contentWindow) {
                        fr.contentWindow.postMessage({ type: "CEPERA_PREFS_SYNC", prefs: { ...prefsAtuais } }, "*");
                    }
                } catch (_) {}
            });
            if (typeof window.onPcmPrefsChanged === "function") {
                try { window.onPcmPrefsChanged({ ...prefsAtuais }); } catch (_) {}
            }
        }
    }

    function instalarOverridesPreferencias() {
        window.abrirPreferenciasPCM = () => {
            prefsAtuais = carregarPrefsDoStorage();
            criarModalGlobalSeNecessario();
            atualizarEstadoVisualModalGlobal();
            const modal = document.getElementById("pcmGlobalPrefsModal");
            if (modal) modal.hidden = false;
        };

        window.fecharPreferenciasPCM = () => {
            const modal = document.getElementById("pcmGlobalPrefsModal");
            if (modal) modal.hidden = true;
            // Garante também fechamento de modais legados se estiverem abertos
            const legacy = document.getElementById("modalEspacoUsuario");
            if (legacy) legacy.classList.add("hidden");
        };

        window.abrirModalEspacoUsuario = window.abrirPreferenciasPCM;
        window.abrirEspacoUsuario = window.abrirPreferenciasPCM;

        window.toggleModoTablet = () => {
            aplicarPrefsNaPagina({ ...prefsAtuais, tabletMode: !prefsAtuais.tabletMode }, { propagar: true });
        };

        window.definirTemaUsuario = (tema) => {
            aplicarPrefsNaPagina({ ...prefsAtuais, tema }, { propagar: true });
        };

        window.definirCorDestaque = (hex) => {
            aplicarPrefsNaPagina({ ...prefsAtuais, accent: hex }, { propagar: true });
        };

        window.alterarFonte = (delta) => {
            const novoNivel = delta === 0 ? 0 : Math.max(-1, Math.min(2, (prefsAtuais.fontLevel || 0) + Number(delta || 0)));
            aplicarPrefsNaPagina({ ...prefsAtuais, fontLevel: novoNivel }, { propagar: true });
        };

        window.resetarPreferenciasPCM = () => {
            aplicarPrefsNaPagina({ ...DEFAULTS }, { propagar: true });
        };

        window.getPreferenciasPCM = () => ({ ...prefsAtuais });
    }

    // Sincronização em tempo real entre abas e iframes
    window.addEventListener("message", (ev) => {
        if (!ev?.data) return;
        if ((ev.data.type === "CEPERA_PREFS_SYNC" || ev.data.type === "CEPERA_PREFS_CHANGED") && ev.data.prefs) {
            aplicarPrefsNaPagina(ev.data.prefs, { propagar: false });
        }
    });

    window.addEventListener("storage", (ev) => {
        if (!ev?.key) return;
        if (ev.key.startsWith("cepera_prefs_") || ev.key === "cepera_central_theme") {
            aplicarPrefsNaPagina(carregarPrefsDoStorage(), { propagar: false });
        }
    });

    // Atalhos globais padronizados em TODOS os módulos: Alt + U (Preferências) e Alt + T (Modo Tablet)
    document.addEventListener("keydown", (ev) => {
        if (ev.key === "Escape") {
            const modal = document.getElementById("pcmGlobalPrefsModal");
            if (modal && !modal.hidden) window.fecharPreferenciasPCM();
            return;
        }
        const tag = (ev.target && ev.target.tagName) || "";
        if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || (ev.target && ev.target.isContentEditable)) return;
        if (ev.altKey && !ev.ctrlKey && !ev.metaKey) {
            const k = String(ev.key || "").toLowerCase();
            if (k === "u") {
                ev.preventDefault();
                window.abrirPreferenciasPCM();
            } else if (k === "t") {
                ev.preventDefault();
                window.toggleModoTablet();
            }
        }
    });

    function boot() {
        injetarEstilosGlobaisPrefs();
        aplicarPrefsNaPagina(carregarPrefsDoStorage(), { propagar: false });
        instalarOverridesPreferencias();
        // Re-instala overrides após scripts module terminarem o parse inicial
        setTimeout(() => {
            instalarOverridesPreferencias();
            aplicarPrefsNaPagina(carregarPrefsDoStorage(), { propagar: false });
        }, 350);
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", boot, { once: true });
    } else {
        boot();
    }
})();
