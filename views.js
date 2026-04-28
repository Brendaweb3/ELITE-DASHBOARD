// --- GLOBAL STATE ---
window.currentPropertyFilter = null;
window.currentViewId = 'dashboard';

window.switchView = function (viewId, element) {
    console.log("Elite SwitchView Request:", viewId);
    window.currentViewId = viewId;

    // Toggle navigation active state
    document.querySelectorAll('.nav-item').forEach(item => item.classList.remove('active'));
    if (element) {
        element.classList.add('active');
    } else {
        const nav = document.getElementById('nav-' + viewId);
        if (nav) nav.classList.add('active');
    }

    // Close mobile menu if open
    const sidebar = document.querySelector('.sidebar');
    const overlay = document.getElementById('sidebar-overlay');
    if (sidebar && sidebar.classList.contains('open')) {
        sidebar.classList.remove('open');
        if (overlay) overlay.classList.remove('active');
    }


    // Toggle view sections
    document.querySelectorAll('.view-section').forEach(section => {
        section.classList.remove('active');
        section.style.display = 'none';
    });

    const target = document.getElementById('view-' + viewId);
    if (target) {
        target.classList.add('active');
        target.style.display = 'block';
        console.log("View displayed:", 'view-' + viewId);
    } else {
        console.error("View not found:", 'view-' + viewId);
    }

    // Trigger specific render
    if (window.renderViewTrigger) window.renderViewTrigger(viewId);
    
    // Update global header title
    const titles = {
        'dashboard': 'Tableau de Bord Élite',
        'planning': 'Planning Master AJ Elite',
        'turno': 'Housekeeping Turno',
        'missions': 'Équipes Terrain',
        'staff': 'Annuaire Staff Élite',
        'reservations': 'Flux Réservations',
        'properties': 'Parc Immobilier',
        'owners': 'CRM Propriétaires',
        'comm-hub': 'Hub Communication',
        'generators': 'Centre Génération Elite',
        'finance': 'Elite Finance',
        'legal': 'Desk Juridique',
        'database': 'Architecture Base de Données',
        'archives': 'Archives & Corbeille'
    };
    
    const headerTitle = document.getElementById('page-title');
    if (headerTitle && titles[viewId]) {
        headerTitle.innerText = titles[viewId];
    }
};

// Exposition globale multi-couches pour éviter les conflits de scope


window.switchViewWithFilter = function (viewId, filter) {
    window.currentPropertyFilter = filter;
    const navItem = viewId === 'owners' ? document.getElementById('nav-owners') : document.getElementById('nav-dashboard');
    window.switchView(viewId, navItem);
};

window.syncCounters = function () {
    const allProps = Object.values(window.proprietaireDB || {});
    const clients = allProps.filter(p => p.isClient && !p.archived);
    const prospects = allProps.filter(p => !p.isClient && !p.archived);
    const reservations = (window.opsDB && window.opsDB.reservations) ? window.opsDB.reservations.filter(r => !r.archived) : [];

    const kpiClients = document.getElementById('kpi-clients-actifs');
    const kpiProspects = document.getElementById('kpi-prospects');
    const kpiRes = document.getElementById('kpi-active-res');
    const kpiCa = document.getElementById('kpi-ca');

    if (kpiClients) kpiClients.innerText = clients.length;
    if (kpiProspects) kpiProspects.innerText = prospects.length;
    if (kpiRes) kpiRes.innerText = reservations.length;
    
    if (kpiCa) {
        const totalCa = reservations.reduce((sum, r) => sum + (parseFloat(r.totalPrice) || 0), 0);
        kpiCa.innerText = Math.round(totalCa).toLocaleString() + " MAD";
    }
};

window.renderDashboard = function() {
    window.syncCounters();
    // Logic for alerts can be added here
    console.log("Dashboard Rendered");
};

// --- UTILITIES ---

window.populateDbSelector = function () {
    const selectors = ['db-selector-sidebar', 'db-selector-generator', 'db-selector-legal', 'db-selector-finance', 'invoice-prop-selector'];
    let options = '<option value="">- Choisissez un dossier -</option>';

    const db = window.proprietaireDB || {};
    Object.keys(db).forEach(id => {
        const p = db[id];
        if (!p.archived) {
            options += `<option value="${id}">${p.nom} - ${p.bien}</option>`;
        }
    });

    selectors.forEach(id => {
        const el = document.getElementById(id);
        if (el) {
            el.innerHTML = options;
            if (window.activePropertyId && db[window.activePropertyId]) {
                el.value = window.activePropertyId;
            }
        }
    });

    // Update Sidebar Active Dossier Label
    const activeLabelText = document.getElementById('active-label-text');
    if (activeLabelText) {
        if (window.activePropertyId && db[window.activePropertyId]) {
            const p = db[window.activePropertyId];
            activeLabelText.innerText = `${p.nom} - ${p.bien}`;
            activeLabelText.parentElement.style.opacity = "1";
        } else {
            activeLabelText.innerText = "Aucun dossier actif";
            activeLabelText.parentElement.style.opacity = "0.5";
        }
    }

    const allProps = Object.values(db);
    const emptyMsg = document.getElementById('empty-state-msg');
    if (emptyMsg) {
        emptyMsg.style.display = (allProps.length === 0) ? 'block' : 'none';
    }
};

window.handleGlobalDossierChange = function(newId) {
    console.log("Global Dossier Change:", newId);
    window.activePropertyId = newId;
    
    // 1. Save to local storage for persistence
    localStorage.setItem('aj_elite_active_id', newId);
    
    // 2. Re-render the current view to reflect new data FIRST
    if (window.currentViewId) {
        window.renderViewTrigger(window.currentViewId);
    }
    
    // 3. Sync all selectors on page AFTER re-rendering
    window.populateDbSelector();
};

window.refreshAllViews = function () {
    console.log("Elite Global Refresh Engine: Syncing all components...");
    
    // 1. Data Integrity & Purge
    if (window.runElitePurge) window.runElitePurge();
    
    const db = window.proprietaireDB || {};
    Object.keys(db).forEach(id => {
        const p = db[id];
        if (p && p.auditPath && (p.auditPath.includes('2026') || p.auditPath.includes('MASTER_AUDIT'))) {
            p.auditPath = `MASTER_AJ_ELITE.html?id=${id}`;
        }
    });

    // 2. Global Selectors & Counters
    if (window.populateDbSelector) window.populateDbSelector();
    if (window.syncCounters) window.syncCounters();
    
    // 3. Status Bar & Debug
    const allProps = Object.values(db);
    const debugCount = document.getElementById('db-count-debug');
    if (debugCount) debugCount.innerText = allProps.length;

    // 4. Update Database View Stats if visible
    const totalEl = document.getElementById('db-total-count');
    const clientEl = document.getElementById('db-client-count');
    if (totalEl) totalEl.innerText = allProps.length;
    if (clientEl) clientEl.innerText = allProps.filter(p => p.isClient).length;

    // 5. Render Active View
    if (window.currentViewId) {
        window.renderViewTrigger(window.currentViewId);
    }
};

window.handleSelectorChange = function(val) {
    window.syncSelectors(val);
};

// --- SYNC ENGINE ---
window.syncSelectors = function (value) {
    const selectors = ['db-selector-sidebar', 'db-selector-generator', 'db-selector-legal', 'db-selector-finance'];
    selectors.forEach(id => {
        const el = document.getElementById(id);
        if (el) el.value = value;
    });

    // Charger les données globales si nécessaire
    if (window.chargerDonneesProprietaire) {
        window.chargerDonneesProprietaire(value);
    }
    
    // Déclencher le rendu de la vue actuelle avec le nouveau sélecteur
    if (window.currentViewId && window.renderViewTrigger) {
        window.renderViewTrigger(window.currentViewId);
    }
};

// renderViewTrigger is defined further down to avoid duplication


window.renderViewHeader = function (viewId, title, subtitle) {
    const hasSelector = ['legal', 'finance', 'generator', 'planning'].includes(viewId);
    const selectorId = `db-selector-${viewId}`;

    return `
        <div class="elite-view-header" style="display:flex; justify-content:space-between; align-items:center; margin-bottom:2rem; background:rgba(201,168,76,0.08); padding:1.5rem 2rem; border-radius:15px; border:1px solid rgba(201,168,76,0.2);">
            <div style="display:flex; align-items:center; gap:20px;">
                <button class="btn-outline" onclick="window.switchView('dashboard', document.getElementById('nav-dashboard'))" title="Retour Accueil" style="width:45px; height:45px; border-radius:12px; display:flex; align-items:center; justify-content:center; background:var(--dark); color:var(--gold);">
                    <i class="fa-solid fa-house-chimney" style="font-size:1.1rem;"></i>
                </button>
                <div>
                    <h3 style="margin:0; font-family:'Outfit'; letter-spacing:1px; color:var(--dark);">${title}</h3>
                    <p style="margin:0; opacity:0.6; font-size:0.85rem;">${subtitle}</p>
                </div>
            </div>
            ${hasSelector ? `
                <div style="display:flex; gap:10px; align-items:center;">
                    <label style="font-size:0.75rem; font-weight:800; opacity:0.7; text-transform:uppercase; letter-spacing:1px;">Dossier Actif :</label>
                    <select id="${selectorId}" class="search-bar" onchange="window.handleGlobalDossierChange(this.value)" style="width:280px; border:2px solid var(--gold); background:var(--dark); color:white; font-family:'Manrope'; font-weight:700; border-radius:10px; padding:0.6rem;">
                        <!-- Auto-filled by populateDbSelector -->
                    </select>
                </div>
            ` : ''}
        </div>
    `;
};



window.renderProspectForm = function () {
    const container = document.getElementById('fiche-form-container');
    if (!container) return;
    
    container.innerHTML = `
        <div style="display:grid; grid-template-columns: 1fr 1fr; gap:1.5rem; margin-bottom:1.5rem;">
            <div>
                <label style="display:block; font-size:0.75rem; margin-bottom:8px; font-weight:800; text-transform:uppercase; color:#64748b;">Nom du Propriétaire</label>
                <input type="text" id="fiche-nom" placeholder="Ex: Jean Dupont" class="search-bar" style="width:100%; padding:0.8rem; border-radius:12px;">
            </div>
            <div>
                <label style="display:block; font-size:0.75rem; margin-bottom:8px; font-weight:800; text-transform:uppercase; color:#64748b;">Nom du Bien / Résidence</label>
                <input type="text" id="fiche-bien" placeholder="Ex: Villa Majorelle" class="search-bar" style="width:100%; padding:0.8rem; border-radius:12px;">
            </div>
        </div>

        <div style="margin-bottom:1.5rem;">
            <label style="display:block; font-size:0.75rem; margin-bottom:8px; font-weight:800; text-transform:uppercase; color:#64748b;">Adresse Complète</label>
            <input type="text" id="fiche-adresse" placeholder="Ex: Palmeraie, Marrakech" class="search-bar" style="width:100%; padding:0.8rem; border-radius:12px;">
        </div>

        <div style="display:grid; grid-template-columns: repeat(3, 1fr); gap:1.5rem; margin-bottom:1.5rem;">
            <div>
                <label style="display:block; font-size:0.75rem; margin-bottom:8px; font-weight:800; text-transform:uppercase; color:#64748b;">Com. Gestion (%)</label>
                <input type="number" id="fiche-commission" value="20" class="search-bar" style="width:100%; padding:0.8rem; border-radius:12px;">
            </div>
            <div>
                <label style="display:block; font-size:0.75rem; margin-bottom:8px; font-weight:800; text-transform:uppercase; color:#64748b;">Prix Moyen Nuitée (MAD)</label>
                <input type="number" id="fiche-prix" value="1000" class="search-bar" style="width:100%; padding:0.8rem; border-radius:12px;">
            </div>
            <div>
                <label style="display:block; font-size:0.75rem; margin-bottom:8px; font-weight:800; text-transform:uppercase; color:#64748b;">Nb de Chambres</label>
                <input type="number" id="fiche-chambres" value="3" class="search-bar" style="width:100%; padding:0.8rem; border-radius:12px;">
            </div>
        </div>

        <div style="background:rgba(201,168,76,0.05); padding:1.5rem; border-radius:15px; border:1px dashed var(--gold); margin-bottom:1.5rem;">
            <h4 style="margin:0 0 1rem 0; color:var(--gold);">Détails Identité (Confis/Contrat)</h4>
            <div style="display:grid; grid-template-columns: 1fr 1fr; gap:1.5rem;">
                <div>
                    <label style="font-size:0.7rem; opacity:0.6;">CNI / Passeport</label>
                    <input type="text" id="fiche-owner-cni" class="search-bar" style="width:100%; padding:0.6rem; border-radius:8px;">
                </div>
                <div>
                    <label style="font-size:0.7rem; opacity:0.6;">Téléphone WhatsApp</label>
                    <input type="text" id="fiche-owner-tel" class="search-bar" style="width:100%; padding:0.6rem; border-radius:8px;">
                </div>
                <div>
                    <label style="font-size:0.7rem; opacity:0.6;">Email</label>
                    <input type="email" id="fiche-owner-email" class="search-bar" style="width:100%; padding:0.6rem; border-radius:8px;">
                </div>
                <div>
                    <label style="font-size:0.7rem; opacity:0.6;">Adresse Personnelle</label>
                    <input type="text" id="fiche-owner-adresse-perso" class="search-bar" style="width:100%; padding:0.6rem; border-radius:8px;">
                </div>
            </div>
        </div>

        <div style="display:grid; grid-template-columns: 1fr 1fr; gap:1.5rem;">
            <div>
                <label style="display:block; font-size:0.75rem; margin-bottom:8px; font-weight:800; text-transform:uppercase; color:#64748b;">Photo Principale (URL)</label>
                <input type="text" id="fiche-image" placeholder="https://..." class="search-bar" style="width:100%; padding:0.8rem; border-radius:12px;">
            </div>
            <div style="display:flex; align-items:center; gap:2rem; padding-top:1.5rem;">
                <label style="display:flex; align-items:center; gap:10px; cursor:pointer;">
                    <input type="checkbox" id="fiche-elite-ready" style="width:20px; height:20px; accent-color:var(--gold);">
                    <span style="font-weight:700; font-size:0.9rem;">ELITE READY</span>
                </label>
                <label style="display:flex; align-items:center; gap:10px; cursor:pointer;">
                    <input type="checkbox" id="fiche-is-client" style="width:20px; height:20px; accent-color:var(--green);">
                    <span style="font-weight:700; font-size:0.9rem;">CLIENT ACTIF</span>
                </label>
            </div>
        </div>
        <input type="hidden" id="fiche-occ" value="50">
    `;
};

window.showFicheProspect = function (id) {
    const panel = document.getElementById('fiche-panel');
    if (!panel) return;
    
    panel.style.display = 'block';
    window.renderProspectForm();

    // Éléments du DOM après rendu
    const inputBien = document.getElementById('fiche-bien');
    const inputNom = document.getElementById('fiche-nom');
    const inputAdresse = document.getElementById('fiche-adresse');
    const inputCommission = document.getElementById('fiche-commission');
    const inputPrix = document.getElementById('fiche-prix');
    const inputChambres = document.getElementById('fiche-chambres');
    const inputImage = document.getElementById('fiche-image');
    const inputEliteReady = document.getElementById('fiche-elite-ready');
    const inputIsClient = document.getElementById('fiche-is-client');
    const inputCNI = document.getElementById('fiche-owner-cni');
    const inputTel = document.getElementById('fiche-owner-tel');
    const inputEmail = document.getElementById('fiche-owner-email');
    const inputAdressePerso = document.getElementById('fiche-owner-adresse-perso');

    if (id && window.proprietaireDB[id]) {
        const prop = window.proprietaireDB[id];
        if (inputBien) {
            inputBien.value = prop.bien || '';
            inputBien.dataset.editId = id;
        }
        if (inputNom) inputNom.value = prop.nom || '';
        if (inputAdresse) inputAdresse.value = prop.adresse || '';
        if (inputCommission) inputCommission.value = prop.commission || 20;
        if (inputPrix) inputPrix.value = prop.prixMoyen || 1000;
        if (inputChambres) inputChambres.value = prop.chambres || 3;
        if (inputImage) inputImage.value = prop.image || '';
        if (inputEliteReady) inputEliteReady.checked = !!prop.eliteReady;
        if (inputIsClient) inputIsClient.checked = !!prop.isClient;
        if (inputCNI) inputCNI.value = prop.ownerCNI || '';
        if (inputTel) inputTel.value = prop.ownerTel || '';
        if (inputEmail) inputEmail.value = prop.ownerEmail || '';
        if (inputAdressePerso) inputAdressePerso.value = prop.ownerAdressePerso || '';

        const btnArchive = document.getElementById('btn-archive-prospect');
        if (btnArchive) btnArchive.style.display = 'block';
    } else {
        if (inputBien) inputBien.dataset.editId = '';
        const btnArchive = document.getElementById('btn-archive-prospect');
        if (btnArchive) btnArchive.style.display = 'none';
    }
};

window.enregistrerProspect = function () {
    const inputBien = document.getElementById('fiche-bien');
    if (!inputBien) return;
    const nomBien = inputBien.value.trim();
    if (!nomBien) {
        alert("Nom du bien requis.");
        return;
    }

    const inputNom = document.getElementById('fiche-nom');
    const inputAdresse = document.getElementById('fiche-adresse');
    const inputCommission = document.getElementById('fiche-commission');
    const inputPrix = document.getElementById('fiche-prix');
    const inputOcc = document.getElementById('fiche-occ');
    const inputImage = document.getElementById('fiche-image');
    const inputEliteReady = document.getElementById('fiche-elite-ready');
    const inputIsClient = document.getElementById('fiche-is-client');
    const inputChambres = document.getElementById('fiche-chambres');

    // Identité
    const inputCNI = document.getElementById('fiche-owner-cni');
    const inputTel = document.getElementById('fiche-owner-tel');
    const inputEmail = document.getElementById('fiche-owner-email');
    const inputAdressePerso = document.getElementById('fiche-owner-adresse-perso');

    const editId = inputBien.dataset.editId;
    const newId = editId || 'prop_' + Date.now();

    const propData = {
        nom: (inputNom && inputNom.value.trim()) || "Propriétaire à définir",
        bien: nomBien,
        adresse: (inputAdresse && inputAdresse.value.trim()) || "Adresse à définir",
        commission: (inputCommission && parseFloat(inputCommission.value)) || 20,
        prixMoyen: (inputPrix && parseFloat(inputPrix.value)) || 1000,
        chambres: (inputChambres && parseInt(inputChambres.value)) || 3,
        occupation: (inputOcc && parseFloat(inputOcc.value)) || 50,
        image: (inputImage && inputImage.value.trim()) || "https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=400&q=80",
        eliteReady: inputEliteReady ? inputEliteReady.checked : false,
        ownerCNI: (inputCNI && inputCNI.value.trim()) || "",
        ownerTel: (inputTel && inputTel.value.trim()) || "",
        ownerEmail: (inputEmail && inputEmail.value.trim()) || "",
        ownerAdressePerso: (inputAdressePerso && inputAdressePerso.value.trim()) || "",
        auditPath: `MASTER_AJ_ELITE.html?id=${editId || newId}`,
        listings: (editId && window.proprietaireDB[editId]) ? window.proprietaireDB[editId].listings : { airbnb: "inactive", booking: "inactive", google: "inactive" },
        isClient: inputIsClient ? inputIsClient.checked : false,
        archived: (editId && window.proprietaireDB[editId]) ? window.proprietaireDB[editId].archived : false,
        fichesafeUrl: (editId && window.proprietaireDB[editId]) ? window.proprietaireDB[editId].fichesafeUrl : "https://fichesafe.com/new"
    };

    window.proprietaireDB[newId] = propData;

    // Sauvegarde & Refresh
    localStorage.setItem('aj_elite_db', JSON.stringify(window.proprietaireDB));
    if (window.saveCloudData) window.saveCloudData();

    alert("Dossier sauvegardé avec succès !");
    document.getElementById('fiche-panel').style.display = 'none';

    window.refreshAllViews();
};

window.renderViewTrigger = function (viewId) {
    if (viewId === 'dashboard') window.renderDashboard();
    if (viewId === 'properties') window.renderProperties();
    if (viewId === 'owners') window.renderOwnersTable();
    if (viewId === 'reservations') window.renderReservations();
    if (viewId === 'missions') window.renderCityManager();
    if (viewId === 'turno') window.renderTurnoView();
    if (viewId === 'planning') window.renderPlanning();
    if (viewId === 'comm-hub') window.renderCommHub();
    if (viewId === 'generators') window.renderGeneratorsView();
    if (viewId === 'finance') window.renderFinanceView();
    if (viewId === 'legal') window.renderLegalView();
    if (viewId === 'archives') window.renderArchivedItems();
    if (viewId === 'staff') window.renderStaffView();
    if (viewId === 'database') window.renderDatabaseView();
};

window.renderDatabaseView = function() {
    const totalCount = Object.keys(window.proprietaireDB || {}).length;
    const clientCount = Object.values(window.proprietaireDB || {}).filter(p => p.isClient).length;
    
    const totalEl = document.getElementById('db-total-count');
    const clientEl = document.getElementById('db-client-count');
    if (totalEl) totalEl.innerText = totalCount;
    if (clientEl) clientEl.innerText = clientCount;
    
    const tbody = document.getElementById('db-preview-body');
    if (tbody) {
        tbody.innerHTML = Object.entries(window.proprietaireDB || {}).slice(0, 50).map(([id, p]) => `
            <tr>
                <td style="padding:1rem; border-bottom:1px solid #f1f5f9; font-family:monospace; font-size:0.8rem; color:#64748b;">${id.substring(0, 8)}...</td>
                <td style="padding:1rem; border-bottom:1px solid #f1f5f9;">
                    <div style="font-weight:600;">${p.nom || 'Sans Nom'}</div>
                    <div style="font-size:0.75rem; opacity:0.6;">${p.adresse || p.bien || '-'}</div>
                </td>
                <td style="padding:1rem; border-bottom:1px solid #f1f5f9;">
                    <span class="badge ${p.isClient ? 'badge-client' : 'badge-prospect'}">
                        ${p.isClient ? 'Client' : 'Prospect'}
                    </span>
                </td>
                <td style="padding:1rem; border-bottom:1px solid #f1f5f9; font-size:0.8rem; opacity:0.7;">
                    ${new Date().toLocaleDateString()}
                </td>
            </tr>
        `).join('') || '<tr><td colspan="4" style="padding:3rem; text-align:center; opacity:0.5;">Aucune donnée dans la base Élite</td></tr>';
    }
};

window.chargerDonneesProprietaire = function () {
    // This is called when the property selector changes in the Generators view
    window.renderGeneratorsView();
};

const valuationMatrix = {
    locations: {
        "Marrakech - Palmeraie": { base_rate: 8500, occ_rate: 0.81 },
        "Agadir - Marina/Corniche": { base_rate: 1200, occ_rate: 0.75 },
        "Agadir - Centre": { base_rate: 750, occ_rate: 0.68 },
        "Casablanca - Anfa": { base_rate: 1600, occ_rate: 0.75 }
    },
    modifiers: { "Piscine Privée": 1.25, "Spa": 1.15, "Rooftop": 1.10 }
};

// --- CORE VIEWS ---

window.renderDashboard = function () {
    if (!window.proprietaireDB || !window.opsDB) return;

    // Filter Props (non-archived)
    const allProps = Object.values(window.proprietaireDB).filter(k => !k.archived);
    const clients = allProps.filter(p => p.isClient === true);
    const prospects = allProps.filter(p => p.isClient !== true);

    // Empty State Toggle
    const emptyMsg = document.getElementById('empty-state-msg');
    if (emptyMsg) {
        emptyMsg.style.display = (allProps.length === 0) ? 'block' : 'none';
    }

    // Update KPIs
    const kpiClients = document.getElementById('kpi-clients-actifs');
    if (kpiClients) kpiClients.innerText = clients.length;

    const kpiProspects = document.getElementById('kpi-prospects');
    if (kpiProspects) kpiProspects.innerText = prospects.length;

    const kpiRes = document.getElementById('kpi-active-res');
    if (kpiRes) kpiRes.innerText = (window.opsDB.reservations || []).filter(r => !r.archived).length;

    // CA Calculation for Clients only
    let totalCA = 0;
    clients.forEach(c => {
        const prix = parseFloat(c.prixMoyen) || 0;
        const occ = (parseFloat(c.occupation) || 0) / 100;
        const comm = (parseFloat(c.commission) || 20) / 100;
        totalCA += (prix * 30.5 * occ * comm);
    });

    const kpiCA = document.getElementById('kpi-ca');
    if (kpiCA) kpiCA.innerText = Math.round(totalCA).toLocaleString('fr-FR') + ' MAD';

    // UI Feedback Banner
    const container = document.getElementById('view-dashboard');
    if (container) {
        let note = container.querySelector('.view-note-main');
        if (!note) {
            note = document.createElement('div');
            note.className = 'view-note-main';
            note.style = "background:rgba(201,168,76,0.05); border-left:4px solid var(--gold); padding:1.2rem; border-radius:12px; margin-bottom:2rem; font-size:1rem; font-family:'Manrope'; font-weight:700; color:var(--dark); display:flex; gap:15px; align-items:center;";
            note.innerHTML = `
                <i class="fa-solid fa-crown" style="color:var(--gold); font-size:1.4rem;"></i>
                <span>Bienvenue dans Mission Control AJ Élite — Votre centre de commandement stratégique. Pilotez vos actifs, gérez vos Clients VIP et monitorez vos performances en temps réel.</span>
            `;
            const kpiRow = container.querySelector('.kpi-row');
            if (kpiRow) container.insertBefore(note, kpiRow);
        }
    }

    // Trigger alerts engine
    window.renderOperationalAlerts();
};

window.renderOperationalAlerts = function () {
    const container = document.getElementById('dashboard-alerts-container');
    if (!container) return;
    container.innerHTML = '';

    // Explanatory Note
    const note = document.createElement('div');
    note.className = 'view-note';
    note.style = "background:rgba(201,168,76,0.05); border-left:4px solid var(--gold); padding:1.2rem; border-radius:12px; margin-bottom:2rem; font-size:0.95rem; font-family:'Manrope'; font-weight:700; color:var(--dark); display:flex; gap:15px; align-items:center;";
    note.innerHTML = `
        <i class="fa-solid fa-gavel" style="color:var(--gold); font-size:1.4rem;"></i>
        <span>Coffre-Fort Légal & Administratif — Centralisation des mandats, autorisations d'exploitation et conformité fiscale. Indispensable pour la sécurisation juridique de vos actifs.</span>
    `;
    container.appendChild(note);

    container.innerHTML += `
        <div class="grid-2">
            <div style="background:rgba(201,168,76,0.05); border-left:4px solid var(--gold); padding:1rem; margin-bottom:1.5rem; font-size:0.9rem; font-family:'Manrope'; font-weight:700; color:var(--dark);">
                <i class="fa-solid fa-radar" style="color:var(--gold); margin-right:8px;"></i>
                Flux Opérationnel AJ Élite — Monitoring stratégique des performances, suivi des alertes immobilières et contrôle actif de vos flux.
            </div>
        </div>
    `;

    const alerts = [];

    // 1. Check upcoming check-ins (next 48h)
    const today = new Date(); // Utilisation de la date réelle du jour
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 2);

    if (window.opsDB.reservations) {
        window.opsDB.reservations.forEach(r => {
            if (!r.archived && r.checkin) {
                const ci = new Date(r.checkin);
                if (ci >= today && ci <= tomorrow) {
                    alerts.push({
                        title: "Arrivée VIP imminente",
                        desc: `${r.client || r.voyageur} arrive à ${r.bien} le ${r.checkin}`,
                        type: "checkin",
                        view: "reservations"
                    });
                }
            }
        });
    }

    // 2. Check pending missions
    if (window.opsDB.missions) {
        window.opsDB.missions.forEach(m => {
            if (m.status === 'En attente' || m.status === 'Urgent') {
                alerts.push({
                    title: m.status === 'Urgent' ? "MISSION URGENTE" : "Mission en attente",
                    desc: `${m.type} - ${m.bien}`,
                    type: m.status === 'Urgent' ? "urgent" : "pending",
                    view: "missions"
                });
            }
        });
    }

    if (alerts.length === 0) {
        container.innerHTML = '<p style="opacity:0.6; font-style:italic; text-align:center;">Aucune alerte opérationnelle en cours.</p>';
        return;
    }

    alerts.forEach(a => {
        const bg = a.type === 'urgent' ? 'rgba(231,76,60,0.05)' : (a.type === 'checkin' ? 'rgba(52,152,219,0.05)' : 'rgba(201,168,76,0.05)');
        const borderColor = a.type === 'urgent' ? '#e74c3c' : (a.type === 'checkin' ? '#3498db' : 'var(--gold)');
        const titleColor = a.type === 'urgent' ? '#c0392b' : (a.type === 'checkin' ? '#2980b9' : 'var(--gold)');

        container.innerHTML += `
            <div style="background:${bg}; border:1px solid ${borderColor}; border-left:4px solid ${borderColor}; padding:1rem; border-radius:12px; margin-bottom:10px; display:flex; justify-content:space-between; align-items:center;">
                <div>
                    <strong style="color:${titleColor};">${a.title}</strong><br>
                    <span style="font-size:0.85rem; opacity:0.8;">${a.desc}</span>
                </div>
                <button class="btn-outline" onclick="window.switchView('${a.view}', document.getElementById('nav-${a.view}'))">Gérer</button>
            </div>
        `;
    });
};

window.renderPlanning = function () {
    const container = document.getElementById('planning-timeline');
    if (!container) return;

    // Standardized Elite Note for Planning
    let note = container.parentElement.querySelector('.view-note');
    if (!note) {
        note = document.createElement('div');
        note.className = 'view-note';
        note.style = "background:rgba(201,168,76,0.05); border-left:4px solid var(--gold); padding:1.2rem; margin-bottom:1.5rem; font-size:0.95rem; font-family:'Manrope'; font-weight:700; color:var(--dark); display:flex; gap:12px; align-items:center;";
        note.innerHTML = `
            <i class="fa-solid fa-calendar-days" style="color:var(--gold); font-size:1.2rem;"></i>
            <span>Vue Stratégique AJ Elite — Calendrier global de vos flux voyageurs et missions terrain. Anticipez les besoins logistiques pour garantir une expérience sans friction.</span>
        `;
        container.innerHTML = '';
        container.appendChild(note);
    } else {
        container.innerHTML = '';
        container.appendChild(note);
    }

    if (!window.opsDB) window.opsDB = { reservations: [], missions: [] };
    if (!window.opsDB.reservations) window.opsDB.reservations = [];

    const days = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];
    const startWeek = new Date("2026-04-13"); // Demo week

    // Header
    const header = document.createElement('div');
    header.style.display = 'grid';
    header.style.gridTemplateColumns = '180px repeat(7, 1fr)';
    header.style.borderBottom = '1px solid #e2e8f0';
    header.style.padding = '1rem 0';
    header.style.background = '#f8fafc';
    header.innerHTML = '<div></div>' + days.map((d, i) => {
        const date = new Date(startWeek);
        date.setDate(date.getDate() + i);
        const isToday = date.toISOString().split('T')[0] === "2026-04-14";
        return `<div style="text-align:center; font-weight:700; font-size:0.8rem; color:${isToday ? 'var(--accent)' : '#475569'}">
            ${d} ${date.getDate()}<br>
            <span style="font-size:0.6rem; font-weight:400">${isToday ? 'AUJOURD\'HUI' : ''}</span>
        </div>`;
    }).join('');
    container.appendChild(header);

    // Rows
    Object.keys(window.proprietaireDB).forEach(key => {
        const prop = window.proprietaireDB[key];
        if (prop.archived) return;
        if (!prop.isClient) return;

        const row = document.createElement('div');
        row.style.display = 'grid';
        row.style.gridTemplateColumns = '180px repeat(7, 1fr)';
        row.style.borderBottom = '1px solid #f1f5f9';
        row.style.minHeight = '60px';
        row.style.alignItems = 'center';

        let cells = `<div style="padding-left:1rem; font-weight:700; font-size:0.75rem;">${prop.bien}</div>`;

        for (let i = 0; i < 7; i++) {
            const date = new Date(startWeek);
            date.setDate(date.getDate() + i);
            const dateStr = date.toISOString().split('T')[0];

            const res = window.opsDB.reservations.find(r => r.bien === prop.bien && dateStr >= r.checkin && dateStr < r.checkout);

            if (res) {
                const isStart = dateStr === res.checkin;
                cells += `<div style="padding:4px;">
                    <div style="background:${isStart ? 'var(--accent)' : 'rgba(212, 175, 55, 0.2)'}; height:35px; border-radius:${isStart ? '8px 0 0 8px' : '0'}; display:flex; align-items:center; justify-content:center; font-size:0.6rem; font-weight:700; color:#111827; position:relative;">
                        ${isStart ? '<i class="fa-solid fa-plane-arrival" style="font-size:0.7rem;"></i>' : ''}
                        ${isStart ? '<span style="margin-left:5px">' + res.client.split(' ')[0] + '</span>' : ''}
                    </div>
                </div>`;
            } else {
                cells += `<div></div>`;
            }
        }
        row.innerHTML = cells;
        container.appendChild(row);
    });
};

window.renderReservations = function () {
    const container = document.getElementById('view-reservations');
    if (!container) return;

    container.innerHTML = window.renderViewHeader('reservations', 'Gestion des Réservations', 'Flux centralisé Airbnb, Booking & Direct');

    const tableContainer = document.createElement('div');
    tableContainer.className = 'crm-table-container';
    container.appendChild(tableContainer);

    const tbody = document.createElement('tbody');
    tbody.id = 'res-table-body';
    tableContainer.innerHTML = `<table class="crm-table"><thead><tr><th>Client</th><th>Bien</th><th>Dates</th><th>Plateforme</th><th>Statut</th><th>Actions</th></tr></thead></table>`;
    tableContainer.querySelector('table').appendChild(tbody);

    // Injection de la note explicative si absente
    let note = container.querySelector('.view-note');
    if (!note) {
        note = document.createElement('div');
        note.className = 'view-note';
        note.style = "background:rgba(201,168,76,0.05); border-left:4px solid var(--gold); padding:1.2rem; margin-bottom:1.5rem; font-size:0.95rem; font-family:'Manrope'; font-weight:700; color:var(--dark); display:flex; gap:15px; align-items:center;";
        note.innerHTML = `
            <i class="fa-solid fa-bell-concierge" style="color:var(--gold); font-size:1.4rem;"></i>
            <span>Registre des Séjours — Suivi transactionnel complet de vos réservations. Gérez ici les dossiers clients, les dates de séjour et le statut des paiements.</span>
        `;
        container.insertBefore(note, tableContainer);
    }

    tbody.innerHTML = '';

    window.opsDB.reservations.forEach(res => {
        if (res.archived) return;
        const tr = document.createElement('tr');
        let statutClass = res.statut === 'En Séjour' ? 'st-in' : (res.statut === 'Départ' ? 'st-dep' : 'st-arr');

        tr.innerHTML = `
            <td><strong>${res.client}</strong></td>
            <td><strong>${res.bien}</strong></td>
            <td>${res.checkin} → ${res.checkout}</td>
            <td>${res.plat}</td>
            <td><span class="status-pill ${statutClass}">${res.statut}</span></td>
            <td>
                <div style="display:flex; gap:5px;">
                    <button class="btn-outline" title="Modifier" onclick="window.editReservation('${res.id}')" style="color:var(--gold);"><i class="fa-solid fa-pen-to-square"></i></button>
                    <button class="btn-outline" title="Archiver" onclick="window.archiveRecord('reservation', '${res.id}')"><i class="fa-solid fa-box-archive"></i></button>
                    <button class="btn-outline" title="Supprimer" onclick="window.deleteRecordPermanently('reservation', '${res.id}')"><i class="fa-solid fa-trash"></i></button>
                </div>
            </td>
        `;
        tbody.appendChild(tr);
    });
};

window.renderOwnersTable = function () {
    const section = document.getElementById('view-owners');
    if (!section) return;
    section.innerHTML = window.renderViewHeader('owners', 'Répertoire des Partenaires', 'Gestion des relations propriétaires');

    // Injection de la note explicative si absente
    let note = section.querySelector('.view-note');
    if (!note) {
        note = document.createElement('div');
        note.className = 'view-note';
        note.style = "background:rgba(201,168,76,0.05); border-left:4px solid var(--gold); padding:1.2rem; border-radius:12px; margin-bottom:2rem; font-size:0.95rem; font-family:'Manrope'; font-weight:700; color:var(--dark); display:flex; gap:15px; align-items:center;";
        note.innerHTML = `
            <i class="fa-solid fa-address-book" style="color:var(--gold); font-size:1.2rem;"></i>
            <span>Répertoire des Partenaires Elite — Suivi global de vos relations propriétaires et gestion des leads. Centralisez ici les dossiers avant leur passage en "Gestion Active".</span>
        `;
        section.appendChild(note);
    }

    const container = document.createElement('tbody');
    container.id = 'owners-table-body';
    section.innerHTML += `<table class="crm-table"><thead><tr><th>Nom</th><th>Bien</th><th>Contact</th><th>Statut</th><th>Actions</th></tr></thead></table>`;
    section.querySelector('table').appendChild(container);

    const sortedOwnedKeys = Object.keys(window.proprietaireDB).filter(id => !window.proprietaireDB[id].archived);

    if (sortedOwnedKeys.length === 0) {
        container.innerHTML = `<tr><td colspan="5" style="text-align:center; padding:3rem; opacity:0.5;">Aucun dossier actif dans le répertoire.</td></tr>`;
        return;
    }

    sortedOwnedKeys.forEach(id => {
        const data = window.proprietaireDB[id];

        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>
                <div style="display:flex; align-items:center; gap:10px;">
                    <div style="width:35px; height:35px; background:var(--gold); color:black; border-radius:50%; display:flex; align-items:center; justify-content:center; font-weight:800; font-size:0.8rem;">
                        ${data.nom ? data.nom.charAt(0) : 'P'}
                    </div>
                    <strong>${data.nom}</strong>
                </div>
            </td>
            <td><strong>${data.bien}</strong><br><small style="opacity:0.6;">${data.adresse}</small></td>
            <td>
                ${data.ownerTel ? `
                    <div style="display:flex; align-items:center; gap:8px;">
                        <span style="font-size:0.85rem; font-weight:700;">${data.ownerTel}</span>
                        <a href="https://wa.me/${data.ownerTel.replace(/[^0-9]/g, '')}" target="_blank" class="status-pill" style="background:#25D366; color:white; border:none; padding:4px 10px; font-size:0.7rem; text-decoration:none; display:inline-flex; align-items:center; gap:4px; border-radius:20px;">
                            <i class="fa-brands fa-whatsapp"></i> WhatsApp
                        </a>
                    </div>
                ` : '<span style="opacity:0.5; font-size:0.8rem;">Non renseigné</span>'}
            </td>
            <td>
                <span class="status-pill ${data.isClient ? 'st-in' : 'st-arr'}" style="font-size:0.65rem; font-weight:900;">${data.isClient ? '✓ PARTENAIRE CLIENT' : '⏳ LEAD PROSPECT'}</span> 
                ${data.eliteReady ? '<i class="fa-solid fa-crown" style="color:var(--gold); margin-left:8px;" title="Elite Ready"></i>' : ''}
            </td>
            <td>
                <div style="display:flex; gap:8px;">
                    <button class="btn-outline" onclick="window.showFicheProspect('${id}')" title="Modifier le dossier" style="color:var(--gold); border-color:var(--gold);"><i class="fa-solid fa-pen-to-square"></i></button>
                    ${data.isClient ? `<button class="btn-outline" onclick="window.switchView('legal')" title="Documents Juridiques"><i class="fa-solid fa-gavel"></i></button>` : ''}
                    <button class="btn-outline" onclick="window.archiveRecord('owner', '${id}')" title="Archiver le dossier"><i class="fa-solid fa-box-archive"></i></button>
                </div>
            </td>
        `;
        container.appendChild(tr);
    });
};

// --- ELITE OPERATIONAL MODULES ---

window.assignMissionTurno = function (resId) {
    const res = window.opsDB.reservations.find(r => r.id === resId);
    if (!res) return;

    const staffChoice = prompt("À qui souhaitez-vous assigner cette mission de ménage ?\n(Ex: Fatima, Zahra, Equipe A)", "Fatima");
    if (!staffChoice) return;

    // Create a mission from this checkout
    const newMission = {
        id: "m_turno_" + Date.now(),
        type: "Ménage Turno",
        priority: "Haute",
        title: `Ménage & Préparation Elite - ${res.client}`,
        prop: res.bien,
        assignedTo: staffChoice,
        date: res.checkout,
        status: "Assigné",
        archived: false
    };

    if (!window.opsDB.missions) window.opsDB.missions = [];
    window.opsDB.missions.push(newMission);

    // Update reservation status if needed or just notify
    alert(`Mission Elite assignée à ${staffChoice} pour le bien ${res.bien}.`);

    localStorage.setItem('aj_elite_ops', JSON.stringify(window.opsDB));
    if (window.saveCloudData) window.saveCloudData();
    window.refreshAllViews();
};

window.completeMission = function (missionId) {
    const mission = window.opsDB.missions.find(m => m.id === missionId);
    if (!mission) return;

    if (confirm(`Confirmer que la mission "${mission.title}" est terminée ?`)) {
        mission.status = "Terminé";
        mission.completedAt = new Date().toISOString();
        mission.archived = true; // Auto-archive on completion for City Manager view clarity

        localStorage.setItem('aj_elite_ops', JSON.stringify(window.opsDB));
        if (window.saveCloudData) window.saveCloudData();
        window.refreshAllViews();
        alert("Mission clôturée avec succès.");
    }
};

window.renderTurnoView = function () {
    const container = document.getElementById('turno-missions-list');
    if (!container) return;
    container.innerHTML = window.renderViewHeader('turno', 'Logistique Housekeeping', 'Synchronisation Turno & Préparation');

    // Message descriptif Elite
    container.innerHTML += `
        <div style="background:rgba(201,168,76,0.05); border-left:4px solid var(--gold); padding:1.2rem; margin-bottom:1.5rem; font-size:0.95rem; font-family:'Manrope'; font-weight:700; color:var(--dark); display:flex; gap:12px; align-items:center;">
            <i class="fa-solid fa-broom" style="color:var(--gold); font-size:1.2rem;"></i>
            <span>Logistique Housekeeping (Turno) — Synchronisation en temps réel avec vos calendriers de réservation. Programmez ici les nettoyages de fond et préparations Elite dès la sortie des voyageurs.</span>
        </div>
    `;

    // Housekeeping missions from check-outs
    const checkouts = window.opsDB.reservations.filter(r => (r.statut === 'Départ' || r.statut === 'En Séjour') && !r.archived);

    if (checkouts.length === 0) {
        container.innerHTML += '<p style="opacity:0.5; font-style:italic; text-align:center; padding:2rem;">Aucun départ voyageur imminent nécéssitant un ménage.</p>';
        return;
    }

    checkouts.forEach(res => {
        const div = document.createElement('div');
        div.className = 'panel';
        div.style.padding = '1.5rem';
        div.style.marginBottom = '1rem';
        div.style.borderLeft = '6px solid var(--accent)';

        const alreadyAssigned = window.opsDB.missions.some(m => m.prop === res.bien && m.type === "Ménage Turno" && m.date === res.checkout);

        div.innerHTML = `
            <div style="display:flex; justify-content:space-between; align-items:center;">
                <div>
                    <h4 style="margin:0; font-family:'Manrope';">${res.bien}</h4>
                    <p style="margin:5px 0; font-size:0.8rem; color:#64748b;">Ménage de sortie / Voyageur: <strong>${res.client}</strong></p>
                    <p style="margin:0; font-size:0.75rem; color:var(--gold);">Prévu le : <strong>${res.checkout}</strong></p>
                </div>
                <div style="display:flex; gap:10px;">
                    ${alreadyAssigned ? '<span class="status-pill st-in">Assigné</span>' : '<span class="status-pill st-arr">À assigner</span>'}
                    <button class="btn-new" style="padding:0.5rem 1rem; font-size:0.8rem;" ${alreadyAssigned ? 'disabled style="opacity:0.5;"' : ''} onclick="window.assignMissionTurno('${res.id}')">
                        ${alreadyAssigned ? 'Déjà Transmis' : 'Assigner Mission'}
                    </button>
                </div>
            </div>
            <div style="margin-top:1rem; display:grid; grid-template-columns: repeat(3, 1fr); gap:10px;">
                <div style="background:#f8fafc; padding:10px; border-radius:10px; text-align:center;">
                    <i class="fa-solid fa-camera" style="color:#94a3b8;"></i><br><span style="font-size:0.7rem; font-weight:700;">Check-list Photos</span>
                </div>
                <div style="background:#f8fafc; padding:10px; border-radius:10px; text-align:center;">
                    <i class="fa-solid fa-clipboard-check" style="color:#94a3b8;"></i><br><span style="font-size:0.7rem; font-weight:700;">Inventaire Linge</span>
                </div>
                <div style="background:#f8fafc; padding:10px; border-radius:10px; text-align:center;">
                    <i class="fa-solid fa-star" style="color:#94a3b8;"></i><br><span style="font-size:0.7rem; font-weight:700;">Standard Elite</span>
                </div>
            </div>
        `;
        container.appendChild(div);
    });
};

window.renderCityManager = function () {
    const container = document.getElementById('city-missions-list');
    if (!container) return;
    container.innerHTML = window.renderViewHeader('city', 'Pilotage des Interventions', 'Monitoring des missions terrain');

    // Standardized Elite Note for City Manager Missions
    let note = container.parentElement.querySelector('.view-note');
    if (!note) {
        note = document.createElement('div');
        note.className = 'view-note';
        note.style = "background:rgba(201,168,76,0.05); border-left:4px solid var(--gold); padding:1.2rem; margin-bottom:1.5rem; font-size:0.95rem; font-family:'Manrope'; font-weight:700; color:var(--dark); display:flex; gap:12px; align-items:center;";
        note.innerHTML = `
            <i class="fa-solid fa-person-military-to-person" style="color:var(--gold); font-size:1.2rem;"></i>
            <span>Pilotage des Interventions — Planification et monitoring de vos missions terrain (Maintenance, Intendance, Accueil). La réactivité est la clé du standard AJ Elite.</span>
        `;
        container.appendChild(note);
    } else {
        container.appendChild(note);
    }

    if (!window.opsDB) window.opsDB = { reservations: [], missions: [] };
    if (!window.opsDB.missions) window.opsDB.missions = [];

    const activeMissions = window.opsDB.missions.filter(m => !m.archived);

    if (activeMissions.length === 0) {
        container.innerHTML += '<p style="opacity:0.5; font-style:italic; text-align:center; padding:3rem;">Aucune mission terrain active. Utilisez "Ajouter une mission" pour lancer une intervention.</p>';
        return;
    }

    activeMissions.forEach(m => {
        const div = document.createElement('div');
        div.className = 'panel';
        div.style.padding = '1.2rem';
        div.style.marginBottom = '1rem';
        div.style.borderLeft = `6px solid ${m.priority === 'Critique' ? '#ef4444' : (m.priority === 'Haute' ? '#f59e0b' : '#3b82f6')}`;

        div.innerHTML = `
            <div style="display:flex; justify-content:space-between; align-items:center;">
                <div style="display:flex; align-items:center; gap:15px;">
                    <div>
                        <strong style="font-size:0.75rem; color:#64748b; text-transform:uppercase;">${m.type} — ${m.status || 'En cours'}</strong>
                        <h4 style="margin:2px 0; font-family:'Manrope';">${m.title}</h4>
                        <span style="font-size:0.8rem; font-weight:700; color:var(--gold);">${m.prop}</span>
                        ${m.assignedTo ? `<br><span style="font-size:0.7rem; opacity:0.7;">Assigné à : <strong>${m.assignedTo}</strong></span>` : ''}
                    </div>
                </div>
                <div style="display:flex; gap:10px;">
                    <button class="btn-new" onclick="window.completeMission('${m.id}')" style="background:var(--green);"><i class="fa-solid fa-check"></i> Clôturer</button>
                    <button class="btn-outline" title="Archiver" onclick="window.archiveRecord('mission', '${m.id}')"><i class="fa-solid fa-box-archive"></i></button>
                </div>
            </div>
        `;
        container.appendChild(div);
    });
};


window.sendPoliceFiche = function (resId) {
    const res = window.opsDB.reservations.find(r => r.id === resId);
    if (!res) return;
    const prop = Object.values(window.proprietaireDB).find(p => p.bien === res.bien);
    const ficheUrl = prop ? prop.fichesafeUrl : "https://fichesafe.com/new";

    const msg = `Bonjour *${res.voyageur}*, \n\nDans le cadre de votre séjour AJ Élite à *${res.bien}*, merci de compléter votre fiche de police obligatoire via ce lien sécurisé : \n\n🔗 ${ficheUrl}\n\nÀ très vite ! \nL'équipe AJ Élite.`;
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank');
};

window.sendStaffMission = function (missionId) {
    const m = window.opsDB.missions.find(mission => mission.id === missionId);
    if (!m) return;
    m.notified = true;
    localStorage.setItem('aj_elite_ops', JSON.stringify(window.opsDB));

    const msg = `*MISSION ELITE* \n\n📍 Bien: ${m.prop} \n🛠 Type: ${m.type} \n📝 Mission: ${m.title} \n📅 Date: ${m.date || 'Dès que possible'} \n\nMerci de confirmer une fois terminé.`;
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank');
    window.renderCommHub();
};

window.showMissionForm = function () {
    console.log('Elite: Opening mission creation form...');
    const container = document.getElementById('city-missions-list');
    if (!container) {
        console.error('Container city-missions-list not found');
        return;
    }

    // Toggle/Prepend form
    const existingForm = document.getElementById('new-mission-form');
    if (existingForm) {
        existingForm.remove();
        return;
    }

    const formDiv = document.createElement('div');
    formDiv.id = 'new-mission-form';
    formDiv.className = 'panel';
    formDiv.style.padding = '1.5rem';
    formDiv.style.marginBottom = '2rem';
    formDiv.style.border = '2px solid var(--gold)';
    formDiv.style.background = 'rgba(201,168,76,0.05)';
    formDiv.style.animation = 'fadeIn 0.3s ease';

    formDiv.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:1.5rem;">
            <h4 style="margin:0; color:var(--gold); font-family:'Manrope'; font-weight:800;">🚀 Nouvelle Mission Terrain</h4>
            <button class="btn-outline" onclick="document.getElementById('new-mission-form').remove()" style="border:none; background:none; font-size:1.2rem; cursor:pointer;"><i class="fa-solid fa-xmark"></i></button>
        </div>
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:1.5rem; margin-bottom:1.5rem;">
            <div>
                <label style="display:block; font-size:0.75rem; margin-bottom:8px; font-weight:800; text-transform:uppercase; color:#64748b;">Type de Mission</label>
                <select id="m-type" class="search-bar" style="width:100%; padding:0.8rem; border-radius:12px;">
                    <option>Maintenance</option>
                    <option>Intendance</option>
                    <option>Accueil Voyageur</option>
                    <option>Course / Achat</option>
                    <option>Contrôle Qualité</option>
                </select>
            </div>
            <div>
                <label style="display:block; font-size:0.75rem; margin-bottom:8px; font-weight:800; text-transform:uppercase; color:#64748b;">Priorité</label>
                <select id="m-priority" class="search-bar" style="width:100%; padding:0.8rem; border-radius:12px;">
                    <option>Normale</option>
                    <option>Haute</option>
                    <option style="color:#ef4444; font-weight:bold;">Critique</option>
                </select>
            </div>
        </div>
        <div style="margin-bottom:1.5rem;">
            <label style="display:block; font-size:0.75rem; margin-bottom:8px; font-weight:800; text-transform:uppercase; color:#64748b;">Titre de la mission / Description courte</label>
            <input type="text" id="m-title" placeholder="Ex: Réparation climatisation salon" class="search-bar" style="width:100%; padding:0.8rem; border-radius:12px;">
        </div>
        <div style="margin-bottom:2rem;">
            <label style="display:block; font-size:0.75rem; margin-bottom:8px; font-weight:800; text-transform:uppercase; color:#64748b;">Propriété concernée (Clients & Prospects)</label>
            <select id="m-prop" class="search-bar" style="width:100%; padding:0.8rem; border-radius:12px;">
                ${Object.keys(window.proprietaireDB).map(id => {
        const p = window.proprietaireDB[id];
        if (p.archived) return '';
        const status = (p.isClient) ? '✓ CLIENT' : '⏳ PROSPECT';
        return `<option value="${p.bien}">${status} - ${p.bien}</option>`;
    }).join('')}
            </select>
        </div>
        <div style="display:flex; gap:15px;">
            <button class="btn-new" onclick="window.saveMission()" style="padding:1rem 2rem;">Confirmer la Création</button>
            <button class="btn-outline" onclick="document.getElementById('new-mission-form').remove()" style="padding:1rem 2rem;">Annuler</button>
        </div>
    `;

    // Insert at the top of the list, but after the description if it exists
    const descriptiveMsg = container.querySelector('div');
    if (descriptiveMsg && descriptiveMsg.style.borderLeft) {
        descriptiveMsg.after(formDiv);
    } else {
        container.prepend(formDiv);
    }

    // Scroll to form
    formDiv.scrollIntoView({ behavior: 'smooth', block: 'center' });
};

window.saveMission = function () {
    const type = document.getElementById('m-type').value;
    const priority = document.getElementById('m-priority').value;
    const title = document.getElementById('m-title').value;
    const prop = document.getElementById('m-prop').value;

    if (!title) { alert('Merci de préciser le titre de la mission'); return; }

    const newMission = {
        id: "m_" + Date.now(),
        type: type,
        priority: priority,
        title: title,
        prop: prop,
        date: new Date().toISOString().split('T')[0],
        archived: false
    };

    if (!window.opsDB) window.opsDB = { reservations: [], missions: [] };
    if (!window.opsDB.missions) window.opsDB.missions = [];

    window.opsDB.missions.push(newMission);
    localStorage.setItem('aj_elite_ops', JSON.stringify(window.opsDB));
    if (window.saveCloudData) window.saveCloudData();
    window.renderCityManager();
};

window.renderCommHub = function (forceFilter) {
    const mainContainer = document.getElementById('view-comm-hub');
    if (!mainContainer) return;
    mainContainer.innerHTML = window.renderViewHeader('comm-hub', 'Elite CommHub', 'WhatsApp Automation & Guest Journey');

    const grid = document.createElement('div');
    grid.className = 'comm-grid';
    mainContainer.appendChild(grid);

    const filter = forceFilter || 'clients';

    const banner = `
        <div style="background:rgba(201,168,76,0.05); border-left:4px solid var(--gold); padding:1.2rem; border-radius:12px; margin-bottom:1.5rem; font-size:0.95rem; font-family:'Manrope'; font-weight:700; color:var(--dark); display:flex; gap:15px; align-items:center;">
            <i class="fa-solid fa-wand-magic-sparkles" style="color:var(--gold); font-size:1.2rem;"></i>
            <span>WhatsApp Elite Hub — Automatisation des flux de conversations stratégiques pour vos 8 dossiers officiels.</span>
        </div>
    `;

    // Structure du Hub avec Navigation par Onglets
    grid.innerHTML = `
        ${banner}
        <div class="panel-header" style="margin-bottom:2rem;">
            <h2 style="font-family:'Manrope'; font-weight:800; color:var(--gold); margin:0;">
                <i class="fa-solid fa-comments"></i> Hub de Communication Stratégique
            </h2>
            <div style="display:flex; gap:10px; margin-top:1rem; background:rgba(0,0,0,0.2); padding:5px; border-radius:12px; width:fit-content;">
                <button class="btn-tab ${filter === 'clients' ? 'active' : ''}" onclick="window.renderCommHub('clients')" style="padding:0.6rem 1.2rem; border-radius:10px; border:none; cursor:pointer; font-weight:700; font-size:0.8rem;">
                    <i class="fa-solid fa-suitcases"></i> Clients VIP
                </button>
                <button class="btn-tab ${filter === 'proprios' ? 'active' : ''}" onclick="window.renderCommHub('proprios')" style="padding:0.6rem 1.2rem; border-radius:10px; border:none; cursor:pointer; font-weight:700; font-size:0.8rem;">
                    <i class="fa-solid fa-crown"></i> Propriétaires
                </button>
                <button class="btn-tab ${filter === 'staff' ? 'active' : ''}" onclick="window.renderCommHub('staff')" style="padding:0.6rem 1.2rem; border-radius:10px; border:none; cursor:pointer; font-weight:700; font-size:0.8rem;">
                    <i class="fa-solid fa-users-gear"></i> Équipe Terrain
                </button>
            </div>
        </div>

        <div id="comm-hub-content" class="panel">
            <table class="crm-table">
                <thead>
                    <tr id="comm-header-row"></tr>
                </thead>
                <tbody id="comm-tbody"></tbody>
            </table>
        </div>
    `;

    const headerRow = document.getElementById('comm-header-row');
    const tbody = document.getElementById('comm-tbody');
    const todayStr = "2026-04-14";
    const today = new Date(todayStr);

    if (filter === 'clients') {
        headerRow.innerHTML = `<th>Client VIP</th><th>Bien</th><th>Trigger Elite</th><th>Actions</th>`;
        const tasks = [];
        window.opsDB.reservations.forEach(res => {
            if (res.archived) return;
            const checkin = new Date(res.checkin);
            const checkout = new Date(res.checkout);
            const diffCheckin = Math.ceil((checkin - today) / (1000 * 60 * 60 * 24));
            const diffCheckout = Math.ceil((checkout - today) / (1000 * 60 * 60 * 24));

            if (diffCheckin === 3) tasks.push({ res, type: 'POLICE_FORM', label: 'Fiche de Police (J-3)', priority: 'badge-reg' });
            if (diffCheckin === 1) tasks.push({ res, type: 'CHECKIN_GUIDE', label: 'Guide Arrivée (J-1)', priority: 'badge-urgent' });
            if (diffCheckin === 0) tasks.push({ res, type: 'WELCOME', label: 'Accueil (Jour J)', priority: 'badge-urgent' });
            if (diffCheckout === 0) tasks.push({ res, type: 'CHECKOUT_INSTRUCTIONS', label: 'Départ (Jour J)', priority: 'badge-urgent' });
        });

        if (tasks.length === 0) {
            tbody.innerHTML = '<tr><td colspan="4" style="text-align:center; padding:3rem; opacity:0.5; font-style:italic;">Aucun message critique prévu aujourd\'hui.</td></tr>';
        } else {
            tasks.forEach(task => {
                const tr = document.createElement('tr');
                tr.innerHTML = `
                    <td><strong>${task.res.client}</strong></td>
                    <td>${task.res.bien}</td>
                    <td><span class="status-pill ${task.priority}">${task.label}</span></td>
                    <td>
                        <button class="btn-new" style="background:#25d366;" onclick="window.sendWhatsApp('${task.res.id}', '${task.type}')"><i class="fa-brands fa-whatsapp"></i> Envoyer</button>
                    </td>
                `;
                tbody.appendChild(tr);
            });
        }
    } else if (filter === 'proprios') {
        headerRow.innerHTML = `<th>Propriétaire</th><th>Bien</th><th>Statut</th><th>Actions</th>`;
        Object.keys(window.proprietaireDB).forEach(id => {
            const p = window.proprietaireDB[id];
            if (p.archived) return;
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td><strong>${p.nom}</strong></td>
                <td>${p.bien}</td>
                <td><span class="status-pill ${p.isClient ? 'st-in' : 'st-arr'}">${p.isClient ? 'Client' : 'Prospect'}</span></td>
                <td>
                    <div style="display:flex; gap:8px;">
                        <button class="btn-new" style="background:#25d366;" onclick="window.open('https://wa.me/${(p.ownerTel || '').replace(/[^0-9]/g, '')}', '_blank')"><i class="fa-brands fa-whatsapp"></i> WhatsApp</button>
                        <button class="btn-outline" onclick="window.showFicheProspect('${id}')"><i class="fa-solid fa-address-card"></i> Fiche</button>
                    </div>
                </td>
            `;
            tbody.appendChild(tr);
        });
    } else if (filter === 'staff') {
        headerRow.innerHTML = `<th>Intervenant</th><th>Rôle</th><th>Service</th><th>Actions</th>`;
        Object.keys(window.staffDB).forEach(id => {
            const s = window.staffDB[id];
            if (!s.active) return;
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td><strong>${s.name}</strong></td>
                <td><span class="status-pill badge-reg" style="background:rgba(201,168,76,0.1); color:var(--dark);">${s.role}</span></td>
                <td>${s.specialty}</td>
                <td>
                    <button class="btn-new" style="background:#25d366;" onclick="window.open('https://wa.me/${(s.tel || '').replace(/[^0-9]/g, '')}', '_blank')">
                        <i class="fa-brands fa-whatsapp"></i> Chat
                    </button>
                </td>
            `;
            tbody.appendChild(tr);
        });
    }
};

window.previewEliteMessage = function (resId, type) {
    const text = window.generateMessageText(resId, type);
    let modal = document.getElementById('preview-modal');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'preview-modal';
        modal.className = 'modal';
        document.body.appendChild(modal);
    }

    modal.style.display = 'flex';
    modal.innerHTML = `
        <div class="modal-content" style="max-width:450px;">
            <div style="display:flex; justify-content:space-between; margin-bottom:1.5rem;">
                <h3 style="margin:0;">Simulateur WhatsApp</h3>
                <button onclick="document.getElementById('preview-modal').style.display='none'" style="border:none; background:none; cursor:pointer; font-size:1.2rem;">&times;</button>
            </div>
            <div class="chat-preview" style="width:100%; margin:0 auto;">
                <div class="chat-bubble">
                    ${text.replace(/\n/g, '<br>')}
                    <div style="text-align:right; font-size:0.6rem; color:#666; margin-top:5px;">${new Date().getHours()}:${new Date().getMinutes()} ✓✓</div>
                </div>
            </div>
            <div style="margin-top:2rem; text-align:center;">
                <p style="font-size:0.8rem; color:#64748b; margin-bottom:1.5rem;">Ceci est un aperçu du message "ton élite" qui sera envoyé.</p>
                <button class="btn-new" style="background:#25d366; width:100%;" onclick="document.getElementById('preview-modal').style.display='none'; window.sendWhatsApp('${resId}', '${type}')">
                    <i class="fa-brands fa-whatsapp"></i> Envoyer maintenant
                </button>
            </div>
        </div>
    `;
};

window.renderListingLaunchpad = function () {
    const container = document.getElementById('listing-launchpad-container');
    if (!container) return;
    container.innerHTML = window.renderViewHeader('launchpad', 'Référencement & Visibilité', 'Optimisation des plateformes');

    // Standardized Elite Note for Listing Launchpad
    let note = container.parentElement.querySelector('.view-note');
    if (!note) {
        note = document.createElement('div');
        note.className = 'view-note';
        note.style = "background:rgba(201,168,76,0.05); border-left:4px solid var(--gold); padding:1rem; margin-bottom:1.5rem; font-size:0.95rem; font-family:'Manrope'; font-weight:700; color:var(--dark); display:flex; gap:12px; align-items:center;";
        note.innerHTML = `
            <i class="fa-solid fa-earth-africa" style="color:var(--gold); font-size:1.2rem;"></i>
            <span>Référencement & Visibilité — Optimisez la présence numérique de vos actifs sur les plateformes majeures (Airbnb, Booking, Google). Assurez une visibilité maximale pour capturer l'audience Elite mondiale.</span>
        `;
        container.before(note);
    }

    Object.keys(window.proprietaireDB).forEach(k => {
        const p = window.proprietaireDB[k];
        if (p.archived) return;

        const div = document.createElement('div');
        div.className = 'launchpad-row';

        const getStatusClass = (s) => s === 'active' ? 'st-active' : (s === 'pending' ? 'st-pending' : 'st-inactive');
        const getStatusText = (s) => s === 'active' ? 'En ligne' : (s === 'pending' ? 'Attente' : 'Inactif');

        div.innerHTML = `
            <div>
                <strong style="font-size:0.9rem;">${p.bien}</strong>
                <div style="font-size:0.75rem; color:#64748b;">Propriétaire: ${p.nom}</div>
            </div>
            <div class="launchpad-platforms">
                <div class="status-indicator ${getStatusClass(p.listings.airbnb)}">
                    <i class="fa-brands fa-airbnb"></i> ${getStatusText(p.listings.airbnb)}
                </div>
                <div class="status-indicator ${getStatusClass(p.listings.booking)}">
                    <i class="fa-solid fa-b"></i> ${getStatusText(p.listings.booking)}
                </div>
                <div class="status-indicator ${getStatusClass(p.listings.google)}">
                    <i class="fa-brands fa-google"></i> ${getStatusText(p.listings.google)}
                </div>
            </div>
        `;
        container.appendChild(div);
    });
};

window.renderProperties = function () {
    const container = document.getElementById('properties-grid');
    const viewSection = document.getElementById('view-properties');
    if (!container || !viewSection) return;
    viewSection.innerHTML = window.renderViewHeader('properties', 'Catalogue Immobilier', 'Gestion de vos actifs') + viewSection.innerHTML;

    // Inject explanatory note
    let note = viewSection.querySelector('.view-note');
    if (!note) {
        note = document.createElement('div');
        note.className = 'view-note';
        note.style = "background:rgba(201,168,76,0.05); border-left:4px solid var(--gold); padding:1.2rem; border-radius:12px; margin-bottom:2rem; font-size:0.95rem; font-family:'Manrope'; font-weight:700; color:var(--dark); display:flex; gap:15px; align-items:center;";
        note.innerHTML = `
            <i class="fa-solid fa-house-chimney-window" style="color:var(--gold); font-size:1.2rem;"></i>
            <span>Catalogue Immobilier AJ Élite — État des lieux de vos actifs sous gestion. Supervisez ici les informations clés, les tarifs moyens et le statut opérationnel de chaque propriété.</span>
        `;
        viewSection.prepend(note);
    }

    // Filter indicator
    let filterBanner = viewSection.querySelector('.filter-banner');
    if (window.currentPropertyFilter) {
        if (!filterBanner) {
            filterBanner = document.createElement('div');
            filterBanner.className = 'filter-banner';
            filterBanner.style = "background:rgba(52,152,219,0.1); padding:0.8rem; border-radius:8px; margin-bottom:1rem; display:flex; justify-content:space-between; align-items:center; border:1px solid rgba(52,152,219,0.3);";
            viewSection.insertBefore(filterBanner, container);
        }
        const filterType = window.currentPropertyFilter === 'client' ? 'Clients Actifs' : 'Dossiers en étude';
        filterBanner.innerHTML = `
            <span><i class="fa-solid fa-filter"></i> Affichage : <strong>${filterType}</strong></span>
            <button class="btn-outline" style="padding:4px 12px; font-size:0.75rem;" onclick="window.currentPropertyFilter=null; window.renderProperties(); this.parentElement.remove();">Voir tout</button>
        `;
    } else if (filterBanner) {
        filterBanner.remove();
    }

    container.innerHTML = '';

    Object.keys(window.proprietaireDB).forEach(id => {
        const p = window.proprietaireDB[id];
        if (p.archived) return;

        // Filtering Logic
        if (window.currentPropertyFilter === 'client' && p.isClient !== true) return;
        if (window.currentPropertyFilter === 'prospect' && p.isClient === true) return;

        const card = document.createElement('div');
        card.className = 'prop-card';
        card.innerHTML = `
            <div class="prop-card-img" style="background-image: url('${p.image || 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=400&q=80'}')">
                <div class="prop-card-badge" style="background:${p.isClient ? '#C9A84C' : '#fff'}; color:${p.isClient ? '#fff' : '#C9A84C'}; border:${p.isClient ? 'none' : '1px solid #C9A84C'};">
                    ${p.isClient ? 'CLIENT' : 'PROSPECT'}
                </div>
                ${p.eliteReady ? '<div class="elite-badge"><i class="fa-solid fa-crown"></i> Elite Ready</div>' : ''}
                <button class="btn-edit-float" onclick="window.showFicheProspect('${id}')" style="position:absolute; top:10px; right:10px; background:var(--gold); border:none; border-radius:50%; width:30px; height:30px; cursor:pointer; color:black; display:flex; align-items:center; justify-content:center; box-shadow:0 4px 10px rgba(0,0,0,0.3);"><i class="fa-solid fa-pen" style="font-size:0.8rem;"></i></button>
            </div>
            <div class="prop-card-content">
                <div style="display:flex; justify-content:space-between; align-items:flex-start;">
                    <h4 style="margin:0;">${p.bien} ${p.eliteReady ? '<i class="fa-solid fa-crown" style="color:var(--gold); font-size:0.8rem;"></i>' : ''}</h4>
                </div>
                <p style="margin:5px 0;"><i class="fa-solid fa-location-dot"></i> ${p.adresse}</p>
                <p style="margin:5px 0; font-size:0.8rem; font-weight:700; color:var(--dark); opacity:0.8;"><i class="fa-solid fa-user"></i> ${p.nom}</p>
                <div style="display:flex; justify-content:space-between; align-items:center; margin-top:1rem;">
                    <div style="font-size:0.8rem; font-weight:700; color:var(--accent);">${p.prixMoyen} MAD / nuit</div>
                    <div style="display:flex; gap:8px;">
                        <button class="btn-outline" onclick="window.genererAuditElite('${id}')" title="Audit Elite"><i class="fa-solid fa-file-invoice"></i></button>
                        <button class="btn-outline" onclick="window.archiveRecord('owner', '${id}')" style="color:#ef4444;" title="Archiver"><i class="fa-solid fa-trash-can"></i></button>
                    </div>
                </div>
            </div>
        `;
        container.appendChild(card);
    });
};

window.handleGlobalSearch = function (query) {
    const q = query.toLowerCase();
    const rows = document.querySelectorAll('.crm-table tbody tr');

    rows.forEach(row => {
        const text = row.innerText.toLowerCase();
        if (text.includes(q)) {
            row.classList.remove('hidden-row');
        } else {
            row.classList.add('hidden-row');
        }
    });

    // Also filter cards if in grid view
    const cards = document.querySelectorAll('.prop-card, .panel');
    cards.forEach(card => {
        const text = card.innerText.toLowerCase();
        if (text.includes(q)) {
            card.style.display = 'block';
        } else {
            // Only hide if it's a property card, don't hide entire panels unless necessary
            if (card.classList.contains('prop-card')) {
                card.style.display = 'none';
            }
        }
    });
};

window.renderArchivedAudits = function () {
    const container = document.getElementById('view-archived-audits');
    if (container) container.innerHTML = '<div class="panel" style="padding:2rem; text-align:center;">Module Archives Audits (Prospection) en attente de synchronisation...</div>';
};

window.renderArchivedItems = function () {
    const container = document.getElementById('view-archives');
    if (!container) return;
    container.innerHTML = window.renderViewHeader('archives', 'Coffre-fort d\'Archives', 'Historique des données supprimées');

    const panel = document.createElement('div');
    panel.className = 'panel';
    container.appendChild(panel);

    const tbody = document.createElement('tbody');
    tbody.id = 'archives-table-body';
    panel.innerHTML = `<table class="crm-table"><thead><tr><th>Type</th><th>Élément</th><th>Date</th><th>Actions</th></tr></thead></table>`;
    panel.querySelector('table').appendChild(tbody);

    // Note explicative Archives
    let note = container.querySelector('.view-note');
    if (!note) {
        note = document.createElement('div');
        note.className = 'view-note';
        note.style = "background:rgba(201,168,76,0.05); border-left:4px solid var(--gold); padding:1rem; margin-bottom:1.5rem; font-size:0.9rem; font-family:'Manrope'; font-weight:700; color:var(--dark); display:flex; gap:12px; align-items:center;";
        note.innerHTML = `
            <i class="fa-solid fa-box-archive" style="color:var(--gold); font-size:1.1rem;"></i>
            <span>Coffre-fort d'Archives — Historique des données supprimées. Restaurez vos dossiers ou purgez-les définitivement pour libérer de l'espace.</span>
        `;
        panel.insertBefore(note, panel.firstChild);
    }

    tbody.innerHTML = '';

    const archivedItems = [];

    if (!window.proprietaireDB) {
        tbody.innerHTML = '<tr><td colspan="4" style="text-align:center; color:red;">Erreur: Base de données Propriétaires non chargée.</td></tr>';
        return;
    }

    // Collect archived owners
    Object.keys(window.proprietaireDB).forEach(id => {
        const item = window.proprietaireDB[id];
        if (item && item.archived) {
            archivedItems.push({
                type: 'Fiche Propriétaire',
                id: id,
                label: `<strong>${item.nom || 'Sans nom'}</strong> - ${item.bien || 'Sans bien'}`,
                rawType: 'owner',
                date: item.archivedAt ? String(item.archivedAt).split('T')[0] : 'Inconnue'
            });
        }
    });

    // Collect archived reservations
    (window.opsDB.reservations || []).forEach(res => {
        if (res && res.archived) {
            archivedItems.push({
                type: 'Réservation',
                id: res.id,
                label: `<strong>${res.client || 'Client'}</strong> (${res.bien || 'N/A'})`,
                rawType: 'reservation',
                date: res.archivedAt ? String(res.archivedAt).split('T')[0] : 'Inconnue'
            });
        }
    });

    // Collect archived missions
    (window.opsDB.missions || []).forEach(m => {
        if (m && m.archived) {
            archivedItems.push({
                type: 'Mission terrain',
                id: m.id,
                label: `<strong>${m.title || 'Sans titre'}</strong> - ${m.prop || 'N/A'}`,
                rawType: 'mission',
                date: m.archivedAt ? String(m.archivedAt).split('T')[0] : 'Inconnue'
            });
        }
    });

    if (archivedItems.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="4" style="text-align:center; padding:3rem; color:#64748b;">
                    <i class="fa-solid fa-box-open" style="font-size:2rem; display:block; margin-bottom:1rem; opacity:0.5;"></i>
                    Aucun élément archivé.<br>
                    <small style="display:block; margin-top:0.5rem;">Total dossiers en mémoire : ${Object.keys(window.proprietaireDB).length}</small>
                </td>
            </tr>`;
        return;
    }

    archivedItems.forEach(item => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td><span class="status-pill st-arr" style="font-size:0.6rem;">${item.type}</span></td>
            <td>${item.label}</td>
            <td>${item.date}</td>
            <td>
                <button class="btn-outline" title="Restaurer" onclick="window.restoreRecord('${item.rawType}', '${item.id}')"><i class="fa-solid fa-rotate-left"></i></button>
                <button class="btn-outline" title="Supprimer Définitivement" onclick="window.deleteRecordPermanently('${item.rawType}', '${item.id}')" style="color:#ef4444;"><i class="fa-solid fa-trash-can"></i></button>
            </td>
        `;
        tbody.appendChild(tr);
    });
};

window.rescueArchives = function () {
    const total = Object.keys(window.proprietaireDB || {}).length;
    let found = 0;
    Object.keys(window.proprietaireDB || {}).forEach(id => {
        if (window.proprietaireDB[id].archived) found++;
    });

    if (confirm(`DIAGNOSTIC ELITE :\n- Dossiers totaux en mémoire : ${total}\n- Dossiers archivés détectés : ${found}\n\nVoulez-vous forcer la restauration de TOUS les dossiers ?`)) {
        Object.keys(window.proprietaireDB || {}).forEach(id => {
            window.proprietaireDB[id].archived = false;
        });
        window.saveCloudData?.();
        window.refreshAllViews?.();
        alert("Tous les dossiers ont été restaurés vers l'onglet Propriétaires.");
    }
};

// --- ELITE BUSINESS SUITE (Generators, Finance, Legal) ---

window.toggleEliteInRad = function (propId, isChecked) {
    if (!window.proprietaireDB[propId]) return;
    window.proprietaireDB[propId].eliteReady = isChecked;
    localStorage.setItem('aj_elite_db', JSON.stringify(window.proprietaireDB));
    if (window.saveCloudData) window.saveCloudData();

    // Smooth UI re-render
    window.renderGeneratorsView();
};

window.renderGeneratorsView = function () {
    const section = document.getElementById('view-generators');
    if (!section) return;

    // Use universal header
    section.innerHTML = window.renderViewHeader('generator', 'Prospection & Rentabilité', 'Générateur d\'audits Elite');
    window.populateDbSelector(); // Sync the dropdown

    const selector = document.getElementById('db-selector-generator');
    const propId = selector ? selector.value : null;

    const banner = `
        <div style="background:rgba(201,168,76,0.05); border-left:4px solid var(--gold); padding:1.2rem; margin-bottom:1.5rem; font-size:0.95rem; font-family:'Manrope'; font-weight:700; color:var(--dark); display:flex; gap:15px; align-items:center;">
            <i class="fa-solid fa-wand-magic-sparkles" style="color:var(--gold); font-size:1.2rem;"></i>
            <span>Prospection & Rentabilité — Transformez vos prospects en clients Elite.</span>
        </div>
    `;

    if (!propId) {
        section.innerHTML += `
            ${banner}
            <div class="panel" style="padding:4rem; text-align:center;">
                <i class="fa-solid fa-folder-open" style="font-size:3rem; color:var(--gold); margin-bottom:1rem;"></i>
                <h3>Veuillez sélectionner un dossier pour commencer</h3>
            </div>
        `;
        return;
    }

    const prop = window.proprietaireDB[propId];
    section.innerHTML += `
        ${banner}
        <div style="display:flex; gap:15px; margin-bottom:2rem;">
            <div class="panel ${prop.eliteReady ? 'elite-active' : ''}" style="flex:1; padding:1.5rem; border-left: 4px solid var(--gold); position:relative;">
                <div style="display:flex; align-items:center; gap:1rem;">
                    <img src="${prop.image}" style="width:60px; height:60px; border-radius:8px; object-fit:cover;">
                    <div>
                        <h3 style="margin:0; display:flex; align-items:center; gap:0.5rem;">
                            ${prop.bien} 
                            ${prop.eliteReady ? '<span class="status-pill status-active" style="background:var(--gold); color:black; font-size:0.6rem; border:none;">ELITE ASSET</span>' : ''}
                        </h3>
                        <p style="margin:0; opacity:0.7;">Propriétaire: ${prop.nom} | ${prop.adresse}</p>
                    </div>
                </div>
                
                <!-- ELITE TOGGLE -->
                <div class="elite-toggle-container" style="position:absolute; top:1.5rem; right:1.5rem; display:flex; align-items:center; gap:0.8rem;">
                    <span style="font-size:0.75rem; font-weight:700; color:${prop.eliteReady ? 'var(--gold)' : 'inherit'}">ELITE READY</span>
                    <label class="switch">
                        <input type="checkbox" ${prop.eliteReady ? 'checked' : ''} onchange="window.toggleEliteInRad('${propId}', this.checked)">
                        <span class="slider round"></span>
                    </label>
                </div>
            </div>
            <div class="panel" style="width:300px; display:flex; justify-content:center; align-items:center;">
                <button class="btn-new" onclick="alert('Export PDF du dossier complet AJ ELITE...')"><i class="fa-solid fa-file-pdf"></i> Exporter Dossier Complet</button>
            </div>
        </div>

        <div style="display:grid; grid-template-columns: 1fr 1fr; gap:1.5rem;">
            <!-- SIMULATEUR RENTABILITÉ -->
            <div class="panel" style="padding:1.5rem;">
                <div class="panel-header" style="position:relative; overflow:hidden;">
                    <div style="position:absolute; top:12px; right:15px; background:var(--green); color:white; font-size:0.6rem; padding:2px 8px; border-radius:10px; font-weight:bold; letter-spacing:1px; animation: pulse 2s infinite;">LIVE</div>
                    <h3><i class="fa-solid fa-calculator"></i> Simulateur Rentabilité Elite</h3>
                </div>
                <div style="padding-top:1rem;">
                    <div style="margin-bottom:1rem;">
                        <label style="display:block; font-size:0.85rem; margin-bottom:0.5rem; opacity:0.8;">Prix moyen nuitée ${new Date().getFullYear()} (MAD)</label>
                        <input type="number" id="sim-price" class="search-bar" value="${prop.prixMoyen || 1000}" oninput="window.updateSimResult()">
                    </div>
                    <div style="margin-bottom:1rem;">
                        <label style="display:block; font-size:0.85rem; margin-bottom:0.5rem; opacity:0.8;">Taux d'occupation estimé (%)</label>
                        <input type="range" id="sim-occ" min="0" max="100" value="${prop.occupation || 60}" oninput="window.updateSimResult()" style="width:100%;">
                        <div id="occ-val" style="text-align:right; color:var(--gold); font-weight:bold; font-size:1.2rem;">${prop.occupation || 60}%</div>
                    </div>
                    <div style="margin-bottom:1rem; padding:1.2rem; background:linear-gradient(135deg, rgba(201,168,76,0.1) 0%, rgba(201,168,76,0.05) 100%); border-radius:12px; border: 1px solid rgba(201,168,76,0.2);">
                        <label style="display:block; margin-bottom:0.8rem; color:var(--gold); font-size:0.9rem; font-weight:bold;"><i class="fa-solid fa-landmark"></i> Fiscalité Marocaine (LF 2025)</label>
                        <select id="sim-tax-mode" class="search-bar" onchange="window.updateSimResult()" style="background:rgba(0,0,0,0.3);">
                            <option value="liberatoire">Option Libératoire (Taux direct 20%)</option>
                            <option value="reel">Régime au Réel (Net après charges)</option>
                        </select>
                        <p style="font-size:0.75rem; margin-top:0.5rem; opacity:0.6;">* Simulation basée sur les seuils légaux en vigueur.</p>
                    </div>
                    <hr style="opacity:0.1; margin:1.5rem 0;">
                    <button onclick="window.previewSimReport()" class="search-btn" style="width:100%; margin-top:1rem; background:var(--blue); display:flex; align-items:center; justify-content:center; gap:0.5rem;">
                        <i class="fa-solid fa-file-pdf"></i> Générer Rapport de Prestige
                    </button>

                    <div id="sim-result" style="text-align:center; margin-top:2rem; min-height:200px; border:1px dashed rgba(201,168,76,0.2); border-radius:15px; padding:1.5rem; display:flex; flex-direction:column; justify-content:center; background: rgba(201,168,76,0.02);">
                        <div style="font-size:1.5rem; color:var(--gold); margin-bottom:1rem;"><i class="fa-solid fa-chart-line"></i></div>
                        <div style="opacity:0.6; font-size:0.9rem;">Prêt pour la simulation ?</div>
                        <div style="opacity:0.4; font-size:0.75rem; margin-top:0.5rem;">Déplacez les curseurs pour voir votre potentiel Elite.</div>
                    </div>
                </div>
            </div>

            <!-- DOCUMENTS & AUDIT -->
            <div class="panel" style="padding:1.5rem;">
                <div class="panel-header"><h3><i class="fa-solid fa-gavel"></i> Documents & Mandats</h3></div>
                <div style="padding-top:1.5rem; display:flex; flex-direction:column; gap:1.2rem;">
                    <button class="btn-outline" style="justify-content:flex-start; height:auto; padding:1.5rem; background:rgba(255,255,255,0.02); border-color:rgba(201,168,76,0.3);" onclick="window.genererAuditElite('${propId}')">
                        <i class="fa-solid fa-file-invoice" style="font-size:2rem; margin-right:1.5rem; color:var(--gold);"></i>
                        <div style="text-align:left;">
                            <div style="font-weight:700; font-size:1rem; color:var(--gold);">Audit de Prestige ${new Date().getFullYear()}</div>
                            <div style="font-size:0.85rem; opacity:0.7;">Storytelling AI et analyse comparative de zone</div>
                        </div>
                    </button>
                    <button class="btn-outline" style="justify-content:flex-start; height:auto; padding:1.5rem; background:rgba(255,255,255,0.02); border-color:rgba(201,168,76,0.3);" onclick="window.genererMandatElite('${propId}')">
                        <i class="fa-solid fa-pen-nib" style="font-size:2rem; margin-right:1.5rem; color:var(--gold);"></i>
                        <div style="text-align:left;">
                            <div style="font-weight:700; font-size:1rem; color:var(--gold);">Mandat de Gestion Elite</div>
                            <div style="font-size:0.85rem; opacity:0.7;">Clauses d'exclusivité et barème ${new Date().getFullYear()}</div>
                        </div>
                    </button>
                </div>
            </div>
        </div>
    `;
    window.updateSimResult();
};

window.updateSimResult = function () {
    const price = parseFloat(document.getElementById('sim-price').value) || 0;
    const occ = parseFloat(document.getElementById('sim-occ').value) || 0;
    const taxMode = document.getElementById('sim-tax-mode').value;
    const occVal = document.getElementById('occ-val');
    if (occVal) occVal.innerText = occ + '%';

    const propId = document.getElementById('db-selector-generator').value;
    const prop = window.proprietaireDB[propId];
    if (!prop) return;

    const revenueBrut = price * (occ / 100) * 30.5; // Monthly avg
    const commission = revenueBrut * ((prop.commission || 20) / 100);
    let tax = 0;

    if (taxMode === 'liberatoire') {
        // LF 2025: 20% on Gross
        tax = revenueBrut * (window.economicModel.taxation.liberatoire.rate / 100);
    } else {
        // LF 2025: 40% abatement, then tax on 60% of Gross. 
        // We simulate with a 20% rate on the net imposable for comparison.
        const netImposable = revenueBrut * (1 - (window.economicModel.taxation.reel.abatement / 100));
        tax = netImposable * (window.economicModel.taxation.liberatoire.rate / 100);
    }

    const netProprio = revenueBrut - commission - tax;
    const annualRevenue = revenueBrut * 12;
    const isExempt = annualRevenue < window.economicModel.taxation.liberatoire.threshold;

    const resArea = document.getElementById('sim-result');
    if (resArea) {
        resArea.innerHTML = `
            <div style="font-size:0.85rem; opacity:0.7; letter-spacing:1px;">REVENU BRUT MENSUEL ESTIMÉ</div>
            <div style="font-size:2.5rem; font-weight:800; color:var(--gold); margin:0.5rem 0;">${Math.round(revenueBrut).toLocaleString()} <span style="font-size:1rem;">MAD</span></div>
            
            <div style="display:grid; grid-template-columns: 1fr 1fr 1fr; gap:1rem; margin-top:1.5rem; background:rgba(0,0,0,0.2); padding:1rem; border-radius:12px; border:1px solid rgba(201,168,76,0.2);">
                <div>
                    <div style="font-size:0.7rem; opacity:0.6; margin-bottom:0.3rem;">Com. AJ (${prop.commission || 20}%)</div>
                    <div style="color:#ff6b6b; font-weight:700;">-${Math.round(commission).toLocaleString()}</div>
                </div>
                <div>
                    <div style="font-size:0.7rem; opacity:0.6; margin-bottom:0.3rem;">Fiscalité (Est.)</div>
                    <div style="color:${isExempt ? 'var(--green)' : '#ff6b6b'}; font-weight:700;">
                        ${isExempt ? 'EXONÉRÉ' : '-' + Math.round(tax).toLocaleString()}
                    </div>
                    ${isExempt ? '<div style="font-size:0.5rem; opacity:0.5;">< 40k MAD/an</div>' : ''}
                </div>
                <div style="background:rgba(201,168,76,0.1); border-radius:8px; padding:0.3rem;">
                    <div style="font-size:0.7rem; opacity:0.9; margin-bottom:0.3rem; color:var(--gold);">NET PROPRIO</div>
                    <div style="color:var(--green); font-weight:900; font-size:1.1rem;">${Math.round(isExempt ? (revenueBrut - commission) : netProprio).toLocaleString()}</div>
                </div>
            </div>
        `;
    }
};

window.previewSimReport = function () {
    const res = document.getElementById('sim-result').innerHTML;
    if (!res || res.includes('Ajustez') || res.includes('Prêt')) {
        alert("Veuillez d'abord générer un résultat en bougeant les curseurs.");
        return;
    }

    const propName = document.getElementById('db-selector-generator').options[document.getElementById('db-selector-generator').selectedIndex].text;
    const price = document.getElementById('sim-price').value;
    const occ = document.getElementById('sim-occ').value;

    const printWin = window.open('', '_blank');
    printWin.document.write(`
        <html>
        <head>
            <title>Rapport de Rentabilité Elite - ${propName}</title>
            <style>
                @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;700;800&display=swap');
                body { font-family: 'Inter', sans-serif; padding: 20px; color: #1a1a1a; background: #f0f2f5; line-height: 1.6; }
                .no-print-zone { max-width: 800px; margin: 0 auto 20px auto; display: flex; justify-content: space-between; align-items: center; padding: 15px; background: #fff; border-radius: 12px; box-shadow: 0 4px 12px rgba(0,0,0,0.1); }
                .report-paper { max-width: 800px; margin: 0 auto; background: #fff; padding: 60px; border-radius: 4px; box-shadow: 0 10px 30px rgba(0,0,0,0.1); color: #000; min-height: 1100px; position: relative; }
                .header { border-bottom: 3px solid #c9a84c; padding-bottom: 30px; margin-bottom: 40px; display: flex; justify-content: space-between; align-items: flex-end; }
                .logo { font-weight: 800; font-size: 28px; letter-spacing: -1px; color: #000; }
                .gold { color: #c9a84c; }
                .title-block h1 { margin: 0; font-size: 32px; font-weight: 800; }
                .title-block p { margin: 5px 0 0; color: #666; font-size: 14px; text-transform: uppercase; letter-spacing: 2px; }
                .card { background: #f9f9f9; border: 1px solid #eee; padding: 40px; border-radius: 20px; margin: 30px 0; }
                .hypotheses { display: flex; gap: 40px; margin-bottom: 30px; padding: 20px; background: #fafafa; border-radius: 12px; border: 1px solid #f0f0f0; }
                .hyp-item { flex: 1; }
                .hyp-label { font-size: 11px; color: #999; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 5px; }
                .hyp-val { font-size: 18px; font-weight: 700; color: #c9a84c; }
                .footer { margin-top: 60px; padding-top: 30px; border-top: 1px solid #eee; text-align: center; font-size: 12px; color: #999; }
                .btn-print { background: #1a1a1a; color: #fff; border: none; padding: 10px 20px; border-radius: 6px; font-weight: 700; cursor: pointer; display: flex; align-items: center; gap: 10px; }
                .btn-print:hover { background: #c9a84c; }
                
                @media print {
                    .no-print-zone { display: none !important; }
                    body { background: #fff; padding: 0; }
                    .report-paper { box-shadow: none; padding: 40px; }
                }

                /* Adapt dynamic content styles for white background */
                #sim-result { text-align: center; }
                [style*="color:var(--gold)"] { color: #c9a84c !important; }
                [style*="color:var(--green)"] { color: #10b981 !important; }
                [style*="background:rgba(0,0,0,0.2)"] { background: #fff !important; border: 1px solid #eee !important; }
                [style*="opacity:0.6"] { opacity: 1 !important; color: #666 !important; }
            </style>
        </head>
        <body>
            <div class="no-print-zone">
                <div style="font-weight:700; color:#1a1a1a;">Prévisualisation du Rapport Stratégique</div>
                <button class="btn-print" onclick="window.print()">
                    <span style="font-size:1.2rem;">🖨️</span> Imprimer / Enregistrer PDF
                </button>
            </div>

            <div class="report-paper">
                <div class="header">
                    <div class="title-block">
                        <p>Simulation Stratégique 2026</p>
                        <h1>${propName}</h1>
                    </div>
                    <div class="logo">AJ ELITE <span class="gold">CONCIERGERIE</span></div>
                </div>
                
                <div class="hypotheses">
                    <div class="hyp-item">
                        <div class="hyp-label">Prix Moyen / Nuit</div>
                        <div class="hyp-val">${price} MAD</div>
                    </div>
                    <div class="hyp-item">
                        <div class="hyp-label">Taux d'Occupation</div>
                        <div class="hyp-val">${occ}%</div>
                    </div>
                    <div class="hyp-item">
                        <div class="hyp-label">Régime Fiscal</div>
                        <div class="hyp-val">LF 2025 (20%)</div>
                    </div>
                </div>

                <div class="card">
                    ${res}
                </div>

                <div style="margin-top:40px; padding:20px; border-radius:12px; background:#fff9e6; border:1px solid #ffe4b3; color:#856404; font-size:14px;">
                    <strong>Note :</strong> Cette simulation est basée sur les standards opérationnels Elite Partner. Elle inclut la gestion intégrale, le yield management dynamique et le service conciergerie 24/7.
                </div>

                <div class="footer">
                    Document Confidentiel · AJ Elite Conciergerie SARL · www.ajelite.ma<br>
                    Généré en temps réel par le système Mission Control Elite.
                </div>
            </div>
        </body>
        </html>
    `);
    printWin.document.close();
};

window.renderFinanceView = function () {
    const container = document.getElementById('view-finance');
    if (!container) return;

    // Universal Elite Header
    container.innerHTML = window.renderViewHeader('finance', 'Gestion Financière Elite', 'Suivi des flux, honoraires & débours');
    window.populateDbSelector();

    // Re-create the note
    const note = document.createElement('div');
    note.className = 'view-note';
    note.style = "background:rgba(201,168,76,0.05); border-left:4px solid var(--gold); padding:1.2rem; border-radius:15px; margin-bottom:2rem; font-size:0.95rem; font-family:'Manrope'; font-weight:700; color:var(--dark); display:flex; gap:15px; align-items:center;";
    note.innerHTML = `
        <i class="fa-solid fa-vault" style="color:var(--gold); font-size:1.2rem;"></i>
        <span>Transparence totale sur vos flux. Suivez ici les honoraires AJ Elite, les débours propriétaires et l'état des paiements.</span>
    `;
    container.appendChild(note);

    const contentArea = document.createElement('div');
    contentArea.id = 'finance-content-area';
    container.appendChild(contentArea);

    window.renderFinanceTabs('invoices');
};

window.renderFinanceTabs = function (tab) {
    const area = document.getElementById('finance-content-area');
    if (!area) return;

    if (tab === 'invoices') {
        area.innerHTML = `
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:2rem;">
                <div>
                    <h3 style="margin:0;">Facturation Mensuelle</h3>
                    <p style="margin:0; opacity:0.7;">Centralisation des commissions et débours</p>
                </div>
                <div style="display:flex; gap:1rem;">
                     <select id="invoice-prop-selector" class="search-bar" style="width:240px; border:1px solid var(--gold);" onchange="window.handleGlobalDossierChange(this.value)">
                        ${Object.keys(window.proprietaireDB).map(id => `<option value="${id}" ${id === window.activePropertyId ? 'selected' : ''}>${window.proprietaireDB[id].nom} - ${window.proprietaireDB[id].bien}</option>`).join('')}
                     </select>
                     <button class="btn-new" onclick="window.renderInvoicePreview()"><i class="fa-solid fa-calculator"></i> Générer Facture</button>
                </div>
            </div>
            <div id="invoice-preview-container">
                <table class="crm-table">
                    <thead>
                        <tr>
                            <th>Période</th>
                            <th>Propriétaire</th>
                            <th>Commission MAD</th>
                            <th>Débours MAD</th>
                            <th>Total Global</th>
                            <th>Statut</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td colspan="6" style="text-align:center; padding:3rem; opacity:0.5; font-style:italic;">Aucune facture émise pour cette période. Utilisez "Générer Facture" pour lancer le cycle.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
        `;
    } else {
        window.renderLedgerView(area);
    }
};

window.renderInvoicePreview = function () {
    const propId = document.getElementById('invoice-prop-selector').value;
    const prop = window.proprietaireDB[propId];
    const container = document.getElementById('invoice-preview-container');

    // Simulate Data Calculation
    // 1. Commissions (Mock from reservations)
    const commissionRate = prop.commission || 20;
    const totalGross = 35000; // Mock month total
    const commissionVal = totalGross * (commissionRate / 100);

    // 2. Disbursements (Real from missions)
    const billableMissions = window.opsDB.missions.filter(m => m.prop === prop.bien && m.isBillable);
    const totalDebours = billableMissions.reduce((acc, m) => acc + (m.cost || 0), 0);

    container.innerHTML = `
        <div class="panel" style="padding:3rem; background:white; color:#1a1a1a; max-width:800px; margin:2rem auto; border: 1px solid #ddd; position:relative;">
            <div style="position:absolute; top:0; left:0; width:100%; height:8px; background:var(--gold);"></div>
            
            <div style="display:flex; justify-content:space-between; margin-bottom:3rem;">
                <div>
                    <h2 style="color:var(--gold); margin:0;">FACTURE</h2>
                    <p style="opacity:0.6; margin:0;">#AJ-INV-${new Date().getFullYear()}-042</p>
                </div>
                <div style="text-align:right;">
                    <strong>AJ ELITE CONCIERGERIE</strong><br>
                    <small>${window.agenceDB.adresse}</small><br>
                    <small>ICE: ${window.agenceDB.ice}</small>
                </div>
            </div>

            <div style="margin-bottom:3rem;">
                <p style="opacity:0.6; font-size:0.8rem; margin-bottom:0.5rem;">DESTINATAIRE</p>
                <strong>${prop.nom}</strong><br>
                ${prop.adresse}
            </div>

            <table style="width:100%; border-collapse:collapse; margin-bottom:2rem;">
                <thead>
                    <tr style="border-bottom:2px solid #eee;">
                        <th style="padding:1rem 0; text-align:left;">DESCRIPTION DES SERVICES</th>
                        <th style="padding:1rem 0; text-align:right;">MONTANT (MAD)</th>
                    </tr>
                </thead>
                <tbody>
                    <!-- HONORAIRES SECTION -->
                    <tr>
                        <td style="padding:1rem 0;">
                            <strong>Honoraires de Gestion Locative</strong><br>
                            <small>Commission ${commissionRate}% sur CA Brut (${totalGross.toLocaleString()} MAD)</small>
                        </td>
                        <td style="padding:1rem 0; text-align:right;">${commissionVal.toLocaleString()}</td>
                    </tr>
                    
                    <!-- DEBOURS SECTION -->
                    ${billableMissions.length > 0 ? `
                        <tr style="background:#f9f9f9;">
                            <td colspan="2" style="padding:0.5rem 1rem; font-size:0.8rem; font-weight:bold; color:var(--gold);">REBOURSEMENT DE DÉBOURS (Frais engagés)</td>
                        </tr>
                        ${billableMissions.map(m => `
                            <tr>
                                <td style="padding:0.8rem 1rem; border-bottom:1px solid #eee;">
                                    <i class="fa-solid fa-check" style="font-size:0.7rem; color:var(--gold);"></i> ${m.title}
                                </td>
                                <td style="padding:0.8rem 1rem; text-align:right; border-bottom:1px solid #eee;">${m.cost.toLocaleString()}</td>
                            </tr>
                        `).join('')}
                    ` : ''}
                </tbody>
            </table>

            <div style="display:flex; justify-content:flex-end;">
                <div style="width:300px;">
                    <div style="display:flex; justify-content:space-between; padding:0.5rem 0; border-bottom:1px solid #eee;">
                        <span>Sous-total Honoraires</span>
                        <span>${commissionVal.toLocaleString()}</span>
                    </div>
                    <div style="display:flex; justify-content:space-between; padding:0.5rem 0; border-bottom:1px solid #eee;">
                        <span>Sous-total Débours</span>
                        <span>${totalDebours.toLocaleString()}</span>
                    </div>
                    <div style="display:flex; justify-content:space-between; padding:1.5rem 0; font-size:1.2rem; font-weight:bold;">
                        <span>TOTAL À PAYER</span>
                        <span style="color:var(--gold);">${(commissionVal + totalDebours).toLocaleString()} MAD</span>
                    </div>
                </div>
            </div>

            <div style="margin-top:4rem; display:flex; gap:1rem; border-top:1px solid #eee; padding-top:2rem;">
                <button class="btn-new" onclick="window.confirmAndRecordInvoice('${propId}', ${(commissionVal + totalDebours).toFixed(2)})">Valider & Inscrire au Grand Livre</button>
                <button class="btn-outline" onclick="window.renderFinanceTabs('invoices')">Fermer</button>
            </div>
        </div>
    `;
};

window.confirmAndRecordInvoice = function (propId, amount) {
    const ref = 'INV-' + Math.floor(1000 + Math.random() * 9000);
    window.registerTransaction(propId, {
        type: 'Facture',
        ref: ref,
        debit: parseFloat(amount),
        credit: 0
    });
    alert("Facture " + ref + " inscrite au Grand Livre");
};

window.renderLedgerView = function (area) {
    // Check if a property is selected
    const selector = document.getElementById('db-selector-sidebar');
    const propId = selector ? selector.value : null;

    if (!propId) {
        area.innerHTML = '<div class="panel" style="padding:4rem; text-align:center;">Veuillez sélectionner un propriétaire dans le menu latéral pour voir son historique financier.</div>';
        return;
    }

    const ledger = window.opsDB.finance.ledger[propId] || [];
    const totalDebours = ledger.reduce((acc, curr) => acc + curr.debit, 0);
    const totalPayments = ledger.reduce((acc, curr) => acc + curr.credit, 0);
    const currentBalance = totalDebours - totalPayments;

    area.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:2rem;">
            <div>
                <h3 style="margin:0;">Livre de Compte : ${window.proprietaireDB[propId].nom}</h3>
                <p style="margin:0; opacity:0.7;">Extrait de compte et suivi des soldes (Hybrid FIFO/Manual)</p>
            </div>
            <div style="display:flex; gap:1rem;">
                <button class="btn-new" onclick="window.showPaymentForm('${propId}')"><i class="fa-solid fa-plus"></i> Encaisser / Payout</button>
                <button class="btn-outline"><i class="fa-solid fa-file-export"></i> Exporter XLS</button>
            </div>
        </div>
        
        <div style="display:grid; grid-template-columns: repeat(3, 1fr); gap:1.5rem; margin-bottom:2rem;">
            <div class="panel" style="background:rgba(255,255,255,0.02);">
                <small style="opacity:0.6;">Total Facturé (Débit)</small>
                <div style="font-size:1.5rem; font-weight:bold; color:var(--gold);">${Math.round(totalDebours).toLocaleString()} MAD</div>
            </div>
            <div class="panel" style="background:rgba(255,255,255,0.02);">
                <small style="opacity:0.6;">Total Encaissé (Crédit)</small>
                <div style="font-size:1.5rem; font-weight:bold; color:#4caf50;">${Math.round(totalPayments).toLocaleString()} MAD</div>
            </div>
            <div class="panel" style="background:rgba(255,255,255,0.02); border:1px solid ${currentBalance > 0 ? 'rgba(233,69,96,0.3)' : 'rgba(76,175,80,0.3)'};">
                <small style="opacity:0.6;">Solde ${currentBalance > 0 ? 'Dû par propriétaire' : 'en Faveur propriétaire'}</small>
                <div style="font-size:1.5rem; font-weight:bold; color:${currentBalance > 0 ? '#e94560' : '#4caf50'};">${Math.abs(Math.round(currentBalance)).toLocaleString()} MAD</div>
            </div>
        </div>

        <div id="payment-form-area" style="margin-bottom:2rem;"></div>

        <table class="crm-table">
            <thead>
                <tr>
                    <th>Date</th>
                    <th>Type</th>
                    <th>Référence</th>
                    <th>Débit (MAD)</th>
                    <th>Crédit (MAD)</th>
                    <th>Solde Progressif</th>
                </tr>
            </thead>
            <tbody>
                ${ledger.slice().reverse().map(entry => `
                    <tr>
                        <td>${entry.date}</td>
                        <td><span class="status-tag ${entry.type === 'Facture' ? 'status-pending' : 'status-active'}">${entry.type}</span></td>
                        <td>${entry.ref}</td>
                        <td>${entry.debit ? entry.debit.toLocaleString() : '-'}</td>
                        <td>${entry.credit ? entry.credit.toLocaleString() : '-'}</td>
                        <td style="font-weight:700; color:${entry.balance > 0 ? '#e94560' : '#4caf50'};">${entry.balance.toLocaleString()}</td>
                    </tr>
                `).join('')}
                ${ledger.length === 0 ? '<tr><td colspan="6" style="text-align:center; padding:2rem; opacity:0.5;">Aucune transaction enregistrée.</td></tr>' : ''}
            </tbody>
        </table>
    `;
};

window.showPaymentForm = function (propId) {
    const area = document.getElementById('payment-form-area');
    const invoices = window.opsDB.finance.invoices.filter(i => i.propId === propId && i.status !== 'Payée');

    area.innerHTML = `
        <div class="panel" style="background:rgba(201,168,76,0.05); border: 1px solid var(--gold); padding:1.5rem;">
            <h4 style="margin-top:0;">Enregistrer un Paiement</h4>
            <div style="display:flex; gap:1rem; flex-wrap:wrap;">
                <div style="flex:1;">
                    <label style="display:block; font-size:0.7rem; opacity:0.6;">Montant MAD</label>
                    <input type="number" id="pay-amount" class="search-bar" placeholder="Ex: 5000" style="background: rgba(255,255,255,0.1); border: 1px solid rgba(255,255,255,0.2); color:white; padding: 0.5rem; width:100%;">
                </div>
                <div style="flex:1;">
                    <label style="display:block; font-size:0.7rem; opacity:0.6;">Référence / Mode</label>
                    <input type="text" id="pay-ref" class="search-bar" placeholder="Virement, Cash, etc." style="background: rgba(255,255,255,0.1); border: 1px solid rgba(255,255,255,0.2); color:white; padding: 0.5rem; width:100%;">
                </div>
                <div style="flex:2;">
                    <label style="display:block; font-size:0.7rem; opacity:0.6;">Affectation (Optionnel - Manuel)</label>
                    <select id="pay-invoice-link" class="search-bar" style="background: rgba(255,255,255,0.1); border: 1px solid rgba(255,255,255,0.2); color:white; padding: 0.5rem; width:100%;">
                        <option value="" style="background:#1a1a2e">Automatique (FIFO - Plus ancienne)</option>
                        ${invoices.map(i => `<option value="${i.id}" style="background:#1a1a2e">${i.id} (${i.amount} MAD)</option>`).join('')}
                    </select>
                </div>
                <div style="display:flex; align-items:flex-end;">
                    <button class="btn-new" onclick="window.submitPayment('${propId}')">Valider</button>
                    <button class="btn-outline" onclick="document.getElementById('payment-form-area').innerHTML = ''" style="margin-left:0.5rem;">Annuler</button>
                </div>
            </div>
        </div>
    `;
};

window.submitPayment = function (propId) {
    const amount = parseFloat(document.getElementById('pay-amount').value);
    const ref = document.getElementById('pay-ref').value;
    const invoiceLink = document.getElementById('pay-invoice-link').value;

    if (!amount || !ref) {
        alert("Veuillez remplir le montant et la référence.");
        return;
    }

    const finalRef = invoiceLink ? `${ref} (Lié à ${invoiceLink})` : ref;

    window.registerTransaction(propId, {
        type: 'Paiement',
        ref: finalRef,
        debit: 0,
        credit: amount
    });

    if (invoiceLink) {
        const inv = window.opsDB.finance.invoices.find(i => i.id === invoiceLink);
        if (inv) inv.status = 'Payée';
    }

    alert("Paiement enregistré et solde mis à jour.");
    window.renderLedgerView(document.getElementById('finance-content-area'));
};

window.renderCityManager = function () {
    const container = document.getElementById('view-missions');
    const contentArea = document.getElementById('city-missions-list');
    if (!container || !contentArea) return;

    container.innerHTML = window.renderViewHeader('missions', 'Missions Terrain Élite', 'Gestion de la maintenance et intendance');
    
    // Inject actions bar
    const actions = document.createElement('div');
    actions.style = "display:flex; justify-content:space-between; align-items:center; margin-bottom:1.5rem;";
    actions.innerHTML = `
        <div style="background:rgba(201,168,76,0.05); border-left:4px solid var(--gold); padding:0.8rem 1.2rem; border-radius:10px; flex:1; margin-right:1rem;">
            <span style="font-weight:800; color:var(--dark); font-size:0.9rem;"><i class="fa-solid fa-clipboard-check"></i> Missions opérationnelles en cours.</span>
        </div>
        <button class="btn-new" onclick="window.showMissionForm()"><i class="fa-solid fa-plus"></i> Nouvelle Mission</button>
    `;
    container.appendChild(actions);

    const listContainer = document.createElement('div');
    listContainer.id = 'city-missions-list';
    container.appendChild(listContainer);
    
    window.renderMissionsList(listContainer);
};

window.renderTurnoView = function () {
    const container = document.getElementById('view-turno');
    const contentArea = document.getElementById('turno-missions-list');
    if (!container || !contentArea) return;

    container.innerHTML = window.renderViewHeader('turno', 'Housekeeping (Turno)', 'Synchronisation des prestataires de ménage');

    const status = document.createElement('div');
    status.style = "background:rgba(52,152,219,0.05); border-left:4px solid var(--blue); padding:1rem; border-radius:10px; margin-bottom:1.5rem; display:flex; gap:12px; align-items:center;";
    status.innerHTML = `
        <i class="fa-solid fa-cloud-arrow-down" style="color:var(--blue);"></i>
        <span style="font-size:0.85rem; font-weight:700;">Dernière sync : ${new Date().toLocaleTimeString()} | Intégration API Turno active.</span>
    `;
    container.appendChild(status);

    const listContainer = document.createElement('div');
    listContainer.id = 'turno-missions-list';
    listContainer.innerHTML = `
        <table class="crm-table">
            <thead><tr><th>Bien</th><th>Type</th><th>Prestataire</th><th>Statut</th></tr></thead>
            <tbody>
                <tr><td colspan="4" style="text-align:center; padding:2rem; opacity:0.5;">Aucune mission Turno à afficher.</td></tr>
            </tbody>
        </table>
    `;
    container.appendChild(listContainer);
};

window.renderGeneratorsView = function () {
    const section = document.getElementById('view-generators');
    const contentArea = document.getElementById('generator-content-area');
    if (!section || !contentArea) return;

    section.innerHTML = window.renderViewHeader('generator', 'Prospection & Rentabilité', 'Générateur d\'audits Elite');
    window.populateDbSelector();

    const selector = document.getElementById('db-selector-generator');
    const propId = selector ? selector.value : null;

    const banner = `
        <div style="background:rgba(201,168,76,0.05); border-left:4px solid var(--gold); padding:1.2rem; margin-bottom:1.5rem; font-size:0.95rem; font-family:'Manrope'; font-weight:700; color:var(--dark); display:flex; gap:15px; align-items:center;">
            <i class="fa-solid fa-wand-magic-sparkles" style="color:var(--gold); font-size:1.2rem;"></i>
            <span>Prospection & Rentabilité — Transformez vos prospects en clients Elite.</span>
        </div>
    `;

    if (!propId) {
        contentArea.innerHTML = `
            ${banner}
            <div class="panel" style="padding:4rem; text-align:center;">
                <i class="fa-solid fa-folder-open" style="font-size:3rem; color:var(--gold); margin-bottom:1rem;"></i>
                <h3>Veuillez sélectionner un dossier pour commencer</h3>
            </div>
        `;
        section.appendChild(contentArea);
        return;
    }

    const prop = window.proprietaireDB[propId];
    contentArea.innerHTML = `
        ${banner}
        <div style="display:flex; gap:15px; margin-bottom:2rem;">
            <div class="panel ${prop.eliteReady ? 'elite-active' : ''}" style="flex:1; padding:1.5rem; border-left: 4px solid var(--gold); position:relative;">
                <div style="display:flex; align-items:center; gap:1rem;">
                    <img src="${prop.image || 'https://placehold.co/60x60'}" style="width:60px; height:60px; border-radius:8px; object-fit:cover;">
                    <div>
                        <h3 style="margin:0; display:flex; align-items:center; gap:0.5rem;">
                            ${prop.bien} 
                            ${prop.eliteReady ? '<span class="status-pill status-active" style="background:var(--gold); color:black; font-size:0.6rem; border:none;">ELITE ASSET</span>' : ''}
                        </h3>
                        <p style="margin:0; opacity:0.7;">Propriétaire: ${prop.nom} | ${prop.adresse}</p>
                    </div>
                </div>
                
                <div class="elite-toggle-container" style="position:absolute; top:1.5rem; right:1.5rem; display:flex; align-items:center; gap:0.8rem;">
                    <span style="font-size:0.75rem; font-weight:700; color:${prop.eliteReady ? 'var(--gold)' : 'inherit'}">ELITE READY</span>
                    <label class="switch">
                        <input type="checkbox" ${prop.eliteReady ? 'checked' : ''} onchange="window.toggleEliteInRad('${propId}', this.checked)">
                        <span class="slider round"></span>
                    </label>
                </div>
            </div>
            <div class="panel" style="width:300px; display:flex; justify-content:center; align-items:center;">
                <button class="btn-new" onclick="alert('Export PDF du dossier complet AJ ELITE...')"><i class="fa-solid fa-file-pdf"></i> Exporter Dossier Complet</button>
            </div>
        </div>

        <div style="display:grid; grid-template-columns: 1fr 1fr; gap:1.5rem;">
            <div class="panel" style="padding:1.5rem;">
                <div class="panel-header" style="position:relative; overflow:hidden;">
                    <div style="position:absolute; top:12px; right:15px; background:var(--green); color:white; font-size:0.6rem; padding:2px 8px; border-radius:10px; font-weight:bold; letter-spacing:1px; animation: pulse 2s infinite;">LIVE</div>
                    <h3><i class="fa-solid fa-calculator"></i> Simulateur Rentabilité Elite</h3>
                </div>
                <div style="padding-top:1rem;">
                    <div style="margin-bottom:1rem;">
                        <label style="display:block; font-size:0.85rem; margin-bottom:0.5rem; opacity:0.8;">Prix moyen nuitée ${new Date().getFullYear()} (MAD)</label>
                        <input type="number" id="sim-price" class="search-bar" value="${prop.prixMoyen || 1000}" oninput="window.updateSimResult()">
                    </div>
                    <div style="margin-bottom:1rem;">
                        <label style="display:block; font-size:0.85rem; margin-bottom:0.5rem; opacity:0.8;">Taux d'occupation estimé (%)</label>
                        <input type="range" id="sim-occ" min="0" max="100" value="${prop.occupation || 60}" oninput="window.updateSimResult()" style="width:100%;">
                        <div id="occ-val" style="text-align:right; color:var(--gold); font-weight:bold; font-size:1.2rem;">${prop.occupation || 60}%</div>
                    </div>
                    <div style="margin-bottom:1rem; padding:1.2rem; background:linear-gradient(135deg, rgba(201,168,76,0.1) 0%, rgba(201,168,76,0.05) 100%); border-radius:12px; border: 1px solid rgba(201,168,76,0.2);">
                        <label style="display:block; margin-bottom:0.8rem; color:var(--gold); font-size:0.9rem; font-weight:bold;"><i class="fa-solid fa-landmark"></i> Fiscalité Marocaine (LF 2025)</label>
                        <select id="sim-tax-mode" class="search-bar" onchange="window.updateSimResult()" style="background:rgba(0,0,0,0.3); color:white;">
                            <option value="liberatoire">Option Libératoire (Taux direct 20%)</option>
                            <option value="reel">Régime au Réel (Net après charges)</option>
                        </select>
                        <p style="font-size:0.75rem; margin-top:0.5rem; opacity:0.6;">* Simulation basée sur les seuils légaux en vigueur.</p>
                    </div>
                    <hr style="opacity:0.1; margin:1.5rem 0;">
                    <button onclick="window.previewSimReport()" class="search-btn" style="width:100%; margin-top:1rem; background:var(--blue); display:flex; align-items:center; justify-content:center; gap:0.5rem;">
                        <i class="fa-solid fa-file-pdf"></i> Générer Rapport de Prestige
                    </button>
                    <div id="sim-result" style="text-align:center; margin-top:2rem; min-height:200px; border:1px dashed rgba(201,168,76,0.2); border-radius:15px; padding:1.5rem; display:flex; flex-direction:column; justify-content:center; background: rgba(201,168,76,0.02);">
                        <div style="font-size:1.5rem; color:var(--gold); margin-bottom:1rem;"><i class="fa-solid fa-chart-line"></i></div>
                        <div style="opacity:0.6; font-size:0.9rem;">Prêt pour la simulation ?</div>
                    </div>
                </div>
            </div>
            <div class="panel" style="padding:1.5rem;">
                <div class="panel-header"><h3><i class="fa-solid fa-gavel"></i> Documents & Mandats</h3></div>
                <div style="padding-top:1.5rem; display:flex; flex-direction:column; gap:1.2rem;">
                    <button class="btn-outline" style="justify-content:flex-start; height:auto; padding:1.5rem; background:rgba(255,255,255,0.02); border-color:rgba(201,168,76,0.3);" onclick="window.genererAuditElite('${propId}')">
                        <i class="fa-solid fa-file-invoice" style="font-size:2rem; margin-right:1.5rem; color:var(--gold);"></i>
                        <div style="text-align:left;">
                            <div style="font-weight:700; font-size:1rem; color:var(--gold);">Audit de Prestige ${new Date().getFullYear()}</div>
                            <div style="font-size:0.85rem; opacity:0.7;">Storytelling AI et analyse comparative de zone</div>
                        </div>
                    </button>
                    <button class="btn-outline" style="justify-content:flex-start; height:auto; padding:1.5rem; background:rgba(255,255,255,0.02); border-color:rgba(201,168,76,0.3);" onclick="window.genererMandatElite('${propId}')">
                        <i class="fa-solid fa-pen-nib" style="font-size:2rem; margin-right:1.5rem; color:var(--gold);"></i>
                        <div style="text-align:left;">
                            <div style="font-weight:700; font-size:1rem; color:var(--gold);">Mandat de Gestion Elite</div>
                            <div style="font-size:0.85rem; opacity:0.7;">Clauses d'exclusivité et barème ${new Date().getFullYear()}</div>
                        </div>
                    </button>
                </div>
            </div>
        </div>
    `;
    section.appendChild(contentArea);
    window.updateSimResult();
};

window.renderFinanceView = function () {
    const container = document.getElementById('view-finance');
    const contentArea = document.getElementById('finance-content-area');
    if (!container || !contentArea) return;

    container.innerHTML = window.renderViewHeader('finance', 'Gestion Financière Elite', 'Suivi des flux, honoraires & débours');
    window.populateDbSelector();

    const note = document.createElement('div');
    note.style = "background:rgba(201,168,76,0.05); border-left:4px solid var(--gold); padding:1.2rem; border-radius:15px; margin-bottom:2rem; font-size:0.95rem; font-family:'Manrope'; font-weight:700; color:var(--dark); display:flex; gap:15px; align-items:center;";
    note.innerHTML = `
        <i class="fa-solid fa-vault" style="color:var(--gold); font-size:1.2rem;"></i>
        <span>Transparence totale sur vos flux. Suivez ici les honoraires AJ Elite, les débours propriétaires et l'état des paiements.</span>
    `;
    container.appendChild(note);
    container.appendChild(contentArea);

    window.renderFinanceTabs('invoices');
};

window.renderLegalView = function () {
    const section = document.getElementById('view-legal');
    const contentArea = document.getElementById('legal-content-area');
    if (!section || !contentArea) return;

    section.innerHTML = window.renderViewHeader('legal', 'Desk Juridique Elite', 'Mandats de gestion & Conventions');
    window.populateDbSelector();

    const selector = document.getElementById('db-selector-legal');
    const propId = selector ? selector.value : null;

    if (!propId) {
        contentArea.innerHTML = `
            <div class="panel" style="padding:4rem; text-align:center; background:rgba(255,255,255,0.02);">
                <i class="fa-solid fa-file-signature" style="font-size:3.5rem; color:var(--gold); margin-bottom:1.5rem; opacity:0.3;"></i>
                <h3 style="font-family:'Outfit';">Prêt pour l'Audit Juridique</h3>
                <p style="max-width:400px; margin:0 auto; opacity:0.6;">Veuillez sélectionner un dossier pour accéder aux contrats.</p>
            </div>
        `;
        section.appendChild(contentArea);
        return;
    }

    const prop = window.proprietaireDB[propId];
    const isClient = prop.isClient;

    contentArea.innerHTML = `
        <div style="display:grid; grid-template-columns: 1fr 1fr; gap:1.5rem;">
            <div class="panel" style="padding:2.5rem; border: 1px solid ${isClient ? 'var(--green)' : 'rgba(255,255,255,0.1)'}; position:relative; overflow:hidden;">
                ${isClient ? '<div style="position:absolute; top:15px; right:-30px; background:var(--green); color:white; padding:5px 40px; transform:rotate(45deg); font-size:0.6rem; font-weight:800; letter-spacing:1px;">CONTRAT ACTIF</div>' : ''}
                <i class="fa-solid fa-file-signature" style="font-size:2.5rem; color:var(--gold); margin-bottom:1.5rem;"></i>
                <h3>Mandat de Gestion Elite</h3>
                <p style="opacity:0.7; font-size:0.9rem;">Statut actuel pour <strong>${prop.nom}</strong> : <span style="color:${isClient ? 'var(--green)' : 'var(--gold)'}; font-weight:bold;">${isClient ? 'Client Partenaire' : 'Prospect en attente'}</span></p>
                
                <div style="margin:1.5rem 0; padding:1.2rem; background:rgba(201,168,76,0.05); border-radius:12px; border-left:4px solid var(--gold);">
                    <div style="font-size:0.7rem; font-weight:800; opacity:0.6; text-transform:uppercase;">Détails de la Convention :</div>
                    <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; margin-top:10px; font-size:0.85rem;">
                        <div><i class="fa-solid fa-percent"></i> Commission: <strong>${prop.commission || 20}%</strong></div>
                        <div><i class="fa-solid fa-building-circle-check"></i> Bien: <strong>${prop.bien}</strong></div>
                        <div><i class="fa-solid fa-handshake"></i> Exclusivité: <strong>Oui</strong></div>
                        <div><i class="fa-solid fa-calendar-day"></i> Version: <strong>LF 2025</strong></div>
                    </div>
                </div>

                <div style="display:flex; flex-direction:column; gap:1rem;">
                    <button class="btn-outline" style="width:100%;" onclick="window.genererMandatElite('${propId}')"><i class="fa-solid fa-download"></i> Télécharger Mandat</button>
                    ${!isClient ? `
                        <button class="btn-new" style="width:100%; padding:1rem; font-size:1rem;" onclick="window.signerMandatElite('${propId}')">
                            <i class="fa-solid fa-pen-fancy"></i> SIGNER LE MANDAT & ACTIVER CLIENT
                        </button>
                    ` : `
                        <button class="btn-outline" style="width:100%; border-color:var(--green); color:var(--green); opacity:1;" disabled>
                            <i class="fa-solid fa-check-double"></i> MANDAT SIGNÉ LE ${new Date(prop.contractDate || Date.now()).toLocaleDateString()}
                        </button>
                    `}
                </div>
            </div>
            
            <div class="panel" style="padding:2.5rem; border: 1px solid rgba(255,255,255,0.1);">
                <i class="fa-solid fa-user-shield" style="font-size:2.5rem; color:var(--gold); margin-bottom:1.5rem;"></i>
                <h3>Staff & Prestataires</h3>
                <p style="opacity:0.7; font-size:0.9rem;">Convention de services et accords de confidentialité (NDA) pour les équipes terrain.</p>
                <div style="margin:1.5rem 0;">
                    <select id="staff-contract-type" class="search-bar" style="width:100%; background:rgba(0,0,0,0.3); color:white; padding:0.8rem; border-radius:10px;">
                        <option>Contrat Agent d'Entretien</option>
                        <option>Accord Maintenance Technique</option>
                        <option>Convention Blanchisserie Haute Qualité</option>
                    </select>
                </div>
                <button class="btn-outline" style="width:100%; padding:1rem;" onclick="alert('Préparation du contrat staff en cours...')">
                    <i class="fa-solid fa-file-wave"></i> Préparer le Contrat
                </button>
            </div>
        </div>
    `;
    section.appendChild(contentArea);
};

window.signerMandatElite = function (propId) {
    if (!window.proprietaireDB[propId]) return;

    if (confirm(`Voulez-vous officiellement convertir ${window.proprietaireDB[propId].nom} en CLIENT PARTENAIRE ?\n\nCela activera le planning et la facturation automatique.`)) {
        window.proprietaireDB[propId].isClient = true;
        window.proprietaireDB[propId].contractDate = new Date().toISOString();

        // Persistance
        localStorage.setItem('aj_elite_db', JSON.stringify(window.proprietaireDB));
        if (window.saveCloudData) window.saveCloudData();

        // Feedback & Refresh
        alert(`Félicitations ! Le mandat pour ${window.proprietaireDB[propId].bien} est maintenant ACTIF.`);
        window.refreshAllViews();
    }
};

window.genererMandatElite = function (propId) {
    const prop = window.proprietaireDB[propId];
    if (!prop) return;
    const url = `MASTER_MANDAT_ELITE.html?id=${propId}`;
    window.open(url, '_blank');
};

window.genererAuditElite = function (propId) {
    const prop = window.proprietaireDB[propId];
    if (!prop) return;
    // Utilisation du master personnalisé pour AJ ELITE
    prop.auditPath = `MASTER_AJ_ELITE.html?id=${propId}`;
    localStorage.setItem('aj_elite_db', JSON.stringify(window.proprietaireDB));
    window.saveCloudData?.();
    window.open(prop.auditPath, '_blank');
    if (window.refreshAllViews) window.refreshAllViews();
};

// --- GESTION DES ASSETS PHOTOS ---
window.getPhotoFolder = function (propId) {
    const prop = window.proprietaireDB[propId];
    if (!prop) return "ASSETS_AUDITS/Nouveau_Bien/";
    const folderName = prop.bien.replace(/[^a-z0-9]/gi, '_');
    return `ASSETS_AUDITS/${folderName}/`;
};

// --- STAFF DIRECTORY LOGIC ---

window.renderStaffView = function () {
    const section = document.getElementById('view-staff');
    if (!section) return;

    // Injection de la note explicative si absente
    let note = section.querySelector('.staff-note');
    if (!note) {
        note = document.createElement('div');
        note.className = 'staff-note';
        note.style = "background:rgba(201,168,76,0.05); border-left:4px solid var(--gold); padding:1.2rem; margin-bottom:1.5rem; font-size:0.95rem; font-family:'Manrope'; font-weight:700; color:var(--dark); display:flex; gap:15px; align-items:center;";
        note.innerHTML = `
            <i class="fa-solid fa-circle-info" style="color:var(--gold); font-size:1.2rem;"></i>
            <span>Cette section centralise vos contacts opérationnels Élite. Les membres actifs apparaissent automatiquement dans le <strong>WhatsApp Hub</strong> pour une communication stratégique fluide.</span>
        `;
        const panel = section.querySelector('.panel');
        const table = section.querySelector('.crm-table-container');
        if (panel && table) panel.insertBefore(note, table);
    }

    const tbody = document.getElementById('staff-table-body');
    if (!tbody) return;
    tbody.innerHTML = '';

    Object.keys(window.staffDB).forEach(id => {
        const staff = window.staffDB[id];
        const tr = document.createElement('tr');

        tr.innerHTML = `
            <td>
                <div style="display:flex; align-items:center; gap:10px;">
                    <div style="width:35px; height:35px; background:var(--gold); color:black; border-radius:50%; display:flex; align-items:center; justify-content:center; font-weight:800; font-size:0.8rem;">
                        ${staff.name.charAt(0)}
                    </div>
                    <strong>${staff.name}</strong>
                </div>
            </td>
            <td><span class="status-pill" style="background:rgba(0,0,0,0.05); color:var(--dark); border:1px solid rgba(0,0,0,0.1); font-size:0.7rem;">${staff.role}</span></td>
            <td><span style="font-size:0.85rem; opacity:0.8;">${staff.specialty}</span></td>
            <td><span class="status-pill ${staff.active ? 'status-active' : 'status-archived'}" style="font-size:0.6rem;">${staff.active ? 'DISPONIBLE' : 'INDISPONIBLE'}</span></td>
            <td>
                <a href="https://wa.me/${staff.tel.replace(/[^0-9]/g, '')}" target="_blank" class="btn-outline" style="text-decoration:none; display:inline-flex; align-items:center; gap:5px; color:#25D366; border-color:#25D366;">
                    <i class="fa-brands fa-whatsapp"></i> WhatsApp
                </a>
            </td>
            <td>
                <div style="display:flex; gap:5px;">
                    <button class="btn-outline" onclick="window.editStaff('${id}')" style="color:var(--gold);"><i class="fa-solid fa-pen-to-square"></i></button>
                    <button class="btn-outline" onclick="window.deleteStaff('${id}')" style="color:#ef4444;"><i class="fa-solid fa-trash"></i></button>
                </div>
            </td>
        `;
        tbody.appendChild(tr);
    });
};

window.showStaffForm = function () {
    document.getElementById('staff-panel').style.display = 'block';
    document.getElementById('staff-id-edit').value = '';
    // Clear inputs
    document.getElementById('staff-name').value = '';
    document.getElementById('staff-tel').value = '';
    document.getElementById('staff-specialty').value = '';
    document.getElementById('staff-active').checked = true;
};

window.editStaff = function (id) {
    const s = window.staffDB[id];
    if (!s) return;

    document.getElementById('staff-panel').style.display = 'block';
    document.getElementById('staff-id-edit').value = id;

    document.getElementById('staff-name').value = s.name;
    document.getElementById('staff-role').value = s.role;
    document.getElementById('staff-tel').value = s.tel;
    document.getElementById('staff-specialty').value = s.specialty;
    document.getElementById('staff-active').checked = s.active;
};

window.enregistrerStaff = function () {
    const name = document.getElementById('staff-name').value.trim();
    const role = document.getElementById('staff-role').value;
    const tel = document.getElementById('staff-tel').value.trim();
    const specialty = document.getElementById('staff-specialty').value.trim();
    const active = document.getElementById('staff-active').checked;
    const existingId = document.getElementById('staff-id-edit').value;

    if (!name || !tel) {
        alert("Nom et Téléphone requis.");
        return;
    }

    const id = existingId || ('staff_' + Date.now());
    window.staffDB[id] = { name, role, tel, specialty, active };

    localStorage.setItem('aj_elite_staff', JSON.stringify(window.staffDB));
    if (window.saveCloudData) window.saveCloudData();

    document.getElementById('staff-panel').style.display = 'none';
    window.renderStaffView();
    window.renderCommHub('staff'); // Refresh CommHub if active
    alert(existingId ? "Contact mis à jour !" : "Nouveau contact ajouté !");
};

window.deleteStaff = function (id) {
    if (confirm("Supprimer ce contact de l'annuaire ?")) {
        delete window.staffDB[id];
        localStorage.setItem('aj_elite_staff', JSON.stringify(window.staffDB));
        if (window.saveCloudData) window.saveCloudData();
        window.renderStaffView();
    }
};

// --- FIN DU MOTEUR DE VUES ELITE ---


