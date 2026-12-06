import "server-only";

// IDs (UUID) dos administradores do studio, separados por vírgula.
// Ficam em .env.local (variável DONO_USER_ID), só no servidor.
// Ex.: DONO_USER_ID=uuid-do-bento,uuid-do-brenno
const DONO_USER_IDS = new Set(
  (process.env.DONO_USER_ID ?? "")
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean)
);

export function isDono(userId: string | undefined) {
  return Boolean(userId && DONO_USER_IDS.has(userId));
}
