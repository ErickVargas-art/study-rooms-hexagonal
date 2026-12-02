# Hexagon diagram

The core (domain, ports and application services) is in the centre. Input adapters call the
input ports; the core calls the output ports, which are implemented by output adapters.
The composition root (`src/config`) chooses the adapters by configuration.

```mermaid
flowchart LR
    subgraph IN[Input adapters]
        cli[CliAdapter<br/>console + interactive shell]
    end

    subgraph CORE[Core - hexagon]
        direction TB
        subgraph PIN[Input ports]
            p1[RegisterRoomUseCase]
            p2[ReserveRoomUseCase]
            p3[CancelReservationUseCase]
            p4[GetAgendaUseCase]
        end
        subgraph SVC[Application services]
            rs[RoomService]
            res[ReservationService]
        end
        subgraph DOM[Domain]
            d[Room, Reservation, Requester<br/>business rules: 08:00-18:00, max 2 h,<br/>30 min slots, no overlap, no past]
        end
        subgraph POUT[Output ports]
            o1[RoomRepository]
            o2[ReservationRepository]
            o3[Notifier]
            o4[Clock]
        end
        PIN --> SVC --> DOM
        SVC --> POUT
    end

    subgraph OUT[Output adapters]
        mem[InMemoryStorage]
        json[JsonFileStorage]
        cn[ConsoleNotifier]
        fn[FileNotifier]
        sc[SystemClock]
        fc[FixedClock]
    end

    cli --> PIN
    mem -. implements .-> o1
    mem -. implements .-> o2
    json -. implements .-> o1
    json -. implements .-> o2
    cn -. implements .-> o3
    fn -. implements .-> o3
    sc -. implements .-> o4
    fc -. implements .-> o4

    cfg[[config / composition root<br/>REPOSITORY, NOTIFIER, CLOCK]] -. chooses .-> OUT
    cfg -. wires .-> cli
```

## Classification of every element

| Element                                                                                              | Role                                |
| ---------------------------------------------------------------------------------------------------- | ----------------------------------- |
| `Room`, `Reservation`, `Requester`, `Notification`, `business-rules.ts`, errors                      | Core (domain)                       |
| `RoomService`, `ReservationService`                                                                  | Core (application services)         |
| `RegisterRoomUseCase`, `ReserveRoomUseCase`, `CancelReservationUseCase`, `GetAgendaUseCase`          | Input port                          |
| `RoomRepository`, `ReservationRepository`, `Notifier`, `Clock`                                       | Output port                         |
| `CliAdapter` (and the interactive shell in `main.ts`)                                                | Input adapter                       |
| `InMemoryStorage`, `JsonFileStorage`, `ConsoleNotifier`, `FileNotifier`, `SystemClock`, `FixedClock` | Output adapter                      |
| `composition-root.ts`, `config.ts`, `main.ts`                                                        | Composition root (outside the core) |
