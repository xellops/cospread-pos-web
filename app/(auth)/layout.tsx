import { Logo } from "@/components/ui";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <main className="flex min-h-dvh items-center justify-center p-4">
      <div className="w-full max-w-md rounded-xl border bg-surface p-6 sm:p-8">
        <div className="mb-8 flex items-center gap-2">
          <Logo />
          <span className="border-l pl-2 text-xs font-semibold text-brand">POS</span>
        </div>
        {children}
      </div>
    </main>
  );
}
