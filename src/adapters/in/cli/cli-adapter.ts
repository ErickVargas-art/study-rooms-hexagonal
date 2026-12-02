import {
  DomainError,
  type AgendaView,
  type CancelReservationUseCase,
  type GetAgendaUseCase,
  type RegisterRoomCommand,
  type RegisterRoomUseCase,
  type ReservationView,
  type ReserveRoomUseCase,
  type RoomView,
} from '../../../core/index.js';

export type CliOptions = Partial<Record<string, string>>;

export interface CliResult {
  output: string;
  exitCode: number;
}

export interface CliUseCases {
  registerRoom: RegisterRoomUseCase;
  reserveRoom: ReserveRoomUseCase;
  cancelReservation: CancelReservationUseCase;
  getAgenda: GetAgendaUseCase;
}

/** Error of the console input (missing or malformed option), not a business rule. */
class InputError extends Error {}

const LINE = '-'.repeat(78);

/**
 * Input adapter: translates the text typed in the console into commands of the input
 * ports, and the views returned by the core into readable text.
 */
export class CliAdapter {
  constructor(
    private readonly useCases: CliUseCases,
    private readonly ownerName: string,
    private readonly sampleRooms: RegisterRoomCommand[],
  ) {}

  handle(command: string | undefined, options: CliOptions): CliResult {
    try {
      return { output: this.dispatch(command, options), exitCode: 0 };
    } catch (error) {
      if (error instanceof DomainError || error instanceof InputError) {
        return { output: `ERROR: ${error.message}`, exitCode: 1 };
      }
      throw error;
    }
  }

  private dispatch(command: string | undefined, o: CliOptions): string {
    switch (command) {
      case undefined:
      case 'help':
        return this.help();
      case 'register':
        return this.roomRegistered(
          this.useCases.registerRoom.registerRoom({
            name: required(o, 'name'),
            capacity: integer(o, 'capacity'),
          }),
        );
      case 'rooms':
        return this.roomList(this.useCases.getAgenda.listRooms());
      case 'reserve':
        return this.reservation(
          'Reserva registrada',
          this.useCases.reserveRoom.reserveRoom({
            roomName: required(o, 'room'),
            requesterName: required(o, 'name'),
            requesterEmail: required(o, 'email'),
            date: required(o, 'date'),
            startTime: required(o, 'start'),
            durationMinutes: integer(o, 'duration'),
          }),
        );
      case 'cancel':
        return this.reservation(
          'Reserva cancelada',
          this.useCases.cancelReservation.cancelReservation({ reservationId: required(o, 'id') }),
        );
      case 'agenda':
        return this.agenda(
          this.useCases.getAgenda.getAgenda({
            roomName: required(o, 'room'),
            date: required(o, 'date'),
          }),
        );
      case 'seed':
        return this.sampleRooms
          .map((room) => this.roomRegistered(this.useCases.registerRoom.registerRoom(room)))
          .join('\n\n');
      default:
        throw new InputError(`Comando desconocido "${command}". Use "help" para ver los comandos.`);
    }
  }

  private header(title: string): string {
    return [`RESERVAS DE SALAS DE ESTUDIO - ${this.ownerName}`, title, LINE].join('\n');
  }

  private help(): string {
    return [
      `Bienvenido, ${this.ownerName}, al sistema de reservas de salas de estudio.`,
      '',
      'Comandos:',
      '  register --name <sala> --capacity <n>                       Registrar sala',
      '  rooms                                                       Listar salas',
      '  reserve  --room <sala> --name <solicitante> --email <correo>',
      '           --date <AAAA-MM-DD> --start <HH:MM> --duration <minutos>   Reservar sala',
      '  cancel   --id <reserva>                                     Cancelar reserva',
      '  agenda   --room <sala> --date <AAAA-MM-DD>                  Consultar agenda',
      '  seed                                                        Registrar salas de ejemplo',
      '  adapters                                                    Ver adaptadores activos',
      '  shell                                                       Modo interactivo',
    ].join('\n');
  }

  private roomRegistered(room: RoomView): string {
    return [
      this.header('Registrar sala'),
      `Sala #${room.id} registrada: ${room.name} (capacidad ${room.capacity})`,
    ].join('\n');
  }

  private roomList(rooms: RoomView[]): string {
    const lines = [this.header('Salas registradas')];
    if (rooms.length === 0) lines.push('No hay salas registradas.');
    for (const r of rooms)
      lines.push(`#${r.id.padEnd(4)}${r.name.padEnd(24)}capacidad ${r.capacity}`);
    return lines.join('\n');
  }

  private reservation(title: string, r: ReservationView): string {
    return [
      this.header(title),
      `Reserva #${r.id} [${r.status === 'ACTIVE' ? 'ACTIVA' : 'CANCELADA'}]`,
      `  Sala:        ${r.roomName}`,
      `  Solicitante: ${r.requesterName} <${r.requesterEmail}>`,
      `  Fecha:       ${r.date}  ${r.startTime} - ${r.endTime} (${r.durationMinutes} min)`,
    ].join('\n');
  }

  private agenda(a: AgendaView): string {
    const lines = [
      this.header(
        `Agenda de ${a.room.name} - ${a.date} (atención ${a.openingTime} a ${a.closingTime}, máximo ${a.maxDurationHours} h por reserva)`,
      ),
    ];
    if (a.reservations.length === 0) lines.push('No hay reservas activas para ese día.');
    for (const r of a.reservations) {
      lines.push(
        `${r.startTime} - ${r.endTime}  #${r.id.padEnd(4)}${r.requesterName} <${r.requesterEmail}>`,
      );
    }
    lines.push(LINE, `${a.reservations.length} reservas activas`);
    return lines.join('\n');
  }
}

function required(options: CliOptions, name: string): string {
  const value = options[name]?.trim();
  if (!value) throw new InputError(`Falta la opción --${name}.`);
  return value;
}

function integer(options: CliOptions, name: string): number {
  const text = required(options, name);
  const value = Number(text);
  if (!Number.isFinite(value)) {
    throw new InputError(`La opción --${name} debe ser un número (recibido: "${text}").`);
  }
  return value;
}
