import type { Metadata } from "next";
import OnlineConsultation from "@/views/OnlineConsultation";

export const metadata: Metadata = {
  title: "Online Consultation with Dr. Nagarathna (Didi)",
  description: "Register for an online consultation with Arogyadhama, S-VYASA, and share your reports.",
};

export default function Page() {
  return <OnlineConsultation kind="didi" />;
}
