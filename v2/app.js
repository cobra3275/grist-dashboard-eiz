
/* ==================================================
   RETEX EIZ NRBC - VERSION 2.0
   MOTEUR DE L'APPLICATION
   ================================================== */

"use strict";

/* ==================================================
   1. CONFIGURATION GENERALE
   ================================================== */

const CONFIG = {
  version: "2.0",
  edition: "2026",
  lieu: "BA 120 CAZAUX",
  dates: "07 ET 08 OCTOBRE 2026",
  table: "REPONSES_RETEX",

  couleurs: {
    oui: "#2e9d50",
    non: "#d92b2b",
    nonParticipation: "#b0bec5",
    bleuNuit: "#17304d"
  }
};

/* ==================================================
   2. CONFIGURATION DES ECRANS
   ================================================== */

const PAGES = [
  {
    id: "page-01",
    titre: "PRÉSENTATION DE L'EIZ",
    contenu: "presentation-eiz"
  },
  {
    id: "page-02",
    titre: "SYNTHÈSE GÉNÉRALE",
    contenu: "synthese-generale"
  },
  {
    id: "page-03",
    titre: "COMPARATIF GÉNÉRAL DES ATELIERS",
    contenu: "comparatif-ateliers"
  },
  {
    id: "page-04",
    titre: "J1 – ÉVALUATION DES ATELIERS A1 À A3",
    contenu: "evaluation-ateliers-1"
  },
  {
    id: "page-05",
    titre: "J1 – ÉVALUATION DES ATELIERS A4.1 À A4.3",
    contenu: "evaluation-ateliers-2"
  },
  {
    id: "page-06",
    titre: "J1 – ÉVALUATION DES ATELIERS A5.1 ET A5.2",
    contenu: "evaluation-ateliers-3"
  },
  {
    id: "page-07",
    titre: "J2 – ÉVALUATION A3 ET JEU DIRIGÉ",
    contenu: "evaluation-ateliers-4"
  },
  {
    id: "page-08",
    titre: "ANALYSE QUALITATIVE",
    contenu: "analyse-qualitative"
  },
  {
    id: "page-09",
    titre: "BILAN GÉNÉRAL ET PERSPECTIVES",
    contenu: "bilan-general"
  }
];

/* ==================================================
   3. ETAT DE L'APPLICATION
   ================================================== */

let pageActuelle = 0;
let donneesGrist = [];
let donneesRecues = false;

/* ==================================================
   4. FONCTIONS UTILITAIRES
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

function numero(valeur) {
  return String(valeur).padStart(2, "0");
}

function pourcentage(nombre, total) {
  if (total <= 0) {
    return null;
  }

  return Math.round((nombre / total) * 100);
}

function statut(message, couleur = "#475569") {
  const zone = element("statut-donnees");

  zone.textContent = message;
  zone.style.color = couleur;
}

/* ==================================================
   5. NAVIGATION
   ================================================== */

function afficherPage(index) {

  if (index < 0 || index >= PAGES.length) {
    return;
  }

  pageActuelle = index;

  PAGES.forEach((page, position) => {

    const section = element(page.id);
    const active = position === index;

    section.hidden = !active;
    section.classList.toggle("active", active);

  });

  element("titre-page").textContent =
    PAGES[index].titre;

  element("numero-page").textContent =
    numero(index + 1) + " / " + numero(PAGES.length);

  element("btn-precedent").disabled =
    index === 0;

  element("btn-suivant").disabled =
    index === PAGES.length - 1;

  element("btn-accueil").disabled =
    index === 0;

}

function accueil() {
  afficherPage(0);
}

function pagePrecedente() {
  afficherPage(pageActuelle - 1);
}

function pageSuivante() {
  afficherPage(pageActuelle + 1);
}

/* ==================================================
   6. MODE PLEIN ECRAN
   ================================================== */

async function pleinEcran() {

  try {

    if (document.fullscreenElement) {

      await document.exitFullscreen();

    } else {

      const application = element("application");

      if (!application.requestFullscreen) {
        throw new Error("Plein écran indisponible");
      }

      await application.requestFullscreen();

    }

  } catch (erreur) {

    alert(
      "Le mode plein écran est indisponible " +
      "dans cet environnement."
    );

  }

}

function actualiserBoutonPleinEcran() {

  element("btn-plein-ecran").textContent =
    document.fullscreenElement
      ? "QUITTER LE PLEIN ÉCRAN"
      : "PLEIN ÉCRAN";

}

/* ==================================================
   7. IMPRESSION ET PDF
   ================================================== */

function imprimer() {
  window.print();
}

function exporterPDF() {
  window.print();
}

/* ==================================================
   8. PRESENTATION PROVISOIRE DES ECRANS
   ================================================== */

function preparerEcrans() {

  PAGES.forEach((page, index) => {

    const zone = element(page.contenu);

    zone.innerHTML = `
      <div style="
        min-height:300px;
        display:flex;
        flex-direction:column;
        align-items:center;
        justify-content:center;
        text-align:center;
        color:#475569;
      ">

        <div style="
          font-size:48px;
          font-weight:800;
          color:#17304d;
        ">
          ${numero(index + 1)}
        </div>

        <h3>${page.titre}</h3>

        <p>Écran en cours de construction</p>

      </div>
    `;

  });

}

/* ==================================================
   9. ACTUALISATION DES DONNEES
   ================================================== */

function actualiserDonnees(records) {

  donneesGrist = Array.isArray(records)
    ? records
    : [];

  donneesRecues = true;

  statut(
    "GRIST CONNECTÉ — " +
    donneesGrist.length +
    " ENREGISTREMENT(S)",
    "#2e9d50"
  );

  console.log(
    "RETEX V2 - Nombre d'enregistrements :",
    donneesGrist.length
  );

}

/* ==================================================
   10. CONNEXION A GRIST
   ================================================== */

function connecterGrist() {

  if (window.parent === window) {

    statut(
      "MODE APERÇU — HORS GRIST"
    );

    return;

  }

  if (typeof grist === "undefined") {

    statut(
      "API GRIST INDISPONIBLE",
      "#d92b2b"
    );

    return;

  }

  try {

    grist.ready({
      requiredAccess: "read table"
    });

    grist.onRecords(function(records) {

      actualiserDonnees(records);

    });

    setTimeout(function() {

      if (!donneesRecues) {

        statut(
          "EN ATTENTE DES DONNÉES GRIST",
          "#b45309"
        );

      }

    }, 5000);

  } catch (erreur) {

    statut(
      "ERREUR DE CONNEXION GRIST",
      "#d92b2b"
    );

    console.error(erreur);

  }

}

/* ==================================================
   11. COMMANDES CLAVIER
   ================================================== */

function navigationClavier(event) {

  const cible = event.target;

  if (
    cible &&
    (
      ["INPUT", "SELECT", "TEXTAREA", "BUTTON"]
        .includes(cible.tagName) ||
      cible.isContentEditable
    )
  ) {
    return;
  }

  if (event.altKey || event.ctrlKey || event.metaKey) {
    return;
  }

  if (event.key === "ArrowRight") {

    event.preventDefault();
    pageSuivante();

  }

  if (event.key === "ArrowLeft") {

    event.preventDefault();
    pagePrecedente();

  }

  if (event.key === "Home") {

    event.preventDefault();
    accueil();

  }

}

/* ==================================================
   12. INITIALISATION
   ================================================== */

function initialiser() {

  element("edition").textContent =
    CONFIG.lieu + " — " + CONFIG.dates;

  element("annee-edition").textContent =
    "ÉDITION " + CONFIG.edition;

  element("btn-accueil")
    .addEventListener("click", accueil);

  element("btn-precedent")
    .addEventListener("click", pagePrecedente);

  element("btn-suivant")
    .addEventListener("click", pageSuivante);

  element("btn-plein-ecran")
    .addEventListener("click", pleinEcran);

  element("btn-imprimer")
    .addEventListener("click", imprimer);

  element("btn-pdf")
    .addEventListener("click", exporterPDF);

  element("btn-filtres").disabled = true;

  document.addEventListener(
    "fullscreenchange",
    actualiserBoutonPleinEcran
  );

  document.addEventListener(
    "keydown",
    navigationClavier
  );

  preparerEcrans();

  afficherPage(0);

  connecterGrist();

}

document.addEventListener(
  "DOMContentLoaded",
  initialiser
);
