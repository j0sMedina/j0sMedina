# Perfil de GitHub con la estética del portafolio — diseño

Fecha: 2026-11-28 · Repo: `j0sMedina/j0sMedina` (clon local en `C:\Users\Jose Medina\Documents\VS Code\j0sMedina-perfil`)

## Intención
El README del perfil es hoy genérico (insignias de colores de marca, "Gamer & Software Engineer", todo en inglés plano). Jose quiere que sea una **presentación** (quién es, proyectos, stack, enlace al portafolio) **y** un tablero de **actividad** en GitHub, con la misma estética que el portafolio (j0smedina.github.io, dirección "Materia & Luz"). Quien llegue debe poder pasar al portafolio o ver los proyectos ahí mismo. Meta a futuro de Jose: trabajar en empresas globales (AMD, Microsoft), por eso el idioma principal es inglés.

## Objetivos
- README coherente con el portafolio: carbón `#1e1b17`, marfil `#f5f1e9`, latón `#b88a3b`, sin colores nuevos.
- Se conservan los "detallitos con vida": gráfico de ola de contribuciones, tarjeta de commits/PRs/líneas del mes, y el stack. Cambia el estilo, no la información.
- Versión clara y oscura (`<picture>` con `prefers-color-scheme`).
- Proyectos y stack salen de un único archivo de datos, para que actualizarlos no requiera tocar SVG a mano.

## No-objetivos / anti-objetivos
- No tocar el repo del portafolio ni su despliegue.
- Nada de estética gamer/fantasía, numeración teatral, ni colores de marca de tecnologías.
- No exponer nombres de repos privados ni del cliente inmobiliario (se mantienen los alias actuales).
- Fracaso aunque "funcione": que se vea como el portafolio de otro, o que se rompa en móvil/modo claro.

## Restricciones
- GitHub no permite CSS, fuentes externas ni JS en README; solo Markdown + imágenes SVG (dentro de `<img>`, sin recursos externos). Las fuentes deben ir **incrustadas** en el SVG (subset en base64) o el texto convertido a trazos.
- Respetar `prefers-reduced-motion` en toda animación (SMIL/CSS dentro del SVG).
- Sin colores nuevos, sin Three.js/canvas, áreas legibles en móvil (ancho ≤ ~830 px, escalado limpio).
- Privacidad: el token `PAT_TOKEN` ya existe como secreto; no se imprime ni se commitea.

## Enfoques considerados
- **A. Solo re-estilar** los 2 SVG e insignias: rápido, pero el resto del README sigue genérico.
- **B. Presentación completa con SVG generados (elegido por Jose):** cabecera, tarjetas de proyecto, stack, actividad, claro/oscuro.
- **C. Casi solo texto:** limpio y robusto, pero sin "vida".

## Decisiones tomadas por Jose
- Enfoque B.
- Idioma principal: **inglés** (más alcance, apunta a empresas globales); una línea corta en español y enlace al portafolio, que ya es bilingüe.

## Mis decisiones (corregibles)
- **Posicionamiento:** se retira "Gamer"; titular propuesto: *Full Stack Web Developer · Systems Engineering student* (honesto con el nivel, sin inflar). Jose confirma el texto final.
- **Tipografía:** Cormorant Garamond (títulos), Manrope (cuerpo), IBM Plex Mono (datos/chips), como en el portafolio; subsets incrustados.
- **Piezas (cada una con variante clara/oscura):**
  1. `header` — emblema latón, nombre, titular, botones (Portfolio / Email vía portafolio, no correo en claro).
  2. `project-*` — tarjeta por proyecto (Puentes Fiscales, Real Estate Platform [alias], RentaTodo, MH Datapedia): estado, rol, stack en mono. Generadas desde `data/profile.json`.
  3. `stack-*` — un SVG por categoría (lenguajes, frontend, backend, datos, cloud, DevOps/testing, seguridad) con chips monocromos sobrios en vez de insignias de colores.
  4. `wave-graph` — misma data real, escala de latón sobre carbón/marfil en lugar de verdes.
  5. `commits-card` — mismos paneles (commits por repo, PRs del mes, líneas +/−), mismo alias de repos privados, paleta del portafolio.
  6. Separadores finos de latón.
- **Animación:** conservar la idea de ola y cascada, más sobria; sin movimiento con reduced-motion.
- **Dónde se publica:** igual que hoy — workflow cada 6 h genera los SVG y los empuja a la rama `output`; el README los referencia desde ahí. Las piezas estáticas (header, proyectos, stack) pueden regenerarse en el mismo workflow cuando cambie `data/profile.json`.
- **Texto accesible:** cada imagen con `alt` descriptivo; el contenido esencial (proyectos y enlaces) también existe como texto/links en Markdown, no solo dentro de imágenes.
- **Consolidar scripts:** una librería común (`scripts/lib/theme.mjs`: paleta, fuentes, utilidades SVG) usada por todos los generadores.

## Qué se deja a quien construya
- Medidas, grillas y microanimaciones exactas; cómo incrustar los subsets de fuente; estructura de `data/profile.json`.
- Tests: validar que cada SVG se genere, sea XML válido, no contenga nombres privados y pese razonable (<~150 KB).
- Previsualización: render local (navegador) en claro y oscuro antes de subir. **Nada se sube ni se publica sin que Jose lo pida.**

## Tamaño
Proyecto mediano (unas 6 piezas, 1 librería, ajuste de workflow). Se ejecuta por fases: tema+librería → header → actividad (re-estilo) → proyectos → stack → README final.
