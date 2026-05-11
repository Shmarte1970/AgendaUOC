import { Note } from './Note.js';

const STORAGE_KEY = 'notes_app_data';
const COUNTER_KEY = 'notes_app_counter';

/**
 * Gestiona la persistencia de notas en localStorage.
 */
export class StorageAPI {
  /**
   * Carga todas las notas almacenadas.
   * @returns {Note[]}
   */
  static loadAll() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const arr = JSON.parse(raw);
      return arr.map(item => {
        const note = new Note();
        note.parse(item);
        return note;
      });
    } catch (err) {
      console.error('StorageAPI.loadAll — error:', err);
      return [];
    }
  }

  /**
   * Guarda todas las notas en localStorage.
   * @param {Note[]} notes
   */
  static saveAll(notes) {
    try {
      const data = notes.map(n => JSON.parse(n.plain()));
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (err) {
      console.error('StorageAPI.saveAll — error:', err);
      throw new Error('No se pudieron guardar las notas. Comprueba el espacio disponible.');
    }
  }

  /**
   * Genera y devuelve el siguiente id único con formato note_XX.
   * El contador se persiste para no repetir ids entre sesiones.
   * @returns {string}
   */
  static getNextId() {
    const current = parseInt(localStorage.getItem(COUNTER_KEY) ?? '0', 10);
    const next    = current + 1;
    localStorage.setItem(COUNTER_KEY, String(next));
    return `note_${next}`;
  }
}
