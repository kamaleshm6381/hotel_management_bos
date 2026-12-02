import { z } from "zod";

export const checkoutPaymentSchema = z
  .object({
    method: z.enum(["cash", "upi", "card", "split"]),
    totalBill: z.coerce.number().min(0),
    cashReceived: z.coerce
      .number({
        error: "Cash received must be a valid number",
      })
      .min(0, "Cash cannot be negative")
      .default(0),
    upiAmount: z.coerce
      .number({
        error: "UPI amount must be a valid number",
      })
      .min(0, "UPI amount cannot be negative")
      .default(0),
  })
  .superRefine((data, ctx) => {
    if (data.totalBill <= 0) return;

    if (data.method === "cash") {
      if (data.cashReceived <= 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["cashReceived"],
          message: "Please enter the cash amount received from the customer.",
        });
      } else if (data.cashReceived < data.totalBill) {
        const remaining = (data.totalBill - data.cashReceived).toFixed(2);
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["cashReceived"],
          message: `Cash received (₹${data.cashReceived.toFixed(2)}) is less than total bill (₹${data.totalBill.toFixed(2)}). ₹${remaining} still due.`,
        });
      }
    } else if (data.method === "split") {
      if (data.cashReceived <= 0 && data.upiAmount <= 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["cashReceived"],
          message: "Please enter both cash and UPI amounts for split payment.",
        });
      } else if (data.cashReceived <= 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["cashReceived"],
          message: "Please enter a cash amount greater than ₹0 for split payment.",
        });
      } else if (data.upiAmount <= 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["upiAmount"],
          message: "Please enter a UPI amount greater than ₹0 for split payment.",
        });
      } else {
        const totalPaid =
          Math.round((data.cashReceived + data.upiAmount) * 100) / 100;
        const diff = Math.round((data.totalBill - totalPaid) * 100) / 100;
        if (diff > 0.01) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["cashReceived"],
            message: `Combined payment (₹${totalPaid.toFixed(2)}) is less than total bill (₹${data.totalBill.toFixed(2)}). ₹${diff.toFixed(2)} remaining due.`,
          });
        } else if (diff < -0.01) {
          const excess = Math.abs(diff).toFixed(2);
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["cashReceived"],
            message: `Combined payment (₹${totalPaid.toFixed(2)}) exceeds total bill (₹${data.totalBill.toFixed(2)}) by ₹${excess}. Adjust amounts to match exact total.`,
          });
        }
      }
    }
  });

export type CheckoutPaymentFormData = z.infer<typeof checkoutPaymentSchema>;
