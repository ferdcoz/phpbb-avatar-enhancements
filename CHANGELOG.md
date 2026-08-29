# Registro de cambios

## 1.1.0 — 2026-08-29

- Se agregan miniaturas del último autor a los listados de temas de Moderno.
- Los avatares necesarios se obtienen mediante una única consulta agrupada por
  página de foro.
- Se corrige el doble desplazamiento vertical de las miniaturas del índice.
- Se expone el asunto del último mensaje truncado para conservar la composición
  compacta del estilo.

## 1.0.1 — 2026-08-27

- Se mueven las plantillas y la hoja de estilo a `styles/all` para que phpBB
  registre siempre el namespace Twig de la extensión.
- La salida y el CSS continúan activándose únicamente con el estilo Moderno.
- Se evita un error fatal al abrir Prosilver después de regenerar la caché.

## 1.0.0 — 2026-08-27

- Primera versión.
- Miniaturas de 16 × 16 px para el último autor en el índice de Moderno.
- Avatar predeterminado para invitados, usuarios eliminados y cuentas sin
  avatar.
- Avatar predeterminado real y enlazado dentro de los temas, con tamaños de
  80 × 80 px en escritorio y 32 × 32 px en móvil.
- Consulta agrupada de usuarios y respeto de preferencias de visualización.
- Prueba funcional de dimensiones, accesibilidad, enlaces y recursos.
