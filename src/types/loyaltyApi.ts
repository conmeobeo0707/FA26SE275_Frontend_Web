/** BE `LoyaltyTransactionType`. */
export const LoyaltyTransactionType = {
  Welcome: "WELCOME",
  OrderEarn: "ORDER_EARN",
  AiSpend: "AI_SPEND",
  AiRefundError: "AI_REFUND_ERROR",
  AiRefundPurchase: "AI_REFUND_PURCHASE",
} as const;

export type LoyaltyTransactionType = (typeof LoyaltyTransactionType)[keyof typeof LoyaltyTransactionType];

/** BE `LoyaltyBalanceResponse` — `GET /api/v1/admin/customers/{customerId}/loyalty`. */
export interface LoyaltyBalance {
  balance: number;
  /** Points one AI ingredient image costs. */
  ingredientImagePrice: number;
  /** Points one AI recipe video costs. */
  recipeVideoPrice: number;
}

/** BE `LoyaltyTransactionResponse` — row of `GET .../loyalty/transactions`. `points` is signed. */
export interface LoyaltyTransaction {
  id: string;
  type: LoyaltyTransactionType;
  points: number;
  balanceAfter: number;
  note: string | null;
  orderId: string | null;
  /** `Instant`. */
  createdAt: string;
}
