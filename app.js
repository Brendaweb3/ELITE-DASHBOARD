// Conciergerie Elite 2026 - Master Application Logic
// Handles state, persistence, and data lifecycle
// REFACTORED: Uses Firebase Compat (standard scripts) for local file compatibility (CORS)

// --- CONFIGURATION FIREBASE ---
const firebaseConfig = {
    apiKey: "AIzaSyBFRVifo9H8T6wfgDwEtlOsDh7YdUlfWxY",
    authDomain: "consierge-hub.firebaseapp.com",
    projectId: "consierge-hub",
    storageBucket: "consierge-hub.firebasestorage.app",
    messagingSenderId: "538548341288",
    appId: "1:538548341288:web:b5d0316cdcee574b2b031d",
    measurementId: "G-1DK2J7K9ST"
};

// Initialize Firebase using Global Compat SDK
firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();
const db = firebase.firestore();

window.currentUserUid = null;

// Helper sécurisé pour le LocalStorage
function safeJSONParse(key, defaultValue) {
    try {
        const item = localStorage.getItem(key);
        return item ? JSON.parse(item) : defaultValue;
    } catch (e) {
        console.error(`Erreur de lecture LocalStorage pour ${key}, réinitialisation.`, e);
        return defaultValue;
    }
}

// --- STATE MANAGEMENT ---
window.agenceDB = safeJSONParse('aj_elite_agence', {
    nom: "Ma Conciergerie",
    statut: "Agence",
    adresse: "Votre adresse ici",
    email: "contact@agence.com",
    telephone: "+33 6 00 00 00 00",
    logo: "https://placehold.co/200x80/1a1a1a/C9A84C?text=VOTRE+LOGO"
});

const initialProprietaireDB = {
    "iman": {
        "id": "iman",
        "nom": "Iman B.",
        "neLe": "12/05/1985",
        "villeNaissance": "Casablanca",
        "nationalite": "Marocaine",
        "piece": "CIN N° BE998877",
        "bien": "Appartement Iman (Haut Standing)",
        "adresse": "Founty, Agadir",
        "commission": 20,
        "prixMoyen": 1250,
        "occupation": 75,
        "chambres": 2,
        "image": "https://images.unsplash.com/photo-1545324418-f1d3ac1ef3b9?auto=format&fit=crop&w=400&q=80",
        "auditPath": "./AUDITS_LIVRES/AUDIT_MASTER_Appartement_Iman_20260405.html"
    },
    "hassan": {
        "id": "hassan",
        "nom": "Hassan Al-M.",
        "neLe": "20/11/1972",
        "villeNaissance": "Marrakech",
        "nationalite": "Marocaine",
        "piece": "CIN N° GA443322",
        "bien": "Villa Hassan (Palais Berbère)",
        "adresse": "Hivernage Founty, Agadir",
        "commission": 20,
        "prixMoyen": 4800,
        "occupation": 60,
        "chambres": 5,
        "image": "https://images.unsplash.com/photo-1613490493576-7fde63acd811?auto=format&fit=crop&w=400&q=80",
        "auditPath": "./AUDITS_LIVRES/AUDIT_MASTER_Villa_Hassan_20260405.html"
    },
    "hivernage": {
        "id": "hivernage",
        "nom": "Saïd",
        "neLe": "À compléter",
        "villeNaissance": "À compléter",
        "nationalite": "Marocaine",
        "piece": "À compléter",
        "bien": "Résidence Hivernage Founty",
        "adresse": "Founty, Agadir",
        "commission": 20,
        "prixMoyen": 1600,
        "occupation": 68,
        "chambres": 3,
        "image": "./AUDITS_LIVRES/Hivernagz Founty_piscine_avant.jpg",
        "auditPath": "./AUDITS_LIVRES/AUDIT EXPERT Appt  Luxe SAID-2026.htm"
    },
    "aimohamadi": {
        "id": "aimohamadi",
        "nom": "Propriétaire Ai Mohamadi",
        "neLe": "À compléter",
        "villeNaissance": "À compléter",
        "nationalite": "Marocaine",
        "piece": "À compléter",
        "bien": "Studio Ai Mohamadi",
        "adresse": "Agadir",
        "commission": 20,
        "prixMoyen": 600,
        "occupation": 75,
        "chambres": 1,
        "image": "./AUDITS_LIVRES/AI MOHAMADI_chambre_avant.jpg",
        "auditPath": "./AUDITS_LIVRES/AUDIT_MASTER_Studio_AI-Mohamadi_20260405.html"
    },
    "souad": {
        "id": "souad",
        "nom": "Souad T.",
        "neLe": "À compléter",
        "villeNaissance": "Agadir",
        "nationalite": "Marocaine",
        "piece": "À compléter",
        "bien": "Appartement Souad",
        "adresse": "Agadir Marina",
        "commission": 20,
        "prixMoyen": 800,
        "occupation": 70,
        "chambres": 2,
        "image": "./AUDITS_LIVRES/SOUAD_salon_avantjpeg.jpeg.png",
        "auditPath": "./AUDITS_LIVRES/AUDIT_MASTER_Appartement_Souad_20260406.html"
    },
    "hassan2": {
        "id": "hassan2",
        "nom": "Hassan 2",
        "neLe": "À compléter",
        "villeNaissance": "Agadir",
        "nationalite": "Marocaine",
        "piece": "À compléter",
        "bien": "Bien El Houda",
        "adresse": "El Houda, Agadir",
        "commission": 20,
        "prixMoyen": 950,
        "occupation": 65,
        "chambres": 3,
        "image": "./AUDITS_LIVRES/Appt HASSAN2_Salon2_avant.jpeg",
        "auditPath": "./AUDITS_LIVRES/AUDIT_MASTER_Appartement_HASSAN2_2026.html"
    },
    "abdessamad": {
        "id": "abdessamad",
        "nom": "Abdessamad",
        "neLe": "À compléter",
        "villeNaissance": "À compléter",
        "nationalite": "Marocaine",
        "piece": "À compléter",
        "bien": "Appartement El Houda",
        "adresse": "El Houda, Agadir",
        "commission": 20,
        "prixMoyen": 900,
        "occupation": 70,
        "chambres": 4,
        "image": "./AUDITS_LIVRES/ABDESSAMAD_saon_avant.avif",
        "auditPath": "./AUDITS_LIVRES/AUDIT_MASTER_Abdessamad_EL_HOUDA_2026.html"
    },
    "lesoliviers": {
        "id": "lesoliviers",
        "nom": "Propriétaire Les Oliviers",
        "neLe": "À compléter",
        "villeNaissance": "À compléter",
        "nationalite": "Marocaine",
        "piece": "À compléter",
        "bien": "Villa Les Oliviers",
        "adresse": "Agadir",
        "commission": 20,
        "prixMoyen": 3500,
        "occupation": 65,
        "chambres": 4,
        "image": "./AUDITS_LIVRES/LES OLIVIERS _EXTERIEUR.jpeg",
        "auditPath": "./AUDITS_LIVRES/AUDIT_STRATEGIQUE_Les_Oliviers.html"
    }
};

(function () {
    const opsKey = 'aj_elite_ops';
    const dbKey = 'aj_elite_db';
    const staffKey = 'aj_elite_staff';

    // 1. Core Data Loading
    const savedDB = localStorage.getItem(dbKey);
    let parsedDB = null;
    try {
        parsedDB = savedDB ? JSON.parse(savedDB) : null;
    } catch (e) {
        console.error("Erreur de lecture DB, reset aux valeurs par défaut");
    }

    // Force fallback if empty object or null
    window.proprietaireDB = (parsedDB && Object.keys(parsedDB).length > 0) ? parsedDB : Object.assign({}, initialProprietaireDB);

    // --- PURGE EXAMPLES (USER REQUEST) ---
    const examplesToPurge = [
        "Jean Dupont", "Sarah Cohen", "Marc Leroy",
        "M. El Fassi", "Mme. Benjelloun", "M. Alaoui", "Mme. Chraibi", "M. Tazi", 
        "M. Bennani", "Mme. Lahlou", "M. Guessous", "Mme. Berrada", "M. Kabbaj", 
        "Mme. Slaoui", "M. Amrani", "Mme. Zniber", "M. Iraqi", "Mme. Filali"
    ];
    let purged = false;
    Object.keys(window.proprietaireDB).forEach(id => {
        const nom = window.proprietaireDB[id].name || window.proprietaireDB[id].nom;
        if (nom && examplesToPurge.includes(nom)) {
            delete window.proprietaireDB[id];
            purged = true;
        }
    });
    
    // Inject missing genuine clients if they were deleted
    Object.keys(initialProprietaireDB).forEach(realId => {
        if (!window.proprietaireDB[realId]) {
            window.proprietaireDB[realId] = initialProprietaireDB[realId];
            purged = true;
        }
    });

    if (purged) {
        localStorage.setItem(dbKey, JSON.stringify(window.proprietaireDB));
        console.log("Elite Purge: Examples removed and missing clients injected.");
    }

    // Save back to ensure consistency
    if (!savedDB || Object.keys(parsedDB || {}).length === 0) {
        localStorage.setItem(dbKey, JSON.stringify(window.proprietaireDB));;
    }

    window.opsDB = safeJSONParse(opsKey, {
        reservations: [],
        missions: [],
        finance: { invoices: [], payments: [], ledger: {} }
    });
    window.staffDB = safeJSONParse(staffKey, {});
    window.activePropertyId = localStorage.getItem('aj_elite_active_id') || "";

    console.log("Elite Dashboard initialized. Mode: " + (savedDB ? "Cache" : "Default"));
})();

// --- OPERATIONAL LOGIC ---

window.registerTransaction = function (propId, data) {
    const ledger = window.opsDB.finance.ledger;
    if (!ledger[propId]) ledger[propId] = [];

    const lastEntry = ledger[propId][ledger[propId].length - 1];
    const prevBalance = lastEntry ? lastEntry.balance : 0;
    const currentBalance = prevBalance + (data.debit || 0) - (data.credit || 0);

    const entry = {
        date: data.date || new Date().toISOString().split('T')[0],
        type: data.type,
        ref: data.ref,
        debit: data.debit || 0,
        credit: data.credit || 0,
        balance: currentBalance
    };

    ledger[propId].push(entry);

    if (data.type === 'Facture') {
        window.opsDB.finance.invoices.push({
            id: data.ref,
            propId: propId,
            date: entry.date,
            amount: data.debit,
            status: 'Ouverte'
        });
    }

    localStorage.setItem('aj_elite_ops', JSON.stringify(window.opsDB));
    window.saveCloudData?.();
    if (window.refreshAllViews) window.refreshAllViews();
};

window.ELITE_TEMPLATES = {
    CONFIRMATION: {
        fr: "Bonjour {client}, nous sommes ravis de confirmer votre séjour à {bien} ! Nous préparons tout pour votre venue. À très bientôt, Hamza.",
        en: "Hello {client}, we are delighted to confirm your stay at {bien}! We are preparing everything for your arrival. See you soon, Hamza."
    },
    POLICE_FORM: {
        fr: "Cher {client}, afin de faciliter votre accueil et conformément à la législation marocaine, merci de remplir la fiche voyageur sur ce lien sécurisé : {fichesafeUrl}. À très vite !",
        en: "Dear {client}, to facilitate your arrival and in accordance with Moroccan law, please fill in the traveler form on this secure link: {fichesafeUrl}. See you soon!"
    }
};

window.generateMessageText = function (resId, type, lang = 'fr') {
    const res = window.opsDB.reservations.find(r => r.id === resId);
    if (!res) return "";
    const owner = Object.values(window.proprietaireDB).find(p => p.bien === res.bien);
    const fichesafeUrl = owner ? (owner.fichesafeUrl || "https://fichesafe.com/elite") : "https://fichesafe.com/elite";
    let text = window.ELITE_TEMPLATES[type][lang] || window.ELITE_TEMPLATES[type]['fr'];
    return text.replace(/{client}/g, res.client).replace(/{bien}/g, res.bien).replace(/{fichesafeUrl}/g, fichesafeUrl);
};

window.sendWhatsApp = function (resId, type) {
    const res = window.opsDB.reservations.find(r => r.id === resId);
    if (!res || !res.phone) return alert("Numéro manquant.");
    const message = window.generateMessageText(resId, type);
    window.open(`https://wa.me/${res.phone.replace(/\+/g, '')}?text=${encodeURIComponent(message)}`, '_blank');
    if (!res.messages) res.messages = {};
    res.messages[type] = { sentAt: new Date().toISOString() };
    localStorage.setItem('aj_elite_ops', JSON.stringify(window.opsDB));
    if (window.renderCommHub) window.renderCommHub();
};

window.archiveRecord = function (type, id) {
    if (!confirm("Voulez-vous archiver cet élément ? Il sera déplacé dans le coffre-fort d'archives.")) return;

    let target;
    if (type === 'owner') target = window.proprietaireDB[id];
    else if (type === 'reservation') target = window.opsDB.reservations.find(r => r.id === id);
    else if (type === 'mission') target = window.opsDB.missions.find(m => m.id === id);

    if (target) {
        target.archived = true;
        target.archivedAt = new Date().toISOString();
        localStorage.setItem('aj_elite_db', JSON.stringify(window.proprietaireDB));
        localStorage.setItem('aj_elite_ops', JSON.stringify(window.opsDB));
        if (window.refreshAllViews) window.refreshAllViews();
    }
};

window.restoreRecord = function (type, id) {
    let target;
    if (type === 'owner') target = window.proprietaireDB[id];
    else if (type === 'reservation') target = window.opsDB.reservations.find(r => r.id === id);
    else if (type === 'mission') target = window.opsDB.missions.find(m => m.id === id);

    if (target) {
        target.archived = false;
        target.archivedAt = null;
        localStorage.setItem('aj_elite_db', JSON.stringify(window.proprietaireDB));
        localStorage.setItem('aj_elite_ops', JSON.stringify(window.opsDB));
        if (window.refreshAllViews) window.refreshAllViews();
        alert("Élément restauré avec succès.");
    }
};

window.deleteRecordPermanently = function (type, id) {
    if (!confirm("ATTENTION : Cette action est IRREVERSIBLE.\n\nVoulez-vous supprimer définitivement ce dossier d'Elite Dashboard ?")) return;

    if (type === 'owner') {
        delete window.proprietaireDB[id];
        localStorage.setItem('aj_elite_db', JSON.stringify(window.proprietaireDB));
    } else if (type === 'reservation') {
        window.opsDB.reservations = window.opsDB.reservations.filter(r => r.id !== id);
        localStorage.setItem('aj_elite_ops', JSON.stringify(window.opsDB));
    } else if (type === 'mission') {
        window.opsDB.missions = window.opsDB.missions.filter(m => m.id !== id);
        localStorage.setItem('aj_elite_ops', JSON.stringify(window.opsDB));
    }

    if (window.saveCloudData) window.saveCloudData();
    if (window.refreshAllViews) window.refreshAllViews();
    alert("Élément purgé définitivement.");
};

window.editReservation = function (id) {
    const res = window.opsDB.reservations.find(r => r.id === id);
    if (!res) return;
    const newVal = prompt("Nom du client :", res.client);
    if (newVal) res.client = newVal;
    localStorage.setItem('aj_elite_ops', JSON.stringify(window.opsDB));
    if (window.refreshAllViews) window.refreshAllViews();
};

window.editMission = function (id) {
    const m = window.opsDB.missions.find(m => m.id === id);
    if (!m) return;
    const newVal = prompt("Titre mission :", m.title);
    if (newVal) m.title = newVal;
    localStorage.setItem('aj_elite_ops', JSON.stringify(window.opsDB));
    if (window.refreshAllViews) window.refreshAllViews();
};

// --- CLOUD SYNC LOGIC ---
let SHARED_AGENCY_ID = "generic_agency"; // Sera mis à jour par l'auth

window.saveCloudData = function () {
    if (!db || SHARED_AGENCY_ID === "generic_agency") return;
    const dataToSave = {
        proprietaireDB: window.proprietaireDB,
        opsDB: window.opsDB,
        staffDB: window.staffDB,
        lastUpdated: new Date().toISOString(),
        updatedBy: window.currentUserEmail
    };

    db.collection("agencies").doc(SHARED_AGENCY_ID).set(dataToSave)
        .then(() => console.log("Cloud Sync: Success (" + SHARED_AGENCY_ID + ")"))
        .catch(err => console.error("Cloud Sync: Error", err));
};

window.updateLocalDBsFromCloud = function (data) {
    if (data.proprietaireDB) {
        window.proprietaireDB = data.proprietaireDB;
        localStorage.setItem('aj_elite_db', JSON.stringify(window.proprietaireDB));
    }
    if (data.opsDB) {
        window.opsDB = data.opsDB;
        localStorage.setItem('aj_elite_ops', JSON.stringify(window.opsDB));
    }
    if (data.staffDB) {
        window.staffDB = data.staffDB;
        localStorage.setItem('aj_elite_staff', JSON.stringify(window.staffDB));
    }
    if (window.refreshAllViews) window.refreshAllViews();
};

// --- AUTH CALLBACK ---
auth.onAuthStateChanged(user => {
    if (user) {
        window.currentUserUid = user.uid;
        window.currentUserEmail = user.email;

        // Calculate SHARED_AGENCY_ID based on domain
        const emailDomain = user.email.split('@')[1].replace('.', '_');
        SHARED_AGENCY_ID = emailDomain === 'gmail_com' ? user.uid : emailDomain;
        console.log("Elite Identity:", SHARED_AGENCY_ID);

        // Update Sidebar Footer
        const nameEl = document.getElementById('user-name');
        const avatarEl = document.getElementById('user-avatar');
        const roleEl = document.getElementById('user-role');

        let displayEmail = user.email;
        if (displayEmail === "ajeliteconciergerie_ceo@gmail.com") displayEmail = "ajeliteconciergerie@gmail.com";

        if (nameEl) nameEl.innerText = user.displayName || displayEmail;
        if (avatarEl) avatarEl.innerText = (user.displayName || displayEmail).charAt(0).toUpperCase();

        // Affichage de l'ID d'Agence Elite pour confirmation
        if (roleEl) {
            const roleName = displayEmail === "ajeliteconciergerie@gmail.com" ? "Direction AJ Elite" : ("Conciergerie : " + SHARED_AGENCY_ID);
            roleEl.innerHTML = `<i class="fa-solid fa-building-shield"></i> ${roleName}`;
            roleEl.style.color = "var(--gold)";
        }

        // --- REAL-TIME SYNC FOR SHARED AGENCY DATA (AJ Elite) ---
        // Every time the agency document changes in Firestore, the UI updates automatically for everyone.
        db.collection("agencies").doc(SHARED_AGENCY_ID).onSnapshot(doc => {
            // Protection : Ne pas écraser si on est en train d'importer
            if (window.isImporting) return;

            if (doc.exists) {
                console.log("Real-time Update: Loading Shared Agency Data...");
                window.updateLocalDBsFromCloud(doc.data());
            } else {
                console.log("Initializing Shared Agency Data for the first time...");
                window.saveCloudData();
            }
        }, err => {
            console.error("Real-time Sync Error:", err);
        });
    } else {
        if (!window.location.href.includes('login.html')) {
            window.location.href = "login.html";
        }
    }
});

// --- CSV ENGINE (EXCEL) ---
window.exportDatabaseToCSV = function () {
    const rows = [];
    // Header
    rows.push(['Propriétaire', 'Bien', 'Adresse', 'Prix_Nuitée', 'Commission', 'Chambres', 'Email', 'Tel']);

    Object.values(window.proprietaireDB).forEach(p => {
        if (!p.archived) {
            rows.push([
                p.nom,
                p.bien,
                p.adresse,
                p.prixMoyen,
                p.commission,
                p.chambres || '',
                p.ownerEmail || '',
                p.ownerTel || ''
            ]);
        }
    });

    const csvContent = Papa.unparse(rows);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `aj_elite_master_db_${new Date().toLocaleDateString()}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
};

window.exportDB = window.exportDatabaseToCSV;

window.resetEliteDatabase = function () {
    if (!confirm("Voulez-vous réinitialiser la base de données avec les 8 clients réels d'AJ Elite ?\n\nCela supprimera tous les dossiers fictifs et restaurera la base certifiée (Iman, Hassan, Saïd, etc.).")) return;
    
    window.proprietaireDB = Object.assign({}, initialProprietaireDB);
    localStorage.setItem('aj_elite_db', JSON.stringify(window.proprietaireDB));
    
    if (window.saveCloudData) window.saveCloudData();
    if (window.refreshAllViews) window.refreshAllViews();
    
    alert("Base de données restaurée avec succès (8 clients réels).");
};

window.handleMasterImport = function (input) {
    const file = input.files[0];
    if (!file) return;

    if (!confirm("Voulez-vous importer ces dossiers dans votre Dashboard Elite ?")) return;

    window.isImporting = true; 

    Papa.parse(file, {
        header: true,
        skipEmptyLines: true,
        dynamicTyping: true,
        complete: function (results) {
            console.log("Elite CSV Parsed:", results.data);
            const importedData = results.data;
            let count = 0;

            // On garde une copie de la DB actuelle pour fusionner
            const currentDB = window.proprietaireDB || {};

            importedData.forEach(row => {
                // Normalisation robuste des colonnes
                const cleanRow = {};
                Object.keys(row).forEach(key => {
                    const cleanKey = key.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, "_");
                    cleanRow[cleanKey] = row[key];
                });

                // Validation : il faut au moins un nom ou un bien
                const nomProp = cleanRow.proprietaire || cleanRow.nom || cleanRow.owner || cleanRow.client;
                const nomBien = cleanRow.bien || cleanRow.logement || cleanRow.property || cleanRow.nom_du_bien;
                
                if (!nomProp && !nomBien) return;

                const id = 'prop_' + Math.random().toString(36).substr(2, 9);
                const newProp = {
                    nom: nomProp || 'Propriétaire Inconnu',
                    bien: nomBien || 'Bien Sans Nom',
                    adresse: cleanRow.adresse || cleanRow.location || 'Agadir, Maroc',
                    prixMoyen: parseFloat(cleanRow.prix_nuitee || cleanRow.prix || cleanRow.rate || 1000),
                    commission: parseFloat(cleanRow.commission || cleanRow.fees || 20),
                    chambres: parseInt(cleanRow.chambres || cleanRow.rooms || 3),
                    ownerEmail: cleanRow.email || cleanRow.courriel || '',
                    ownerTel: cleanRow.tel || cleanRow.telephone || cleanRow.phone || '',
                    isClient: true,
                    eliteReady: true,
                    archived: false,
                    lastUpdated: new Date().toISOString(),
                    image: "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=400&q=80",
                    auditPath: `MASTER_AJ_ELITE.html?id=${id}`
                };

                currentDB[id] = newProp;
                count++;
            });

            if (count > 0) {
                window.proprietaireDB = currentDB;
                localStorage.setItem('aj_elite_db', JSON.stringify(window.proprietaireDB));
                
                if (window.saveCloudData) window.saveCloudData();
                if (window.refreshAllViews) window.refreshAllViews();
                
                alert(`Succès ! ${count} dossiers ont été fusionnés dans votre base.`);
                window.isImporting = false;
                window.switchView('database');
            } else {
                window.isImporting = false;
                alert("Aucune donnée valide n'a été trouvée. Vérifiez votre fichier.");
            }
        },
        error: function (err) {
            window.isImporting = false;
            alert("Erreur de lecture : " + err.message);
        }
    });
    input.value = '';
};

// --- AUTH ACTIONS ---
window.logout = function () {
    if (confirm("Voulez-vous vous déconnecter ?")) {
        auth.signOut().then(() => {
            window.location.href = "login.html";
        });
    }
};

// --- UTILS ---
// --- GUIDE ELITE INTERACTIF ---
window.showUserGuide = function () {
    const modal = document.getElementById('elite-guide-modal');
    const content = document.getElementById('guide-content');
    const prevBtn = document.getElementById('guide-prev');
    const nextBtn = document.getElementById('guide-next');
    const dotsContainer = document.getElementById('guide-dots');

    if (!modal || !content) return;

    const slides = [
        {
            title: "1. Pilotage Centralisé",
            icon: "fa-solid fa-compass",
            text: "Tout commence dans la <b>Barre Latérale</b>. Sélectionnez un client dans le menu 'Dossier Global Actif'. Cela synchronise automatiquement tous les modules (Finance, Juridique, Générateurs) sur ce client précis. Plus besoin de chercher !"
        },
        {
            title: "2. Cycle Prospection (Audit)",
            icon: "fa-solid fa-wand-magic-sparkles",
            text: "Utilisez le <b>Centre Génération</b> pour transformer un prospect en client. Créez un 'Audit Expert' (Expertise AJ Elite) pour démontrer la rentabilité du bien. Une fois l'audit validé, basculez le dossier en mode 'Actif'."
        },
        {
            title: "3. Elite Finance & Grand Livre",
            icon: "fa-solid fa-money-bill-trend-up",
            text: "Suivez les flux dans <b>Elite Finance</b>. Le Grand Livre centralise les commissions AJ Elite et les débours (frais payés pour le compte du proprio). En un clic, générez la facture mensuelle récapitulative basée sur les données réelles."
        },
        {
            title: "4. Desk Juridique (Mandats)",
            icon: "fa-solid fa-file-contract",
            text: "Finalisez vos accords dans le <b>Desk Juridique</b>. Le système pré-remplit automatiquement les Mandats de Gestion avec les coordonnées du client actif. Imprimez, signez, et archivez en toute sécurité."
        }
    ];

    let currentSlide = 0;

    const renderSlide = (idx) => {
        const s = slides[idx];
        content.innerHTML = `
            <div style="display:flex; flex-direction:column; align-items:center; text-align:center; animation: fadeIn 0.4s ease;">
                <div style="width:80px; height:80px; background:rgba(201,168,76,0.1); border-radius:50%; display:flex; align-items:center; justify-content:center; margin-bottom:2rem; border:1px solid var(--gold);">
                    <i class="${s.icon}" style="font-size:2.5rem; color:var(--gold);"></i>
                </div>
                <h3 style="font-family:'Outfit'; font-size:1.8rem; margin-bottom:1.5rem; color:var(--gold);">${s.title}</h3>
                <p style="font-size:1.1rem; line-height:1.8; color:rgba(255,255,255,0.8); max-width:600px; font-family:'Manrope';">${s.text}</p>
            </div>
        `;

        prevBtn.style.visibility = idx === 0 ? 'hidden' : 'visible';
        nextBtn.innerText = idx === slides.length - 1 ? 'Terminer' : 'Suivant';

        // Update Dots
        dotsContainer.innerHTML = slides.map((_, i) => `
            <div style="width:12px; height:12px; border-radius:50%; background:${i === idx ? 'var(--gold)' : 'rgba(255,255,255,0.2)'}; transition:0.3s;"></div>
        `).join('');
    };

    nextBtn.onclick = () => {
        if (currentSlide < slides.length - 1) {
            currentSlide++;
            renderSlide(currentSlide);
        } else {
            modal.style.display = 'none';
        }
    };

    prevBtn.onclick = () => {
        if (currentSlide > 0) {
            currentSlide--;
            renderSlide(currentSlide);
        }
    };

    modal.style.display = 'block';
    renderSlide(0);
};

// --- MOBILE MENU ---
window.toggleMobileMenu = function () {
    const sidebar = document.querySelector('.sidebar');
    const overlay = document.getElementById('sidebar-overlay');
    if (sidebar && overlay) {
        sidebar.classList.toggle('open');
        overlay.classList.toggle('active');
    }
};

document.addEventListener('DOMContentLoaded', () => {
    if (window.refreshAllViews) window.refreshAllViews();
    window.switchView('dashboard', document.getElementById('nav-dashboard'));

    if (!localStorage.getItem('aj_elite_onboarded')) {
        setTimeout(() => {
            if (window.showUserGuide) window.showUserGuide();
            localStorage.setItem('aj_elite_onboarded', 'true');
        }, 1500);
    }
});

