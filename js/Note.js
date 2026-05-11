import { BlockHeading }   from './blocks/BlockHeading.js';
import { BlockParagraph } from './blocks/BlockParagraph.js';
import { BlockImage }     from './blocks/BlockImage.js';

/**
 * Modelo de una nota.
 * Una nota contiene una lista ordenada de bloques.
 */
export class Note {
  constructor() {
    this.id           = null;
    this.name         = '';
    this.date_created = null;
    this.date_updated = null;
    this.blocks       = [];
  }

  /**
   * Añade un bloque en la posición indicada (al final si no se especifica).
   * @param {Block}       block
   * @param {number|null} position
   */
  addBlock(block, position = null) {
    if (position === null || position >= this.blocks.length) {
      this.blocks.push(block);
    } else {
      this.blocks.splice(Math.max(0, position), 0, block);
    }
  }

  /**
   * Elimina el bloque en la posición indicada.
   * @param {number} position
   */
  removeBlock(position) {
    this.blocks.splice(position, 1);
  }

  /**
   * Carga la nota desde un objeto o cadena JSON.
   * @param {Object|string} jsonNote
   */
  parse(jsonNote) {
    try {
      const data = typeof jsonNote === 'string' ? JSON.parse(jsonNote) : jsonNote;
      this.id           = data.id           ?? null;
      this.name         = data.name         ?? '';
      this.date_created = data.date_created ?? null;
      this.date_updated = data.date_updated ?? null;
      this.blocks       = (data.blocks ?? []).map(Note._parseBlock);
      return this;
    } catch (err) {
      throw new Error(`Error al parsear la nota: ${err.message}`);
    }
  }

  /**
   * Devuelve la nota como cadena JSON (para almacenamiento).
   * @returns {string}
   */
  plain() {
    return JSON.stringify({
      id:           this.id,
      name:         this.name,
      date_created: this.date_created,
      date_updated: this.date_updated,
      blocks:       this.blocks.map(b => JSON.parse(b.plain())),
    });
  }

  /**
   * Devuelve el HTML completo de la nota renderizando todos sus bloques.
   * @returns {string}
   */
  render() {
    const html = this.blocks.map(b => b.render()).join('');
    return `<div class="note-render">${html}</div>`;
  }

  /**
   * Crea una copia profunda de la nota (para editar sin afectar el original).
   * @returns {Note}
   */
  clone() {
    const copy = new Note();
    copy.parse(JSON.parse(this.plain()));
    return copy;
  }

  /* ── Privados / estáticos ─────────────────── */

  static _parseBlock(data) {
    let block;
    switch (data.type) {
      case 'heading':   block = new BlockHeading();   break;
      case 'paragraph': block = new BlockParagraph(); break;
      case 'image':     block = new BlockImage();     break;
      default:
        throw new Error(`Tipo de bloque desconocido: "${data.type}".`);
    }
    block.parse(data);
    return block;
  }
}
