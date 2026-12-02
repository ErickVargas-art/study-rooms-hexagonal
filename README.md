# Study Rooms — Hexagonal Architecture

Console application to manage the reservations of the study rooms of an institution,
organised with **Hexagonal Architecture (ports and adapters)**.

**Author:** Erick Vargas Romero — Systems Engineering, Universidad Autónoma "Tomás Frías"
(Seminario de Sistemas SIS-710) — GitHub [@ErickVargas-art](https://github.com/ErickVargas-art)

## Features

| #   | Use case           | Command    |
| --- | ------------------ | ---------- |
| 1   | Register room      | `register` |
| 2   | Reserve room       | `reserve`  |
| 3   | Cancel reservation | `cancel`   |
| 4   | Get agenda         | `agenda`   |

When a reservation is made or cancelled, the requester is notified (console or log file).

Business rules (they live in the core, `src/core/domain`):

- A reservation starts at 08:00 or later and ends at **18:00** at the latest.
- The duration is greater than zero, a multiple of 30 minutes and not above **2 hours**.
- A reservation cannot overlap another active reservation of the same room on the same date
  (ending exactly when another starts is allowed).
- It is not possible to book in the past, according to the `Clock` port.

The values 18:00 and 2 hours are computed from the author's identity card (`12687286`):
closing time = 18 + (D2 mod 4) = 18:00, maximum duration = (D1 mod 3) + 2 = 2 hours
(`src/core/domain/business-rules.ts`).

## Requirements

| Tool    | Version            |
| ------- | ------------------ |
| Node.js | 22.23.4 (>= 22.12) |
| npm     | 10.9.9             |
| Git     | 2.49.0             |

Dev dependencies (exact versions): TypeScript 5.9.3, tsx 4.23.15, Vitest 5.1.2, ESLint 10.16.0,
typescript-eslint 8.74.0, Prettier 3.10.1 and dependency-cruiser 18.9.0. There are no runtime
dependencies: the adapters only use Node.js modules.

## Installation

```bash
git clone https://github.com/ErickVargas-art/study-rooms-hexagonal.git
cd study-rooms-hexagonal
npm ci
```

## Configuration: choosing the adapters

The adapters are chosen in the composition root (`src/config/composition-root.ts`) from
environment variables, or from a `.env` file (copy `.env.example`). The core is never modified.

| Variable           | Values             | Default                  | Port                                      |
| ------------------ | ------------------ | ------------------------ | ----------------------------------------- |
| `REPOSITORY`       | `file`, `memory`   | `file`                   | `ReservationRepository`, `RoomRepository` |
| `DATA_FILE`        | path               | `data/study-rooms.json`  | file used by `JsonFileStorage`            |
| `NOTIFIER`         | `console`, `file`  | `console`                | `Notifier`                                |
| `NOTIFICATION_LOG` | path               | `logs/notifications.log` | file used by `FileNotifier`               |
| `CLOCK`            | `system`, `fixed`  | `system`                 | `Clock`                                   |
| `FIXED_NOW`        | local ISO datetime | `2026-12-03T08:00`       | moment used by `FixedClock`               |

Examples in PowerShell:

```powershell
$env:NOTIFIER = "file"       # notifications go to logs/notifications.log
$env:REPOSITORY = "memory"   # data only lives while the process runs
npm start --silent -- adapters
```

`npm start --silent -- adapters` shows which adapters are active.

## Usage

```bash
npm start                    # help
npm start -- seed            # register the 3 example rooms
npm start -- register --name "Sala Norte" --capacity 8
npm start -- rooms
npm start -- reserve --room "Sala Andina" --name "Ana Quispe" --email ana@uatf.edu.bo --date 2026-12-04 --start 10:00 --duration 90
npm start -- agenda --room "Sala Andina" --date 2026-12-04
npm start -- cancel --id 1
npm start -- shell           # interactive mode (useful with REPOSITORY=memory)
```

Business errors are shown as clear messages, for example
`ERROR: La duración de 150 minutos supera la duración máxima de 2 horas (120 minutos).`

## Quality commands

```bash
npm test               # 39 automated tests (Vitest)
npm run format:check   # Prettier (npm run format to fix)
npm run lint           # ESLint
npm run typecheck      # TypeScript
npm run deps:check     # dependency-cruiser: hexagon boundaries
npm run check          # all of the above
```

GitHub Actions (`.github/workflows/ci.yml`) runs the same checks on every push.

## Project structure

```
study-rooms-hexagonal/
├── src/
│   ├── core/
│   │   ├── domain/            # Room, Reservation, Requester, business rules
│   │   ├── ports/
│   │   │   ├── in/            # input ports (use cases) and views
│   │   │   └── out/           # RoomRepository, ReservationRepository, Notifier, Clock
│   │   └── services/          # application services (implement the input ports)
│   ├── adapters/
│   │   ├── in/cli/            # console input adapter
│   │   └── out/
│   │       ├── persistence/   # InMemoryStorage, JsonFileStorage
│   │       ├── notification/  # ConsoleNotifier, FileNotifier
│   │       └── clock/         # SystemClock, FixedClock
│   └── config/                # composition root, configuration, entry point
├── tests/
├── docs/hexagon.md            # hexagon diagram and classification table
├── .github/workflows/ci.yml
└── .dependency-cruiser.cjs    # architecture rules
```

## Hexagon diagram

```mermaid
flowchart LR
    cli[CliAdapter] --> PIN
    subgraph CORE[Core]
        PIN[Input ports<br/>RegisterRoom, ReserveRoom,<br/>CancelReservation, GetAgenda] --> SVC[RoomService<br/>ReservationService]
        SVC --> DOM[Domain<br/>Room, Reservation, rules]
        SVC --> POUT[Output ports<br/>RoomRepository, ReservationRepository,<br/>Notifier, Clock]
    end
    mem[InMemoryStorage] -.-> POUT
    json[JsonFileStorage] -.-> POUT
    cn[ConsoleNotifier] -.-> POUT
    fn[FileNotifier] -.-> POUT
    sc[SystemClock] -.-> POUT
    fc[FixedClock] -.-> POUT
```

The detailed diagram and the classification of every element are in [docs/hexagon.md](docs/hexagon.md).

Architecture rules checked by `dependency-cruiser` (`npm run deps:check`):

- `src/core` cannot import adapters, config, npm packages or Node.js modules.
- Adapters cannot import the composition root.
- Adapters cannot import each other (each folder under `src/adapters/in|out` is isolated).
- No circular dependencies.

## Sources

- Alistair Cockburn, "Hexagonal architecture", 2005 — https://alistair.cockburn.us/hexagonal-architecture/
- Alistair Cockburn and Juan Manuel Garrido de Paz, _Hexagonal Architecture Explained_, 2024.
- TypeScript documentation — https://www.typescriptlang.org/docs/
- Vitest documentation — https://vitest.dev/
- dependency-cruiser documentation — https://github.com/sverweij/dependency-cruiser
- Conventional Commits — https://www.conventionalcommits.org/
