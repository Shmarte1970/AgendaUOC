import { Block } from './Block.js';

/**
 * Bloque de tipo párrafo.
 * Propiedades config: highlight (boolean).
 * Soporta entrada de texto mediante dictado por voz (Web Speech API).
 */
export class BlockParagraph extends Block {
  constructor() {
    super('paragraph');
    this.highlight = false;
    this.font      = null;
    this.size      = null;
    this.bgColor   = 'transparent';
    this.color     = null;
  }

  parse(jsonBlock) {
    super.parse(jsonBlock);
    const data   = typeof jsonBlock === 'string' ? JSON.parse(jsonBlock) : jsonBlock;
    const config = data.config ?? {};

    this.highlight = config.highlight === true;
    this.font      = config.font    ?? null;
    this.size      = config.size    ?? null;
    this.bgColor   = config.bgColor ?? 'transparent';
    this.color     = config.color   ?? null;
    return this;
  }

  render() {
    const text = this._escapeWithBreaks(this.content) || '&nbsp;';
    const cls  = this.highlight
      ? 'block-paragraph block-paragraph--highlight'
      : 'block-paragraph';

    const fontStyle  = this.font    ? `font-family:'${this.font}',sans-serif;` : '';
    const sizeStyle  = this.size    ? `font-size:${this.size}px;`              : '';
    const colorStyle = this.color   ? `color:${this.color};`                   : '';
    const bgStyle    = this.bgColor !== 'transparent'
      ? `background:${this.bgColor};` : '';
    const inlineStyle = `${fontStyle}${sizeStyle}${colorStyle}${bgStyle}`;

    return `<p class="${cls}"${inlineStyle ? ` style="${inlineStyle}"` : ''}>${text}</p>`;
  }

  _getConfig() {
    return {
      highlight: this.highlight,
      font:      this.font,
      size:      this.size,
      bgColor:   this.bgColor,
      color:     this.color,
    };
  }

  _escapeWithBreaks(text) {
    return String(text ?? '')
      .replace(/&/g,  '&amp;')
      .replace(/</g,  '&lt;')
      .replace(/>/g,  '&gt;')
      .replace(/\n/g, '<br>');
  }
}
