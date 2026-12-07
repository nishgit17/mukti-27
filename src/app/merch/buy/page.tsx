import type { Metadata } from "next";
import MerchOrderWizard from "./MerchOrderWizard";

export const metadata: Metadata = {
  title: "Buy Merch · MUKTI 2027",
  description: "Order the official MUKTI 2027 × Showdownn tee — choose your size and confirm your order.",
};

export default function BuyMerchPage() {
  return <MerchOrderWizard />;
}
