import AuthScrollReset from "@/components/AuthScrollReset";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <AuthScrollReset />
      <section className="flex min-h-[calc(100vh-72px)] items-start justify-center px-4 pb-20 pt-32 sm:px-6">
        {children}
      </section>
    </>
  );
}
