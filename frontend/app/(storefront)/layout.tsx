import { StorefrontLayout } from "@/components/storefront";

export default function StorefrontRootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <StorefrontLayout>{children}</StorefrontLayout>;
}
