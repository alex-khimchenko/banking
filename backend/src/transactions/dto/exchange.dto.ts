import { IsEnum, IsNotEmpty, IsNumber, Min } from 'class-validator';
import { CurrencyType } from '../../accounts/account.entity';

export class ExchangeDto {
  @IsNotEmpty()
  @IsEnum(CurrencyType)
  fromCurrency: CurrencyType;

  @IsNotEmpty()
  @IsEnum(CurrencyType)
  toCurrency: CurrencyType;

  @IsNotEmpty()
  @IsNumber()
  @Min(0.01)
  amount: number;
}
