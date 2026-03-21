import { AppDataSource } from "../lib/database";
import { WorkShift } from "../entity/WorkShift";

export const getWorkShiftRepository = () => {
    return AppDataSource.getRepository(WorkShift);
};