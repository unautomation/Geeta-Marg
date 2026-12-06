// Google Play subscription settings.
// Replace the placeholders below once the Android app and the Play Console products exist.

export const PLAY_PACKAGE_NAME = "com.unautomation.geetamarg"; // placeholder

export const PLAY_PRODUCTS: Record<string, string> = {
  premium: "geeta_marg_premium_monthly", // placeholder product ID
  pro: "geeta_marg_pro_monthly", // placeholder product ID
};

// Opens the Google Play page where the user cancels.
// Cancelling stops future charges. Access continues until the period already paid for ends.
export function cancelSubscriptionUrl(plan: string): string {
  const sku = PLAY_PRODUCTS[plan] ?? "";
  return `https://play.google.com/store/account/subscriptions?sku=${sku}&package=${PLAY_PACKAGE_NAME}`;
}
