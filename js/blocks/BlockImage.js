import { Block } from './Block.js';

const ALLOWED_MIME  = ['image/jpeg', 'image/gif', 'image/png'];
const MAX_BYTES     = 300 * 1024; // 300 KB

/**
 * Bloque de tipo imagen.
 * Almacena la imagen en base64. Nunca se envía al servidor.
 * Propiedades config: upscale (bool), units ('px'|'%'), max-width (número|'auto').
 */
export class BlockImage extends Block {
  constructor() {
    super('image');
    this.upscale  = true;
    this.units    = '%';
    this.maxWidth = 100;
  }

  parse(jsonBlock) {
    super.parse(jsonBlock);
    const data   = typeof jsonBlock === 'string' ? JSON.parse(jsonBlock) : jsonBlock;
    const config = data.config ?? {};

    this.upscale = config.upscale !== false;
    this.units   = ['px', '%'].includes(config.units) ? config.units : '%';

    const mw = config['max-width'];
    if (mw === 'auto' || mw === undefined || mw === null) {
      this.maxWidth = this._defaultMaxWidth();
    } else {
      let val = Number(mw);
      if (isNaN(val)) val = this._defaultMaxWidth();
      if (this.units === '%' && val > 100) val = 100;
      this.maxWidth = val;
    }

    return this;
  }

  render() {
    if (!this.content) {
      return `<div class="block-image--empty">Sin imagen — pulsa para seleccionar</div>`;
    }

    const maxWidthCSS = this.maxWidth === 'auto'
      ? 'max-width:auto'
      : `max-width:${this.maxWidth}${this.units}`;

    return `<div class="block-image">
      <img
        src="${this.content}"
        style="width:100%;height:auto;${maxWidthCSS};"
        alt="Imagen"
      >
    </div>`;
  }

  _getConfig() {
    return {
      upscale:     this.upscale,
      units:       this.units,
      'max-width': this.maxWidth,
    };
  }

  _defaultMaxWidth() {
    if (!this.upscale)       return 'auto';
    if (this.units === '%')  return 100;
    return 320;
  }

  /* ── Métodos estáticos ────────────────────── */

  /**
   * Valida tipo y tamaño del archivo.
   * @param {File} file
   * @throws {Error} si no cumple los requisitos
   */
  static validateFile(file) {
    if (!ALLOWED_MIME.includes(file.type)) {
      throw new Error('Formato no admitido. Usa JPEG, GIF o PNG.');
    }
    if (file.size > MAX_BYTES) {
      throw new Error(`La imagen supera el límite de 300 KB (pesa ${(file.size / 1024).toFixed(0)} KB).`);
    }
  }

  /**
   * Lee un archivo local y devuelve su contenido en base64.
   * Usa FileReader (File API).
   * @param {File} file
   * @returns {Promise<string>} cadena base64
   */
  static loadFromFile(file) {
    return new Promise((resolve, reject) => {
      try {
        BlockImage.validateFile(file);
      } catch (err) {
        return reject(err);
      }

      const reader = new FileReader();
      reader.onload  = (e) => resolve(e.target.result);
      reader.onerror = ()  => reject(new Error('Error al leer el archivo.'));
      reader.readAsDataURL(file);
    });
  }
}
