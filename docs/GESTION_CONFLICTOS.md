
# Gestión de conflictos de integración - SIGECIT

## Objetivo

Establecer un procedimiento para identificar y resolver
conflictos durante la integración de ramas del proyecto.

## Escenario desarrollado

- Solicitud de cambio: SC-006.
- GitHub Issue: #6.
- Archivo: tests/conflicto_integracion.txt.
- Commit base: 1c8f344.
- Rama principal: feature/control-conflictos.
- Rama auxiliar: feature/revision-funcional.

## Procedimiento realizado

1. Preparar una revisión base común.
2. Crear dos ramas independientes.
3. Modificar la misma línea desde ambas ramas.
4. Registrar las modificaciones mediante commits.
5. Ejecutar git merge.
6. Identificar las modificaciones incompatibles.
7. Resolver manualmente el conflicto.
8. Registrar el archivo corregido mediante git add.
9. Confirmar la resolución mediante git commit.
10. Verificar el estado del repositorio.

## Registro de commits

- fc8811f: Revisión técnica.
- 0ff2b0c: Revisión funcional.
- 8f5806c: Resolución del conflicto.

## Medidas preventivas

- Mantener actualizadas las ramas.
- Coordinar cambios sobre archivos compartidos.
- Realizar commits descriptivos.
- Revisar las modificaciones antes de integrarlas.
- Conservar la información necesaria de ambas ramas.
- Solicitar revisiones mediante pull requests.

## Resultado

El conflicto fue resuelto conservando la información
de ambas ramas, sin modificar el código funcional
del sistema SIGECIT.
