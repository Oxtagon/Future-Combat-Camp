"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { PublicPageShell } from "@/components/fcc/user/public-shell";

export default function LoginPage() {
  const router = useRouter();

  return (
    <PublicPageShell>
      <main className="relative flex min-h-svh flex-col">
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-[46%]">
          <div className="absolute inset-0 bg-[linear-gradient(to_top,rgba(19,17,27,0.72)_0%,rgba(19,17,27,0.4)_35%,rgba(19,17,27,0.12)_70%,transparent_100%)]" />
          <div className="absolute inset-0 backdrop-blur-[2px] [-webkit-mask-image:linear-gradient(to_top,black_0%,transparent_52%)] [mask-image:linear-gradient(to_top,black_0%,transparent_52%)]" />
          <div className="absolute inset-0 backdrop-blur-[4px] [-webkit-mask-image:linear-gradient(to_top,black_18%,transparent_66%)] [mask-image:linear-gradient(to_top,black_18%,transparent_66%)]" />
          <div className="absolute inset-0 backdrop-blur-[8px] [-webkit-mask-image:linear-gradient(to_top,black_38%,transparent_80%)] [mask-image:linear-gradient(to_top,black_38%,transparent_80%)]" />
          <div className="absolute inset-0 backdrop-blur-[16px] [-webkit-mask-image:linear-gradient(to_top,black_58%,transparent_92%)] [mask-image:linear-gradient(to_top,black_58%,transparent_92%)]" />
          <div className="absolute inset-0 backdrop-blur-[24px] [-webkit-mask-image:linear-gradient(to_top,black_76%,transparent_100%)] [mask-image:linear-gradient(to_top,black_76%,transparent_100%)]" />
        </div>

        <header className="relative z-20 flex justify-center pt-[25px]">
          <Image src="/icon.png" alt="Future Combat Camp" width={1536} height={1024} priority sizes="97px" className="h-auto w-[97px] select-none" />
        </header>

        <div className="relative z-20 mt-auto px-3 pb-[63px]">
          <h1 className="text-center text-[26px] font-semibold leading-[26px] tracking-[-0.01em] text-white">
            Selamat datang di
            <br />
            Future Combat Camp
          </h1>

          <div className="mt-[70px] space-y-[7px]">
            <button
              type="button"
              onClick={() => router.push("/login/member")}
              className="flex h-[62px] w-full items-center justify-center rounded-full bg-white text-[20px] font-medium tracking-[-0.01em] text-black shadow-[0_18px_38px_rgba(4,2,10,0.35)] transition-transform active:scale-[0.99]">
              Lanjut sebagai&nbsp;
              <span className="font-extrabold text-blue-900">Member</span>
            </button>
            <button
              type="button"
              onClick={() => router.push("/login/visitor")}
              className="flex h-[63px] w-full items-center justify-center rounded-full border border-white/30 bg-white/[0.18] text-[20px] font-medium tracking-[-0.01em] text-white backdrop-blur-md transition-transform active:scale-[0.99]">
              Lanjut sebagai&nbsp;
              <span className="font-extrabold text-[#ffec74]">Visitor</span>
            </button>
          </div>

          <p className="mt-[13px] text-center text-[13px] font-medium leading-4 text-white/70">
            Mau berlangganan langsung?{" "}
            <button type="button" onClick={() => router.push("/login/register")} className="font-medium text-[#c9ba76] underline decoration-[#c9ba76]/80 underline-offset-2">
              Registrasi disini
            </button>
          </p>
        </div>
      </main>
    </PublicPageShell>
  );
}
