import { z } from "zod";
import { CODE_COURS } from "@/domain/fiche-cours";

// Le chat de l'écran des horaires : l'étudiant interroge l'horaire affiché et le sujet de ses cours.
// Un modèle de langage répond ; il n'entre jamais dans le choix des cours, qui reste au moteur.
// Ce qui part au modèle : la question, l'échange en cours et les cours de l'horaire affiché (données publiques).
// Le dossier de l'étudiant (cours faits, programme, année) n'en fait pas partie.

export const QUESTION_MAX = 500;
export const REPONSE_MAX = 4000;
// Tours gardés pour le contexte : au-delà, les plus anciens sont oubliés.
export const HISTORIQUE_MAX = 8;
export const COURS_CHAT_MAX = 8;

const HEURE = /^\d{2}:\d{2}$/;

const seanceChatSchema = z.object({
  jour_iso: z.number().int().min(1).max(7),
  debut: z.string().regex(HEURE),
  fin: z.string().regex(HEURE),
});

export const coursChatSchema = z.object({
  code: z.string().regex(CODE_COURS),
  titre: z.string().max(200),
  categorie: z.string().max(80),
  groupe: z.string().max(20).nullable(),
  langue: z.string().max(10).nullable(),
  lieu: z.string().max(120).nullable(),
  seances: z.array(seanceChatSchema).max(10),
  alerte_report: z.string().max(200).nullable(),
});

export const messageChatSchema = z.object({
  role: z.enum(["user", "assistant"]),
  contenu: z.string().min(1).max(REPONSE_MAX),
});

export const demandeChatSchema = z.object({
  question: z.string().trim().min(1).max(QUESTION_MAX),
  historique: z.array(messageChatSchema).max(HISTORIQUE_MAX),
  session: z.string().max(40),
  cours: z.array(coursChatSchema).min(1).max(COURS_CHAT_MAX),
});

export type CoursChat = z.infer<typeof coursChatSchema>;
export type MessageChat = z.infer<typeof messageChatSchema>;
export type DemandeChat = z.infer<typeof demandeChatSchema>;

// Le chat répond, ou dit pourquoi il ne peut pas : jamais une erreur brute à l'écran.
export type ReponseChat =
  { statut: "reponse"; texte: string } | { statut: "echec"; message: string };
