/**
 * 📤 Exporta os lugares da demonstração para o motor do BotAí ler (concierge de verdade).
 *
 *   node --experimental-strip-types --no-warnings --import ./scripts/carregar-ts.mjs scripts/exportar-catalogo.mjs [destino.json]
 *
 * Padrão: ../BotAi/data/borai/catalogo-demo.json (pasta fora do Git do BotAí).
 * Os ids são os mesmos do app: o plano que o motor devolve abre o lugar certo no celular.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const { gerarDemo } = await import("../demo/gerar.ts");
const CAMPOS = ["id", "name", "category", "subtype", "city", "region", "rating", "visits", "priceFrom", "opens", "closes", "slots", "description", "now", "tags"];

const destino = resolve(process.argv[2] ?? resolve(dirname(fileURLToPath(import.meta.url)), "../../BotAi/data/borai/catalogo-demo.json"));
const places = gerarDemo().places.map((p) => Object.fromEntries(CAMPOS.map((k) => [k, p[k]])));
mkdirSync(dirname(destino), { recursive: true });
writeFileSync(destino, JSON.stringify({ geradoEm: new Date().toISOString(), origem: "Boraí, modo demonstração", places }, null, 2) + "\n");
const porTipo = places.reduce((m, p) => ((m[p.subtype] = (m[p.subtype] ?? 0) + 1), m), {});
console.log(`✅ ${places.length} lugares em ${destino}`);
console.log("   noite:", places.filter((p) => p.subtype === "balada" || p.subtype === "barDj").map((p) => `${p.name} (${p.city})`).join(", "));
console.log("   por tipo:", JSON.stringify(porTipo));
