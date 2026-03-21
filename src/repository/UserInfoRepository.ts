import { AppDataSource } from "../lib/database";
import { UserInfo } from "../entity/UserInfo";

export const getUserInfoRepository = () => {
  return AppDataSource.getRepository(UserInfo);
};
