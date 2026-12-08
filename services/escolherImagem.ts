/**
 * 🖼️ Escolher uma foto da galeria do celular (foto do perfil e capa). A foto fica guardada
 * numa pasta do app (o cache pode ser limpo pelo sistema) e vale só no Boraí: nada sobe para a Tagged.
 */
import { Platform } from "react-native";
import * as ImagePicker from "expo-image-picker";
import * as FS from "expo-file-system/legacy";

export type ImagemEscolhida = { uri: string; largura: number; altura: number };

/** Abre a galeria. `proporcao` [1,1] para a foto, [3,1] para a capa. Devolve null se a pessoa desistir. */
export async function escolherDaGaleria(proporcao: [number, number], nome: "foto" | "capa"): Promise<ImagemEscolhida | null> {
    if (Platform.OS !== "web") {
        const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!perm.granted) return null;
    }
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], allowsEditing: true, aspect: proporcao, quality: 0.8 });
    const a = r.canceled ? null : r.assets?.[0];
    if (!a?.uri) return null;
    let uri = a.uri;
    if (Platform.OS !== "web" && FS.documentDirectory) {
        const ext = (/\.(jpe?g|png|webp|heic)$/i.exec(a.uri)?.[1] ?? "jpg").toLowerCase();
        const destino = `${FS.documentDirectory}perfil-${nome}-${Date.now()}.${ext}`;
        try {
            await FS.copyAsync({ from: a.uri, to: destino });
            uri = destino;
        } catch {
            // fica com o endereço que a galeria deu
        }
    }
    return { uri, largura: a.width || 1200, altura: a.height || 400 };
}
