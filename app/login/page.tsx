import Link from "next/link";
import { redirect } from "next/navigation";
import { login } from "@/app/actions/auth";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const sp = await searchParams;
  const next = sp.next && sp.next.startsWith("/") && !sp.next.startsWith("//") ? sp.next : "/";

  if (!process.env.SITE_PASSWORD) {
    redirect("/");
  }

  return (
    <div className="mx-auto flex min-h-full max-w-md flex-col justify-center gap-6 px-4 py-16">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Idea Inbox</h1>
        <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">输入站点密码以继续</p>
      </div>

      {sp.error ? (
        <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-200">
          密码错误，请重试。
        </p>
      ) : null}

      <form action={login} className="flex flex-col gap-4">
        <input type="hidden" name="next" value={next} />
        <label className="flex flex-col gap-1 text-sm font-medium">
          密码
          <input
            type="password"
            name="password"
            required
            autoComplete="current-password"
            className="rounded-md border border-zinc-300 bg-white px-3 py-2 text-base text-zinc-900 outline-none ring-zinc-400 focus:ring-2 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-50"
          />
        </label>
        <button
          type="submit"
          className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-white"
        >
          进入
        </button>
      </form>

      <p className="text-xs text-zinc-500">
        若未设置 <code className="rounded bg-zinc-100 px-1 dark:bg-zinc-900">SITE_PASSWORD</code>，中间件会放行开发环境；生产环境请务必设置。
      </p>

      <Link href="/" className="text-center text-sm text-zinc-600 underline dark:text-zinc-400">
        返回首页
      </Link>
    </div>
  );
}
