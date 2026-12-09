/**
 * Oculta la parte local del correo. Nunca devuelve la dirección completa.
 * Si no hay una estructura reconocible, devuelve `***`.
 */
export function maskEmail(email: string): string {
  const trimmed = email.trim();
  const atIndex = trimmed.lastIndexOf("@");

  if (atIndex <= 0 || atIndex === trimmed.length - 1) {
    return "***";
  }

  const localPart = trimmed.slice(0, atIndex);
  const domain = trimmed.slice(atIndex + 1);

  if (localPart.length < 2) {
    return "***";
  }

  return `${localPart.slice(0, 1)}***@${domain}`;
}
