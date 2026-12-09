/**
 * Lugar de exemplo do motor ("demo-x", vindo de link, QR ou do concierge) que a demonstração do aparelho
 * já tem como "x": abre a página completa do aparelho (fotos, viajantes, descontos), não a cópia simples do motor.
 */
export function idDaDemonstracao(id: string | undefined, demo: boolean, temNaDemonstracao: (id: string) => boolean): string {
    if (!id) return "";
    if (demo && id.startsWith("demo-") && temNaDemonstracao(id.slice(5))) return id.slice(5);
    return id;
}
