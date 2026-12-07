"use client";

import { useSyncExternalStore } from "react";
import { Moon, Sun, Sunrise, type LucideIcon } from "lucide-react";

type Periodo = "manha" | "tarde" | "noite";

const PERIODOS: Record<Periodo, { saudacao: string; Icone: LucideIcon }> = {
  manha: { saudacao: "Bom dia", Icone: Sunrise },
  tarde: { saudacao: "Boa tarde", Icone: Sun },
  noite: { saudacao: "Boa noite", Icone: Moon },
};

function periodoDaHora(hora: number): Periodo {
  if (hora >= 5 && hora < 12) return "manha";
  if (hora >= 12 && hora < 18) return "tarde";
  return "noite";
}

// Lê o relógio da máquina do usuário. O resultado é uma string para que
// o React só re-renderize quando o período ou a data realmente mudarem.
function lerRelogio() {
  const agora = new Date();
  const data = new Intl.DateTimeFormat("pt-BR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(agora);
  return `${periodoDaHora(agora.getHours())}|${data}`;
}

function assinarRelogio(aoMudar: () => void) {
  const intervalo = window.setInterval(aoMudar, 30_000);
  // Ao voltar para a aba/app depois de horas, atualiza na hora.
  document.addEventListener("visibilitychange", aoMudar);
  return () => {
    window.clearInterval(intervalo);
    document.removeEventListener("visibilitychange", aoMudar);
  };
}

// No servidor não sabemos o horário da máquina do usuário.
const semRelogioNoServidor = () => null;

export function Saudacao({ nome }: { nome: string }) {
  const relogio = useSyncExternalStore(
    assinarRelogio,
    lerRelogio,
    semRelogioNoServidor
  );

  const classeCard =
    "h-[76px] rounded-2xl border border-emerald-500/20 bg-emerald-950/30 px-4";

  if (!relogio) {
    // Reserva o mesmo espaço para não "pular" o layout ao hidratar.
    return <div aria-hidden className={classeCard} />;
  }

  const [periodo, data] = relogio.split("|") as [Periodo, string];
  const { saudacao, Icone } = PERIODOS[periodo];
  const dataFormatada = data.charAt(0).toUpperCase() + data.slice(1);

  return (
    <section className={`${classeCard} flex items-center gap-3.5`}>
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
        <Icone className="h-5 w-5" aria-hidden />
      </div>

      <div className="min-w-0">
        <h2 className="truncate text-lg font-semibold leading-snug text-white">
          {saudacao}, <span className="text-emerald-400">{nome}</span>
        </h2>
        <p className="truncate text-xs text-zinc-400">{dataFormatada}</p>
      </div>
    </section>
  );
}
