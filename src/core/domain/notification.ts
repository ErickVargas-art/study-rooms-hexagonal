/** Message sent to the requester when a reservation is confirmed or cancelled. */
export interface Notification {
  kind: 'RESERVATION_CONFIRMED' | 'RESERVATION_CANCELLED';
  recipientName: string;
  recipientEmail: string;
  subject: string;
  body: string;
}
