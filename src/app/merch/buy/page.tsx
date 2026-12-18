import type { Metadata } from "next";
import { ClerkProvider } from "@clerk/nextjs";
import MerchOrderWizard from "./MerchOrderWizard";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Buy Merch · MUKTI 2027",
  description: "Order the official MUKTI 2027 × Showdownn tee — choose your size and confirm your order.",
};

export default function BuyMerchPage() {
  const publishableKey = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;
  const secretKey = process.env.CLERK_SECRET_KEY;

  if (!publishableKey || !secretKey) {
    return <MerchOrderWizard clerkEnabled={false} />;
  }

  return (
    <ClerkProvider
      publishableKey={publishableKey}
      signInForceRedirectUrl="/merch/buy"
      signUpForceRedirectUrl="/merch/buy"
      signInFallbackRedirectUrl="/merch/buy"
      signUpFallbackRedirectUrl="/merch/buy"
      afterSignOutUrl="/merch/buy"
      appearance={{
        variables: {
          colorPrimary: "#7c5cff",
          colorTextOnPrimaryBackground: "#ffffff",
          colorNeutral: "#f2f3f7",
          colorBackground: "#0b0e1a",
          colorInputBackground: "#05060a",
          colorInputText: "#f2f3f7",
          colorText: "#f2f3f7",
          colorTextSecondary: "#9a9fb5",
          borderRadius: "14px",
        },
        elements: {
          userButtonPopoverCard: {
            backgroundColor: "#0b0e1a",
            border: "1px solid rgba(200, 205, 255, 0.16)",
          },
          userButtonPopoverActionButton: {
            color: "#f2f3f7",
          },
          userButtonPopoverActionButtonText: {
            color: "#f2f3f7",
          },
          userButtonPopoverActionButtonIcon: {
            color: "#a99bff",
          },
        },
      }}
    >
      <MerchOrderWizard clerkEnabled />
    </ClerkProvider>
  );
}
