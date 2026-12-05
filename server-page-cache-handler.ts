import fs from 'fs';
import { dirname, resolve, sep } from 'path';

export class ServerPageCacheHandler {

    constructor(private readonly storageFolderPath) {
    }

    /**
     * Un chemin d'URL simple (lettres, chiffres, tirets, tirets bas, barres obliques),
     * sans « .. » et hors de /cache-refresh : seul ce genre de page est mis en cache.
     */
    static isCacheablePath(path: string): boolean {
        return /^\/[\w\-\/]*$/.test(path)
            && !path.includes('//')
            && !path.startsWith('/cache-refresh');
    }

    save(path: string, page: string) {
        const storageFolder = resolve(this.storageFolderPath);
        const computedPath = resolve(storageFolder, '.' + path);

        if (!computedPath.startsWith(storageFolder + sep)) {
            console.error('Chemin de cache refusé : ', path);
            return;
        }

        const parentFolder = dirname(computedPath);

        try {
            if (!fs.existsSync(parentFolder)) {
                fs.mkdirSync(parentFolder, { recursive: true });
            }
            fs.writeFileSync(computedPath, page);
        } catch (err) {
            console.error("Erreur lors de la création ou de l'écriture dans le fichier : ", err);
        }
    }
}
