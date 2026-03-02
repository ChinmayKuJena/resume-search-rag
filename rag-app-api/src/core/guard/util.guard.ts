import { SetMetadata } from "@nestjs/common";
import { APP_ROLES } from "../constant/models";

export const ALLOW_ALL_KEY = 'allow_all';
export const AllowAll = () => SetMetadata(ALLOW_ALL_KEY, true);



export const ROLES_KEY = 'roles';

export const Roles = (...roles: APP_ROLES[]) =>
    SetMetadata(ROLES_KEY, roles);