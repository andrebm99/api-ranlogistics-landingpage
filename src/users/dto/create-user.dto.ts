import { ApiProperty } from "@nestjs/swagger";
import { IsEmail, IsNotEmpty, IsPhoneNumber, IsString, Matches, MaxLength, MinLength } from "class-validator";


export class CreateUserDto {
    
    @ApiProperty({ required: true })
    @IsNotEmpty()
    @MinLength(6, {message: 'Debe contener almenos 6 caracteres'})
    @MaxLength(15, {message: 'Máximo 15 caracteres'})
    @IsString()
    username: string;

    @ApiProperty({ required: true })
    @IsNotEmpty()
    @IsString()
    fullname: string;

    @ApiProperty({ required: true })
    @IsString()
    @IsNotEmpty()
    @IsEmail({}, {message: 'Debe ingresar una dirección email válida'})
    email: string;

    @ApiProperty({ required: true })
    @IsString()
    @IsPhoneNumber('PE', {
        message: 'Debe ser un teléfono válido de Perú',
    })
    phone: string;

    @ApiProperty({ required: true })
    @IsString()
    role: string

    @ApiProperty({ required: true })
    @IsString()
    @MinLength(8, {message: 'La contraseña es muy corta'})
    @MaxLength(20, {message: 'Máximo 20 caracteres'})
    @Matches(/((?=.*\d)|(?=.*\W+))(?![.\n])(?=.*[A-Z])(?=.*[a-z]).*$/, {message: 'La contraseña es demasiado debil.'})
    password!: string;
}
