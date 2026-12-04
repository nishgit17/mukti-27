import { NavbarFloat } from "@/components/navbar/Navbar";
import MerchShowcase from "@/components/merch/MerchShowcase";
import PosterAtmosphere from "@/components/ui/PosterAtmosphere";

export default function MerchPage() {
  return (
    <>
      <PosterAtmosphere />
      <NavbarFloat />
      <MerchShowcase />
    </>
  );
}
