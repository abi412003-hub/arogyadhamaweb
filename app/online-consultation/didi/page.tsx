import type { Metadata } from "next";
import OnlineConsultation from "@/views/OnlineConsultation";

export const metadata: Metadata = {
  title: "Online Didi Consultation",
  description: "Register for an online consultation with Arogyadhama, S-VYASA, and share your reports.",
};

export default function Page() {
  return <OnlineConsultation kind="didi" />;
}
