# Avatar Enhancements

Extensión de phpBB 3.3 creada por Fernando Coz. Mejora los avatares del estilo
Moderno en los listados de foros y dentro de los temas.

Versión actual: `1.1.0`.

## Comportamiento

- Usa el avatar real cuando está disponible.
- Usa el avatar predeterminado de Moderno para invitados, usuarios eliminados
  o usuarios sin avatar.
- Respeta la configuración global de avatares y la preferencia del visitante.
- No agrega enlaces ni texto alternativo redundante a la miniatura.
- No altera la vista móvil, donde Moderno oculta la columna de último mensaje.
- Obtiene los usuarios necesarios mediante una única consulta por listado, sin
  consultas individuales por foro o tema.
- Mantiene las miniaturas de 16 × 16 px en el índice y en los listados de temas.
- No agrega salida ni consultas cuando el estilo activo no es `modern`.
- Convierte el avatar predeterminado de los mensajes en una imagen real,
  enlazada al perfil para usuarios registrados.
- Mantiene el tamaño de referencia: 80 × 80 px en escritorio y 32 × 32 px en
  móvil.

## Requisitos

- PHP 7.1 o posterior.
- phpBB 3.3.x.
- Estilo Moderno instalado con la ruta técnica `modern`.

## Instalación

1. Copiar el paquete a `ext/ferdcoz/avatarenhancements`.
2. Abrir **ACP → Personalizar → Administrar extensiones**.
3. Habilitar **Avatar Enhancements**.
4. Purgar la caché de phpBB.

## Licencia

GNU General Public License, versión 2 (`GPL-2.0-only`).
