import { Controller, Get, Post, Query, UploadedFile, UseInterceptors } from '@nestjs/common';
import { ResumesService } from './services/resumes.service';
import { Roles } from 'src/core/guard/util.guard';
import { APP_ROLES } from 'src/core/constant/models';
import { FileInterceptor } from '@nestjs/platform-express';
import CurrentUser from 'src/core/helpers/current-user.decorator';
import type { Express } from 'express';

@Controller('resumes')
export class ResumesController {
  constructor(private readonly resumesService: ResumesService) { }

  @Post('upload')
  @Roles(APP_ROLES.USER)
  @UseInterceptors(FileInterceptor('file'))
  async uploadResume(
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser() user: any
  ) {
    // role
    return this.resumesService.uploadResume(file, user.user_id, user.user_name);
  }

  @Get('search')
  @Roles(APP_ROLES.USER, APP_ROLES.ADMIN)
  async searchResumes(
    @Query('q') query: string,
    @Query('limit') limit?: number,
    @CurrentUser() user?: any
  ) {
    // Users can only search their own resumes, admins can search all
    const userId = user.role_id === APP_ROLES.ADMIN ? undefined : user.user_id;
    return this.resumesService.searchResumes(
      query,
      userId,
      limit ? parseInt(limit.toString()) : 10
    );
  }

}
