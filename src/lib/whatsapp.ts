/**
 * Client minimale per Meta WhatsApp Business Cloud API.
 * I template vanno creati e approvati in Meta Business Manager; qui si inviano
 * per nome con parametri posizionali nel body.
 */

const GRAPH_API_VERSION = 'v21.0';

export interface SendTemplateResult {
  ok: boolean;
  error?: string;
}

export function isWhatsAppConfigured(): boolean {
  return Boolean(process.env.WHATSAPP_ACCESS_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID);
}

export async function sendWhatsAppTemplate(
  toPhoneE164: string,
  templateName: string,
  bodyParams: string[]
): Promise<SendTemplateResult> {
  const token = process.env.WHATSAPP_ACCESS_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  if (!token || !phoneNumberId) {
    return { ok: false, error: 'WhatsApp non configurato (WHATSAPP_ACCESS_TOKEN / WHATSAPP_PHONE_NUMBER_ID).' };
  }

  const url = `https://graph.facebook.com/${GRAPH_API_VERSION}/${phoneNumberId}/messages`;
  const payload = {
    messaging_product: 'whatsapp',
    to: toPhoneE164.replace(/[^+\d]/g, ''),
    type: 'template',
    template: {
      name: templateName,
      language: { code: process.env.WHATSAPP_TEMPLATE_LANGUAGE || 'it' },
      components: [
        {
          type: 'body',
          parameters: bodyParams.map((text) => ({ type: 'text', text })),
        },
      ],
    },
  };

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const body = await res.text();
      return { ok: false, error: `Meta API ${res.status}: ${body.slice(0, 500)}` };
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Errore di rete sconosciuto.' };
  }
}
