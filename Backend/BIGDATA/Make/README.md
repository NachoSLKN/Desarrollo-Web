# Registro de commits — GitHub + Make

> **Estado:** CSV y tabla Markdown funcionando. Pendiente validar la ejecución continua de Make con varios commits.

Esta carpeta guarda un historial estructurado de los commits registrados mediante Make. El escenario de Make detectará los cambios y añadirá una fila al archivo [`registro_commits.csv`](registro_commits.csv).

## Campos del CSV

| Campo | Significado |
| --- | --- |
| `fecha_utc` | Fecha y hora del commit (UTC) |
| `repositorio` | Repositorio de origen |
| `rama` | Rama supervisada |
| `sha` | Identificador completo del commit |
| `autor` | Autor del commit |
| `mensaje` | Mensaje del commit |
| `url` | Enlace directo al commit |

**Clave para evitar duplicados:** combinación `repositorio` + `sha`.

**Precaución contra bucles:** cuando Make actualice el CSV, creará un nuevo commit. Excluir los commits con mensaje `chore(make): actualizar registro de commits` (y, si es posible, los cambios limitados a esta carpeta).

No registrar tokens, contraseñas ni datos sensibles en el CSV.

---

El historial Markdown se genera automáticamente mediante GitHub Actions a partir del CSV. No se incluyen registros ficticios.

<!-- HISTORIAL_MAKE_INICIO -->
## Historial de commits

Generado automáticamente a partir de [`registro_commits.csv`](registro_commits.csv).

| Fecha UTC | Autor | Mensaje | Commit |
| --- | --- | --- | --- |
| 2026-12-26T12:33:05Z | NachoSLKN | Describe Metro VR in virtual reality and skip unchanged portfolio builds | [`0c33dda`](https://github.com/NachoSLKN/Desarrollo-Web/commit/0c33dda265478a711c00a5cc4e3fc1a4a610a200) |
| 2026-12-26T12:20:09Z | NachoSLKN | Update Metro VR portfolio cover | [`d4305bb`](https://github.com/NachoSLKN/Desarrollo-Web/commit/d4305bbdcc27115ee5ef33c5a6defac3d5880ff2) |
| 2026-12-25T16:50:25Z | NachoSLKN | Restore Metro VR simulator on WebGL and consolidate PyDew Valley on v1.0 | [`6165688`](https://github.com/NachoSLKN/Desarrollo-Web/commit/6165688ead2b990247e463e2ffa9f72e9edef44b) |
| 2026-12-24T04:10:14Z | NachoSLKN | Publish NASCOR VR Metro Simulator alongside Horror Escape Room VR | [`c35fb47`](https://github.com/NachoSLKN/Desarrollo-Web/commit/c35fb47a68cbc464c506878720f6d3396217bf7f) |
| 2026-12-11T06:40:16Z | NachoSLKN | Feature Unity VR credential and expiry | [`c6c1d18`](https://github.com/NachoSLKN/Desarrollo-Web/commit/c6c1d185a975d1d3013127546f395cb06a1cc39e) |
| 2026-11-22T11:32:04Z | NachoSLKN | test: verificar lectura CSV en Make | [`17f409d`](https://github.com/NachoSLKN/Desarrollo-Web/commit/17f409d235dd0b048fe86a4587466577f2e94ec3) |
| 2026-11-22T09:44:55Z | NachoSLKN | Inicializar automatizacion Big Data con Make | [`3640a09`](https://github.com/NachoSLKN/Desarrollo-Web/commit/3640a0905adeacbce690ed477f806498e91307a1) |
<!-- HISTORIAL_MAKE_FIN -->
