import Stripe from "stripe";
import { randomUUID } from "node:crypto";
import { env } from "../../config/env.js";
import { ApiError } from "../../utils/api-error.js";
import { logger } from "../../utils/logger.js";
import type { PaginationMeta } from "../../utils/response.js";
import type { AuthUser } from "../users/interface.js";
import type { PaymentResponse } from "./interface.js";
import {
  findPaymentByStripeSessionId,
  getTotalFunding,
  insertPayment,
  listPayments,
  toResponse,
  updatePaymentStatus,
} from "./repository.js";

function getStripe(): Stripe {
  if (!env.STRIPE_SECRET_KEY) {
    throw new ApiError(503, "Stripe payments are not configured. Set STRIPE_SECRET_KEY in .env");
  }
  return new Stripe(env.STRIPE_SECRET_KEY);
}

export async function createCheckoutService(
  amount: number,
  user: AuthUser,
  frontendUrl: string,
): Promise<{ url: string }> {
  const stripe = getStripe();

  const transactionId = `txn_${randomUUID()}`;
  const currency = env.STRIPE_CURRENCY;

  let session: Stripe.Checkout.Session;
  try {
    session = await stripe.checkout.sessions.create({
      line_items: [
        {
          price_data: {
            currency,
            product_data: { name: "Blood Donation Fund" },
            unit_amount: Math.round(amount * 100),
          },
          quantity: 1,
        },
      ],
      mode: "payment",
      metadata: { transactionId, userId: user.id },
      success_url: `${frontendUrl}/funding?success=true&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${frontendUrl}/funding?canceled=true`,
    });
  } catch (err) {
    logger.error("Stripe checkout session creation failed", { error: err instanceof Error ? err.message : String(err) });
    throw new ApiError(502, "Payment service error. Please try again later.");
  }

  await insertPayment({
    userId: user.id,
    userName: user.name,
    amount,
    currency,
    transactionId,
    stripeSessionId: session.id,
    status: "pending",
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  if (!session.url) {
    throw new ApiError(500, "Failed to create checkout session");
  }

  return { url: session.url };
}

export async function handleWebhookService(rawBody: Buffer, signature: string): Promise<void> {
  if (!env.STRIPE_SECRET_KEY || !env.STRIPE_WEBHOOK_SECRET) {
    throw new ApiError(500, "Stripe webhook not configured");
  }

  const stripe = getStripe();
  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(rawBody, signature, env.STRIPE_WEBHOOK_SECRET);
  } catch {
    throw ApiError.badRequest("Invalid webhook signature");
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object;
    const transactionId = session.metadata?.["transactionId"];

    if (!transactionId) {
      logger.warn("webhook: missing transactionId in metadata");
      return;
    }

    const existing = await findPaymentByStripeSessionId(session.id);
    if (existing && existing.status === "paid") {
      return;
    }

    await updatePaymentStatus(transactionId, "paid");
    logger.info("payment completed", { transactionId });
  }
}

export async function listFundingService(
  page: number,
  limit: number,
  userId?: string,
): Promise<{ payments: PaymentResponse[]; meta: PaginationMeta }> {
  const query: { page: number; limit: number; userId?: string } = { page, limit };
  if (userId) query.userId = userId;

  const { items, total } = await listPayments(query);

  return {
    payments: items.map(toResponse),
    meta: {
      total,
      page,
      limit,
      pages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

export async function verifySessionService(sessionId: string): Promise<PaymentResponse | null> {
  const stripe = getStripe();

  const existing = await findPaymentByStripeSessionId(sessionId);
  if (!existing) return null;
  if (existing.status === "paid") return toResponse(existing);

  let session: Stripe.Checkout.Session;
  try {
    session = await stripe.checkout.sessions.retrieve(sessionId);
  } catch {
    return null;
  }

  if (session.payment_status === "paid" && existing.transactionId) {
    await updatePaymentStatus(existing.transactionId, "paid");
    const updated = await findPaymentByStripeSessionId(sessionId);
    return updated ? toResponse(updated) : toResponse(existing);
  }

  return toResponse(existing);
}

export async function getTotalFundingService(): Promise<number> {
  return getTotalFunding();
}
