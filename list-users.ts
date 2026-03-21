import { AppDataSource } from "./src/lib/database";
import { User } from "./src/entity/User";

async function main() {
  await AppDataSource.initialize();
  const userRepo = AppDataSource.getRepository(User);
  const users = await userRepo.find();
  console.log("Usuarios actuales:", users);
  process.exit(0);
}

main().catch((err) => {
  console.error("Error consultando usuarios:", err);
  process.exit(1);
});
