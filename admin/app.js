
"use strict";

/* ==================================================
   RETEX EIZ NRBC
   GESTION DES ÉVALUATIONS
   INTERFACE ADMINISTRATIVE
   ================================================== */


/* ==================================================
   1. CONFIGURATION
   ================================================== */

const CONFIG = {

    tables: {
        exercices: "EXERCICES_EIZ",
        ateliers: "ATELIERS_EIZ",
        reponses: "REPONSES_RETEX",
        evaluations: "EVALUATIONS_ATELIERS"
    },

    couleurs: {
        bleu: "#2563eb",
        vert: "#2e9d50",
        orange: "#f59e0b",
        rouge: "#d92b2b",
        gris: "#475569"
    }

};


/* ==================================================
   2. VARIABLES GLOBALES
   ================================================== */

const ETAT = {

    connecte: false,

    exerciceSelectionne: null,

    donnees: {
        exercices: [],
        ateliers: [],
        reponses: [],
        evaluations: []
    },

    colonnes: {
        exercices: [],
        ateliers: [],
        reponses: [],
        evaluations: []
    },

    analyse: null,

    synchronisationEnCours: false

};


/* ==================================================
   3. FONCTIONS UTILITAIRES
   ================================================== */

function element(id) {
    return document.getElementById(id);
}


function texte(valeur) {

    if (valeur === null || valeur === undefined) {
        return "";
    }

    return String(valeur).trim();

}


function afficherTexte(id, valeur) {

    const cible = element(id);

    if (cible) {
        cible.textContent = valeur;
    }

}


function afficherStatut(message, type = "neutre") {

    const cible = element("statut-connexion");

    if (!cible) {
        return;
    }

    cible.textContent = message;

    cible.className = "";

    const classes = {
        ok: "statut-ok",
        erreur: "statut-erreur",
        vigilance: "statut-vigilance",
        neutre: "statut-neutre"
    };

    cible.classList.add(
        classes[type] || classes.neutre
    );

}


function desactiverCommandes() {

    const identifiants = [
        "selection-exercice",
        "btn-analyser",
        "btn-synchroniser"
    ];

    identifiants.forEach(id => {

        const cible = element(id);

        if (cible) {
            cible.disabled = true;
        }

    });

}


/* ==================================================
   4. CONVERSION DES DONNÉES GRIST
   ================================================== */

function convertirTable(table) {

    if (!table || !Array.isArray(table.id)) {
        throw new Error(
            "Format de données Grist inattendu."
        );
    }

    const colonnes = Object.keys(table).filter(
        colonne => Array.isArray(table[colonne])
    );

    return table.id.map((id, index) => {

        const ligne = {};

        colonnes.forEach(colonne => {
            ligne[colonne] = table[colonne][index];
        });

        return ligne;

    });

}


/* ==================================================
   5. LECTURE DES TABLES
   ================================================== */

async function lireTable(nomTable) {

    const resultat = await grist.docApi.fetchTable(
        nomTable
    );

    return {

        lignes: convertirTable(resultat),

        colonnes: Object.keys(resultat).filter(
            colonne => Array.isArray(resultat[colonne])
        )

    };

}


async function chargerDonnees() {

    afficherStatut(
        "Chargement des tables Grist...",
        "vigilance"
    );

    const resultats = await Promise.all([

        lireTable(CONFIG.tables.exercices),

        lireTable(CONFIG.tables.ateliers),

        lireTable(CONFIG.tables.reponses),

        lireTable(CONFIG.tables.evaluations)

    ]);

    ETAT.donnees.exercices = resultats[0].lignes;
    ETAT.donnees.ateliers = resultats[1].lignes;
    ETAT.donnees.reponses = resultats[2].lignes;
    ETAT.donnees.evaluations = resultats[3].lignes;

    ETAT.colonnes.exercices = resultats[0].colonnes;
    ETAT.colonnes.ateliers = resultats[1].colonnes;
    ETAT.colonnes.reponses = resultats[2].colonnes;
    ETAT.colonnes.evaluations = resultats[3].colonnes;

 
    ETAT.connecte = true;

    alimenterSelecteurExercices();
   
   actualiserIndicateurs();

   afficherCorrespondances();
   
    afficherDiagnosticConnexion();

   
}



/* ==================================================
   5.1. GESTION DES ÉDITIONS
   ================================================== */

function formaterDate(valeur) {

    if (valeur === null ||
        valeur === undefined ||
        valeur === "") {

        return "Non renseignée";

    }

    const date = typeof valeur === "number"
        ? new Date(valeur * 1000)
        : new Date(valeur);

    if (Number.isNaN(date.getTime())) {
        return "Date invalide";
    }

    return date.toLocaleDateString("fr-FR", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        timeZone: "UTC"
    });

}


function alimenterSelecteurExercices() {

    const selecteur = element("selection-exercice");

    if (!selecteur) {
        return;
    }

    const exercices = [...ETAT.donnees.exercices];

    exercices.sort((a, b) => {

        const anneeA = Number(a.ANNEE) || 0;
        const anneeB = Number(b.ANNEE) || 0;

        return anneeB - anneeA
            || Number(b.DATE_DEBUT || 0)
             - Number(a.DATE_DEBUT || 0)
            || Number(b.id) - Number(a.id);

    });

    const ancienneSelection =
        ETAT.exerciceSelectionne;

    selecteur.replaceChildren();

    if (exercices.length === 0) {

        const option = document.createElement("option");

        option.value = "";
        option.textContent = "Aucun exercice disponible";

        selecteur.appendChild(option);

        selecteur.disabled = true;

        ETAT.exerciceSelectionne = null;

        afficherInformationsExercice();

        return;

    }

    exercices.forEach(exercice => {

        const option = document.createElement("option");

        option.value = String(exercice.id);

        option.textContent =
            texte(exercice.INTITULE_EIZ)
            + (
                exercice.STATUT === "ANNULÉ"
                ? " — ANNULÉ"
                : ""
            );

        selecteur.appendChild(option);

    });

    const exerciceConserve = exercices.find(
        exercice =>
            exercice.id === ancienneSelection
    );

    const exerciceParDefaut = exercices.find(
        exercice =>
            exercice.STATUT !== "ANNULÉ"
    );

    const exerciceChoisi =
        exerciceConserve
        || exerciceParDefaut
        || exercices[0];

    ETAT.exerciceSelectionne =
        exerciceChoisi.id;

    selecteur.value =
        String(exerciceChoisi.id);

    selecteur.disabled = false;

    afficherInformationsExercice();

}


function obtenirExerciceSelectionne() {

    return ETAT.donnees.exercices.find(
        exercice =>
            exercice.id === ETAT.exerciceSelectionne
    ) || null;

}


function afficherInformationsExercice() {

    const cible = element("informations-exercice");

    if (!cible) {
        return;
    }

    cible.replaceChildren();

    const exercice = obtenirExerciceSelectionne();

    if (!exercice) {

        cible.textContent =
            "Aucun exercice sélectionné.";

        return;

    }

    const informations = [

        [
            "Lieu",
            texte(exercice.LIEU) || "Non renseigné"
        ],

        [
            "Dates",
            formaterDate(exercice.DATE_DEBUT)
            + " au "
            + formaterDate(exercice.DATE_FIN)
        ],

        [
            "Statut",
            texte(exercice.STATUT)
        ],

        [
            "Ateliers configurés",
            exercice.NB_ATELIERS ?? 0
        ],

        [
            "Collecte autorisée",
            exercice.COLLECTE_AUTORISEE === true
                ? "OUI"
                : "NON"
        ]

    ];

    informations.forEach(([libelle, valeur]) => {

        const ligne = document.createElement("div");

        const titre = document.createElement("strong");

        titre.textContent = libelle + " : ";

        ligne.appendChild(titre);

        ligne.appendChild(
            document.createTextNode(String(valeur))
        );

        cible.appendChild(ligne);

    });

}


function changerExercice() {

    const selecteur = element("selection-exercice");

    const id = Number(selecteur.value);

    ETAT.exerciceSelectionne =
        ETAT.donnees.exercices.some(
            exercice => exercice.id === id
        )
        ? id
        : null;

    ETAT.analyse = null;

    element("btn-synchroniser").disabled = true;

    afficherInformationsExercice();
   
    actualiserIndicateurs();

   afficherCorrespondances();

}
/* ==================================================
   5.2. ACTUALISATION DES INDICATEURS
   ================================================== */

function actualiserIndicateurs() {

    const idExercice = ETAT.exerciceSelectionne;

    const reponses = ETAT.donnees.reponses.filter(
        reponse => reponse.EXERCICE === idExercice
    );

    const exploitables = reponses.filter(
        reponse => reponse.EXPLOITABLE_RETEX === true
    );

    const evaluations = ETAT.donnees.evaluations.filter(
        evaluation => evaluation.EXERCICE === idExercice
    );

    afficherTexte("nb-questionnaires", reponses.length);
    afficherTexte("nb-exploitables", exploitables.length);
    afficherTexte("nb-enregistrees", evaluations.length);

    afficherTexte("nb-a-creer", 0);
    afficherTexte("nb-a-actualiser", 0);
    afficherTexte("nb-anomalies", 0);
}
/* ==================================================
   5.3. CORRESPONDANCES ATELIERS / QUESTIONNAIRE
   ================================================== */

function obtenirAteliersExercice() {

    const idExercice = ETAT.exerciceSelectionne;

    if (!idExercice) {
        return [];
    }

    return ETAT.donnees.ateliers
        .filter(atelier => atelier.EXERCICE === idExercice)
        .sort((a, b) => {

            const jourA = Number(a.JOURNEE) || 0;
            const jourB = Number(b.JOURNEE) || 0;

            const ordreA = Number(a.ORDRE_AFFICHAGE) || 0;
            const ordreB = Number(b.ORDRE_AFFICHAGE) || 0;

            return jourA - jourB
                || ordreA - ordreB
                || Number(a.id) - Number(b.id);
        });
}
function controlerCorrespondance(atelier) {

    if (atelier.CONTROLE_JOURNEE !== "🟢 OK") {
        return {
            statut: "erreur",
            message: texte(atelier.CONTROLE_JOURNEE)
                || "JOURNÉE À VÉRIFIER"
        };
    }

    if (atelier.CONTROLE_DOUBLON !== "🟢 OK") {
        return {
            statut: "erreur",
            message: texte(atelier.CONTROLE_DOUBLON)
                || "CODE À VÉRIFIER"
        };
    }

    if (atelier.A_EVALUER !== true) {
        return {
            statut: "neutre",
            message: "NON CONCERNÉ"
        };
    }

    if (atelier.CONTROLE_SOURCE !== "🟢 OK") {
        return {
            statut: "erreur",
            message: texte(atelier.CONTROLE_SOURCE)
                || "SOURCE À VÉRIFIER"
        };
    }

    const source = texte(atelier.COLONNE_SOURCE);

    if (!ETAT.colonnes.reponses.includes(source)) {
        return {
            statut: "erreur",
            message: "COLONNE SOURCE INEXISTANTE"
        };
    }

    return {
        statut: "ok",
        message: "OK"
    };
}
function afficherCorrespondances() {

    const cible = element("liste-correspondances");

    if (!cible) {
        return;
    }

    cible.replaceChildren();

    const ateliers = obtenirAteliersExercice();

    if (ateliers.length === 0) {

        const ligne = document.createElement("tr");
        const cellule = document.createElement("td");

        cellule.colSpan = 5;
        cellule.className = "message-vide";
        cellule.textContent =
            "Aucun atelier configuré pour cette édition.";

        ligne.appendChild(cellule);
        cible.appendChild(ligne);

        return;
    }

    ateliers.forEach(atelier => {

        const controle = controlerCorrespondance(atelier);

        const ligne = document.createElement("tr");

        const valeurs = [
            atelier.JOURNEE ? "J" + atelier.JOURNEE : "—",
            texte(atelier.CODE_ATELIER) || "—",
            texte(atelier.INTITULE_ATELIER) || "—",
            texte(atelier.COLONNE_SOURCE) || "—",
            controle.message
        ];

        valeurs.forEach((valeur, index) => {

            const cellule = document.createElement("td");

            cellule.textContent = valeur;

            if (index === 4) {
                cellule.classList.add(
                    "statut-" + controle.statut
                );
            }

            ligne.appendChild(cellule);
        });

        cible.appendChild(ligne);
    });
}
/* ==================================================
   6. DIAGNOSTIC DE CONNEXION
   ================================================== */

function afficherDiagnosticConnexion() {

    const cible = element("rapport-synchronisation");

    if (!cible) {
        return;
    }

    cible.replaceChildren();

    const message = document.createElement("div");

    message.className = "succes";

    message.textContent =
        "Connexion réussie : les quatre tables sont accessibles.";

    cible.appendChild(message);

    const liste = document.createElement("ul");

    const diagnostic = [

        [
            CONFIG.tables.exercices,
            ETAT.donnees.exercices.length
        ],

        [
            CONFIG.tables.ateliers,
            ETAT.donnees.ateliers.length
        ],

        [
            CONFIG.tables.reponses,
            ETAT.donnees.reponses.length
        ],

        [
            CONFIG.tables.evaluations,
            ETAT.donnees.evaluations.length
        ]

    ];

    diagnostic.forEach(([nom, nombre]) => {

        const ligne = document.createElement("li");

        ligne.textContent =
            `${nom} : ${nombre} ligne(s)`;

        liste.appendChild(ligne);

    });

    cible.appendChild(liste);

    afficherStatut(
        "Grist connecté — 4 tables accessibles",
        "ok"
    );

}


/* ==================================================
   7. GESTION DES ERREURS
   ================================================== */

function afficherErreurConnexion(erreur) {

    ETAT.connecte = false;

    desactiverCommandes();

    afficherStatut(
        "Connexion à Grist impossible",
        "erreur"
    );

    const cible = element("rapport-synchronisation");

    if (cible) {

        cible.replaceChildren();

        const message = document.createElement("div");

        message.className = "anomalie";

        message.textContent =
            "Erreur de connexion : " +
            texte(erreur?.message || erreur);

        cible.appendChild(message);

    }

    console.error(
        "Erreur de connexion Grist :",
        erreur
    );

}


/* ==================================================
   8. CONNEXION À GRIST
   ================================================== */

function connecterGrist() {

    if (typeof grist === "undefined") {

        afficherStatut(
            "API Grist indisponible",
            "erreur"
        );

        return;

    }

    if (window.self === window.top) {

        afficherStatut(
            "Mode aperçu GitHub — hors Grist",
            "vigilance"
        );

        return;

    }

    let chargementEnCours = false;

    grist.ready({
        requiredAccess: "full"
    });

    grist.onRecords(async function () {

        if (chargementEnCours) {
            return;
        }

        chargementEnCours = true;

        try {

            await chargerDonnees();

        } catch (erreur) {

            afficherErreurConnexion(erreur);

        } finally {

            chargementEnCours = false;

        }

    });

}


/* ==================================================
   9. INITIALISATION
   ================================================== */


function initialiser() {

    desactiverCommandes();

    afficherStatut(
        "Initialisation de l'interface..."
    );

    element("selection-exercice").addEventListener(
        "change",
        changerExercice
    );

    connecterGrist();

}



document.addEventListener(
    "DOMContentLoaded",
    initialiser
);
