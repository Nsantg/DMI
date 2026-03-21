import { AppDataSource } from "../lib/database";
import { User } from "../entity/User";

export const getUserRepository = () => {
  return AppDataSource.getRepository(User);
};
