import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { Customer } from "./customer.entity.js";
import { CustomerAddress } from "./customer-address.entity.js";


@Module({
    imports: [TypeOrmModule.forFeature([Customer, CustomerAddress, ])],
    controllers: [],
    providers: [],
    exports: [],
})
export class CustAuthModule {}