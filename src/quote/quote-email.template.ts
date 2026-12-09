import type { Quote } from './entities/quote.entity.js';

export function buildQuoteEmail(quote: Quote) {
  const tipo = quote.tipoSolicitud === 'cotizacion' ? 'Cotización' : 'Asesoría';
  const campos = [
    ['Referencia', quote.id],
    ['Nombre', `${quote.nombres} ${quote.apellidos}`],
    ['Correo', quote.email],
    ['Teléfono', quote.telefono],
    ['Empresa', quote.empresa],
    ['RUC', quote.ruc],
    ['Servicio', quote.servicio],
    ['Origen', quote.origen],
    ['Destino', quote.destino],
    ['Mercancía', quote.mercancia],
    ['Peso (kg)', quote.pesoKg],
    ['Volumen (m³)', quote.volumenM3],
  ] as const;

  return {
    subject: `Solicitud recibida · ${tipo} · ${quote.id}`,
    html: renderQuoteEmail(tipo, campos, quote.mensaje),
    text: [...campos, ['Mensaje', quote.mensaje] as const]
      .filter(([, valor]) => valor !== undefined)
      .map(([etiqueta, valor]) => `${etiqueta}: ${valor}`)
      .join('\n'),
  };
}

const htmlEntities: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

function escapeHtml(value: string | number): string {
  return String(value).replace(
    /[&<>"']/g,
    (character) => htmlEntities[character],
  );
}

function renderQuoteEmail(
  tipo: string,
  campos: ReadonlyArray<readonly [string, string | number | undefined]>,
  mensaje?: string,
): string {
  const titulo = escapeHtml(`Solicitud de ${tipo.toLowerCase()} recibida`);
  const filas = campos
    .map(([etiqueta, valor]) => {
      if (valor === undefined) return '';

      return `
        <tr>
          <th scope="row" width="125" style="padding:9px 12px 9px 0;color:#64748b;text-align:left;vertical-align:top;">
            ${escapeHtml(etiqueta)}
          </th>
          <td style="padding:9px 0;color:#1e293b;overflow-wrap:anywhere;">
            ${escapeHtml(valor)}
          </td>
        </tr>`;
    })
    .join('');

  const mensajeHtml = mensaje
    ? `
      <h2 style="margin:30px 0 14px;color:#0b2239;font-size:17px;">Tu mensaje</h2>
      <div style="background:#f5f8fc;border-left:4px solid #f9844a;border-radius:6px;padding:18px;line-height:1.8;overflow-wrap:anywhere;">
        ${escapeHtml(mensaje).replace(/\r\n?|\n/g, '<br>')}
      </div>`
    : '';

  return `
<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${titulo}</title>
</head>
<body style="margin:0;padding:0;background:#f5f8fc;font-family:Arial,Helvetica,sans-serif;color:#334155;">
  <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="background:#f5f8fc;">
    <tr>
      <td align="center" style="padding:32px 16px;">
        <table width="100%" cellpadding="0" cellspacing="0" role="presentation"
          style="max-width:620px;background:#ffffff;border-radius:16px;overflow:hidden;">
          <tr>
            <td style="background:#0b2239;padding:30px 32px;border-bottom:5px solid #f9844a;">
              <div style="font-size:25px;font-weight:bold;color:#ffffff;">
                RAN <span style="color:#f9844a;">LOGISTICS</span>
              </div>
              <div style="margin-top:8px;color:#cbd5e1;font-size:12px;letter-spacing:1px;">
                OPERADOR LOGÍSTICO INTEGRAL
              </div>
            </td>
          </tr>
          <tr>
            <td style="padding:34px 32px;">
              <h1 style="margin:0;color:#0b3d91;font-size:25px;">${titulo}</h1>
              <p style="margin:14px 0 28px;color:#64748b;font-size:14px;line-height:1.7;">
                Gracias por contactar a RAN Logistics. Recibimos tu solicitud y te compartimos su referencia y el resumen de los datos ingresados.
              </p>
              <h2 style="margin:0 0 14px;padding-bottom:12px;border-bottom:1px solid #e2e8f0;color:#0b2239;font-size:17px;">
                Resumen de tu solicitud
              </h2>
              <table width="100%" cellpadding="0" cellspacing="0" style="font-size:14px;line-height:1.5;">
                ${filas}
              </table>
              ${mensajeHtml}
            </td>
          </tr>
          <tr>
            <td style="background:#f8fafc;border-top:1px solid #e2e8f0;padding:24px 32px;text-align:center;">
              <p style="margin:0 0 8px;color:#64748b;font-size:12px;">
                Este correo se generó automáticamente desde
                <a href="https://ranlogistics.pe" style="color:#0b3d91;text-decoration:none;font-weight:bold;">ranlogistics.pe</a>.
              </p>
              <p style="margin:0;color:#64748b;font-size:11px;">RAN Logistics · Operador logístico integral</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}
