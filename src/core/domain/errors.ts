/** Base class for every business rule violation. */
export class DomainError extends Error {
  constructor(message: string) {
    super(message);
    this.name = new.target.name;
  }
}

export class InvalidRoomError extends DomainError {}
export class DuplicateRoomNameError extends DomainError {}
export class RoomNotFoundError extends DomainError {}
export class InvalidRequesterError extends DomainError {}
export class InvalidDateTimeError extends DomainError {}
export class OutsideBusinessHoursError extends DomainError {}
export class InvalidDurationError extends DomainError {}
export class OverlappingReservationError extends DomainError {}
export class PastReservationError extends DomainError {}
export class ReservationNotFoundError extends DomainError {}
export class ReservationNotActiveError extends DomainError {}
