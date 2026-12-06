import type { Metadata } from "next";
import RegistrationWizard from "./RegistrationWizard";

export const metadata: Metadata = {
  title: "Register · Showdownn 2.0",
  description: "Participant registration for Showdownn 2.0 at NIT Durgapur.",
};

export default function RegisterPage() {
  return <RegistrationWizard />;
}
