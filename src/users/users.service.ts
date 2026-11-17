import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { CreateUserDto } from './dto/create-user.dto.js';
import { UpdateUserDto } from './dto/update-user.dto.js';
import { randomUUID } from 'crypto';

import * as bcrypt from 'bcrypt';
import { dynamodb } from '../aws-config/dynamoDB_ranlogistics.js';
import { DeleteCommand, GetCommand, PutCommand, UpdateCommand } from '@aws-sdk/lib-dynamodb';
import { QueryCommand, ScanCommand } from '@aws-sdk/lib-dynamodb';

@Injectable()
export class UsersService {

  private readonly tblUsers =  process.env.TABLE_USERS;

  private getTblUsers(): string {
    if(!this.tblUsers){
      throw new InternalServerErrorException('La tabla usuarios no fue encontrada');
    }

    return this.tblUsers; 
  }

  async create(createUserDto: CreateUserDto) {
    const id = randomUUID();
    const count_sesion = 5;

    if(!createUserDto.password) {
      throw new Error('Debe ingresar su contraseña')
    }

    const password_encrypt = await bcrypt.hash(
      createUserDto.password,
      count_sesion,
    ); 

    const user = {
      id,
      fullname: createUserDto.fullname,
      email: createUserDto.email,
      phone: createUserDto.phone,
      role: createUserDto.role,
      password: password_encrypt,
      loginAt: new Date().toISOString(),
    }

    try{
      await dynamodb.send(
        new PutCommand({
          TableName: this.getTblUsers(),
          Item: user
        }),
      ); 
    } catch(error){
      console.error('DB ERROR: ', error);
      throw new InternalServerErrorException(
        'Error al guardar el usuario en la base de datos'
      ); 
    }

    return user;
  }

  async findAll() {
    try{
      const allUsers = await dynamodb.send(
        new ScanCommand({
          TableName: this.getTblUsers(),
        })
      );

      return allUsers.Items ?? [];
    } catch(error) {
      console.error('DB ERROR: ', error);
      throw new InternalServerErrorException(
        'Error al listar todos los usuarios registrados.',
      );
    }
  }

  async findOneByID(id: string) {
    const search_id = await dynamodb.send(
      new GetCommand({
        TableName: this.getTblUsers(),
        Key: { id },
      }),
    ); 

    return search_id.Item ?? null; 
  }

  async findOneByEMAIL(email: string) {
    const search_email = await dynamodb.send(
      new QueryCommand({
        TableName: this.getTblUsers(),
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

    return search_email.Items?.[0] ?? null
  }

  async update(id: string, updateUserDto: UpdateUserDto) {
    const array_expression: string[] = [];

    const values: Record<string, any> = {};
    const names: Record<string, string> = {};

    const salt_rounds = 10;

    const update_user = ['username', 'fullname','email', 'phone', 'role', 'password'];

    let encrypt_password_actualizacion: string | undefined;

    if (updateUserDto.password) {
      encrypt_password_actualizacion = await bcrypt.hash(
        updateUserDto.password,
        salt_rounds,
      );
    }

    for (const up_user of update_user) {
      let value = updateUserDto[up_user as keyof UpdateUserDto];

      if(up_user === 'password' && encrypt_password_actualizacion){
        value = encrypt_password_actualizacion; 
      }

      if(up_user === 'email' && value === ''){
        continue; 
      }

      if (value !== undefined) {
        array_expression.push(`#${up_user} = :${up_user}`);
        values[`:${up_user}`] = value;
        names[`#${up_user}`] = up_user;
      }
    }

    if (array_expression.length === 0) return null;

    try {
      const resulAct_user = await dynamodb.send(
        new UpdateCommand({
          TableName: this.getTblUsers(),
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
        TableName: this.getTblUsers(),
        Key: { id }
      })
    )
    return { delete: true }; 
  }
}
