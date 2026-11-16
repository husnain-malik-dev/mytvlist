import AuthScrollReset from "@/components/AuthScrollReset";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <AuthScrollReset />
      <section className="flex min-h-[calc(100vh-64px)] items-start justify-center px-4 pb-24 pt-28 sm:px-6 sm:pt-32">
        {children}
      </section>
    </>
  );
}
