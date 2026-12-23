import type { Metadata } from "next";
import VerificationMembre from "./VerificationMembre";

export const metadata: Metadata = {
  title: "Vérification d’une carte membre | Club Arabe LMDB",
  robots: { index: false, follow: false },
};

export default function Page({ params }: { params: { token: string } }) {
  return <VerificationMembre token={params.token} />;
}
