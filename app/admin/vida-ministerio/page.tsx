"use client"

import { useState, useEffect } from "react"
import { toast } from "sonner"
import useSWR from "swr"
import { cn } from "@/lib/utils"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { CenteredLoader } from "@/components/ui/page-loader"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Checkbox } from "@/components/ui/checkbox"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Plus, Trash2, ChevronLeft, ChevronRight, BookOpen, Music, Gem, MessageSquare, Heart, X, AlertTriangle, Printer, Share2 } from "lucide-react"
import { useRef } from "react"
import { useReactToPrint } from "react-to-print"
import { PrintVidaMinisterio } from "@/components/impressao/print-layouts"
import "@/app/impressao/print-styles.css"

const meses = [
  { valor: 1, nome: "Janeiro" },
  { valor: 2, nome: "Fevereiro" },
  { valor: 3, nome: "Março" },
  { valor: 4, nome: "Abril" },
  { valor: 5, nome: "Maio" },
  { valor: 6, nome: "Junho" },
  { valor: 7, nome: "Julho" },
  { valor: 8, nome: "Agosto" },
  { valor: 9, nome: "Setembro" },
  { valor: 10, nome: "Outubro" },
  { valor: 11, nome: "Novembro" },
  { valor: 12, nome: "Dezembro" },
]

const secoes = [
  { id: "tesouros", nome: "Tesouros da Palavra de Deus", cor: "text-amber-500", icon: Gem },
  { id: "ministerio", nome: "Faça Seu Melhor no Ministério", cor: "text-yellow-500", icon: MessageSquare },
  { id: "vida", nome: "Nossa Vida Cristã", cor: "text-red-500", icon: Heart },
]

// Índice (ordem) das partes fixas dentro da seção "tesouros"
// ordem 1 = Discurso principal, ordem 2 = Joias espirituais, ordem 3 = Leitura da Bíblia
const TESOUROS_ORDEM = { DISCURSO: 1, JOIAS: 2, LEITURA: 3 }

interface Mes {
  id: string
  mes: number
  ano: number
  cor_tema: string
}

interface Semana {
  id: string
  mes_id: string
  data_inicio: string
  data_fim: string
  leitura_semanal: string
  livro_biblia: string | null
  cantico_inicial: number | null
  cantico_inicial_nome: string | null
  cantico_meio: number | null
  cantico_meio_nome: string | null
  cantico_final: number | null
  cantico_final_nome: string | null
  presidente: string | null
  oracao_inicial: string | null
  sem_reuniao: boolean
  motivo_sem_reuniao: string | null
}

interface Parte {
  id: string
  semana_id: string
  secao: string
  titulo: string
  tempo: string | null
  participante_id: string | null
  participante_nome: string | null
  ajudante_id: string | null
  ajudante_nome: string | null
  sala: string
  ordem: number
  // Campos extras Tesouros usados apenas no discurso
  textos: string[]
  // Campo ministério
  descricao: string | null
  // Campos estudo bíblico de congregação
  leitor_id: string | null
  leitor_nome: string | null
  oracao_final_id: string | null
  oracao_final_nome: string | null
}

interface Publicador {
  id: string
  nome: string
}

async function buscarVidaMinisterio<T>(url: string): Promise<T> {
  const response = await fetch(url)
  const result = await response.json()
  if (!response.ok) throw new Error(result.error || "Não foi possível carregar os dados")
  return result as T
}

async function vidaMinisterioApi<T>(method: "GET" | "POST", params?: Record<string, string>, body?: Record<string, unknown>): Promise<T> {
  const query = params ? `?${new URLSearchParams(params).toString()}` : ""
  const response = await fetch(`/api/vida-ministerio${query}`, {
    method,
    headers: method === "POST" ? { "Content-Type": "application/json" } : undefined,
    body: method === "POST" ? JSON.stringify(body) : undefined,
  })
  const result = await response.json()
  if (!response.ok) {
    const error = new Error(result.error || "Não foi possível concluir a operação") as Error & { code?: string }
    error.code = result.code
    throw error
  }
  return result as T
}

export default function AdminVidaMinisterioPage() {
  const [mesAtual, setMesAtual] = useState(new Date().getMonth() + 1)
  const [anoAtual, setAnoAtual] = useState(new Date().getFullYear())
  const [mesData, setMesData] = useState<Mes | null>(null)
  const [semanas, setSemanas] = useState<Semana[]>([])
  const [partes, setPartes] = useState<Parte[]>([])
  const [publicadores, setPublicadores] = useState<Publicador[]>([])
  const [canticos, setCanticos] = useState<{ id: string; numero: number; descricao: string }[]>([])
  const [semanaAtiva, setSemanaAtiva] = useState<string | null>(null)
  const filasSalvamentoRef = useRef(new Map<string, Promise<void>>())

  const enfileirarSalvamento = (tipo: string, registroId: string, salvar: () => Promise<unknown>) => {
    const chave = `${tipo}:${registroId}`
    const filaAnterior = filasSalvamentoRef.current.get(chave) ?? Promise.resolve()
    let proximaGravacao: Promise<void>

    proximaGravacao = filaAnterior
      .catch(() => undefined)
      .then(async () => {
        await salvar()
      })
      .catch((error) => {
        console.error(`[v0] Erro ao salvar ${tipo}:`, error)
        toast.error("Não foi possível salvar as alterações", {
          description: error instanceof Error ? error.message : "Tente novamente.",
        })
      })
      .then(() => {
        if (filasSalvamentoRef.current.get(chave) === proximaGravacao) {
          filasSalvamentoRef.current.delete(chave)
        }
      })

    filasSalvamentoRef.current.set(chave, proximaGravacao)
  }

  // Referência para impressão
  const printRef = useRef<HTMLDivElement>(null)
  const handlePrint = useReactToPrint({
    contentRef: printRef,
    documentTitle: `Vida_Ministerio_${meses.find((m) => m.valor === mesAtual)?.nome}_${anoAtual}`,
  })

  const { data: dadosMes, error: erroCarregamento, isLoading: loading } = useSWR<{
    publicadores: Publicador[]
    canticos: { id: string; numero: number; descricao: string }[]
    mes: Mes
    semanas: Semana[]
    partes: Parte[]
  }>(`/api/vida-ministerio?mes=${mesAtual}&ano=${anoAtual}`, buscarVidaMinisterio)

  useEffect(() => {
    if (!dadosMes) return
    setPublicadores(dadosMes.publicadores)
    setCanticos(dadosMes.canticos)
    setMesData(dadosMes.mes)
    setSemanas(dadosMes.semanas)
    setPartes(dadosMes.partes.map((parte) => ({
      ...parte,
      textos: Array.isArray(parte.textos) ? parte.textos : [],
    })))
    setSemanaAtiva((semanaAtual) =>
      dadosMes.semanas.some((semana) => semana.id === semanaAtual)
        ? semanaAtual
        : dadosMes.semanas[0]?.id ?? null
    )
  }, [dadosMes])

  useEffect(() => {
    if (!erroCarregamento) return
    console.error("Erro ao carregar dados:", erroCarregamento)
    toast.error("Não foi possível carregar Vida e Ministério")
  }, [erroCarregamento])

  // ──────────────────────────────────────────────
  // Semanas
  // ──────────────────────────────────────────────
  const adicionarSemana = async () => {
    if (!mesData) {
      toast.error("Não foi possível criar a semana", {
        description: "O mês ainda não foi carregado. Atualize a página e tente novamente.",
      })
      return
    }

    const ultimaSemana = semanas[semanas.length - 1]
    let dataInicio: Date

    if (ultimaSemana) {
      dataInicio = new Date(`${ultimaSemana.data_fim}T12:00:00`)
      dataInicio.setDate(dataInicio.getDate() + 1)
    } else {
      // A primeira semana do mês pode ter começado no mês anterior.
      // Ex.: 28/09–04/10 pertence ao mês de setembro, mas é a primeira
      // semana exibida no calendário de outubro. Nesse caso, a próxima
      // semana deve ser criada a partir da última semana cadastrada,
      // evitando reutilizar uma data_inicio que já é única no banco.
      const primeiroDiaMes = `${anoAtual}-${String(mesAtual).padStart(2, "0")}-01`
      const semanasAnteriores = await vidaMinisterioApi<Pick<Semana, "data_inicio" | "data_fim">[]>("GET", {
        acao: "semanas-anteriores",
        antesDe: primeiroDiaMes,
      })

      // A semana 28/09–04/10 pertence ao mês de setembro no banco,
      // mas é a primeira semana exibida em outubro. Portanto, a nova
      // semana deve começar em 05/10, e não reutilizar 28/09.
      const semanaAnterior = semanasAnteriores?.[0]
      if (semanaAnterior) {
        dataInicio = new Date(`${semanaAnterior.data_fim}T12:00:00`)
        dataInicio.setDate(dataInicio.getDate() + 1)
      } else {
        // Sem histórico: começa na primeira segunda-feira do mês.
        dataInicio = new Date(anoAtual, mesAtual - 1, 1, 12)
        while (dataInicio.getDay() !== 1) {
          dataInicio.setDate(dataInicio.getDate() + 1)
        }
      }
    }

    const formatarData = (data: Date) => {
      const ano = data.getFullYear()
      const mes = String(data.getMonth() + 1).padStart(2, "0")
      const dia = String(data.getDate()).padStart(2, "0")
      return `${ano}-${mes}-${dia}`
    }

    // A verificação anterior evita a maioria dos conflitos, mas não protege
    // contra duas tentativas simultâneas. O banco continua sendo a fonte de
    // verdade: se outra tentativa ocupar a data entre o SELECT e o INSERT,
    // avançamos para a próxima semana e tentamos novamente.
    for (let tentativa = 0; tentativa < 52; tentativa += 1) {
      const dataInicioTexto = formatarData(dataInicio)
      const dataFim = new Date(dataInicio)
      dataFim.setDate(dataFim.getDate() + 6)
      const dataFimTexto = formatarData(dataFim)
      const payloadSemana = {
        mes_id: mesData.id,
        data_inicio: dataInicioTexto,
        data_fim: dataFimTexto,
        leitura_semanal: "",
      }

      let novaSemana: Semana
      try {
        novaSemana = await vidaMinisterioApi<Semana>("POST", undefined, { acao: "criar-semana", dados: payloadSemana })
      } catch (error) {
        const erroApi = error as Error & { code?: string }
        if (erroApi.code === "23505") {
          dataInicio.setDate(dataInicio.getDate() + 7)
          continue
        }
        console.error("[v0] Erro ao inserir semana:", erroApi)
        toast.error("Não foi possível inserir a semana", {
          description: erroApi.message || "Verifique suas permissões e tente novamente.",
        })
        return
      }

      if (novaSemana) {
        setSemanas((semanasAtuais) => [...semanasAtuais, novaSemana])
        setSemanaAtiva(novaSemana.id)
        toast.success("Semana inserida", {
          description: "A nova semana foi adicionada ao mês.",
        })
        return
      }

    }

    toast.error("Não foi possível inserir a semana", {
      description: "Não há uma data semanal disponível para este período.",
    })
  }

  const removerSemana = async (semanaId: string) => {
    await vidaMinisterioApi("POST", undefined, { acao: "excluir-semana", id: semanaId })
    setSemanas((atuais) => atuais.filter((semana) => semana.id !== semanaId))
    setPartes((atuais) => atuais.filter((parte) => parte.semana_id !== semanaId))
    if (semanaAtiva === semanaId) setSemanaAtiva(semanas.find((semana) => semana.id !== semanaId)?.id ?? null)
  }

  const atualizarSemana = (semanaId: string, campo: string, valor: string | number | boolean | null) => {
    setSemanas((atuais) => atuais.map((semana) => (semana.id === semanaId ? { ...semana, [campo]: valor } : semana)))
    enfileirarSalvamento("semana", semanaId, () =>
      vidaMinisterioApi("POST", undefined, { acao: "atualizar-semana", id: semanaId, dados: { [campo]: valor } })
    )
  }

  // ─────────────────────────────────────────────
  // Partes genéricas
  // ────────────────────────────────────────────
  const adicionarParte = async (semanaId: string, secao: string) => {
    const partesSecao = partes.filter((p) => p.semana_id === semanaId && p.secao === secao)
    const ordem = partesSecao.length + 1

    const novaParte = await vidaMinisterioApi<Parte>("POST", undefined, {
      acao: "criar-parte",
      dados: { semana_id: semanaId, secao, titulo: "", ordem, sala: "principal", textos: [] },
    })
    setPartes((atuais) => [...atuais, { ...novaParte, textos: [] }])
  }

  const atualizarParte = (parteId: string, campo: string, valor: unknown) => {
    setPartes((atuais) => atuais.map((parte) => (parte.id === parteId ? { ...parte, [campo]: valor } : parte)))
    enfileirarSalvamento("parte", parteId, () =>
      vidaMinisterioApi("POST", undefined, { acao: "atualizar-parte", id: parteId, dados: { [campo]: valor } })
    )
  }

  const atualizarParteLote = (parteId: string, campos: Partial<Parte>) => {
    setPartes((atuais) => atuais.map((parte) => (parte.id === parteId ? { ...parte, ...campos } : parte)))
    enfileirarSalvamento("parte", parteId, () =>
      vidaMinisterioApi("POST", undefined, { acao: "atualizar-parte", id: parteId, dados: campos })
    )
  }

  const removerParte = async (parteId: string) => {
    await vidaMinisterioApi("POST", undefined, { acao: "excluir-parte", id: parteId })
    setPartes((atuais) => atuais.filter((parte) => parte.id !== parteId))
  }

  // ──────────────────────────────────────────────
  // Navegação de mês
  // ─────────────────────────────────────────────
  const mesAnterior = () => {
    if (mesAtual === 1) { setMesAtual(12); setAnoAtual(anoAtual - 1) }
    else setMesAtual(mesAtual - 1)
  }
  const mesProximo = () => {
    if (mesAtual === 12) { setMesAtual(1); setAnoAtual(anoAtual + 1) }
    else setMesAtual(mesAtual + 1)
  }

  const semanaAtualData = semanas.find((s) => s.id === semanaAtiva)
  const partesAtuais = partes.filter((p) => p.semana_id === semanaAtiva)

  const formatarData = (data: string) =>
    new Date(data + "T12:00:00").toLocaleDateString("pt-BR", { day: "2-digit", month: "short" })

  // ────────────────────────────────────────────
  // Renderização de parte: Tesouros
  // ────────────────────────��─────────────────────
  const renderParteTesouro = (parte: Parte) => {
    const ordemLabel =
      parte.ordem === TESOUROS_ORDEM.DISCURSO
        ? "Parte 1 – Discurso"
        : parte.ordem === TESOUROS_ORDEM.JOIAS
        ? "Parte 2 – Joias Espirituais"
        : "Parte 3 – Leitura da Bíblia"

    return (
      <div key={parte.id} className="bg-zinc-800/50 rounded-lg p-4 space-y-4">
        {/* Cabeçalho */}
        <div className="flex items-start gap-3">
          <div className="flex-1 space-y-1">
            <Label className="text-zinc-500 text-xs block">{ordemLabel}</Label>
            <div className="flex items-center gap-2">
              <Input
                value={parte.titulo || ""}
                onChange={(e) => atualizarParte(parte.id, "titulo", e.target.value)}
                placeholder="Título da parte"
                className="bg-zinc-900 border-zinc-700 text-sm flex-1"
              />
              <div className="flex items-center gap-1.5 shrink-0">
                <Input
                  type="number"
                  inputMode="numeric"
                  min={1}
                  value={parte.tempo || ""}
                  onChange={(e) => {
                    const val = e.target.value.replace(/\D/g, "")
                    atualizarParte(parte.id, "tempo", val)
                  }}
                  className="bg-zinc-900 border-zinc-700 text-sm w-16 text-center"
                />
                <span className="text-zinc-500 text-xs whitespace-nowrap">min</span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-1 mt-5">
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={() => removerParte(parte.id)}
            >
              <Trash2 className="w-4 h-4 text-red-400" />
            </Button>
          </div>
        </div>

        {/* Participante (sem sala, sem ajudante) */}
        <div className="space-y-2">
          <Select
            value={parte.participante_id || "none"}
            onValueChange={(value) => {
              const pub = publicadores.find((p) => p.id === value)
              atualizarParteLote(parte.id, {
                participante_id: value === "none" ? null : value,
                participante_nome: value === "none" ? null : (pub?.nome || null),
              })
            }}
          >
            <SelectTrigger className="bg-zinc-900 border-zinc-700 text-sm">
              <SelectValue placeholder="Selecione o participante" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">Selecione o participante</SelectItem>
              {publicadores.map((pub) => (
                <SelectItem key={pub.id} value={pub.id}>
                  {pub.nome}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>


      </div>
    )
  }

  // ─────────────────────────────────────────────
  // Renderização de parte: Faça Seu Melhor no Ministério
  // ──────────────────────────────────────────────
  const renderParteMinisterio = (parte: Parte, numeroParte?: number) => {
    const temAjudante = !!parte.ajudante_id
    const tipoLabel = temAjudante ? "Duas pessoas conversando" : "Discurso"

    return (
      <div key={parte.id} className="bg-zinc-800/50 rounded-lg p-4 space-y-4">
        {/* Título + Tempo */}
        <div className="flex items-start gap-3">
          <div className="flex-1 space-y-1">
            {numeroParte && (
              <span className="text-zinc-500 text-xs">Parte {numeroParte}</span>
            )}
            <div className="flex items-center gap-2">
              <Input
                value={parte.titulo || ""}
                onChange={(e) => atualizarParte(parte.id, "titulo", e.target.value)}
                placeholder="Título da parte (ex: Iniciando conversas)"
                className="bg-zinc-900 border-zinc-700 text-sm flex-1"
              />
              <div className="flex items-center gap-1.5 shrink-0">
                <Input
                  type="number"
                  inputMode="numeric"
                  min={1}
                  value={parte.tempo || ""}
                  onChange={(e) => {
                    const val = e.target.value.replace(/\D/g, "")
                    atualizarParte(parte.id, "tempo", val)
                  }}
                  className="bg-zinc-900 border-zinc-700 text-sm w-16 text-center"
                />
                <span className="text-zinc-500 text-xs whitespace-nowrap">min</span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={() => removerParte(parte.id)}
            >
              <Trash2 className="w-4 h-4 text-red-400" />
            </Button>
          </div>
        </div>

        {/* Participante + Ajudante */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          {/* Participante */}
          <div className="space-y-1">
            <Select
              value={parte.participante_id || "none"}
              onValueChange={(value) => {
                const pub = publicadores.find((p) => p.id === value)
                atualizarParteLote(parte.id, {
                  participante_id: value === "none" ? null : value,
                  participante_nome: value === "none" ? null : (pub?.nome || null),
                })
              }}
            >
              <SelectTrigger className="bg-zinc-900 border-zinc-700 text-sm">
                <SelectValue placeholder="Selecione o participante" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Selecione o participante</SelectItem>
                {publicadores.map((pub) => (
                  <SelectItem key={pub.id} value={pub.id}>
                    {pub.nome}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Ajudante */}
          <div className="space-y-1">
            <Select
              value={parte.ajudante_id || "none"}
              onValueChange={(value) => {
                const pub = publicadores.find((p) => p.id === value)
                atualizarParteLote(parte.id, {
                  ajudante_id: value === "none" ? null : value,
                  ajudante_nome: value === "none" ? null : (pub?.nome || null),
                })
              }}
            >
              <SelectTrigger className="bg-zinc-900 border-zinc-700 text-sm">
                <SelectValue placeholder="Ajudante (opcional)" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Sem ajudante</SelectItem>
                {publicadores.map((pub) => (
                  <SelectItem key={pub.id} value={pub.id}>
                    {pub.nome}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {/* Badge do tipo determinado pelo ajudante */}
            <p className="text-xs text-zinc-500 pl-1">
              Tipo:{" "}
              <span className={cn("font-medium", temAjudante ? "text-yellow-400" : "text-zinc-300")}>
                {tipoLabel}
              </span>
            </p>
          </div>
        </div>

      </div>
    )
  }

  // ──────────────────────────────────────────────
  // Renderizaç��o de parte genérica (Nossa Vida Cristã)
  // ──────────────────────────────────────────────
  const renderParteGenerica = (parte: Parte, secaoId: string, numeroParte?: number) => (
    <div key={parte.id} className="bg-zinc-800/50 rounded-lg p-3 space-y-3">
      <div className="flex items-start gap-3">
        <div className="flex-1 space-y-1">
          {numeroParte && (
            <span className="text-zinc-500 text-xs">Parte {numeroParte}</span>
          )}
          <div className="flex items-center gap-2">
            <Input
              value={parte.titulo || ""}
              onChange={(e) => atualizarParte(parte.id, "titulo", e.target.value)}
              placeholder="Título da parte"
              className="bg-zinc-900 border-zinc-700 text-sm flex-1"
            />
              <div className="flex items-center gap-1.5 shrink-0">
                <Input
                  type="number"
                  inputMode="numeric"
                  min={1}
                  value={parte.tempo || ""}
                  onChange={(e) => {
                    const val = e.target.value.replace(/\D/g, "")
                    atualizarParte(parte.id, "tempo", val)
                  }}
                  className="bg-zinc-900 border-zinc-700 text-sm w-16 text-center"
                />
                <span className="text-zinc-500 text-xs whitespace-nowrap">min</span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={() => removerParte(parte.id)}
            >
              <Trash2 className="w-4 h-4 text-red-400" />
            </Button>
          </div>
      </div>

      {/* Participante */}
      <div className="space-y-2">
        {!parte.titulo?.toLowerCase().includes("necessidades locais") && (
          <Select
            value={parte.participante_id || "none"}
            onValueChange={(value) => {
              const pub = publicadores.find((p) => p.id === value)
              atualizarParteLote(parte.id, {
                participante_id: value === "none" ? null : value,
                participante_nome: value === "none" ? null : (pub?.nome || null),
              })
            }}
          >
            <SelectTrigger className="bg-zinc-900 border-zinc-700 text-sm">
              <SelectValue placeholder="Selecione o participante" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">Selecione o participante</SelectItem>
              {publicadores.map((pub) => (
                <SelectItem key={pub.id} value={pub.id}>
                  {pub.nome}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}

        {/* Campos extras para Estudo Bíblico de Congregação */}
        {parte.titulo?.toLowerCase().includes("estudo bíblico") && (
          <div className="space-y-2 pt-1 border-t border-zinc-700/50">
            <div className="space-y-1">
              <Label className="text-xs text-zinc-400">Leitor do Estudo</Label>
              <div className="flex items-center gap-2">
                <Select
                  value={parte.leitor_id || "none"}
                  onValueChange={(value) => {
                    const pub = publicadores.find((p) => p.id === value)
                    atualizarParteLote(parte.id, {
                      leitor_id: value === "none" ? null : value,
                      leitor_nome: value === "none" ? null : (pub?.nome || null),
                    })
                  }}
                >
                  <SelectTrigger className="bg-zinc-900 border-zinc-700 text-sm flex-1">
                    <SelectValue placeholder="Selecione o leitor" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Selecione o leitor</SelectItem>
                    {publicadores.map((pub) => (
                      <SelectItem key={pub.id} value={pub.id}>
                        {pub.nome}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1">
              <Label className="text-xs text-zinc-400">Oração Final</Label>
              <div className="flex items-center gap-2">
                <Select
                  value={parte.oracao_final_id || "none"}
                  onValueChange={(value) => {
                    const pub = publicadores.find((p) => p.id === value)
                    atualizarParteLote(parte.id, {
                      oracao_final_id: value === "none" ? null : value,
                      oracao_final_nome: value === "none" ? null : (pub?.nome || null),
                    })
                  }}
                >
                  <SelectTrigger className="bg-zinc-900 border-zinc-700 text-sm flex-1">
                    <SelectValue placeholder="Selecione quem fará a oração final" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Selecione quem fará a oração final</SelectItem>
                    {publicadores.map((pub) => (
                      <SelectItem key={pub.id} value={pub.id}>
                        {pub.nome}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )

  // ──���───────────────────────────────���───────────
  // JSX principal
  // ─────────────────────────────────────────────
  if (loading) return <CenteredLoader />

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white">Vida e Ministério</h1>
          <p className="text-zinc-400">Gerencie as designações da reunião de meio de semana</p>
        </div>
      </div>

      {/* Navegação de Mês */}
      <Card className="bg-zinc-900/50 border-zinc-800">
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <Button variant="ghost" size="icon" onClick={mesAnterior}>
              <ChevronLeft className="w-5 h-5" />
            </Button>
            <div className="text-center">
              <h2 className="text-xl font-bold text-white">
                {meses.find((m) => m.valor === mesAtual)?.nome} {anoAtual}
              </h2>
              <p className="text-sm text-zinc-500">{semanas.length} semana(s) cadastrada(s)</p>
            </div>
  <Button variant="ghost" size="icon" onClick={mesProximo}>
  <ChevronRight className="w-5 h-5" />
  </Button>
          </div>
        </CardContent>
      </Card>

      {loading ? (
        <div className="text-center text-zinc-500 py-12">Carregando...</div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Lista de Semanas */}
          <Card className="bg-zinc-900/50 border-zinc-800 lg:col-span-1">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg text-white">Semanas</CardTitle>
                <Button size="sm" onClick={adicionarSemana}>
                  <Plus className="w-4 h-4 mr-1" /> Nova
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-2">
              {semanas.length === 0 ? (
                <p className="text-zinc-500 text-sm text-center py-4">Nenhuma semana cadastrada</p>
              ) : (
                semanas.map((semana, index) => (
                  <div
                    key={semana.id}
                    className={cn(
                      "p-3 rounded-lg cursor-pointer transition-all flex items-center justify-between group",
                      semanaAtiva === semana.id
                        ? "bg-blue-600/20 border border-blue-500/50"
                        : "bg-zinc-800/50 hover:bg-zinc-800"
                    )}
                    onClick={() => setSemanaAtiva(semana.id)}
                  >
                    <div>
                      <p className="text-sm font-medium text-white">Semana {index + 1}</p>
                      <p className="text-xs text-zinc-400">
                        {formatarData(semana.data_inicio)} - {formatarData(semana.data_fim)}
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="opacity-0 group-hover:opacity-100 h-7 w-7"
                      onClick={(e) => {
                        e.stopPropagation()
                        removerSemana(semana.id)
                      }}
                    >
                      <Trash2 className="w-4 h-4 text-red-400" />
                    </Button>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          {/* Detalhes da Semana */}
          <Card className="bg-zinc-900/50 border-zinc-800 lg:col-span-3">
            {semanaAtualData ? (
              <>
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-4">
                    <CardTitle className="text-lg text-white flex items-center gap-2">
                      <BookOpen className="w-5 h-5" />
                      {formatarData(semanaAtualData.data_inicio)} -{" "}
                      {formatarData(semanaAtualData.data_fim)}
                    </CardTitle>
                    <div className="flex flex-col gap-1 min-w-[200px]">
                      <Label className="text-zinc-400 text-xs">Livro e Capítulos</Label>
                      <Input
                        value={semanaAtualData.livro_biblia || ""}
                        onChange={(e) =>
                          atualizarSemana(semanaAtualData.id, "livro_biblia", e.target.value)
                        }
                        placeholder="Ex: Salmos 10-15"
                        className="bg-zinc-800 border-zinc-700 h-8 text-sm"
                      />
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* Checkbox Sem Reunião */}
                  <div className="space-y-3 p-4 rounded-lg border border-zinc-700 bg-zinc-800/50">
                    <div className="flex items-center space-x-3">
                      <Checkbox
                        id={`sem-reuniao-${semanaAtualData.id}`}
                        checked={semanaAtualData.sem_reuniao || false}
                        onCheckedChange={(checked) =>
                          atualizarSemana(semanaAtualData.id, "sem_reuniao", checked === true)
                        }
                      />
                      <Label 
                        htmlFor={`sem-reuniao-${semanaAtualData.id}`}
                        className="text-amber-400 font-medium cursor-pointer flex items-center gap-2"
                      >
                        <AlertTriangle className="w-4 h-4" />
                        Semana especial (sem reunião)
                      </Label>
                    </div>
                    
                    {semanaAtualData.sem_reuniao && (
                      <div className="space-y-2 pt-2">
                        <Label className="text-zinc-400 text-sm">Motivo</Label>
                        <Textarea
                          value={semanaAtualData.motivo_sem_reuniao || ""}
                          onChange={(e) =>
                            atualizarSemana(semanaAtualData.id, "motivo_sem_reuniao", e.target.value)
                          }
                          placeholder="Ex: Assembleia de Circuito, Congresso Regional, Celebração da Morte de Cristo..."
                          className="bg-zinc-900 border-zinc-600 min-h-[60px]"
                        />
                      </div>
                    )}
                  </div>

                  {/* Cânticos */}
                  {!semanaAtualData.sem_reuniao && (
                  <div className="grid grid-cols-3 gap-3">
                    {[
                      { campo: "cantico_inicial", label: "Cântico Inicial" },
                      { campo: "cantico_meio", label: "Cântico Meio" },
                      { campo: "cantico_final", label: "Cântico Final" },
                    ].map(({ campo, label }) => (
                      <div key={campo} className="space-y-2">
                        <Label className="text-zinc-400 text-xs">{label}</Label>
                        <Input
                          type="number"
                          value={(semanaAtualData as unknown as Record<string, unknown>)[campo] as number || ""}
                          onChange={(e) =>
                            atualizarSemana(
                              semanaAtualData.id,
                              campo,
                              e.target.value ? parseInt(e.target.value) : null
                            )
                          }
                          placeholder="Número"
                          className="bg-zinc-800 border-zinc-700"
                        />
                      </div>
                    ))}
                  </div>
                  )}

                  {/* Presidente e Oração Inicial */}
                  {!semanaAtualData.sem_reuniao && (
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2">
                      <Label className="text-zinc-400 text-xs">Presidente</Label>
                      <select
                        value={semanaAtualData.presidente || ""}
                        onChange={(e) =>
                          atualizarSemana(semanaAtualData.id, "presidente", e.target.value || null)
                        }
                        className="w-full h-9 rounded-md border border-zinc-700 bg-zinc-800 px-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="">Selecionar...</option>
                        {publicadores.map((p) => (
                          <option key={p.id} value={p.nome}>{p.nome}</option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-2">
                      <Label className="text-zinc-400 text-xs">Oração Inicial</Label>
                      <select
                        value={semanaAtualData.oracao_inicial || ""}
                        onChange={(e) =>
                          atualizarSemana(semanaAtualData.id, "oracao_inicial", e.target.value || null)
                        }
                        className="w-full h-9 rounded-md border border-zinc-700 bg-zinc-800 px-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="">Selecionar...</option>
                        {publicadores.map((p) => (
                          <option key={p.id} value={p.nome}>{p.nome}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  )}

                  {/* Seções */}
                  {!semanaAtualData.sem_reuniao && (() => {
                    // Calcula offset global de numeração por seção
                    // Tesouros: sempre 3 partes (1,2,3); Ministério começa em 4; Vida começa após Ministério
                    const numTesouros = partesAtuais.filter(p => p.secao === "tesouros").length
                    const numMinisterio = partesAtuais.filter(p => p.secao === "ministerio").length
                    const offsetMinisterio = numTesouros + 1           // sempre começa após tesouros (geralmente 4)
                    const offsetVida = numTesouros + numMinisterio + 1 // começa após ministério

                    return secoes.map((secao) => {
                      const partesSecao = partesAtuais.filter((p) => p.secao === secao.id)
                      const Icon = secao.icon
                      const offset =
                        secao.id === "ministerio" ? offsetMinisterio
                        : secao.id === "vida" ? offsetVida
                        : 1 // tesouros começa em 1, mas usa label próprio

                      return (
                        <div key={secao.id} className="space-y-3">
                          <div className="flex items-center justify-between">
                            <h3 className={cn("font-semibold flex items-center gap-2", secao.cor)}>
                              <Icon className="w-4 h-4" />
                              {secao.nome}
                            </h3>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => adicionarParte(semanaAtualData.id, secao.id)}
                            >
                              <Plus className="w-3 h-3 mr-1" /> Parte
                            </Button>
                          </div>

                          <div className="space-y-3">
                            {partesSecao.length === 0 ? (
                              <p className="text-zinc-500 text-sm py-2">Nenhuma parte cadastrada</p>
                            ) : (
                              partesSecao.map((parte, idx) =>
                                secao.id === "tesouros"
                                  ? renderParteTesouro(parte)
                                  : secao.id === "ministerio"
                                  ? renderParteMinisterio(parte, offset + idx)
                                  : renderParteGenerica(parte, secao.id, offset + idx)
                              )
                            )}
                          </div>
                        </div>
                      )
                    })
                  })()}
                </CardContent>
              </>
            ) : (
              <CardContent className="py-12 text-center text-zinc-500">
                Selecione ou crie uma semana para editar
              </CardContent>
            )}
          </Card>
        </div>
      )}

      {/* Componente de Impressão (oculto) */}
      <div className="hidden">
        <PrintVidaMinisterio
          ref={printRef}
          mes={mesAtual}
          ano={anoAtual}
          semanas={semanas}
          partes={partes}
          canticos={canticos}
        />
      </div>
    </div>
  )
}
