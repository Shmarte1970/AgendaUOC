import { Block } from './Block.js';

/**
 * Bloque de tipo titulo (heading).
 * Propiedades config: level (1-3), color (#RRGGBB), font, size, bgColor.
 */
export class BlockHeading extends Block {
  constructor() {
    super('heading');
    this.level   = 1;
    this.color   = '111827';
    this.font    = null;
    this.size    = null;
    this.bgColor = 'transparent';
  }

  parse(jsonBlock) {
    super.parse(jsonBlock);
    const data   = typeof jsonBlock === 'string' ? JSON.parse(jsonBlock) : jsonBlock;
    const config = data.config ?? {};

    // level: entero 1, 2 o 3 — por defecto 1
    const level = parseInt(config.level, 10);
    this.level  = [1, 2, 3].includes(level) ? level : 1;

    // color: 6 hex sin # — normalizar quitando # si viene con él
    const rawColor = String(config.color ?? '111827');
    this.color = rawColor.replace('#', '');

    this.font    = config.font    ?? null;
    this.size    = config.size    ?? null;
    this.bgColor = config.bgColor ?? 'transparent';

    return this;
  }

  render() {
    const text      = this._escape(this.content) || '&nbsp;';
    const fontStyle = this.font    ? `font-family:'${this.font}',sans-serif;` : '';
    const sizeStyle = this.size    ? `font-size:${this.size}px;`              : '';
    const bgStyle   = this.bgColor !== 'transparent'
      ? `background:${this.bgColor};padding:2px 6px;border-radius:4px;` : '';
    const inlineStyle = `color:#${this.color};${fontStyle}${sizeStyle}${bgStyle}`;

    return `<h${this.level}
      class="block-heading block-heading--level-${this.level}"
      style="${inlineStyle}"
    >${text}</h${this.level}>`;
  }

  _getConfig() {
    return {
      level:   this.level,
      color:   this.color,
      font:    this.font,
      size:    this.size,
      bgColor: this.bgColor,
    };
  }
}
