import { IsEnum, IsNotEmpty, IsNumber, IsString, IsUUID, Min } from 'class-validator';
import { CurrencyType } from '../../accounts/account.entity';

export class TransferDto {
  @IsNotEmpty()
  @IsString()
  @IsUUID()
  recipientUserId: string;

  @IsNotEmpty()
  @IsEnum(CurrencyType)
  currency: CurrencyType;

  @IsNotEmpty()
  @IsNumber()
  @Min(0.01)
  amount: number;
}
