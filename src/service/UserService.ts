import { getUserRepository } from "../repository/UserRepository";
import { User } from "../entity/User";
import { UserRole } from "../entity/Role";
import { UserInfo } from "../entity/UserInfo";
import * as bcrypt from "bcryptjs";

export interface CreateUserDTO {
  email: string;
  password: string;
  name: string;
  lastName: string;
  cellphone?: string;
}

export interface LoginDTO {
  email: string;
  password: string;
}

export class UserService {
  async update(
    id: string,
    data: { name: string; lastName: string; email: string; cellphone?: string; password?: string }
  ): Promise<boolean> {
    const userRepo = getUserRepository();
    const user = await userRepo.findOne({ where: { id }, relations: ["userInfo"] });
    if (!user) return false;
    user.email = data.email;
    if (data.password) {
      user.password = await bcrypt.hash(data.password, 10);
    }
    if (user.userInfo) {
      user.userInfo.name = data.name;
      user.userInfo.lastName = data.lastName;
      user.userInfo.cellphone = data.cellphone;
    } else {
      user.userInfo = new UserInfo();
      user.userInfo.name = data.name;
      user.userInfo.lastName = data.lastName;
      user.userInfo.cellphone = data.cellphone;
    }
    await userRepo.save(user);
    return true;
  }
  async findByEmail(email: string): Promise<User | null> {
    const user = await getUserRepository().findOne({
      where: { email },
      relations: ["userInfo"],
    });
    
    return user || null;
  }

  async findById(id: string): Promise<User | null> {
    const user = await getUserRepository().findOne({
      where: { id },
      relations: ["userInfo"],
    });
    
    return user || null;
  }

  async create(userData: CreateUserDTO): Promise<User> {
    const hashedPassword = await bcrypt.hash(userData.password, 10);

    const user = new User();
    user.email = userData.email;
    user.password = hashedPassword;
    user.role = UserRole.EMPLOYEE;

    // Create user info
    const userInfo = new UserInfo();
    userInfo.name = userData.name;
    userInfo.lastName = userData.lastName;
    userInfo.cellphone = userData.cellphone;

    user.userInfo = userInfo;

    const savedUser = await getUserRepository().save(user);

    return savedUser;
  }

  async validatePassword(user: User, password: string): Promise<boolean> {
    return bcrypt.compare(password, user.password);
  }

  async getAllUsers(): Promise<User[]> {
    const users = await getUserRepository().find({
      order: { createdAt: "DESC" },
      relations: ["userInfo"],
    });
    
    return users;
  }

  async delete(id: string): Promise<boolean> {
    const userRepo = getUserRepository();
    const user = await userRepo.findOne({ where: { id }, relations: ["userInfo"] });
    if (!user) return false;
    if (user.deleted) return false;

    // Soft delete: marcar como eliminado sin borrar físicamente
    user.deleted = true;
    user.deletedAt = new Date();
    await userRepo.save(user);
    return true;
  }

  async restore(id: string): Promise<User | null> {
    const userRepo = getUserRepository();
    const user = await userRepo.findOne({ where: { id }, relations: ["userInfo"] });
    if (!user) return null;
    if (!user.deleted) return null; // ya activo → retorna null para indicar bad request
    user.deleted = false;
    user.deletedAt = undefined;
    return userRepo.save(user);
  }

  async updatePassword(id: string, hashedPassword: string): Promise<boolean> {
    const userRepo = getUserRepository();
    const user = await userRepo.findOne({ where: { id } });
    if (!user) return false;
    user.password = hashedPassword;
    await userRepo.save(user);
    return true;
  }
}

export const userService = new UserService();
