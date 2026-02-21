# Custom Editor Elements

**Status:** 🔲 Pending  
**Priority:** P1

## Übersicht

Erweiterung des TipTap-Editors um benutzerdefinierte Inhaltselemente (Custom Nodes), die visuell als fertige UI-Komponenten im Editor erscheinen und sauberes, semantisches HTML mit definierten CSS-Klassen ausgeben.

---

## Element #1: Button / CTA-Link

### Ziel

Ein anklickbarer Call-to-Action-Button im Blog-Inhalt. Im Editor visuell als echter Button dargestellt, im gespeicherten HTML als `<a>`-Tag mit konfigurierbaren CSS-Klassen.

### HTML-Output

```html
<!-- Primärer Button -->
<a href="https://example.com" class="btn btn-primary">Jetzt loslegen</a>

<!-- Sekundärer Button -->
<a href="https://example.com" class="btn btn-secondary">Mehr erfahren</a>
```

Ein `<a>`-Tag (kein `<button>`) wird verwendet, da Buttons in Blog-Inhalten immer Links/CTAs sind.

### Konfigurierbare Attribute

| Attribut  | Beschreibung                   | Werte                    |
| --------- | ------------------------------ | ------------------------ |
| `label`   | Beschriftung des Buttons       | Freitext                 |
| `href`    | Ziel-URL                       | URL-String               |
| `variant` | Visuelle Variante (CSS-Klasse) | `primary` \| `secondary` |
| `target`  | Link-Ziel                      | `_self` \| `_blank`      |

---

## Technische Architektur

### 1. TipTap Custom Node Extension

**Datei:** `src/components/editor/extensions/ButtonNode.ts`

- Typ: **Inline Node** (kann innerhalb von Paragraphen platziert werden)
- Atomic: `true` (der gesamte Button wird als eine Einheit behandelt, kein Cursor hinein)
- Schema definiert die Attribute: `label`, `href`, `variant`, `target`

**parseHTML:** Erkennt `<a class="btn ...">` beim Einfügen von bestehendem HTML und wandelt es zurück in den Node um.

**renderHTML:** Gibt `<a href="..." class="btn btn-{variant}" target="...">Label</a>` aus — das ist der HTML-Output der im JSON/Datei gespeichert wird.

**addNodeView:** Rendert im Editor selbst eine React-Komponente (`ButtonNodeView.tsx`), die visuell wie ein echter Button aussieht, inklusive Edit/Delete-Aktions-Buttons beim Hover.

### 2. Node View Komponente

**Datei:** `src/components/editor/extensions/ButtonNodeView.tsx`

- Zeigt den Button visuell styled im Editor an
- Hover-State: zeigt kleine Edit- und Löschen-Icons
- Klick auf Edit öffnet den Bearbeitungs-Dialog
- Klick auf Löschen entfernt den Node aus dem Dokument
- `NodeViewWrapper` wrapping für korrekte ProseMirror-Integration

### 3. Einfüge- / Bearbeitungs-Dialog

**integriert in:** `src/components/editor/EditorToolbar.tsx`

Ein shadcn `<Dialog>` mit einem Formular:

- Text-Input: Button-Beschriftung
- Text-Input: URL (`href`)
- Select: Variante (`primary` / `secondary`)
- Select: Target (`_self` / `_blank`)
- Submit: Fügt den Node ein bzw. aktualisiert bestehenden Node

### 4. Toolbar-Button

In `EditorToolbar.tsx` wird in einer neuen Gruppe „Custom Elements" ein Toolbar-Button hinzugefügt, der den Insert-Dialog öffnet. Icon: `MousePointerClick` (lucide-react).

### 5. CSS im Editor

In `src/app/globals.css` werden Styles für `.tiptap-editor .btn` ergänzt, damit der Button auch im Editor visuell korrekt aussieht (spiegelt das Frontend-Styling wider).

---

## Dateistruktur

```
src/
  components/
    editor/
      extensions/
        ButtonNode.ts          # TipTap Node Extension
        ButtonNodeView.tsx     # React Node View (visuelle Darstellung)
      extensions.ts            # +ButtonNode importieren & einbinden
      EditorToolbar.tsx        # +Toolbar-Button & Insert-Dialog
  app/
    globals.css                # +Editor-Styles für .btn, .btn-primary, .btn-secondary
```

---

## Implementierungsschritte

1. `ButtonNode.ts` — Custom Node Extension erstellen
2. `ButtonNodeView.tsx` — React Node View mit Edit/Delete erstellen
3. `extensions.ts` — `ButtonNode` in die Extensions-Liste aufnehmen
4. `EditorToolbar.tsx` — Toolbar-Button + Insert/Edit-Dialog hinzufügen
5. `globals.css` — Visuelle Styles in der Editor-Ansicht ergänzen

---

## Erweiterbarkeit

Dieses Muster (Custom Node + Node View + Dialog) dient als Vorlage für weitere Custom Elemente:

- **Info-Box / Callout** (z.B. `<div class="callout callout-info">`)
- **Video-Embed** (YouTube iframe)
- **Trennlinie mit Label** (z.B. `<hr data-label="Abschnitt">`)
- **Datei-Download-Block**

---

## Abhängigkeiten

Keine neuen npm-Pakete erforderlich — TipTap Custom Nodes sind ein Core-Feature von `@tiptap/react`, das bereits installiert ist.
