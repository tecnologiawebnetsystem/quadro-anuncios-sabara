"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { ShieldCheck, Delete, Info, ChevronRight, ArrowLeft } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { AppIcon } from "@/components/ui/app-icon"

  const SENHAS_PADRAO: Record<string, string> = {
  administrador: "080754",
  }

  const DESTINOS: Record<string, string> = {
  administrador: "/admin",
  }

  type Perfil = "administrador" | null

export default function LoginPage() {
  const router = useRouter()
  const [perfil, setPerfil] = useState<Perfil>(null)
  const [senha, setSenha] = useState("")
  const [erro, setErro] = useState(false)
  const [mounted, setMounted] = useState(false)
  const [senhas, setSenhas] = useState<Record<string, string>>(SENHAS_PADRAO)

  useEffect(() => {
    setMounted(true)
    fetch("/api/senhas")
      .then(res => res.json())
      .then(data => {
        if (data.administrador) setSenhas({ administrador: data.administrador })
      })
      .catch(() => {})
  }, [])

  const handleDigito = (digito: string) => {
    if (senha.length >= 6) return
    const novaSenha = senha + digito
    setSenha(novaSenha)
    setErro(false)

    if (novaSenha.length === 6 && perfil) {
      const senhaCorreta = senhas[perfil]
      if (novaSenha === senhaCorreta) {
        router.push(DESTINOS[perfil])
      } else {
        setErro(true)
        setTimeout(() => { setSenha(""); setErro(false) }, 1000)
      }
    }
  }

  const handleApagar = () => {
    setSenha(senha.slice(0, -1))
    setErro(false)
  }

  const perfilConfig = {
    administrador: {
      label: "Administrador",
      descricao: "Acesso completo ao sistema",
      cor: "text-sidebar-primary",
      bgCor: "bg-sidebar-primary/10",
      borderCor: "border-sidebar-primary/20",
      icon: ShieldCheck,
    },
  }

  if (!mounted) {
    return (
      <main className="flex min-h-svh items-center justify-center bg-background px-6 py-8">
        <div className="flex flex-col items-center gap-4 text-center" role="status" aria-live="polite">
          <AppIcon size={56} className="rounded-2xl" />
          <p className="text-sm text-muted-foreground">Preparando seu acesso...</p>
        </div>
      </main>
    )
  }

  return (
    <main
      className="flex min-h-svh items-center justify-center bg-background px-4 py-6"
      style={{
        paddingBottom: "max(1.5rem, env(safe-area-inset-bottom))",
        paddingTop: "max(1.5rem, env(safe-area-inset-top))",
        paddingLeft: "max(1rem, env(safe-area-inset-left))",
        paddingRight: "max(1rem, env(safe-area-inset-right))",
      }}
    >
      <section className="grid w-full max-w-5xl overflow-hidden rounded-3xl border border-border bg-card shadow-2xl md:grid-cols-2">
        <aside className="hidden flex-col justify-between bg-primary p-10 text-primary-foreground md:flex xl:p-14">
          <div className="flex items-center gap-4">
            <AppIcon size={56} className="rounded-2xl" />
            <div>
              <p className="text-base font-semibold">Quadro de Anúncios</p>
              <p className="mt-1 text-sm text-primary-foreground/70">Congregação Parque Sabará</p>
            </div>
          </div>

          <div className="max-w-md py-12">
            <p className="mb-5 text-xs font-semibold uppercase tracking-[0.2em] text-sidebar-primary">
              Parque Sabará
            </p>
            <h2 className="text-balance text-4xl font-semibold leading-tight xl:text-5xl">
              Tudo da congregação, em um só lugar.
            </h2>
            <p className="mt-6 max-w-sm text-base leading-relaxed text-primary-foreground/75">
              Acesse a programação, consulte as informações e mantenha o quadro organizado.
            </p>
          </div>

          <p className="text-xs text-primary-foreground/60">Um espaço de informação para a congregação.</p>
        </aside>

        <div className="p-5 sm:p-8 lg:p-10 xl:p-12">
          <div className="mb-8 flex items-center gap-3 md:hidden">
            <AppIcon size={48} className="rounded-xl" />
            <div>
              <p className="font-semibold text-foreground">Quadro de Anúncios</p>
              <p className="text-sm text-muted-foreground">Congregação Parque Sabará</p>
            </div>
          </div>

          <header className="mb-7">
            {perfil ? (
              <button
                type="button"
                onClick={() => { setPerfil(null); setSenha(""); setErro(false) }}
                className="mb-5 inline-flex min-h-11 items-center gap-2 rounded-lg px-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <ArrowLeft className="size-4" aria-hidden="true" />
                Alterar acesso
              </button>
            ) : null}
            <p className="mb-2 text-sm font-medium text-sidebar-primary">Acesso seguro</p>
            <h1 className="text-balance text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              {perfil ? "Acesso do administrador" : "Acesse o quadro"}
            </h1>
            <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground sm:text-base">
              {perfil ? "Digite o PIN de seis dígitos para continuar." : "Escolha como deseja acessar as informações da congregação."}
            </p>
          </header>

          {!perfil ? (
            <div className="flex flex-col gap-3" role="group" aria-label="Opções de acesso">
              <button
                type="button"
                onClick={() => router.push("/consulta")}
                className="group flex min-h-[76px] w-full items-center gap-4 rounded-2xl border border-border bg-background/40 p-4 text-left transition-colors hover:border-sidebar-primary/40 hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card"
              >
                <span className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-sidebar-primary/20 bg-sidebar-primary/10 text-sidebar-primary">
                  <Info className="size-5" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold text-foreground">Consulta</span>
                  <span className="mt-1 block text-sm text-muted-foreground">Consulte o quadro de anúncios.</span>
                </span>
                <ChevronRight className="size-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => setPerfil("administrador")}
                className="group flex min-h-[76px] w-full items-center gap-4 rounded-2xl border border-border bg-background/40 p-4 text-left transition-colors hover:border-sidebar-primary/40 hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card"
              >
                <span className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-sidebar-primary/20 bg-sidebar-primary/10 text-sidebar-primary">
                  <ShieldCheck className="size-5" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold text-foreground">Administrador</span>
                  <span className="mt-1 block text-sm text-muted-foreground">Acesso completo ao sistema.</span>
                </span>
                <ChevronRight className="size-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </button>
            </div>
          ) : (
            <div>
              {(() => {
                const cfg = perfilConfig[perfil]
                const Icon = cfg.icon
                return (
                  <div className="mb-5 flex items-center gap-3 rounded-2xl border border-border bg-background/40 p-4">
                    <span className={cn("flex size-11 shrink-0 items-center justify-center rounded-xl border", cfg.bgCor, cfg.borderCor)}>
                      <Icon className={cn("size-5", cfg.cor)} aria-hidden="true" />
                    </span>
                    <div>
                      <p className="font-semibold text-foreground">{cfg.label}</p>
                      <p className="mt-1 text-sm text-muted-foreground">{cfg.descricao}</p>
                    </div>
                  </div>
                )
              })()}

              <div
                className="mb-4 flex min-h-10 items-center justify-center gap-3"
                role="img"
                aria-label={`${senha.length} de 6 dígitos digitados`}
              >
                {[0, 1, 2, 3, 4, 5].map((i) => (
                  <span
                    key={i}
                    className={cn(
                      "size-3 rounded-full transition-colors motion-reduce:transition-none",
                      erro ? "bg-destructive" : i < senha.length ? "bg-sidebar-primary" : "bg-muted-foreground/35"
                    )}
                    aria-hidden="true"
                  />
                ))}
              </div>

              <p className="mb-3 min-h-5 text-center text-sm font-medium text-destructive" role="alert" aria-live="assertive">
                {erro ? "Senha incorreta. Tente novamente." : ""}
              </p>

              <div className="grid grid-cols-3 gap-2.5 sm:gap-3" aria-label="Teclado numérico">
                {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((num) => (
                  <Button
                    key={num}
                    type="button"
                    onClick={() => handleDigito(num)}
                    variant="outline"
                    className="h-14 rounded-xl border-border bg-background/50 text-xl font-semibold text-foreground shadow-sm transition-colors hover:border-sidebar-primary/40 hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring sm:h-16"
                  >
                    {num}
                  </Button>
                ))}

                <Button
                  type="button"
                  onClick={() => { setPerfil(null); setSenha(""); setErro(false) }}
                  variant="ghost"
                  className="h-14 rounded-xl text-sm text-muted-foreground hover:bg-muted hover:text-foreground sm:h-16"
                >
                  Voltar
                </Button>

                <Button
                  type="button"
                  onClick={() => handleDigito("0")}
                  variant="outline"
                  className="h-14 rounded-xl border-border bg-background/50 text-xl font-semibold text-foreground shadow-sm transition-colors hover:border-sidebar-primary/40 hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring sm:h-16"
                >
                  0
                </Button>

                <Button
                  type="button"
                  onClick={handleApagar}
                  variant="ghost"
                  aria-label="Apagar último dígito"
                  className="h-14 rounded-xl text-muted-foreground hover:bg-muted hover:text-foreground sm:h-16"
                >
                  <Delete className="size-5" aria-hidden="true" />
                </Button>
              </div>
            </div>
          )}

          <p className="mt-7 text-center text-xs text-muted-foreground/75">InfoFlow v1.0</p>
        </div>
      </section>
    </main>
  )
}
