import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

// รับ ID token จาก provider
export class IdTokenLoginDto {
  @ApiProperty({
    description: 'ID token from Google Sign-In or Microsoft Entra ID',
  })
  @IsString()
  @IsNotEmpty()
  idToken: string;
}
