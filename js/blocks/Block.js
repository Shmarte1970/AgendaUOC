/**
 * Clase base para todos los tipos de bloque.
 * Define la interfaz común que deben implementar las subclases.
 */
export class Block {
  constructor(type) {
    this.type    = type;
    this.content = '';
  }

  /**
   * Devuelve el HTML del bloque.
   * Cada subclase debe implementar este método.
   */
  render() {
    return '';
  }

  /**
   * Carga el bloque desde un objeto o cadena JSON.
   * Valida que el tipo coincida con el de la instancia.
   * @param {Object|string} jsonBlock
   */
  parse(jsonBlock) {
    const data = typeof jsonBlock === 'string' ? JSON.parse(jsonBlock) : jsonBlock;

    if (data.type !== this.type) {
      throw new Error(
        `Tipo de bloque incorrecto: se esperaba "${this.type}" pero se recibió "${data.type}".`
      );
    }

    this.content = data.content ?? '';
    return this;
  }

  /**
   * Devuelve la representación en objeto plano (para JSON / localStorage).
   * @returns {Object}
   */
  plain() {
    return JSON.stringify({
      type:    this.type,
      content: this.content,
      config:  this._getConfig(),
    });
  }

  /**
   * Devuelve el objeto config específico del bloque.
   * Las subclases deben sobreescribir este método.
   * @returns {Object}
   */
  _getConfig() {
    return {};
  }

  /* ── Utilidad compartida ───────────────────── */
  _escape(text) {
    return String(text ?? '')
      .replace(/&/g,  '&amp;')
      .replace(/</g,  '&lt;')
      .replace(/>/g,  '&gt;')
      .replace(/"/g,  '&quot;');
  }
}
