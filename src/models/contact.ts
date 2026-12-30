// A receipt means the server saved the message. Only the provider can confirm acceptance.
export const savedMessage = 'FlickMate saved your message. Delivery is unconfirmed. No need to resend.'

export function contactProgress(status: unknown, checks: number) {
  switch (status) {
    case 'accepted':
      return { message: 'The mail server accepted your message for FlickMate support.', poll: false }
    case 'failed':
      return { message: 'Your message could not be sent. Please try again.', poll: false }
    case 'retrying':
      return { message: 'Delivery is delayed. FlickMate will retry automatically.', poll: false }
    case 'queued':
      if (checks < 6) return { message: 'Sending your message to support…', poll: true }
  }
  return { message: savedMessage, poll: false }
}
