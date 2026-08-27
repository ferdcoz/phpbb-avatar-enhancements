# Last Post Avatar

Extensión de phpBB 3.3 creada por Fernando Coz. Muestra una miniatura de
16 × 16 px del autor del último mensaje junto a su nombre en los listados de
foros del estilo Moderno.

## Comportamiento

- Usa el avatar real cuando está disponible.
- Usa el avatar predeterminado de Moderno para invitados, usuarios eliminados
  o usuarios sin avatar.
- Respeta la configuración global de avatares y la preferencia del visitante.
- No agrega enlaces ni texto alternativo redundante a la miniatura.
- No altera la vista móvil, donde Moderno oculta la columna de último mensaje.
- Obtiene los usuarios necesarios mediante una única consulta por listado, sin
  consultas individuales por foro.
- No agrega salida ni consultas cuando el estilo activo no es `modern`.

## Requisitos

- PHP 7.1 o posterior.
- phpBB 3.3.x.
- Estilo Moderno instalado con la ruta técnica `modern`.

## Instalación

1. Copiar el paquete a `ext/ferdcoz/lastpostavatar`.
2. Abrir **ACP → Personalizar → Administrar extensiones**.
3. Habilitar **Last Post Avatar**.
4. Purgar la caché de phpBB.

## Licencia

GNU General Public License, versión 2 (`GPL-2.0-only`).
