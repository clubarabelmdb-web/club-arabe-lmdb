import type { Metadata } from "next";
import AdminMobileNav from "@/components/AdminMobileNav";

export const metadata: Metadata = {
  robots: {
    index: false,
    follow: false,
  },
};

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <AdminMobileNav />
      {children}
    </>
  );
}
