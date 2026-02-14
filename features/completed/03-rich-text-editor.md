# Rich Text Editor

**Status:** ✅ Completed  
**Priority:** P0  
**Completion Time:** ~3 hours

## Beschreibung

Moderner Notion-ähnlicher Rich Text Editor basierend auf TipTap für das Schreiben von Blog-Posts.

## Entscheidung: TipTap

**Gewählt: TipTap** ✅

### Gründe:

- ✅ Einfacher zu implementieren
- ✅ Bessere Dokumentation
- ✅ ProseMirror-basiert (battle-tested)
- ✅ Viele Extensions verfügbar
- ✅ Gut mit Next.js 15 kompatibel

## Implementierte Features

### Basic Formatting

- **Bold**, _Italic_, ~~Strikethrough~~
- Headings (H1-H6)
- Lists (ordered, unordered)
- Blockquotes
- Code blocks (mit Syntax Highlighting)

### Advanced Features

- Links einfügen
- Bilder einfügen (via Media Library)
- Tabellen
- Horizontal Rule
- Undo/Redo

### Editor Toolbar

- Sticky Toolbar beim Scrollen
- Tooltips für Buttons
- Keyboard Shortcuts (Cmd+B, Cmd+I, etc.)

## Technische Details

### Installation

```bash
npm install @tiptap/react @tiptap/starter-kit @tiptap/extension-image @tiptap/extension-link
```

### Output Format

✅ **HTML Format**

- Clean, semantic HTML output
- Easy to consume by external static sites
- Ready for rendering without additional parsing
- Compatible with all standard HTML parsers
- Smaller storage footprint than JSON

## Implementierte Komponenten

### Editor Component (`src/components/editor/Editor.tsx`)

- TipTap-basierter Rich Text Editor
- Notion-ähnliches Design
- SSR-kompatibel mit Next.js 15
- Word count, character count, reading time
- HTML output format
- Custom CSS styling (no Tailwind Typography dependency needed)

### EditorToolbar (`src/components/editor/EditorToolbar.tsx`)

- Sticky Toolbar
- Alle Formatierungsoptionen
- Keyboard Shortcuts (Cmd+B, Cmd+I, etc.)
- Undo/Redo Funktionalität

### Extensions Configuration (`src/components/editor/extensions.ts`)

- StarterKit (Bold, Italic, Headings, Lists, etc.)
- Link Extension mit Auto-Detection
- Image Extension
- Placeholder
- Character Count
- Typography (smart quotes, ellipsis)

### Editor Utils (`src/lib/editor-utils.ts`)

- Reading time calculation
- Editor statistics (words, characters)
- HTML to plain text conversion

### Styling (`src/app/globals.css`)

- Custom CSS for all TipTap editor elements
- Responsive typography styles
- Dark mode support
- Headings, lists, blockquotes, code blocks, links, etc.

## Integriert in PostForm

✅ PostForm verwendet jetzt den Rich Text Editor
✅ Auto-save funktioniert mit HTML output
✅ Validation angepasst für HTML Content
✅ Visual formatting in editor (headings, lists, etc. are styled)

## Aktualisierte Dependencies

```json
"@tiptap/react": "^3.19.0",
"@tiptap/starter-kit": "latest",
"@tiptap/extension-link": "latest",
"@tiptap/extension-image": "latest",
"@tiptap/extension-placeholder": "latest",
"@tiptap/extension-character-count": "latest",
"@tiptap/extension-typography": "latest"
```

## Zukünftige Erweiterungen (Nice-to-have)

- Slash Commands (`/` für Block-Optionen)
- Bubble Menu (Floating Toolbar beim Selektieren)
- Drag & Drop für Blöcke
- Callouts/Alerts (farbige Info-Boxen)
- Toggle Lists (aufklappbare Bereiche)
- Table Support (Tabellen)
- AI Writing Assistant (später)
