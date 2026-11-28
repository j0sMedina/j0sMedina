# Perfil de GitHub con estética del portafolio — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Reemplazar el README genérico del perfil por una presentación en inglés con SVG generados (cabecera, proyectos, stack, actividad) con la paleta y tipografía del portafolio, en variantes clara y oscura.

**Architecture:** Una librería común (`scripts/lib/`) aporta paleta, fuentes incrustadas y envoltorio SVG con `prefers-reduced-motion`. Cada generador exporta una función pura `render(data, theme) -> string` (testeable con datos de ejemplo) y un `main` que obtiene datos reales y escribe `dist/<nombre>-<dark|light>.svg`. El workflow existente publica `dist/` en la rama `output`; el README referencia esos archivos con `<picture>`.

**Tech Stack:** Node 24 local / Node 20 en Actions, ESM `.mjs`, `node:test`, `@fontsource/*` + `subset-font` (devDependencies, solo en build), GitHub GraphQL.

**Spec:** `docs/superpowers/specs/2026-11-28-perfil-readme-design.md`

## Global Constraints

- Paleta única (sin colores nuevos): carbón `#1e1b17`, carbón profundo `#15130f`, marfil `#f5f1e9`, arena `#eae2d4`, blanco cálido `#fffdf8`, tinta `#27221c`, tinta suave `#4a4239`, gris cálido `#a49a8c`, divisor `#d9cdbd`, latón `#b88a3b`, latón claro `#d4a95c`, latón oscuro `#866128`.
- Fuentes: Cormorant Garamond (títulos), Manrope (cuerpo), IBM Plex Mono (datos/chips); incrustadas en cada SVG como subset base64 (solo los glifos usados). Ningún recurso externo dentro de SVG.
- Idioma del README y los SVG: inglés; una línea corta en español con enlace al portafolio (`https://j0smedina.github.io/`).
- Titular propuesto (Jose confirma): `Full Stack Web Developer · Systems Engineering student`. Sin la palabra "Gamer".
- Sin estética gamer/fantasía, sin numeración teatral; animaciones sobrias; `@media (prefers-reduced-motion: reduce)` desactiva toda animación.
- Cada SVG < 150 KB, XML válido, ancho 830 (viewBox) para escalar limpio en móvil.
- Privacidad: se mantiene el alias de repos del cliente inmobiliario y el aviso de no incrustar nombres privados; el correo nunca va en claro (el contacto es el enlace al portafolio). `PAT_TOKEN` nunca se imprime ni se commitea.
- No tocar el repo del portafolio. **No hacer commit-push a `main` ni ejecutar el workflow sin que Jose lo pida**; los commits locales sí, a nombre de Jose, sin `Co-Authored-By` ni "Generated with". Nunca crear bases de datos.
- Todos los generadores son ESM sin dependencias en runtime; las devDependencies solo se usan al generar.

## Review Focus

1. Nombre de proyecto o repo muy largo → el texto se recorta con `…` dentro de la tarjeta, nunca se sale del SVG.
2. Mes sin commits ni PRs (0) → paneles muestran `0` y mensaje neutro, no `NaN` ni vacíos.
3. Año con 0 contribuciones o semanas incompletas → wave-graph se dibuja sin errores.
4. Tema claro: contraste de texto y de la escala de latón legible sobre marfil (no solo en oscuro).
5. Caracteres especiales (`&`, `<`, `·`, acentos) en datos → escapados; el SVG sigue siendo XML válido.
6. Filtración de nombres privados (nombre real del repo/cliente) → test falla si aparece en cualquier SVG.

---

## File Structure

| Ruta | Responsabilidad |
|---|---|
| `scripts/lib/theme.mjs` | Paleta clara/oscura, `escapeXml`, `truncate`, `wrapSvg` |
| `scripts/lib/fonts.mjs` | `fontCss(text)`: subset base64 de las 3 fuentes → `@font-face` |
| `data/profile.json` | Titular, enlaces, proyectos, categorías de stack |
| `scripts/render/header.mjs` | `renderHeader(profile, theme)` |
| `scripts/render/projects.mjs` | `renderProject(project, theme)` |
| `scripts/render/stack.mjs` | `renderStack(category, theme)` |
| `scripts/generate-static.mjs` | Lee `data/profile.json`, escribe cabecera/proyectos/stack en `dist/` |
| `scripts/generate-wave-graph.mjs` | (modificar) exportar `renderWave(calendar, theme)`; main escribe ambos temas |
| `scripts/generate-commits-card.mjs` | (modificar) exportar `renderCommits(stats, theme)`; main escribe ambos temas |
| `scripts/verify-output.mjs` | Revisa tamaño, XML y filtraciones de `dist/*.svg` |
| `tests/*.test.mjs` | `node --test tests/` |
| `README.md` | Presentación final |
| `.github/workflows/wave-graph.yml` | (modificar) generar estáticos + verificar |

---

### Task 1: Tema y librería SVG

**Files:**
- Create: `scripts/lib/theme.mjs`, `tests/theme.test.mjs`
- Modify: `package.json` (crear con `"type": "module"`, script `"test": "node --test tests/"`)

**Interfaces:**
- Produces:
  - `THEMES: { dark: Theme, light: Theme }` con `Theme = { bg, surface, text, textSoft, muted, line, accent, accentLight, accentDeep, scale: string[5] }` (`scale[0]` celda vacía → `scale[4]` máxima, escala de latón)
  - `escapeXml(s: string): string`
  - `truncate(s: string, maxChars: number): string` (añade `…`)
  - `wrapSvg({ width, height, body, css, title, desc }): string` (añade `<title>`, `<desc>`, `role="img"`, y siempre el bloque `@media (prefers-reduced-motion: reduce){*{animation:none!important}}`)

- [ ] **Step 1: Write failing tests** in `tests/theme.test.mjs`: `escapeXml('a & <b>')` equals `'a &amp; &lt;b&gt;'`; `truncate('abcdefghij', 5)` equals `'abcd…'` and `truncate('abc', 5)` equals `'abc'`; `wrapSvg(...)` output contains `prefers-reduced-motion`, `role="img"`, and `viewBox="0 0 830 100"` for width 830 height 100; `THEMES.dark.bg === '#1e1b17'`, `THEMES.light.bg === '#f5f1e9'`; every color in both themes appears in the Global Constraints palette (test holds the palette array).
- [ ] **Step 2: Run** `npm test` → Expected: FAIL (module not found).
- [ ] **Step 3: Implement** `scripts/lib/theme.mjs` per the signatures above. Dark: bg `#1e1b17`, surface `#15130f`, text `#f5f1e9`, accent `#d4a95c`; Light: bg `#f5f1e9`, surface `#fffdf8`, text `#27221c`, accent `#866128`; `scale` interpolates only among palette values (empty cell → `line`/surface, top → accent).
- [ ] **Step 4: Run** `npm test` → Expected: PASS.
- [ ] **Step 5: Commit** `git add package.json scripts/lib/theme.mjs tests/theme.test.mjs && git commit -m "feat: add theme and SVG helpers"`

### Task 2: Fuentes incrustadas

**Files:**
- Create: `scripts/lib/fonts.mjs`, `tests/fonts.test.mjs`
- Modify: `package.json` (devDependencies `@fontsource/cormorant-garamond`, `@fontsource/manrope`, `@fontsource/ibm-plex-mono`, `subset-font`)

**Interfaces:**
- Produces: `async fontCss(text: string): Promise<string>` → CSS con tres `@font-face` (`font-family` exactos: `'Cormorant Garamond'` peso 600, `'Manrope'` peso 500 y 700, `'IBM Plex Mono'` peso 400) con `src: url(data:font/woff2;base64,…)`, subseteadas a los caracteres únicos de `text` más ASCII imprimible básico.

- [ ] **Step 1: Write failing test:** `fontCss('Jose')` contains `@font-face`, `Cormorant Garamond`, `Manrope`, `IBM Plex Mono`, `base64,`; length < 60_000; no `http` en el resultado.
- [ ] **Step 2: Run** `npm install && npm test` → Expected: FAIL.
- [ ] **Step 3: Implement** `fontCss` leyendo los `.woff2` latinos desde `node_modules/@fontsource/*/files/` y reduciéndolos con `subset-font` (formato `woff2`). Cachear por `text` en memoria.
- [ ] **Step 4: Run** `npm test` → Expected: PASS.
- [ ] **Step 5: Commit** (`package.json`, `package-lock.json`, `scripts/lib/fonts.mjs`, test). Añadir `node_modules/` y `dist/` a `.gitignore`.

### Task 3: Datos del perfil

**Files:**
- Create: `data/profile.json`, `tests/profile-data.test.mjs`

**Interfaces:**
- Produces `profile.json`: `{ name: "j0sMedina", headline: string, tagline: string, taglineEs: string, portfolioUrl: string, links: [{label,url}], projects: Project[4], stack: StackCategory[7] }`; `Project = { title, subtitle, status: "Live"|"In development"|"Team project"|"Public source", role: string, stack: string[], url?: string }`; `StackCategory = { name: string, items: string[] }`.
- Contenido: los 4 proyectos y 7 categorías del README actual, texto en inglés conciso; "Real Estate Platform" sin nombre de cliente ni marca; "Puentes Fiscales" con URL `https://puentesfiscales.vercel.app`; RentaTodo `https://github.com/Wa39/rentatodo`; MH Datapedia `https://github.com/j0sMedina/mh-datapedia`. `headline` = titular de Global Constraints.

- [ ] **Step 1: Write failing test:** el JSON carga; `projects.length === 4`; `stack.length === 7`; ningún texto contiene `"Gamer"`; ningún campo contiene `@` seguido de dominio de correo; todo `url` empieza por `https://`.
- [ ] **Step 2: Run** → FAIL. **Step 3:** Escribir el JSON. **Step 4:** Run → PASS.
- [ ] **Step 5: Commit** `feat: add profile data`.

### Task 4: Cabecera

**Files:**
- Create: `scripts/render/header.mjs`, `tests/header.test.mjs`, `assets/emblem-gold.png` (copiar de `C:\Users\Jose Medina\Documents\VS Code\portafolio\public\assets\brand\emblem-gold.png`; si pesa > 40 KB, reducirlo)

**Interfaces:**
- Consumes: `THEMES`, `wrapSvg`, `escapeXml` (Task 1), `fontCss` (Task 2).
- Produces: `async renderHeader(profile, theme): Promise<string>` — 830×260: emblema latón incrustado (base64), nombre en Cormorant, titular en Manrope, línea en español en mono, botón "Portfolio" (rect latón, texto) como enlace visual (el enlace real va en Markdown).

- [ ] **Step 1: Write failing test:** SVG de `renderHeader(sampleProfile, THEMES.dark)` contiene el nombre y el titular, tiene `viewBox="0 0 830 260"`, es XML válido (parsear con una función `assertXml` en `tests/helpers.mjs` que cierre etiquetas balanceadas), pesa < 150_000 bytes, y para ambos temas el fondo es el de su tema.
- [ ] **Step 2–4:** fail → implementar → pass. Animación: fundido de entrada del emblema (≤ 600 ms).
- [ ] **Step 5: Commit** `feat: header SVG`.

### Task 5: Tarjetas de proyecto

**Files:**
- Create: `scripts/render/projects.mjs`, `tests/projects.test.mjs`

**Interfaces:**
- Produces: `async renderProject(project, theme): Promise<string>` — 830×170: título (Cormorant), subtítulo, chip de estado, línea de rol, chips de stack en mono (si no caben, `+N`). Texto recortado con `truncate`.

- [ ] **Step 1: Write failing tests:** contiene título y estado; con un `title` de 200 caracteres el SVG contiene `…` y ninguna línea de texto supera el ancho (cada `<text>` tiene `x` + `length_estimado` ≤ 810 usando la misma estimación `0.6 * fontSize`); con 15 items de stack aparece `+` seguido de número; XML válido; < 150 KB en ambos temas. (Review Focus 1, 5)
- [ ] **Step 2–4:** fail → implementar → pass.
- [ ] **Step 5: Commit** `feat: project card SVG`.

### Task 6: Stack por categoría

**Files:**
- Create: `scripts/render/stack.mjs`, `tests/stack.test.mjs`

**Interfaces:**
- Produces: `async renderStack(category, theme): Promise<string>` — 830 de ancho, alto según filas; nombre de categoría + chips mono monocromos (borde `line`, texto `textSoft`) con salto de línea automático al llegar a 810 px.

- [ ] **Step 1: Write failing tests:** todos los items aparecen; ninguna chip excede x=810; una categoría de 1 item y otra de 12 generan alturas distintas; sin colores fuera de la paleta (test extrae todos los `#xxxxxx` y los compara con la paleta); XML válido.
- [ ] **Step 2–4:** fail → implementar → pass.
- [ ] **Step 5: Commit** `feat: stack SVG`.

### Task 7: Generador estático

**Files:**
- Create: `scripts/generate-static.mjs`, `tests/generate-static.test.mjs`

**Interfaces:**
- Consumes: Tasks 3–6.
- Produces: `async generateStatic(outDir: string): Promise<string[]>` que escribe `header-{dark,light}.svg`, `project-{1..4}-{dark,light}.svg`, `stack-{1..7}-{dark,light}.svg`, y devuelve las rutas; `main` lo llama con `dist`.

- [ ] **Step 1: Write failing test:** `generateStatic(tmpDir)` devuelve 2 + 8 + 14 = 24 rutas, todas existen y no están vacías.
- [ ] **Step 2–4:** fail → implementar → pass. Run: `node scripts/generate-static.mjs` y confirmar `dist/` con 24 archivos.
- [ ] **Step 5: Commit** `feat: static SVG generator`.

### Task 8: Re-estilar wave-graph

**Files:**
- Modify: `scripts/generate-wave-graph.mjs`
- Create: `tests/wave-graph.test.mjs`

**Interfaces:**
- Produces: `export async function renderWave(calendar: { totalContributions: number, weeks: { contributionDays: { date: string, weekday: number, contributionCount: number }[] }[] }, theme): Promise<string>`; `main` (solo si es el módulo ejecutado) obtiene datos reales y escribe `dist/wave-graph-dark.svg` y `dist/wave-graph-light.svg` (sustituye a `dist/wave-graph.svg`). La paleta verde pasa a `theme.scale`; mismo efecto de ola y `levelForCount` sin cambios; fuentes: mono para etiquetas, Manrope para el total.

- [ ] **Step 1: Write failing tests** con calendario de ejemplo: (a) 53 semanas con valores variados → contiene `contributions in the last year` y ningún `#39d353`/`#26a641`; (b) calendario con todo en 0 → no lanza, no contiene `NaN`; (c) semana final incompleta (3 días) → no lanza; (d) ambos temas válidos y < 150 KB. (Review Focus 3, 4)
- [ ] **Step 2–4:** fail → refactorizar a `renderWave` conservando la lógica de posiciones → pass.
- [ ] **Step 5: Commit** `refactor: restyle wave graph with portfolio theme`.

### Task 9: Re-estilar commits-card

**Files:**
- Modify: `scripts/generate-commits-card.mjs`
- Create: `tests/commits-card.test.mjs`

**Interfaces:**
- Produces: `export async function renderCommits(stats, theme): Promise<string>`, donde `stats = { repos: { label: string, count: number, isPrivate: boolean }[], prs: { count: number, repoLabel: string, isPrivate: boolean }, lines: { additions: number, deletions: number, subLabel: string, isPrivate: boolean } }` es exactamente lo que hoy construye el script antes de generar el SVG (extraer ese objeto sin cambiar cómo se calcula ni el alias del cliente). `main` escribe `dist/commits-card-dark.svg` y `dist/commits-card-light.svg`. Adiciones/eliminaciones usan `accent` y `muted` del tema (no verde/rojo); la cascada de paneles se conserva.

- [ ] **Step 1: Write failing tests:** con `stats` de ejemplo, el SVG contiene los labels y los números; con `repos: []`, `prs.count: 0`, `lines` en 0 → muestra `0` y no `NaN`/`undefined`; label de repo de 80 caracteres se recorta; un repo con `isPrivate: true` y label `"Private project"` no filtra ningún otro nombre (el test pasa un `canary` en un campo no mostrado y verifica que no aparece); XML válido, < 150 KB, ambos temas. (Review Focus 1, 2, 5, 6)
- [ ] **Step 2–4:** fail → refactorizar → pass.
- [ ] **Step 5: Commit** `refactor: restyle commits card with portfolio theme`.

### Task 10: Verificador de salida y workflow

**Files:**
- Create: `scripts/verify-output.mjs`, `tests/verify-output.test.mjs`
- Modify: `.github/workflows/wave-graph.yml`

**Interfaces:**
- Produces: `verifyDir(dir: string, forbidden: string[]): { ok: boolean, errors: string[] }` — por cada `*.svg`: existe, tamaño < 150_000, XML balanceado, contiene `prefers-reduced-motion`, no contiene ningún `forbidden` ni `http://`/`https://` salvo `http://www.w3.org/2000/svg`. `main` lee `FORBIDDEN_NAMES` (lista separada por comas, definida como secreto/variable de Actions, no en el repo) y sale con código 1 si `ok` es falso.

- [ ] **Step 1: Write failing tests:** directorio con un SVG válido → `ok`; uno de 200 KB → error; uno con la cadena prohibida → error; uno sin reduced-motion → error. (Review Focus 6)
- [ ] **Step 2–4:** fail → implementar → pass.
- [ ] **Step 5:** En el workflow: tras el paso de `commits-card`, añadir `node scripts/generate-static.mjs` (previo `npm ci`) y `node scripts/verify-output.mjs dist` con `FORBIDDEN_NAMES: ${{ secrets.FORBIDDEN_NAMES }}`; mantener intactos `PAT_TOKEN`, cron y la publicación en `output`. Verificación: `npm test` pasa.
- [ ] **Step 6: Commit** `ci: generate static SVGs and verify output`.

### Task 11: README final

**Files:**
- Modify: `README.md`

**Interfaces:**
- Consumes: nombres de archivo de Tasks 7–9. URL base: `https://raw.githubusercontent.com/j0sMedina/j0sMedina/output/`.

- [ ] **Step 1:** Reescribir `README.md` en este orden: cabecera `<picture>` (dark/light) con enlace a `https://j0smedina.github.io/`; línea en español; sección *Selected work* con 4 tarjetas `<picture>`, cada una con `alt` descriptivo y, debajo, el enlace en texto (proyectos con URL pública); *Stack* (7 `<picture>` o una lista de texto bajo `<details>` con la misma información); *Activity* con `wave-graph` y `commits-card`; pie con enlace a `SECURITY.md`. Todos los `<picture>`: `<source media="(prefers-color-scheme: dark)" srcset="…-dark.svg">` y `<img src="…-light.svg" alt="…">`. Eliminar insignias shields.io y la mención "Gamer".
- [ ] **Step 2: Verificar localmente:** `node scripts/generate-static.mjs`, y con datos de ejemplo `renderWave`/`renderCommits` escritos en `dist/`; abrir un HTML de previsualización (en el scratchpad) con los SVG de `dist/` en modo claro y oscuro y revisar: sin recortes, fuentes correctas, paleta correcta, animaciones suaves y sin movimiento con reduced-motion.
- [ ] **Step 3: Mostrar a Jose** capturas/preview y esperar su aprobación (`header`, un proyecto, un stack, wave, commits, ambos temas). Ajustar titular si lo cambia.
- [ ] **Step 4: Commit local** `docs: portfolio-styled profile README`. **Detenerse**: el push a `main` y la ejecución del workflow (que genera los SVG reales en `output`) solo se hacen cuando Jose lo pida. Nota: el workflow dispara también con push a `main`, y el README referencia `output`; hacer primero `gh workflow run wave-graph.yml` tras el push de scripts y luego el README para evitar imágenes rotas.

---

## Self-Review

- **Cobertura del spec:** cabecera (T4), proyectos (T5), stack (T6), wave/commits (T8–T9), claro/oscuro (T1 + todos), `data/profile.json` (T3), fuentes incrustadas (T2), librería común (T1–T2), workflow + verificación + privacidad (T10), README con alt/enlaces en texto y aprobación previa al push (T11), reduced-motion (T1, T10). Separadores finos de latón: se resuelven con `---`/regla en Markdown y no requieren SVG; si Jose los quiere como imagen, se añade una pieza `divider` a T4.
- **Consistencia de tipos:** `Theme`, `render*` y `generateStatic` se usan con los mismos nombres y firmas en tareas posteriores; salidas `dist/<nombre>-<dark|light>.svg` coinciden con lo que consume T11.
- **Proporción:** plan más corto que el código que describe; sin cuerpos de funciones.
