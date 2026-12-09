import { ScanCommand } from '@aws-sdk/lib-dynamodb';
import { ConfigService } from '@nestjs/config';
import { afterEach, beforeEach, vi } from 'vitest';
import { dynamodb } from '../aws-config/dynamoDB_ranlogistics.js';
import { ContactService } from './contact.service.js';

describe('ContactService.findAll', () => {
  let service: ContactService;

  beforeEach(() => {
    vi.stubEnv('TABLE_CONTACT', 'test-contactos');
    service = new ContactService(new ConfigService({ API_RESEND: 'test-key' }));
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it('devuelve una página y usa el cursor para continuar', async () => {
    const cursor = 'd57d7369-b543-46a9-b864-bdab4d73ed2f';
    const contacto = { id: cursor, full_name: 'Ana Díaz' };
    const send = vi
      .spyOn(dynamodb, 'send')
      .mockResolvedValueOnce({
        Items: [contacto],
        LastEvaluatedKey: { id: cursor },
      })
      .mockResolvedValueOnce({});

    await expect(service.findAll({ limit: 1 })).resolves.toEqual({
      items: [contacto],
      nextCursor: cursor,
    });
    await expect(service.findAll({ limit: 1, cursor })).resolves.toEqual({
      items: [],
      nextCursor: null,
    });

    const [command] = send.mock.calls[1] as [ScanCommand];
    expect(command.input).toMatchObject({
      TableName: 'test-contactos',
      Limit: 1,
      ExclusiveStartKey: { id: cursor },
    });
  });
});
