import {
  Controller,
  Get,
  Query,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
} from '@nestjs/common';
import { ContactService } from './contact.service.js';
import { CreateContactDto } from './dto/create-contact.dto.js';
import { ListContactDto } from './dto/list-contact.dto.js';
import { UpdateContactDto } from './dto/update-contact.dto.js';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guards.js';
import { RolesGuards } from '../guards/role.guard.js';
import { Role } from '../enums/role.emun.js';
import { Roles } from '../decorator/roles.decorator.js';

@ApiTags('Endpoints Contact')
@Controller('contact')
export class ContactController {
  constructor(private readonly contactService: ContactService) {}

  @ApiOperation({ summary: 'Envios de mensajes' })
  @Post()
  create(@Body() createContactDto: CreateContactDto) {
    return this.contactService.create(createContactDto);
  }

  @UseGuards(JwtAuthGuard, RolesGuards)
  @ApiBearerAuth('JWT')
  @Roles(Role.Dev)
  @ApiOperation({ summary: 'Listar contactos por página' })
  @ApiOkResponse({
    description: 'Devuelve items y nextCursor. nextCursor es null al terminar.',
  })
  @Get()
  findAll(@Query() query: ListContactDto) {
    return this.contactService.findAll(query);
  }

  @UseGuards(JwtAuthGuard, RolesGuards)
  @ApiBearerAuth('JWT')
  @Roles(Role.Dev)
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.contactService.findOne(+id);
  }

  @UseGuards(JwtAuthGuard, RolesGuards)
  @ApiBearerAuth('JWT')
  @Roles(Role.Dev)
  @Patch(':id')
  update(@Param('id') id: string, @Body() updateContactDto: UpdateContactDto) {
    return this.contactService.update(+id, updateContactDto);
  }

  @UseGuards(JwtAuthGuard, RolesGuards)
  @ApiBearerAuth('JWT')
  @Roles(Role.Dev)
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.contactService.remove(+id);
  }
}
