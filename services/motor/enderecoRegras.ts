/** Regras puras do endereço do motor (sem React Native), cobertas por __tests__/endereco.test.mjs. */
export const MOTOR_JSON = "https://appborai.com/motor.json";

export function limpar(u: string | undefined | null): string {
    return (u ?? "").trim().replace(/\/+$/, "");
}

/** Endereço aceito: https em *.trycloudflare.com ou appborai.com (nunca um endereço qualquer vindo da rede). */
export function enderecoAceito(u: unknown): string | null {
    if (typeof u !== "string") return null;
    const v = limpar(u);
    return /^https:\/\/([a-z0-9-]+\.)*(trycloudflare\.com|appborai\.com)$/i.test(v) ? v : null;
}

/** {"motor":"https://..."} → o endereço, ou null. */
export function lerMotorJson(j: unknown): string | null {
    return j && typeof j === "object" ? enderecoAceito((j as { motor?: unknown }).motor) : null;
}
