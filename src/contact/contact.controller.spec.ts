import { vi } from 'vitest';
import { Test, TestingModule } from '@nestjs/testing';
import { ContactController } from './contact.controller.js';
import { ContactService } from './contact.service.js';

describe('ContactController', () => {
  let controller: ContactController;
  const findAll = vi.fn();

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ContactController],
      providers: [{ provide: ContactService, useValue: { findAll } }],
    }).compile();

    controller = module.get<ContactController>(ContactController);
  });

  it('envía la consulta de paginación al servicio', async () => {
    const query = { limit: 10 };
    const page = { items: [], nextCursor: null };
    findAll.mockResolvedValue(page);

    await expect(controller.findAll(query)).resolves.toEqual(page);
    expect(findAll).toHaveBeenCalledWith(query);
  });
});
