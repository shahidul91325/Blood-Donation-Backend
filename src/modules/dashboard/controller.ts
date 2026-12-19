import type { Request, Response } from "express";
import { sendSuccess } from "../../utils/response.js";
import { countUsers } from "../users/repository.js";
import { countDonationRequests, countDonationRequestsByStatus } from "../donation-requests/repository.js";
import { getTotalFunding } from "../payments/repository.js";

export async function dashboardStatsController(_req: Request, res: Response): Promise<void> {
  const [totalUsers, totalDonationRequests, totalFunding, statusCounts] = await Promise.all([
    countUsers(),
    countDonationRequests(),
    getTotalFunding(),
    countDonationRequestsByStatus(),
  ]);

  sendSuccess(res, {
    totalUsers,
    totalDonationRequests,
    totalFunding,
    statusCounts,
  }, 200);
}
