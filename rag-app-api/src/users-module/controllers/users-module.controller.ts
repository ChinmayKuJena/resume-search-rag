import { BadRequestException, Body, Controller, Param, Patch, Post } from '@nestjs/common';
import { UsersModuleService } from '../services/users-module.service';
import { APP_TYPES } from 'src/core/constant/models';
import { AllowAll } from 'src/core/guard/util.guard';
import CurrentUser from 'src/core/helpers/current-user.decorator';

@Controller('users')
export class UsersModuleController {
  constructor(private readonly usersModuleService: UsersModuleService) { }

  @Post('auth/login')
  @AllowAll()
  async login(@Body() payload: any): Promise<any> {
    return this.usersModuleService.login({ ...payload, type: APP_TYPES.USER_PANEL });
  }

  @Post('register')
  @AllowAll()
  async registerUsers(@Body() body: any): Promise<any> {
    const { payload } = body;
    return this.usersModuleService.manageUsers({ ...payload, role_id: 2 }, null);
  }

  @Patch('update/:user_id')
  async updateUsers(
    @Body() body: any,
    @Param('user_id') userId: string,
    @CurrentUser() userInfo: any
  ): Promise<any> {
    if (userInfo.role_id !== 2 || userInfo.user_id.toString() !== userId) {
      throw new BadRequestException('Unauthorized access');
    }
    const { payload } = body;
    return this.usersModuleService.manageUsers(payload, userInfo);
  }
}
