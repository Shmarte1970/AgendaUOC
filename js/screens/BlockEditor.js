import { BlockImage } from '../blocks/BlockImage.js';

const MAX_P_CHARS = 255;

/**
 * Gestiona el action sheet para crear/editar un bloque.
 * Al terminar llama al callback con el bloque actualizado o null si se cancela.
 */
export class BlockEditor {
  constructor() {
    this._overlayEl = document.getElementById('action-sheet-overlay');
    this._bodyEl    = document.getElementById('action-sheet-body');
    this._block     = null;
    this._callback  = null;
    this._recognition      = null;
    this._isListening      = false;
    this._pendingBase64    = null;

    // Cerrar al pulsar fuera del sheet
    this._overlayEl.addEventListener('click', (e) => {
      if (e.target === this._overlayEl) this._cancel();
    });
  }

  /**
   * Abre el editor para el bloque dado.
   * @param {Block}    block
   * @param {Function} callback  fn(block|null)
   */
  open(block, callback) {
    this._block         = block;
    this._callback      = callback;
    this._pendingBase64 = null;

    // Inicializa el estado de estilos para heading y paragraph
    if (block.type === 'heading' || block.type === 'paragraph') {
      this._beStyle = {
        font:    block.font    ?? null,
        size:    block.size    ?? null,
        bgColor: block.bgColor ?? 'transparent',
        color:   block.color ? `#${block.color.replace('#', '')}` : null,
      };
    } else {
      this._beStyle = null;
    }

    this._render();
    this._overlayEl.classList.remove('hidden');
  }

  close() {
    this._overlayEl.classList.add('hidden');
    this._stopSpeech();
    if (this._onBeOutsideClick) {
      document.removeEventListener('click', this._onBeOutsideClick);
      this._onBeOutsideClick = null;
    }
    this._bodyEl.innerHTML = '';
  }

  /* ══════════════════════════════════════════
     Renderizado de formularios por tipo
  ══════════════════════════════════════════ */

  _render() {
    switch (this._block.type) {
      case 'heading':   this._bodyEl.innerHTML = this._tplHeading();   break;
      case 'paragraph': this._bodyEl.innerHTML = this._tplParagraph(); break;
      case 'image':     this._bodyEl.innerHTML = this._tplImage();     break;
    }
    this._bindCommon();
    this._bindSpecific();
  }

  _tplHeading() {
    const b = this._block;
    const levels = [1, 2, 3].map(l => `
      <label class="form-radio-label">
        <input type="radio" name="heading-level" value="${l}" ${b.level === l ? 'checked' : ''}>
        H${l}
      </label>`).join('');

    return `
      <p class="form-title">Editar titulares</p>

      <div class="form-group">
        <label class="form-label">Contenido</label>
        <input
          id="h-content"
          type="text"
          class="form-input"
          value="${this._escAttr(b.content)}"
          placeholder="Escribe el titulo..."
          autocomplete="off"
        >
      </div>

      <div class="form-group">
        <label class="form-label">Nivel</label>
        <div class="form-radio-group">${levels}</div>
      </div>

      <div class="form-group">
        <label class="form-label">Estilo</label>
        ${this._tplStyleBar(this._beStyle)}
      </div>

      <div class="form-actions">
        <button id="btn-block-cancel" class="btn-cancel">Cancelar</button>
        <button id="btn-block-save"   class="btn-save">Guardar</button>
      </div>`;
  }

  _tplParagraph() {
    const b = this._block;
    return `
      <p class="form-title">Editar párrafo</p>

      <div class="form-group">
        <label class="form-label">Estilo del bloque</label>
        ${this._tplStyleBar(this._beStyle)}
      </div>

      <div class="form-group">
        <label class="form-checkbox-label">
          <input id="p-highlight" type="checkbox" ${b.highlight ? 'checked' : ''}>
          Highlight (resaltar)
        </label>
      </div>

      <div class="form-group">
        <label class="form-label">Contenido <small style="color:var(--text-sub);font-weight:400">— selecciona texto para darle estilo</small></label>
        <div
          id="p-content"
          class="form-textarea be-editable"
          contenteditable="true"
          placeholder="Escribe aquí..."
          spellcheck="false"
        >${b.content}</div>
        <div class="textarea-footer">
          <span id="p-char-counter" class="note-char-counter"></span>
          <button id="btn-speech" class="btn-speech" type="button">🎤 Dictado por voz</button>
        </div>
      </div>

      <div class="form-actions">
        <button id="btn-block-cancel" class="btn-cancel">Cancelar</button>
        <button id="btn-block-save"   class="btn-save">Guardar</button>
      </div>`;
  }

  _tplImage() {
    const b        = this._block;
    const hasSrc   = !!b.content;
    const maxVal   = b.maxWidth === 'auto' ? '' : b.maxWidth;
    const preview  = hasSrc
      ? `<div class="image-preview"><img src="${b.content}" alt="Preview"></div>`
      : '';

    return `
      <p class="form-title">Editar imagen</p>

      <div class="form-group">
        <label class="form-label">Archivo</label>
        <div class="file-group">
          <button id="btn-select-file" class="btn-select-file" type="button">
            Seleccionar imagen
          </button>
          ${hasSrc ? '<span title="Imagen cargada">✅</span>' : ''}
        </div>
        <input id="image-file-input" type="file"
          accept="image/jpeg,image/gif,image/png" style="display:none">
        <div id="img-preview-wrap">${preview}</div>
        <span id="img-error" class="error-msg hidden"></span>
        <p style="font-size:12px;color:var(--text-sub);margin-top:6px">
          JPEG, GIF o PNG · máx. 300 KB
        </p>
      </div>

      <div class="form-group">
        <label class="form-checkbox-label">
          <input id="img-upscale" type="checkbox" ${b.upscale ? 'checked' : ''}>
          Upscale (escalar al ancho disponible)
        </label>
      </div>

      <div class="form-group">
        <label class="form-label">Unidades</label>
        <div class="form-radio-group">
          <label class="form-radio-label">
            <input type="radio" name="img-units" value="px" ${b.units === 'px' ? 'checked' : ''}> px
          </label>
          <label class="form-radio-label">
            <input type="radio" name="img-units" value="%" ${b.units === '%' ? 'checked' : ''}> porcentaje (%)
          </label>
        </div>
      </div>

      <div class="form-group" id="max-width-group">
        <label class="form-label">Ancho máximo</label>
        <input id="img-max-width" type="number" class="form-number"
          value="${maxVal}" min="1" placeholder="ej: 100">
      </div>

      <div class="form-actions">
        <button id="btn-block-cancel" class="btn-cancel">Cancelar</button>
        <button id="btn-block-save"   class="btn-save">Guardar</button>
      </div>`;
  }

  /* ══════════════════════════════════════════
     Event binding
  ══════════════════════════════════════════ */

  _bindCommon() {
    document.getElementById('btn-block-cancel').addEventListener('click', () => this._cancel());
    document.getElementById('btn-block-save').addEventListener('click',   () => this._save());
  }

  _bindSpecific() {
    switch (this._block.type) {
      case 'heading':   this._bindHeading();   break;
      case 'paragraph': this._bindParagraph(); break;
      case 'image':     this._bindImage();     break;
    }
  }

  _bindHeading() {
    this._bindStyleBar();
  }

  _bindParagraph() {
    this._bindStyleBar();

    const contentEl = document.getElementById('p-content');
    const btnSpeech = document.getElementById('btn-speech');
    const counter   = document.getElementById('p-char-counter');

    const updateCounter = () => {
      const left = MAX_P_CHARS - contentEl.textContent.length;
      counter.textContent = `Caracteres: ${left}`;
      counter.classList.toggle('warn', left <= 50);
    };

    contentEl.addEventListener('input', () => updateCounter());

    contentEl.addEventListener('keydown', (e) => {
      if (contentEl.textContent.length < MAX_P_CHARS) return;
      const allowed = ['Backspace','Delete','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End','Tab'];
      if (allowed.includes(e.key) || e.ctrlKey || e.metaKey) return;
      e.preventDefault();
    });

    updateCounter(); // estado inicial

    // Los botones de estilo no deben robar el foco (preserva la selección)
    this._bodyEl.querySelectorAll('.be-style-bar .font-btn, .be-style-bar .size-btn, .be-style-bar .color-dot, .be-style-bar .style-toggle-btn')
      .forEach(btn => btn.addEventListener('mousedown', e => e.preventDefault()));

    // Sobreescribir handlers de estilo para aplicar a selección si la hay
    this._bodyEl.querySelectorAll('.be-style-bar .font-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        if (!this._applyToSelection('fontFamily', `'${btn.dataset.font}', sans-serif`, contentEl)) {
          this._beStyle.font = btn.dataset.font;
        }
        this._bodyEl.querySelectorAll('.be-style-bar .font-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this._closeBeStylePanels();
      }, true);
    });

    this._bodyEl.querySelectorAll('.be-style-bar .size-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        if (!this._applyToSelection('fontSize', `${btn.dataset.size}px`, contentEl)) {
          this._beStyle.size = parseInt(btn.dataset.size, 10);
        }
        this._bodyEl.querySelectorAll('.be-style-bar .size-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
      }, true);
    });

    this._bodyEl.querySelectorAll('.be-style-bar .color-dot').forEach(dot => {
      dot.addEventListener('click', () => {
        const target = dot.dataset.target;
        const val    = dot.dataset.color;
        if (target === 'be-bg') {
          if (!this._applyToSelection('backgroundColor', val === 'transparent' ? '' : val, contentEl)) {
            this._beStyle.bgColor = val;
          }
        }
        if (target === 'be-color') {
          if (!this._applyToSelection('color', val, contentEl)) {
            this._beStyle.color = val;
          }
        }
        this._bodyEl.querySelectorAll(`.be-style-bar .color-dot[data-target="${target}"]`).forEach(d => d.classList.remove('active'));
        dot.classList.add('active');
        this._closeBeStylePanels();
      }, true);
    });

    // Speech to text
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) { btnSpeech.remove(); return; }

    btnSpeech.addEventListener('click', () => {
      if (this._isListening) { this._stopSpeech(); return; }

      this._recognition = new SpeechRec();
      this._recognition.lang           = 'es-ES';
      this._recognition.continuous     = false;
      this._recognition.interimResults = false;

      this._recognition.onstart = () => {
        this._isListening = true;
        btnSpeech.classList.add('listening');
        btnSpeech.textContent = '⏹ Detener dictado';
      };

      this._recognition.onresult = (e) => {
        const transcript = e.results[0][0].transcript;
        contentEl.focus();
        document.execCommand('insertText', false, (contentEl.textContent ? ' ' : '') + transcript);
      };

      this._recognition.onend = () => {
        this._isListening = false;
        btnSpeech.classList.remove('listening');
        btnSpeech.textContent = '🎤 Dictado por voz';
        this._recognition = null;
      };

      this._recognition.onerror = () => {
        this._isListening = false;
        btnSpeech.classList.remove('listening');
        btnSpeech.textContent = '🎤 Dictado por voz';
        this._recognition = null;
      };

      this._recognition.start();
    });
  }

  /**
   * Aplica un estilo CSS inline a la selección si está dentro de contentEl.
   * Devuelve true si había selección y se aplicó.
   */
  _applyToSelection(cssProp, value, contentEl) {
    const selection = window.getSelection();
    if (!selection || selection.isCollapsed) return false;
    const range = selection.getRangeAt(0);
    if (!contentEl.contains(range.commonAncestorContainer)) return false;

    const span = document.createElement('span');
    span.style[cssProp] = value;
    try {
      span.appendChild(range.extractContents());
      range.insertNode(span);
      selection.removeAllRanges();
      const newRange = document.createRange();
      newRange.selectNodeContents(span);
      selection.addRange(newRange);
    } catch (_) { return false; }
    return true;
  }

  _bindImage() {
    const btnSelect   = document.getElementById('btn-select-file');
    const fileInput   = document.getElementById('image-file-input');
    const upscaleEl   = document.getElementById('img-upscale');
    const maxWidthEl  = document.getElementById('img-max-width');
    const errorEl     = document.getElementById('img-error');

    btnSelect.addEventListener('click', () => fileInput.click());

    fileInput.addEventListener('change', async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      try {
        const base64 = await BlockImage.loadFromFile(file);
        this._pendingBase64 = base64;
        errorEl.classList.add('hidden');

        const wrap = document.getElementById('img-preview-wrap');
        wrap.innerHTML = `<div class="image-preview"><img src="${base64}" alt="Preview"></div>`;
      } catch (err) {
        errorEl.textContent = err.message;
        errorEl.classList.remove('hidden');
        this._pendingBase64 = null;
      }
    });

    const refreshMaxWidth = () => {
      const upscale = upscaleEl.checked;
      const units   = document.querySelector('input[name="img-units"]:checked')?.value ?? '%';

      if (!upscale) {
        maxWidthEl.value       = '';
        maxWidthEl.disabled    = true;
        maxWidthEl.placeholder = 'auto';
      } else {
        maxWidthEl.disabled    = false;
        maxWidthEl.placeholder = units === '%' ? '100' : 'ej: 320';
        if (!maxWidthEl.value) {
          maxWidthEl.value = units === '%' ? '100' : '';
        }
      }
    };

    upscaleEl.addEventListener('change', refreshMaxWidth);
    document.querySelectorAll('input[name="img-units"]')
      .forEach(r => r.addEventListener('change', refreshMaxWidth));

    refreshMaxWidth(); // estado inicial
  }

  /* ══════════════════════════════════════════
     Guardar / Cancelar
  ══════════════════════════════════════════ */

  _save() {
    try {
      switch (this._block.type) {
        case 'heading':   this._saveHeading();   break;
        case 'paragraph': this._saveParagraph(); break;
        case 'image':     this._saveImage();     break;
      }
    } catch (err) {
      // Errores de validación ya se muestran en el formulario;
      // este catch previene el cierre involuntario.
      console.warn('BlockEditor._save error:', err.message);
    }
  }

  _saveHeading() {
    const content = document.getElementById('h-content').value.trim();
    const level   = parseInt(
      document.querySelector('input[name="heading-level"]:checked')?.value ?? '1', 10
    );

    this._block.content = content;
    this._block.level   = [1, 2, 3].includes(level) ? level : 1;
    this._block.color   = (this._beStyle.color ?? '#111827').replace('#', '');
    this._block.font    = this._beStyle.font;
    this._block.size    = this._beStyle.size;
    this._block.bgColor = this._beStyle.bgColor;
    this._done(this._block);
  }

  _saveParagraph() {
    this._block.content   = document.getElementById('p-content').innerHTML;
    this._block.highlight = document.getElementById('p-highlight').checked;
    this._block.font      = this._beStyle.font;
    this._block.size      = this._beStyle.size;
    this._block.bgColor   = this._beStyle.bgColor;
    this._block.color     = this._beStyle.color;
    this._done(this._block);
  }

  _saveImage() {
    const errorEl    = document.getElementById('img-error');
    const upscale    = document.getElementById('img-upscale').checked;
    const units      = document.querySelector('input[name="img-units"]:checked')?.value ?? '%';
    const maxWidthRaw = document.getElementById('img-max-width').value;

    if (this._pendingBase64) {
      this._block.content = this._pendingBase64;
    }

    if (!this._block.content) {
      errorEl.textContent = 'Selecciona una imagen antes de guardar.';
      errorEl.classList.remove('hidden');
      return;
    }

    this._block.upscale = upscale;
    this._block.units   = units;

    if (!upscale) {
      this._block.maxWidth = 'auto';
    } else {
      if (!maxWidthRaw) {
        errorEl.textContent = 'Introduce un ancho máximo.';
        errorEl.classList.remove('hidden');
        return;
      }
      let mw = Number(maxWidthRaw);
      if (isNaN(mw) || mw <= 0) {
        errorEl.textContent = 'El ancho máximo debe ser un número positivo.';
        errorEl.classList.remove('hidden');
        return;
      }
      if (units === '%' && mw > 100) mw = 100;
      this._block.maxWidth = mw;
    }

    this._done(this._block);
  }

  _cancel() {
    this._done(null);
  }

  _done(result) {
    this.close();
    if (this._callback) {
      this._callback(result);
      this._callback = null;
    }
  }

  /* ══════════════════════════════════════════
     Utilidades
  ══════════════════════════════════════════ */

  _stopSpeech() {
    if (this._recognition) {
      try { this._recognition.stop(); } catch (_) {}
      this._recognition = null;
    }
    this._isListening = false;
  }

  _escAttr(text) {
    return String(text ?? '')
      .replace(/&/g,  '&amp;')
      .replace(/</g,  '&lt;')
      .replace(/>/g,  '&gt;')
      .replace(/"/g,  '&quot;');
  }

  _escHTML(text) {
    return String(text ?? '')
      .replace(/&/g,  '&amp;')
      .replace(/</g,  '&lt;')
      .replace(/>/g,  '&gt;');
  }

  /* ══════════════════════════════════════════
     Barra de estilos reutilizable (bloques)
  ══════════════════════════════════════════ */

  _tplStyleBar(style) {
    const fonts = [
      { value: 'Inter',            label: 'In' },
      { value: 'Poppins',          label: 'Po' },
      { value: 'Playfair Display', label: 'Pl', extraStyle: "font-family:'Playfair Display'" },
      { value: 'Courier Prime',    label: 'Co', extraStyle: "font-family:'Courier Prime'" },
      { value: 'Dancing Script',   label: 'Ds', extraStyle: "font-family:'Dancing Script'" },
    ];
    const fontBtns = fonts.map(f => `
      <button class="font-btn${style.font === f.value ? ' active' : ''}"
        data-font="${f.value}"
        ${f.extraStyle ? `style="${f.extraStyle}"` : ''}
        title="${f.value}"
      >${f.label}</button>`).join('');

    const sizes = [{ s: 18, l: 'S' }, { s: 24, l: 'M' }, { s: 32, l: 'L' }];
    const sizeBtns = sizes.map(s => `
      <button class="size-btn${style.size === s.s ? ' active' : ''}"
        data-size="${s.s}" title="${s.l}"
      >${s.l}</button>`).join('');

    const bgColors = [
      { color: 'transparent', title: 'Sin fondo',  dotStyle: 'background:#fff;border:1.5px dashed #ccc' },
      { color: '#BFDBFE',     title: 'Azul',        dotStyle: 'background:#BFDBFE' },
      { color: '#BBF7D0',     title: 'Verde',        dotStyle: 'background:#BBF7D0' },
      { color: '#FBCFE8',     title: 'Rosa',         dotStyle: 'background:#FBCFE8' },
      { color: '#FED7AA',     title: 'Naranja',      dotStyle: 'background:#FED7AA' },
      { color: '#FEF08A',     title: 'Amarillo',     dotStyle: 'background:#FEF08A' },
    ];
    const bgDots = bgColors.map(c => `
      <button class="color-dot${style.bgColor === c.color ? ' active' : ''}"
        data-color="${c.color}" data-target="be-bg"
        title="${c.title}" style="${c.dotStyle}"></button>`).join('');

    const textColors = [
      { color: '#111827', title: 'Negro',    dotStyle: 'background:#111827' },
      { color: '#1D4ED8', title: 'Azul',     dotStyle: 'background:#BFDBFE;border:1.5px solid #1D4ED8' },
      { color: '#15803D', title: 'Verde',    dotStyle: 'background:#BBF7D0;border:1.5px solid #15803D' },
      { color: '#BE185D', title: 'Rosa',     dotStyle: 'background:#FBCFE8;border:1.5px solid #BE185D' },
      { color: '#C2410C', title: 'Naranja',  dotStyle: 'background:#FED7AA;border:1.5px solid #C2410C' },
      { color: '#854D0E', title: 'Amarillo', dotStyle: 'background:#FEF08A;border:1.5px solid #854D0E' },
    ];
    const colorDots = textColors.map(c => `
      <button class="color-dot${style.color === c.color ? ' active' : ''}"
        data-color="${c.color}" data-target="be-color"
        title="${c.title}" style="${c.dotStyle}"></button>`).join('');

    return `
      <div class="title-style-bar be-style-bar">

        <div class="style-group style-group--toggle">
          <button class="style-toggle-btn" id="be-toggle-fonts" title="Fuente" aria-expanded="false">
            Aa <span class="toggle-arrow">▾</span>
          </button>
          <div class="style-panel hidden" id="be-panel-fonts">
            <div class="font-options">${fontBtns}</div>
          </div>
        </div>

        <div class="style-group">
          <div class="size-options">${sizeBtns}</div>
        </div>

        <div class="style-group style-group--toggle">
          <button class="style-toggle-btn" id="be-toggle-bg" title="Color de fondo" aria-expanded="false">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M19 11V5a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h5"/>
              <path d="m14 12 8 8-4 2-6-6"/>
              <path d="M6 18h.01"/>
            </svg>
            <span class="toggle-arrow">▾</span>
          </button>
          <div class="style-panel hidden" id="be-panel-bg">
            <div class="color-options">${bgDots}</div>
          </div>
        </div>

        <div class="style-group style-group--toggle">
          <button class="style-toggle-btn" id="be-toggle-color" title="Color de texto" aria-expanded="false">
            <span class="text-color-icon">A</span>
            <span class="toggle-arrow">▾</span>
          </button>
          <div class="style-panel hidden" id="be-panel-color">
            <div class="color-options">${colorDots}</div>
          </div>
        </div>

      </div>`;
  }

  _bindStyleBar() {
    this._bindBeToggle('be-toggle-fonts', 'be-panel-fonts');
    this._bindBeToggle('be-toggle-bg',    'be-panel-bg');
    this._bindBeToggle('be-toggle-color', 'be-panel-color');

    // Cerrar paneles al hacer clic fuera de la barra
    this._onBeOutsideClick = (e) => {
      if (!e.target.closest('.be-style-bar')) this._closeBeStylePanels();
    };
    document.addEventListener('click', this._onBeOutsideClick);

    this._bodyEl.querySelectorAll('.be-style-bar .font-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        this._bodyEl.querySelectorAll('.be-style-bar .font-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this._beStyle.font = btn.dataset.font;
        this._closeBeStylePanels();
      });
    });

    this._bodyEl.querySelectorAll('.be-style-bar .size-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        this._bodyEl.querySelectorAll('.be-style-bar .size-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this._beStyle.size = parseInt(btn.dataset.size, 10);
      });
    });

    this._bodyEl.querySelectorAll('.be-style-bar .color-dot').forEach(dot => {
      dot.addEventListener('click', () => {
        const target = dot.dataset.target;
        this._bodyEl.querySelectorAll(`.be-style-bar .color-dot[data-target="${target}"]`)
          .forEach(d => d.classList.remove('active'));
        dot.classList.add('active');
        if (target === 'be-bg')    this._beStyle.bgColor = dot.dataset.color;
        if (target === 'be-color') this._beStyle.color   = dot.dataset.color;
        this._closeBeStylePanels();
      });
    });
  }

  _bindBeToggle(btnId, panelId) {
    const btn   = document.getElementById(btnId);
    const panel = document.getElementById(panelId);
    if (!btn || !panel) return;

    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const isOpen = !panel.classList.contains('hidden');
      this._closeBeStylePanels();
      if (!isOpen) {
        panel.classList.remove('hidden');
        btn.classList.add('open');
        btn.setAttribute('aria-expanded', 'true');
      }
    });
  }

  _closeBeStylePanels() {
    this._bodyEl.querySelectorAll('.be-style-bar .style-panel')
      .forEach(p => p.classList.add('hidden'));
    this._bodyEl.querySelectorAll('.be-style-bar .style-toggle-btn').forEach(b => {
      b.classList.remove('open');
      b.setAttribute('aria-expanded', 'false');
    });
  }
}
