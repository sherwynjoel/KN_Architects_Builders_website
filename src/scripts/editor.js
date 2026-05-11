/**
 * Live Editor for KN Architects
 * Enables on-page editing for text and images.
 */

class LiveEditor {
  constructor() {
    this.isEditing = false;
    this.content = {};
    this.init();
  }

  async init() {
    // Detect "Edit Mode" via URL path or hash
    // The user mentioned using a "\" before
    const isEditPath = window.location.pathname.includes('\\') || window.location.hash === '#edit';
    
    if (isEditPath) {
      console.log('KN Editor: Entering Edit Mode...');
      await this.loadContent();
      this.enableEditing();
      this.createToolbar();
    }
  }

  async loadContent() {
    // In a real app, this would fetch from the actual JSON
    // For now, we'll assume the page is already populated with data-edit attributes
  }

  enableEditing() {
    this.isEditing = true;
    document.body.classList.add('edit-mode');

    // Make all data-edit elements editable
    document.querySelectorAll('[data-edit]').forEach(el => {
      const isBgDiv = el.tagName === 'DIV' && el.style.backgroundImage;
      
      if (el.tagName === 'IMG' || isBgDiv) {
        el.style.cursor = 'pointer';
        el.title = 'Click to change image';
        el.addEventListener('click', () => this.handleImageClick(el));
      } else {
        el.contentEditable = 'true';
        el.style.outline = '1px dashed rgba(196, 30, 30, 0.3)';
        el.style.minHeight = '1em';
      }
    });
  }

  // ... (rest of the class)

  async handleImageClick(el) {
    let currentUrl = el.src;
    if (el.tagName === 'DIV' && el.style.backgroundImage) {
      const match = el.style.backgroundImage.match(/url\(["']?([^"']+)["']?\)/);
      currentUrl = match ? match[1] : '';
    }

    const newUrl = prompt('Enter new image URL:', currentUrl);
    if (newUrl && newUrl !== currentUrl) {
      if (el.tagName === 'IMG') {
        el.src = newUrl;
      } else {
        el.style.backgroundImage = `url('${newUrl}')`;
      }
    }
  }

  createToolbar() {
    const toolbar = document.createElement('div');
    toolbar.id = 'editor-toolbar';
    toolbar.innerHTML = `
      <div class="editor-info">
        <strong>KN Editor</strong>
        <span>Edit Mode Active</span>
      </div>
      <div class="editor-actions">
        <button id="save-btn" class="editor-btn primary">Save Changes</button>
        <button id="exit-btn" class="editor-btn">Exit</button>
      </div>
    `;

    Object.assign(toolbar.style, {
      position: 'fixed',
      bottom: '20px',
      left: '50%',
      transform: 'translateX(-50%)',
      backgroundColor: '#1a1a1a',
      color: 'white',
      padding: '10px 20px',
      borderRadius: '40px',
      display: 'flex',
      alignItems: 'center',
      gap: '20px',
      zIndex: '10000',
      boxShadow: '0 10px 30px rgba(0,0,0,0.5)',
      border: '1px solid #c41e1e',
      fontFamily: 'sans-serif'
    });

    document.body.appendChild(toolbar);

    // Style the buttons
    const style = document.createElement('style');
    style.innerHTML = `
      .editor-btn {
        padding: 8px 16px;
        border-radius: 20px;
        border: none;
        cursor: pointer;
        font-size: 13px;
        font-weight: 600;
        transition: 0.2s;
      }
      .editor-btn.primary { background: #c41e1e; color: white; }
      .editor-btn.primary:hover { background: #9a1515; }
      .editor-info { display: flex; flex-direction: column; font-size: 11px; }
      .editor-info strong { color: #c41e1e; text-transform: uppercase; letter-spacing: 1px; }
      .edit-mode [data-edit]:hover { outline-color: #c41e1e !important; }
    `;
    document.head.appendChild(style);

    document.getElementById('save-btn').addEventListener('click', () => this.saveChanges());
    document.getElementById('exit-btn').addEventListener('click', () => {
      window.location.href = window.location.pathname.replace('\\', '');
    });
  }


  saveChanges() {
    const saveBtn = document.getElementById('save-btn');
    const originalText = saveBtn.textContent;
    saveBtn.textContent = 'Saving...';
    saveBtn.disabled = true;

    const updates = {};
    document.querySelectorAll('[data-edit]').forEach(el => {
      const path = el.getAttribute('data-edit');
      
      let value;
      if (el.tagName === 'IMG') {
        value = el.src;
      } else if (el.style.backgroundImage) {
        // Extract URL from background-image: url("...")
        const urlMatch = el.style.backgroundImage.match(/url\(["']?([^"']+)["']?\)/);
        value = urlMatch ? urlMatch[1] : '';
      } else {
        value = el.innerText;
      }
      
      // Special case for fields we know have HTML
      if (path.includes('headline') || path.includes('title')) {
        // Remove Astro dev attributes and normalize the HTML
        let html = el.innerHTML;
        html = html.replace(/\s*data-astro-cid-[a-zA-Z0-9]+="[^"]*"/g, '');
        html = html.replace(/\s*data-astro-source-file="[^"]*"/g, '');
        html = html.replace(/\s*data-astro-source-loc="[^"]*"/g, '');
        // Simplify tags (e.g. <br ="" ...> to <br>)
        html = html.replace(/<br[^>]*>/gi, '<br>');
        value = html.trim();
      }

      this.setDeepValue(updates, path, value);
    });
    
    this.persist(updates, saveBtn, originalText);
  }

  setDeepValue(obj, path, value) {
    const parts = path.split('.');
    let current = obj;
    for (let i = 0; i < parts.length - 1; i++) {
      const part = parts[i];
      const nextPart = parts[i + 1];
      
      if (!current[part]) {
        // If the next part is a number, initialize as an array
        current[part] = (!isNaN(nextPart)) ? [] : {};
      }
      current = current[part];
    }
    current[parts[parts.length - 1]] = value;
  }

  async persist(updates, saveBtn, originalText) {
    const payload = {
      action: 'save_text',
      data: JSON.stringify(updates)
    };

    try {
      // Try PHP first
      let response;
      let success = false;
      let lastError = '';
      
      try {
        const formData = new FormData();
        formData.append('action', 'save_text');
        formData.append('data', JSON.stringify(updates));
        
        response = await fetch('/api/save.php', { method: 'POST', body: formData });
        const contentType = response.headers.get('content-type');
        
        // Only count as success if it's actually JSON (not raw PHP code)
        if (response.ok && contentType && contentType.includes('application/json')) {
          success = true;
        } else {
          console.warn('PHP file exists but is not executing (returning raw code). Skipping...');
        }
      } catch (e) {
        console.warn('PHP Save failed:', e);
      }

      // Fallback to Node server
      if (!success) {
        const backends = [
          'http://localhost:3001/api/save',
          'http://127.0.0.1:3001/api/save'
        ];

        for (const url of backends) {
          try {
            console.log(`Trying save to ${url}...`);
            response = await fetch(url, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(payload)
            });
            if (response.ok) {
              success = true;
              break;
            } else {
              const err = await response.json().catch(() => ({ message: response.statusText }));
              lastError = `Node server error: ${err.message}`;
            }
          } catch (e) {
            lastError = `Connection failed: ${e.message}`;
            console.error(`Failed to connect to ${url}`, e);
          }
        }
      }

      if (success) {
        const result = await response.json();
        if (result.status === 'success') {
          alert('✅ Changes saved successfully!');
        } else {
          alert('❌ Error: ' + result.message);
        }
      } else {
        throw new Error(lastError);
      }
    } catch (e) {
      console.error(e);
      const shouldDownload = confirm(`Failed to save automatically: ${e.message}\n\nWould you like to DOWNLOAD the updated content.json file instead? You can then manually replace the one in src/data/content.json.`);
      
      if (shouldDownload) {
        const blob = new Blob([JSON.stringify(updates, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'content.json';
        a.click();
        URL.revokeObjectURL(url);
      }
    } finally {
      saveBtn.textContent = originalText;
      saveBtn.disabled = false;
    }
  }
}

// Initialize
new LiveEditor();
