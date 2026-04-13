/**
 * LocalDB.ts
 * Gestion de la base de données IndexedDB chiffrée.
 * Toutes les données sont chiffrées avant stockage.
 * Aucune logique UI dans ce fichier — TypeScript pur.
 */

import { Encryptor } from '../security/Encryptor';
import { logger } from '../shared/logger';

export class LocalDB {
  private encryptor: Encryptor;
  private db: IDBDatabase | null = null;
  private readonly dbName = 'qalam-sense';
  private readonly dbVersion = 1;

  constructor(encryptor: Encryptor) {
    this.encryptor = encryptor;
  }

  /**
   * Ouvre la base de données et crée les stores si nécessaire
   */
  async open(): Promise<void> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(this.dbName, this.dbVersion);

      request.onerror = () => {
        logger.error('LocalDB', 'Erreur ouverture DB', { error: request.error });
        reject(request.error);
      };

      request.onsuccess = () => {
        this.db = request.result;
        logger.info('LocalDB', 'Base de données ouverte');
        resolve();
      };

      request.onupgradeneeded = (event: IDBVersionChangeEvent) => {
        const db = (event.target as IDBOpenDBRequest).result;

        // Créer les object stores
        const stores = ['profiles', 'sessions', 'teacher_texts', 'audit_logs'];
        stores.forEach((storeName) => {
          if (!db.objectStoreNames.contains(storeName)) {
            db.createObjectStore(storeName, { keyPath: 'id' });
          }
        });
      };
    });
  }

  /**
   * Ferme la base de données
   */
  close(): void {
    if (this.db) {
      this.db.close();
      logger.info('LocalDB', 'Base de données fermée');
    }
  }

  /**
   * Sauvegarde un objet chiffré dans la base
   */
  async save<T extends { id: string }>(
    storeName: string,
    key: string,
    data: T
  ): Promise<void> {
    if (!this.db) throw new Error('Base de données non initialisée');

    const encrypted = await this.encryptor.encrypt(data);

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([storeName], 'readwrite');
      const store = transaction.objectStore(storeName);
      const request = store.put({ id: key, encrypted });

      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve();
    });
  }

  /**
   * Charge un objet déchiffré de la base
   */
  async load<T>(storeName: string, key: string): Promise<T | null> {
    if (!this.db) throw new Error('Base de données non initialisée');

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([storeName], 'readonly');
      const store = transaction.objectStore(storeName);
      const request = store.get(key);

      request.onerror = () => reject(request.error);
      request.onsuccess = async () => {
        const result = request.result;
        if (!result || !result.encrypted) {
          resolve(null);
          return;
        }

        try {
          const decrypted = await this.encryptor.decrypt<T>(result.encrypted.iv, result.encrypted.ciphertext);
          if (decrypted) {
            resolve(decrypted);
          } else {
            resolve(null);
          }
        } catch (err) {
          logger.error('LocalDB', 'Erreur déchiffrement', { key, error: err });
          resolve(null);
        }
      };
    });
  }

  /**
   * Charge tous les objets d'un store (déchiffrés)
   */
  async loadAll<T>(storeName: string): Promise<T[]> {
    if (!this.db) throw new Error('Base de données non initialisée');

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([storeName], 'readonly');
      const store = transaction.objectStore(storeName);
      const request = store.getAll();

      request.onerror = () => reject(request.error);
      request.onsuccess = async () => {
        const results: T[] = [];
        for (const item of request.result) {
          if (item.encrypted) {
            try {
              const decrypted = await this.encryptor.decrypt<T>(item.encrypted.iv, item.encrypted.ciphertext);
              if (decrypted) {
                results.push(decrypted);
              }
            } catch (err) {
              logger.error('LocalDB', 'Erreur déchiffrement batch', { id: item.id });
              // Continuer avec les autres
            }
          }
        }
        resolve(results);
      };
    });
  }

  /**
   * Supprime un objet de la base
   */
  async delete(storeName: string, key: string): Promise<void> {
    if (!this.db) throw new Error('Base de données non initialisée');

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([storeName], 'readwrite');
      const store = transaction.objectStore(storeName);
      const request = store.delete(key);

      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve();
    });
  }

  /**
   * Supprime tous les objets d'un store
   */
  async clear(storeName: string): Promise<void> {
    if (!this.db) throw new Error('Base de données non initialisée');

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([storeName], 'readwrite');
      const store = transaction.objectStore(storeName);
      const request = store.clear();

      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve();
    });
  }

  /**
   * Compte les objets dans un store
   */
  async count(storeName: string): Promise<number> {
    if (!this.db) throw new Error('Base de données non initialisée');

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([storeName], 'readonly');
      const store = transaction.objectStore(storeName);
      const request = store.count();

      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(request.result);
    });
  }
}
