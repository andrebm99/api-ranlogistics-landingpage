import { Injectable, InternalServerErrorException } from '@nestjs/common';

import { dynamodb } from '../aws-config/dynamoDB_ranlogistics.js';
import {
  DeleteCommand,
  GetCommand,
  PutCommand,
  UpdateCommand,
} from '@aws-sdk/lib-dynamodb';
import { randomUUID } from 'crypto';

import * as bcrypt from 'bcrypt';
import { QueryCommand, ScanCommand } from '@aws-sdk/lib-dynamodb';
import { CreateUserDto } from './dto/create-user.dto.js';
import { UpdateUserDto } from './dto/update-user.dto.js';
import { Resend } from 'resend';
import { ConfigService } from '@nestjs/config';
@Injectable()
export class UsersService {
  private readonly tableUsers = process.env.TABLE_USERS;
  private readonly resend: Resend;

  constructor(private readonly config: ConfigService) {
    this.resend = new Resend(this.config.get<string>(`API_RESEND`));
  }

  private getTableUsers(): string {
    if (!this.tableUsers) {
      throw new InternalServerErrorException('TABLA USUARIOS NO ENCONTRADA');
    }
    return this.tableUsers;
  }

  async create(createUserDto: CreateUserDto) {
    const id = randomUUID();
    const count_sesion = 5;

    if (!createUserDto.pass) {
      throw new Error('Debe ingresar la contraseña');
    }

    const encrypt_pass = await bcrypt.hash(
      createUserDto.pass,
      count_sesion,
    );

    const cliente = {
      id,
      first_name: createUserDto.first_name,
      last_name: createUserDto.last_name,
      username: createUserDto.username,
      dni: createUserDto.dni,
      email: createUserDto.email,
      phone: createUserDto.phone,
      position: createUserDto.position,
      role: createUserDto.role,
      pass: encrypt_pass,
      loginAt: new Date().toISOString(),
    };

    try {
      await dynamodb.send(
        new PutCommand({
          TableName: this.getTableUsers(),
          Item: cliente,
        }),
      );
    } catch (error) {
      console.error('Error DynamoDB: ', error);
      throw new InternalServerErrorException(
        'Error al guardar en la tabla usuarios.',
      );
    }

    try {
      await this.resend.emails.send({
        from: 'RAN Logistics <onboarding@resend.dev>',
        to: [createUserDto.email],
        subject: `Nuevo usuario registrado ${createUserDto.username}`,
        html: `
      <!DOCTYPE html>
      <html lang="es">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>RAN Logistics S.A.C.</title>
      </head>

      <body style="margin:0;padding:0;background:#f5f8fc;font-family:Arial,Helvetica,sans-serif;color:#334155;">

        <table width="100%" cellpadding="0" cellspacing="0" role="presentation"
          style="background:#f5f8fc;padding:32px 16px;">
          <tr>
            <td align="center">

              <table width="100%" cellpadding="0" cellspacing="0" role="presentation"
                style="max-width:620px;background:#ffffff;border-radius:16px;overflow:hidden;">

                <tr>
                  <td style="background:#0b2239;padding:30px 32px;">
                    <div style="font-size:25px;font-weight:bold;color:#ffffff;">
                      RAN <span style="color:#f9844a;">LOGISTICS</span>
                    </div>

                    <div style="margin-top:8px;color:#cbd5e1;font-size:12px;letter-spacing:1px;">
                      OPERADOR LOGÍSTICO INTEGRAL
                    </div>
                  </td>
                </tr>

                <tr>
                  <td style="height:5px;background:#f9844a;"></td>
                </tr>

                <tr>
                  <td style="padding:34px 32px;">

                    <div style="color:#f9844a;font-size:12px;font-weight:bold;letter-spacing:1px;margin-bottom:10px;">
                      NOTIFICACIÓN WEB
                    </div>

                    <h1 style="margin:0;color:#0b3d91;font-size:25px;">
                      Nuevo usuario registrado en RAN Logistics
                    </h1>

                    <p style="margin:14px 0 28px;color:#64748b;font-size:14px;line-height:1.7;">
                      Se registró un nuevo usuario con éxito en RAN Logistics.
                    </p>

                    <h2 style="margin:0 0 14px;padding-bottom:12px;border-bottom:1px solid #e2e8f0;color:#0b2239;font-size:17px;">
                      Datos registrados del usuario
                    </h2>

                    <table width="100%" cellpadding="0" cellspacing="0" role="presentation"
                      style="font-size:14px;line-height:1.5;">

                      <tr>
                        <td width="125" style="padding:9px 0;color:#64748b;font-weight:bold;">Nombre completo</td>
                        <td style="padding:9px 0;color:#1e293b;">
                          ${createUserDto.first_name} ${" "} ${createUserDto.last_name} 
                        </td>
                      </tr>

                      <tr>
                        <td style="padding:9px 0;color:#64748b;font-weight:bold;">DNI</td>
                        <td style="padding:9px 0;color:#1e293b;">
                          ${createUserDto.dni}
                        </td>
                      </tr>

                      <tr>
                        <td style="padding:9px 0;color:#64748b;font-weight:bold;">Email</td>
                        <td style="padding:9px 0;color:#1e293b;">
                          ${createUserDto.email || 'No ingresado'}
                        </td>
                      </tr>

                      <tr>
                        <td style="padding:9px 0;color:#64748b;font-weight:bold;">Teléfono</td>
                        <td style="padding:9px 0;color:#1e293b;">
                          ${createUserDto.phone || 'No ingresado'}
                        </td>
                      </tr>

                      <tr>
                        <td style="padding:9px 0;color:#64748b;font-weight:bold;">Cargo</td>
                        <td style="padding:9px 0;color:#1e293b;">
                          ${createUserDto.position || 'Cargo no especificado'}
                        </td>
                      </tr>

                      <tr>
                        <td style="padding:9px 0;color:#64748b;font-weight:bold;">Rol asignado</td>
                        <td style="padding:9px 0;color:#1e293b;">
                          ${createUserDto.role || 'No se le asignó el rol'}
                        </td>
                      </tr>

                    </table>
                  </td>
                </tr>

                <tr>
                  <td style="background:#f8fafc;border-top:1px solid #e2e8f0;padding:24px 32px;text-align:center;">
                    <p style="margin:0 0 8px;color:#64748b;font-size:12px;">
                      Este correo fue generado automáticamente desde
                      <a href="https://ranlogistics.pe"
                        style="color:#0b3d91;text-decoration:none;font-weight:bold;">
                        ranlogistics.pe
                      </a>
                    </p>

                    <p style="margin:0;color:#94a3b8;font-size:11px;">
                      RAN Logistics · Operador logístico integral
                    </p>
                  </td>
                </tr>

              </table>

            </td>
          </tr>
        </table>

      </body>
      </html>
    `,
      });
    } catch (error) {
      console.error('Error Resend:', error);

      throw new InternalServerErrorException(
        'Error al enviar correo electrónico.',
      );
    }

    return cliente;
  }

  async findAll() {
    try {
      const listUsers = await dynamodb.send(
        new ScanCommand({
          TableName: this.getTableUsers(),
        }),
      );

      return listUsers.Items ?? [];
    } catch (error) {
      console.error('ERROR DynamoDB: ', error);
      throw new InternalServerErrorException(
        'Error al listar usuarios registrados',
      );
    }
  }

  async findOneById(id: string){
    const result = await dynamodb.send(
      new GetCommand({
        TableName: this.getTableUsers(),
        Key: { id },
      }),
    );

    return result.Item ?? null;
  }

  async findOneByEmail(email: string){
    const result = await dynamodb.send(
      new QueryCommand({
        TableName: this.getTableUsers(),
        IndexName: 'email-index',
        KeyConditionExpression: '#email = :email',
        ExpressionAttributeNames: {
          '#email': 'email',
        },
        ExpressionAttributeValues: {
          ':email': email, 
        },
        Limit: 1,
      }),
    );

    return result.Items?.[0] ?? null;
  }


  async update(id: string, updateUserDto: UpdateUserDto) {
    const array_expression: string[] = [];

    const values: Record<string, any> = {};
    const names: Record<string, string> = {};

    const salt_rounds = 10;

    const camposActualizar: (keyof UpdateUserDto)[] = ['first_name', 'last_name', 'username', 'dni', 'email', 'phone', 'position', 'role', 'pass'];

    let encrypt_password_actualizacion: string | undefined;

    if (updateUserDto.pass) {
      encrypt_password_actualizacion = await bcrypt.hash(
        updateUserDto.pass,
        salt_rounds,
      );
    }

    for (const actualizar of camposActualizar) {
      let value = updateUserDto[actualizar];

      if(actualizar === 'pass' && encrypt_password_actualizacion){
        value = encrypt_password_actualizacion; 
      }

      if(actualizar === 'email' && value === ''){
        continue; 
      }

      if (value !== undefined) {
        array_expression.push(`#${actualizar} = :${actualizar}`);
        values[`:${actualizar}`] = value;
        names[`#${actualizar}`] = actualizar;
      }
    }

    if (array_expression.length === 0) return null;

    try {
      const resulAct_user = await dynamodb.send(
        new UpdateCommand({
          TableName: this.getTableUsers(),
          Key: { id },
          UpdateExpression: `SET ${array_expression.join(', ')}`,
          ExpressionAttributeNames: names,
          ExpressionAttributeValues: values,
          ReturnValues: 'ALL_NEW',
        }),
      );

      return resulAct_user.Attributes;
    } catch (error) {
      console.error(`Error de Actualización: `, error);
      throw new InternalServerErrorException(`Error al actualizar usuario`);
    }
  }

  async remove(id: string) {
    await dynamodb.send(
      new DeleteCommand({
        TableName: this.getTableUsers(),
        Key: { id },
      }),
    );
    return { delete: true };
  }
}