const GRAPH_API_URL = 'https://graph.facebook.com/v20.0';

export interface TemplateParam {
  type: 'static' | 'contact_field';
  value?: string;       // for static type
  field?: string;       // for contact_field type (e.g., "name", "phone", or custom variable key)
}

export interface TemplateParamsConfig {
  headerParams?: TemplateParam[];
  bodyParams?: TemplateParam[];
}

export interface ContactVariables {
  name?: string;
  phone?: string;
  [key: string]: string | undefined;
}

function resolveParam(param: TemplateParam, contact: ContactVariables): string {
  if (param.type === 'static') return param.value ?? '';
  const field = param.field ?? '';
  return contact[field] ?? '';
}

function buildComponents(
  config: TemplateParamsConfig,
  contact: ContactVariables
): object[] {
  const components: object[] = [];

  if (config.headerParams?.length) {
    components.push({
      type: 'header',
      parameters: config.headerParams.map((p) => ({
        type: 'text',
        text: resolveParam(p, contact),
      })),
    });
  }

  if (config.bodyParams?.length) {
    components.push({
      type: 'body',
      parameters: config.bodyParams.map((p) => ({
        type: 'text',
        text: resolveParam(p, contact),
      })),
    });
  }

  return components;
}

export async function sendTemplateMessage({
  to,
  templateName,
  languageCode,
  paramsConfig,
  contact,
}: {
  to: string;
  templateName: string;
  languageCode: string;
  paramsConfig?: TemplateParamsConfig;
  contact: ContactVariables;
}): Promise<{ messageId: string }> {
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN;

  if (!phoneNumberId || !accessToken) {
    throw new Error('WHATSAPP_PHONE_NUMBER_ID and WHATSAPP_ACCESS_TOKEN must be set in .env');
  }

  const components = paramsConfig ? buildComponents(paramsConfig, contact) : [];

  const body = {
    messaging_product: 'whatsapp',
    recipient_type: 'individual',
    to,
    type: 'template',
    template: {
      name: templateName,
      language: { code: languageCode },
      components,
    },
  };

  const res = await fetch(`${GRAPH_API_URL}/${phoneNumberId}/messages`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });

  const data = await res.json();

  if (!res.ok) {
    const errMsg = data?.error?.message ?? `HTTP ${res.status}`;
    throw new Error(`WhatsApp API error: ${errMsg}`);
  }

  return { messageId: data.messages?.[0]?.id ?? '' };
}

export async function getTemplates(): Promise<object[]> {
  const wabaId = process.env.WHATSAPP_BUSINESS_ACCOUNT_ID;
  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN;

  if (!wabaId || !accessToken) return [];

  const res = await fetch(
    `${GRAPH_API_URL}/${wabaId}/message_templates?fields=name,status,language,components&limit=100`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
      next: { revalidate: 300 },
    }
  );

  if (!res.ok) return [];
  const data = await res.json();
  return data.data ?? [];
}
