import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt/dist/jwt.service';
import { ServiceHelper } from 'src/core/helpers/db.helpers';
import { DataSource } from 'typeorm';

@Injectable()
export class UsersModuleService {
    constructor(
        private _db: DataSource,
        private _jwtService: JwtService,
    ) { }

    async manageUsers(payload: any, userInfo?: any): Promise<any> {
        const dbResult = await ServiceHelper.executeFunction(
            this._db,
            'func_manage_user',
            { payload }
        );
        return ServiceHelper.dbFunctionToResult(dbResult);
    }

    async login(payload: any): Promise<any> {
        const claims = (await this.verifyUser(payload)).data;
        const returnPayload = {
            claims,
            token: this._jwtService.sign(claims, { expiresIn: '2h' }),
        };
        return returnPayload;
    }

    private async verifyUser(payload: any) {
        const dbResult = await ServiceHelper.executeFunction(
            this._db,
            'func_login',
            [payload]
        );
        return ServiceHelper.dbFunctionToResult(dbResult);

    }
}
