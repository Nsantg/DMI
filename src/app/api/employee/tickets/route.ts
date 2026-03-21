import { getEmployeeTicketsController } from "@/controller/EmployeeTicketController";

export async function GET() {
  return getEmployeeTicketsController();
}
