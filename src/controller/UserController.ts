
import { CreateUserDTO } from "../service/UserService";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { UserRole } from "../entity/Role";
import { UserInfo } from "../entity/UserInfo";
import { getServerSession } from "next-auth";
import { authOptions } from "../lib/auth";
import { assertActiveUser, UserDeletedError, sessionInvalidResponse } from "../lib/assertActiveUser";

export interface UserWithInfo {
  id: string;
  email: string;
  role: UserRole;
  userInfo?: UserInfo;
  createdAt: Date;
  updatedAt: Date;
}

const createUserSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  name: z.string().min(1),
  lastName: z.string().min(1),
  cellphone: z.string().optional(),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export class UserController {
  private async getUserService() {
    const { userService } = await import("../service/UserService");
    return userService;
  }

  async login(request: NextRequest): Promise<NextResponse> {
    try {
      const body = await request.json();
      const validatedData = loginSchema.parse(body);
      const userService = await this.getUserService();
      const user = await userService.findByEmail(validatedData.email);
      if (!user || user.deleted) {
        return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
      }
      const isValid = await userService.validatePassword(user, validatedData.password);
      if (!isValid) {
        return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
      }
      // Puedes retornar el usuario o un token aquí según tu lógica
      return NextResponse.json({
        id: user.id,
        email: user.email,
        role: user.role,
        userInfo: user.userInfo,
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return NextResponse.json(
          { error: "Validation error", details: error.errors },
          { status: 400 }
        );
      }
      return NextResponse.json(
        { error: "Internal server error" },
        { status: 500 }
      );
    }
  }

  async create(request: NextRequest): Promise<NextResponse> {
    try {
      // Validar sesión y rol ADMIN
      const session = await getServerSession(authOptions);
      if (!session || session.user.role !== UserRole.ADMIN) {
        return NextResponse.json(
          { error: "Forbidden: Only an ADMIN user can create users" },
          { status: 403 }
        );
      }

      await assertActiveUser(session.user.id);

      const userService = await this.getUserService();
      const body = await request.json();

      // If the payload includes "role", throw explicit validation error
      if ("role" in body) {
        return NextResponse.json(
          { error: "It is not allowed to assign the role from the payload" },
          { status: 400 }
        );
      }
      const validatedData = createUserSchema.parse(body);

      const existingUser = await userService.findByEmail(validatedData.email);
      if (existingUser) {
        return NextResponse.json(
          { error: "User already exists" },
          { status: 400 }
        );
      }

      // El rol siempre será EMPLOYEE, nunca desde el payload
      const user = await userService.create({
        ...validatedData,
      } as CreateUserDTO);

      return NextResponse.json(
        {
          id: user.id,
          email: user.email,
          role: user.role,
          userInfo: user.userInfo,
        },
        { status: 201 }
      );
    } catch (error) {
      if (error instanceof UserDeletedError) {
        return sessionInvalidResponse();
      }
      if (error instanceof z.ZodError) {
        return NextResponse.json(
          { error: "Validation error", details: error.errors },
          { status: 400 }
        );
      }
      return NextResponse.json(
        { error: "Internal server error" },
        { status: 500 }
      );
    }
  }

  async getAll(request: NextRequest): Promise<NextResponse> {
    try {
      const userService = await this.getUserService();
      const users = await userService.getAllUsers();
      return NextResponse.json(users);
    } catch (error) {
      return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
  }
    async update(request: NextRequest, id: string): Promise<NextResponse> {
      try {
        // Validar sesión y rol ADMIN
        const session = await getServerSession(authOptions);
        if (!session || session.user.role !== UserRole.ADMIN) {
          return NextResponse.json(
            { error: "Prohibido: solo un usuario ADMIN puede editar usuarios" },
            { status: 403 }
          );
        }

        await assertActiveUser(session.user.id);

        const body = await request.json();
        // Validar datos básicos
        const updateSchema = z.object({
          name: z.string().min(1),
          lastName: z.string().min(1),
          email: z.string().email(),
          cellphone: z.string().optional(),
          password: z.preprocess(
            (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
            z.string().min(6).optional()
          ),
        });
        const validatedData = updateSchema.parse(body);
        const userService = await this.getUserService();
        const updated = await userService.update(id, validatedData);
        if (!updated) {
          return NextResponse.json({ error: "Usuario no encontrado o no editado" }, { status: 404 });
        }
        return NextResponse.json({ mensaje: "Usuario editado correctamente" });
      } catch (error) {
        if (error instanceof UserDeletedError) {
          return sessionInvalidResponse();
        }
        if (error instanceof z.ZodError) {
          return NextResponse.json(
            { error: "Error de validación", detalles: error.errors },
            { status: 400 }
          );
        }
        return NextResponse.json({ error: "Error interno del servidor" }, { status: 500 });
      }
    }
    async delete(request: NextRequest, id: string): Promise<NextResponse> {
      try {
        // ❌ Bug original: redeclaraba `id` desde la URL ignorando el parámetro
        // ✅ Fix: usar directamente el `id` que viene del parámetro
        if (!id) {
          return NextResponse.json({ error: "User ID is required" }, { status: 400 });
        }

        // Validar sesión y rol ADMIN
        const session = await getServerSession(authOptions);
        if (!session || session.user.role !== UserRole.ADMIN) {
          return NextResponse.json(
            { error: "Forbidden: Only an ADMIN user can delete users" },
            { status: 403 }
          );
        }

        const userService = await this.getUserService();
        const deleted = await userService.delete(id);

        if (!deleted) {
          return NextResponse.json({ error: "User not found" }, { status: 404 });
        }

        return NextResponse.json({ message: "Employee deleted successfully" });
      } catch (error) {
        console.error("[DELETE /api/users/:id]", error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
      }
    }

  async restore(request: NextRequest, id: string): Promise<NextResponse> {
    try {
      const session = await getServerSession(authOptions);
      if (!session || session.user.role !== UserRole.ADMIN) {
        return NextResponse.json(
          { error: "Forbidden: Only an ADMIN user can restore employees" },
          { status: 403 }
        );
      }

      await assertActiveUser(session.user.id);

      const userService = await this.getUserService();
      const user = await userService.findById(id);
      if (!user) {
        return NextResponse.json({ error: "Employee not found" }, { status: 404 });
      }
      if (!user.deleted) {
        return NextResponse.json({ error: "Employee is already active" }, { status: 400 });
      }

      const restored = await userService.restore(id);
      if (!restored) {
        return NextResponse.json({ error: "Could not restore employee" }, { status: 500 });
      }

      return NextResponse.json({
        id: restored.id,
        email: restored.email,
        role: restored.role,
        userInfo: restored.userInfo,
        deleted: restored.deleted,
      });
    } catch (error) {
      if (error instanceof UserDeletedError) {
        return sessionInvalidResponse();
      }
      return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
  }
}

export const userController = new UserController();
