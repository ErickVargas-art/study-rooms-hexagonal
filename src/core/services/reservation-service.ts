import {
  CLOSING_HOUR,
  formatTime,
  MAX_DURATION_HOURS,
  OPENING_HOUR,
  parseDate,
  Reservation,
  ReservationNotFoundError,
  RoomNotFoundError,
  type Notification,
  type Room,
} from '../domain/index.js';
import type {
  AgendaQuery,
  AgendaView,
  CancelReservationCommand,
  CancelReservationUseCase,
  GetAgendaUseCase,
  ReservationView,
  ReserveRoomCommand,
  ReserveRoomUseCase,
  RoomView,
} from '../ports/in/index.js';
import type { Clock, Notifier, ReservationRepository, RoomRepository } from '../ports/out/index.js';
import { toReservationView, toRoomView } from './views.js';

/**
 * Application service that implements use cases 2, 3 and 4. It only depends on output
 * ports, so the same code works with any repository, notifier or clock adapter.
 */
export class ReservationService
  implements ReserveRoomUseCase, CancelReservationUseCase, GetAgendaUseCase
{
  constructor(
    private readonly rooms: RoomRepository,
    private readonly reservations: ReservationRepository,
    private readonly notifier: Notifier,
    private readonly clock: Clock,
  ) {}

  reserveRoom(command: ReserveRoomCommand): ReservationView {
    const room = this.requireRoom(command.roomName);
    const reservation = Reservation.create(
      { id: this.reservations.nextReservationId(), roomId: room.id, ...command },
      this.clock.now(),
    );
    reservation.ensureDoesNotOverlap(
      this.reservations.findActiveReservations(room.id, reservation.date),
    );
    this.reservations.saveReservation(reservation);

    const view = toReservationView(reservation, room);
    this.notifier.notify(this.notification('RESERVATION_CONFIRMED', view));
    return view;
  }

  cancelReservation(command: CancelReservationCommand): ReservationView {
    const reservation = this.reservations.findReservationById(command.reservationId.trim());
    if (!reservation) {
      throw new ReservationNotFoundError(`No existe la reserva #${command.reservationId}.`);
    }
    reservation.cancel();
    this.reservations.saveReservation(reservation);

    const room = this.rooms.findRoomById(reservation.roomId) as Room;
    const view = toReservationView(reservation, room);
    this.notifier.notify(this.notification('RESERVATION_CANCELLED', view));
    return view;
  }

  getAgenda(query: AgendaQuery): AgendaView {
    const room = this.requireRoom(query.roomName);
    const date = parseDate(query.date);
    return {
      room: toRoomView(room),
      date,
      openingTime: formatTime(OPENING_HOUR * 60),
      closingTime: formatTime(CLOSING_HOUR * 60),
      maxDurationHours: MAX_DURATION_HOURS,
      reservations: this.reservations
        .findActiveReservations(room.id, date)
        .sort((a, b) => a.startMinutes - b.startMinutes)
        .map((r) => toReservationView(r, room)),
    };
  }

  listRooms(): RoomView[] {
    return this.rooms.findAllRooms().map(toRoomView);
  }

  private requireRoom(name: string): Room {
    const room = this.rooms.findRoomByName(name);
    if (!room) throw new RoomNotFoundError(`No existe la sala "${name}".`);
    return room;
  }

  private notification(kind: Notification['kind'], r: ReservationView): Notification {
    const when = `${r.date} de ${r.startTime} a ${r.endTime}`;
    const confirmed = kind === 'RESERVATION_CONFIRMED';
    return {
      kind,
      recipientName: r.requesterName,
      recipientEmail: r.requesterEmail,
      subject: confirmed ? `Reserva #${r.id} confirmada` : `Reserva #${r.id} cancelada`,
      body: confirmed
        ? `Hola ${r.requesterName}, tu reserva de la ${r.roomName} para el ${when} está confirmada.`
        : `Hola ${r.requesterName}, tu reserva de la ${r.roomName} para el ${when} fue cancelada.`,
    };
  }
}
