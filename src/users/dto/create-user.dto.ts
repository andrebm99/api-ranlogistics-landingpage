import { IsEmail, IsNotEmpty, IsPhoneNumber, IsString, Matches, MaxLength, MinLength } from "class-validator";
import { ApiProperty } from "@nestjs/swagger";

export class CreateUserDto {

    @ApiProperty({ required: true })
    @IsString()
    @IsNotEmpty()
    first_name!: string;

    @ApiProperty({ required: true })
    @IsString()
    @IsNotEmpty()
    last_name!: string;

    @ApiProperty({ required: true })
    @IsString()
    @IsNotEmpty()
    @MinLength(6, {message: 'El usuario debe tener almenos 6 caracteres'})
    @MaxLength(20, {message: 'Máximo 20 caracteres'})
    username!: string;

    @ApiProperty({ required: true })
    @IsString()
    @IsNotEmpty()
    @MinLength(8, {message: 'El DNI solo tiene 8 carácteres'}) 
    @MaxLength(8, {message: 'El DNI contiene máximo 8 carácteres'})
    dni!: string;

    @ApiProperty({ required: true })
    @IsString()
    @IsNotEmpty()
    @IsEmail({}, {message: 'Debe ser una dirección email válida'})
    email!: string;

    @ApiProperty({ required: true })
    @IsString()
    @IsPhoneNumber('PE', {
        message: 'Debe ser un teléfono válido de Perú',
    })
    phone!: string;

    @ApiProperty({ required: true })
    @IsString()
    position!: string;  

    @ApiProperty({ required: true })
    @IsString()
    role!: string;

    @ApiProperty({ required: true })
    @IsString()
    @MinLength(8, {message: 'La contraseña es muy corta'})
    @MaxLength(20, {message: 'Máximo 20 caracteres'})
    @Matches(/((?=.*\d)|(?=.*\W+))(?![.\n])(?=.*[A-Z])(?=.*[a-z]).*$/, {message: 'La contraseña es demasiado debil.'})
    pass!: string;
}