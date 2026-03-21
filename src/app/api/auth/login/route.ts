import { userController } from "../../../../controller/UserController";
import { initializeDatabase } from "../../../../lib/database";
import { NextRequest } from "next/server";

const initDb = async () => {
	try {
		await initializeDatabase();
	} catch (error) {
		console.error("Database connection failed:", error);
	}
};

export async function POST(request: NextRequest) {
	await initDb();
	return userController.login(request);
}
