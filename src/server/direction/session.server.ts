import { deleteCookie, getCookie, setCookie } from "@tanstack/react-start/server";
import { echecsConnexion } from "@/server/direction/echecs-connexion.server";

// Accès direction : un code partagé (DIRECTION_CODE) ouvre une session signée (DIRECTION_SECRET) dans un cookie httpOnly.
// Suffisant pour le prototype ; un déploiement réel passera par l'authentification de l'établissement.
const NOM_COOKIE = "direction_session";
const DUREE_SESSION_S = 8 * 60 * 60;
const LONGUEUR_SECRET_MIN = 32;
const ESSAIS_MAX = 5;
const FENETRE_ESSAIS_MS = 15 * 60 * 1000;

const optionsCookie = {
  httpOnly: true,
  secure: process.env["NODE_ENV"] === "production",
  sameSite: "lax",
  path: "/",
} as const;

const encodeur = new TextEncoder();
const MESSAGE_INDISPONIBLE = "Connexion momentanément impossible : réessayez dans un instant.";
const MESSAGE_TROP_D_ESSAIS = "Trop d'essais : réessayez dans 15 minutes.";

export type EtatConfiguration = { estConfigure: true } | { estConfigure: false; raison: string };

export function verifierConfiguration(): EtatConfiguration {
  if (!process.env["DIRECTION_CODE"])
    return {
      estConfigure: false,
      raison: "Variable DIRECTION_CODE absente : accès direction désactivé.",
    };
  if ((process.env["DIRECTION_SECRET"] ?? "").length < LONGUEUR_SECRET_MIN)
    return {
      estConfigure: false,
      raison: `Variable DIRECTION_SECRET absente ou trop courte (${LONGUEUR_SECRET_MIN} caractères minimum).`,
    };
  return { estConfigure: true };
}

async function signer(valeur: string): Promise<string> {
  const cle = await crypto.subtle.importKey(
    "raw",
    encodeur.encode(process.env["DIRECTION_SECRET"]),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign("HMAC", cle, encodeur.encode(valeur));
  return Buffer.from(signature).toString("base64url");
}

function egauxEnTempsConstant(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let difference = 0;
  for (let i = 0; i < a.length; i++) difference |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return difference === 0;
}

// On compare les signatures (longueur fixe) plutôt que les codes bruts : la durée ne trahit pas le code.
async function sontEgaux(a: string, b: string): Promise<boolean> {
  const [sa, sb] = await Promise.all([signer(a), signer(b)]);
  return egauxEnTempsConstant(sa, sb);
}

export type ResultatConnexion = { estConnecte: true } | { estConnecte: false; message: string };

// Sans compteur d'échecs joignable, on refuse plutôt que d'ouvrir la porte à des essais illimités.
export async function ouvrirSession(code: string): Promise<ResultatConnexion> {
  const configuration = verifierConfiguration();
  if (!configuration.estConfigure) return { estConnecte: false, message: configuration.raison };
  try {
    return await verifierCode(code);
  } catch (erreur) {
    console.error(`Connexion direction : compteur d'échecs injoignable : ${String(erreur)}`);
    return { estConnecte: false, message: MESSAGE_INDISPONIBLE };
  }
}

async function verifierCode(code: string): Promise<ResultatConnexion> {
  const maintenant = new Date();
  const debutFenetre = new Date(maintenant.getTime() - FENETRE_ESSAIS_MS);
  if ((await echecsConnexion.compterDepuis(debutFenetre)) >= ESSAIS_MAX)
    return { estConnecte: false, message: MESSAGE_TROP_D_ESSAIS };
  if (!(await sontEgaux(code, process.env["DIRECTION_CODE"]!))) {
    await echecsConnexion.enregistrer(maintenant, debutFenetre);
    return { estConnecte: false, message: "Code incorrect." };
  }
  const expiration = String(maintenant.getTime() + DUREE_SESSION_S * 1000);
  setCookie(NOM_COOKIE, `${expiration}.${await signer(expiration)}`, {
    ...optionsCookie,
    maxAge: DUREE_SESSION_S,
  });
  return { estConnecte: true };
}

export function fermerSession() {
  deleteCookie(NOM_COOKIE, optionsCookie);
}

export async function estSessionValide(): Promise<boolean> {
  if (!verifierConfiguration().estConfigure) return false;
  const jeton = getCookie(NOM_COOKIE);
  if (!jeton) return false;
  const [expiration, signature] = jeton.split(".");
  if (!expiration || !signature || Number(expiration) < Date.now()) return false;
  return egauxEnTempsConstant(await signer(expiration), signature);
}

export class AccesDirectionRefuse extends Error {}

// À appeler en tête de chaque fonction serveur réservée à la direction.
export async function exigerDirection(): Promise<void> {
  if (!(await estSessionValide()))
    throw new AccesDirectionRefuse("Session direction absente ou expirée.");
}
