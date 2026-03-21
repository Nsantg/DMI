import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "../../../../lib/auth";
import { initializeDatabase, AppDataSource } from "../../../../lib/database";
import { ServiceTicket, TicketStatus } from "../../../../entity/ServiceTicket";
import { TicketAssignment } from "../../../../entity/TicketAssignment";
import { User } from "../../../../entity/User";
import { UserRole } from "../../../../entity/Role";

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await initializeDatabase();

    // Usar el rango enviado por el cliente (timezone del browser) si está disponible,
    // de lo contrario usar UTC del servidor como fallback
    const { searchParams } = new URL(req.url);
    const clientFrom = searchParams.get("from");
    const clientTo   = searchParams.get("to");

    const now = new Date();
    const todayStart = clientFrom
      ? new Date(clientFrom)
      : new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 0, 0, 0));
    const todayEnd = clientTo
      ? new Date(clientTo)
      : new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 23, 59, 59, 999));

    const ticketRepo = AppDataSource.getRepository(ServiceTicket);
    const userRepo = AppDataSource.getRepository(User);

    if (session.user.role === UserRole.ADMIN) {
      // Ejecutar todas las queries en paralelo con COUNT (eficiente)
      const [
        activeOperators,
        inProgressTickets,
        todayTickets,
        completedTickets,
      ] = await Promise.all([
        userRepo.count({
          where: { role: UserRole.EMPLOYEE, deleted: false },
        }),
        ticketRepo.count({
          where: { status: TicketStatus.IN_PROGRESS },
        }),
        ticketRepo
          .createQueryBuilder("t")
          .where("t.scheduledAt >= :start", { start: todayStart })
          .andWhere("t.scheduledAt <= :end", { end: todayEnd })
          .getCount(),
        ticketRepo.count({
          where: { status: TicketStatus.COMPLETED },
        }),
      ]);

      return NextResponse.json({
        activeOperators,
        inProgressTickets,
        todayTickets,
        completedTickets,
      });
    } else {
      // Employee: ve sus tickets asignados
      const userId = session.user.id;

      const assignedSubQuery = (qb: import("typeorm").SelectQueryBuilder<ServiceTicket>) => {
        const sub = qb
          .subQuery()
          .select("1")
          .from(TicketAssignment, "a")
          .where("a.ticketId = t.id")
          .andWhere("a.technicianId = :userId")
          .getQuery();
        return "EXISTS " + sub;
      };

      const [activeTickets, inProgressTickets, completedTickets] = await Promise.all([
        // Tickets asignados (estado ASSIGNED)
        ticketRepo
          .createQueryBuilder("t")
          .where(assignedSubQuery)
          .andWhere("t.status = :status", { status: TicketStatus.ASSIGNED })
          .setParameter("userId", userId)
          .getCount(),
        // Tickets en progreso (estado IN_PROGRESS)
        ticketRepo
          .createQueryBuilder("t")
          .where(assignedSubQuery)
          .andWhere("t.status = :status", { status: TicketStatus.IN_PROGRESS })
          .setParameter("userId", userId)
          .getCount(),
        // Tickets completados
        ticketRepo
          .createQueryBuilder("t")
          .where(assignedSubQuery)
          .andWhere("t.status = :status", { status: TicketStatus.COMPLETED })
          .setParameter("userId", userId)
          .getCount(),
      ]);

      return NextResponse.json({
        activeOperators: 0,
        // todayTickets = assigned + in_progress (tickets activos del employee)
        todayTickets: activeTickets + inProgressTickets,
        inProgressTickets,
        completedTickets,
      });
    }
  } catch (err) {
    console.error("[GET /api/admin/metrics]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}


