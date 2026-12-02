import { InvalidRequesterError } from './errors.js';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Value object: the person who requests a reservation. */
export class Requester {
  private constructor(
    readonly name: string,
    readonly email: string,
  ) {}

  static create(name: string, email: string): Requester {
    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();
    if (cleanName.length === 0) {
      throw new InvalidRequesterError('El nombre del solicitante no puede estar vacío.');
    }
    if (!EMAIL_PATTERN.test(cleanEmail)) {
      throw new InvalidRequesterError(`El correo "${email}" no es válido.`);
    }
    return new Requester(cleanName, cleanEmail);
  }
}
