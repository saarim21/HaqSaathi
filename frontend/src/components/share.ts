// Share a text (spec 016 AC-12): the system share sheet where it exists (Android opens WhatsApp from there),
// else WhatsApp's own link with no phone number, so the user picks the contact. Nothing goes through our server.
export function waLink(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

export async function shareText(text: string): Promise<'shared' | 'whatsapp' | 'cancelled'> {
  const nav = navigator as Navigator & { share?: (d: { text: string }) => Promise<void> };
  if (nav.share) {
    try { await nav.share({ text }); return 'shared'; } catch { return 'cancelled'; }
  }
  window.open(waLink(text), '_blank', 'noopener');
  return 'whatsapp';
}
