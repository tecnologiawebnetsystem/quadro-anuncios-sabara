"use client"

import { useState, useEffect, useMemo } from "react"
import { CenteredLoader } from "@/components/ui/page-loader"
import { ArrowLeft, ArrowRight, Calendar, Users, Mic, BookOpen, BarChart3 } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Input } from "@/components/ui/input"
import { SeletorPublicador, type Publicador } from "@/components/reuniao/seletor-publicador"
import { toast } from "sonner"
import useSWR from "swr"

// Tipos
interface DesignacaoReuniao {
  id?: string
  data: string
  mes: string
  presidente_id: string | null
  presidente_nome: string
  leitor_sentinela_id: string | null
  leitor_sentinela_nome: string
  sem_reuniao?: boolean
  motivo_sem_reuniao?: string | null
}

interface DiscursoPublico {
  id?: string
  data: string
  tema: string
  orador_nome: string | null
  orador_congregacao: string | null
  orador_salao: string | null
  observacoes: string | null
}

interface AssistenciaReuniao {
  id?: string
  data: string
  mes: string
  dia_semana: string
  presencial: number
  zoom: number
}

const mesesDisponiveis = Array.from({ length: 24 }, (_, indice) => {
  const data = new Date(2026, indice, 1)
  const value = `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, "0")}`
  const label = data.toLocaleDateString("pt-BR", { month: "long", year: "numeric" })
  return { value, label: label.charAt(0).toLocaleUpperCase("pt-BR") + label.slice(1) }
})

// Calcular índice do mês atual baseado na data do sistema
function calcularIndiceMesAtual(): number {
  const agora = new Date()
  const mesAtual = `${agora.getFullYear()}-${String(agora.getMonth() + 1).padStart(2, "0")}`
  const indice = mesesDisponiveis.findIndex(m => m.value === mesAtual)
  return indice >= 0 ? indice : 0
}

// Gerar domingos ou quintas do mês
function gerarDiasDoMes(ano: number, mes: number, diaSemana: number): string[] {
  const datas: string[] = []
  const ultimoDia = new Date(ano, mes + 1, 0)
  
  for (let dia = 1; dia <= ultimoDia.getDate(); dia++) {
    const data = new Date(ano, mes, dia)
    if (data.getDay() === diaSemana) {
      datas.push(data.toISOString().split("T")[0])
    }
  }
  
  return datas
}

function formatarData(dataStr: string): string {
  const data = new Date(dataStr + "T12:00:00")
  return data.toLocaleDateString("pt-BR", { day: "2-digit", month: "short" })
}

function formatarDataCurta(dataStr: string): string {
  const data = new Date(dataStr + "T12:00:00")
  return data.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" })
}

async function buscarDadosReuniao<T>(url: string): Promise<T> {
  const response = await fetch(url)
  const result = await response.json()
  if (!response.ok) throw new Error(result.error || "Não foi possível carregar as reuniões")
  return result as T
}

async function salvarRegistroReuniao<T>(entidade: "designacao" | "discurso" | "assistencia", dados: object, id?: string): Promise<T> {
  const response = await fetch("/api/reunioes-publicas", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ entidade, dados, id }),
  })
  const result = await response.json()
  if (!response.ok) throw new Error(result.error || "Não foi possível salvar")
  return result as T
}

export default function ReunioesPublicasPage() {
  const [activeTab, setActiveTab] = useState("designacoes")
  
  // Estados
  const [designacoes, setDesignacoes] = useState<DesignacaoReuniao[]>([])
  const [discursos, setDiscursos] = useState<DiscursoPublico[]>([])
  const [assistencia, setAssistencia] = useState<AssistenciaReuniao[]>([])
  
  // Estado para navegação de meses
  const [mesAtualIndex, setMesAtualIndex] = useState(() => calcularIndiceMesAtual())
  const mesAtual = mesesDisponiveis[mesAtualIndex]

  const { data: dadosMes, error: erroCarregamento, isLoading: loading } = useSWR<{
    designacoes: DesignacaoReuniao[]
    discursos: DiscursoPublico[]
    assistencia: AssistenciaReuniao[]
  }>(
    `/api/reunioes-publicas?mes=${encodeURIComponent(mesAtual.value)}`,
    buscarDadosReuniao,
  )

  useEffect(() => {
    if (!dadosMes) return
    setDesignacoes(dadosMes.designacoes)
    setDiscursos(dadosMes.discursos)
    setAssistencia(dadosMes.assistencia)
  }, [dadosMes])

  useEffect(() => {
    if (!erroCarregamento) return
    console.error("Erro ao carregar reuniões públicas:", erroCarregamento)
    toast.error("Não foi possível carregar os dados do mês")
  }, [erroCarregamento])

  // Salvar designação (presidente e leitor)
  async function salvarDesignacao(
    data: string,
    campo: "presidente" | "leitor_sentinela",
    publicador: Publicador | null
  ) {
    const existente = designacoes.find((item) => item.data === data)
    const etapa = existente?.id ? "atualizar" : "inserir"

    try {
      const dadosBase: Partial<DesignacaoReuniao> = {
        data,
        mes: mesAtual.value,
        ...(campo === "presidente"
          ? { presidente_id: publicador?.id || null, presidente_nome: publicador?.nome || "" }
          : { leitor_sentinela_id: publicador?.id || null, leitor_sentinela_nome: publicador?.nome || "" }),
      }

      if (existente?.id) {
        const atualizado = await salvarRegistroReuniao<DesignacaoReuniao>("designacao", dadosBase, existente.id)
        setDesignacoes((prev) => prev.map((item) => item.id === existente.id ? atualizado : item))
      } else {
        const novosDados: DesignacaoReuniao = {
          data,
          mes: mesAtual.value,
          presidente_id: campo === "presidente" ? (publicador?.id || null) : null,
          presidente_nome: campo === "presidente" ? (publicador?.nome || "") : "",
          leitor_sentinela_id: campo === "leitor_sentinela" ? (publicador?.id || null) : null,
          leitor_sentinela_nome: campo === "leitor_sentinela" ? (publicador?.nome || "") : "",
        }

        const novoData = await salvarRegistroReuniao<DesignacaoReuniao>("designacao", novosDados)
        setDesignacoes((prev) => [...prev.filter((item) => item.data !== data), novoData])
      }

      toast.success("Salvo com sucesso")
    } catch (error) {
      const erroSupabase = typeof error === "object" && error !== null
        ? error as { code?: unknown; message?: unknown; details?: unknown; hint?: unknown }
        : null
      const mensagem = error instanceof Error
        ? error.message
        : typeof erroSupabase?.message === "string"
          ? erroSupabase.message
          : String(error)
      const detalhes = {
        data,
        campo,
        etapa,
        codigo: erroSupabase?.code,
        mensagem,
        detalhes: erroSupabase?.details,
        dica: erroSupabase?.hint,
      }

      console.error("[v0] Falha ao salvar designação de Reunião Pública", detalhes, error)
      toast.error(`Não foi possível salvar: ${mensagem}`)
    }
  }

  // Salvar discurso público
  async function salvarStatusReuniao(data: string, semReuniao: boolean, motivo: string) {
    const existente = designacoes.find((d) => d.data === data)
    const dados = { data, mes: mesAtual.value, sem_reuniao: semReuniao, motivo_sem_reuniao: semReuniao ? motivo : null }

    try {
      const payload = existente?.id
        ? dados
        : { ...dados, presidente_id: null, presidente_nome: "", leitor_sentinela_id: null, leitor_sentinela_nome: "" }
      const registro = await salvarRegistroReuniao<DesignacaoReuniao>("designacao", payload, existente?.id)
      setDesignacoes((prev) => existente?.id
        ? prev.map((item) => item.id === existente.id ? registro : item)
        : [...prev.filter((item) => item.data !== data), registro])
      toast.success("Status da reunião salvo")
    } catch (error) {
      console.error("Erro ao salvar status da reunião:", error)
      toast.error("Erro ao salvar status da reunião")
    }
  }

  // Salvar discurso público
  async function salvarDiscurso(data: string, campo: string, valor: string) {
    if (!valor.trim()) return

    try {
      const existente = discursos.find((item) => item.data === data)
      const dados: Partial<DiscursoPublico> = existente
        ? { [campo]: valor }
        : campo === "tema"
          ? { data, tema: valor, orador_nome: null, orador_congregacao: null, observacoes: null }
          : {}

      if (!existente && campo !== "tema") {
        toast.error("Insira o tema do discurso antes do orador")
        return
      }

      const registro = await salvarRegistroReuniao<DiscursoPublico>("discurso", dados, existente?.id)
      setDiscursos((prev) => existente
        ? prev.map((item) => item.data === data ? registro : item)
        : [...prev, registro])

      toast.success("Salvo com sucesso")
    } catch (error) {
      console.error("Erro ao salvar discurso:", error)
      toast.error("Erro ao salvar")
    }
  }

  // Salvar assistência
  async function salvarAssistencia(data: string, diaSemana: string, campo: "presencial" | "zoom", valor: number) {
    const existente = assistencia.find(a => a.data === data && a.dia_semana === diaSemana)
    
    const dadosBase: Partial<AssistenciaReuniao> = {
      data,
      mes: mesAtual.value,
      dia_semana: diaSemana,
    }
    
    if (campo === "presencial") {
      dadosBase.presencial = valor
    } else {
      dadosBase.zoom = valor
    }
    
    try {
      const payload = existente?.id
        ? dadosBase
        : {
            data,
            mes: mesAtual.value,
            dia_semana: diaSemana,
            presencial: campo === "presencial" ? valor : 0,
            zoom: campo === "zoom" ? valor : 0,
          }
      const registro = await salvarRegistroReuniao<AssistenciaReuniao>("assistencia", payload, existente?.id)
      setAssistencia((prev) => existente?.id
        ? prev.map((item) => item.id === existente.id ? registro : item)
        : [...prev.filter((item) => !(item.data === data && item.dia_semana === diaSemana)), registro])
      
      toast.success("Salvo com sucesso")
    } catch (error) {
      console.error("Erro ao salvar:", error)
      toast.error("Erro ao salvar")
    }
  }

  // Navegação de meses
  const irParaMesAnterior = () => {
    if (mesAtualIndex > 0) setMesAtualIndex(mesAtualIndex - 1)
  }
  
  const irParaProximoMes = () => {
    if (mesAtualIndex < mesesDisponiveis.length - 1) setMesAtualIndex(mesAtualIndex + 1)
  }

  // A reunião pública passa de domingo para sábado em janeiro de 2027.
  const diaReuniaoFimDeSemana = mesAtual.value >= "2027-01" ? 6 : 0
  const diaSemanaFimDeSemana = diaReuniaoFimDeSemana === 6 ? "sabado" : "domingo"
  const diasReuniaoFimDeSemana = useMemo(() => {
    const [ano, mes] = mesAtual.value.split("-").map(Number)
    return gerarDiasDoMes(ano, mes - 1, diaReuniaoFimDeSemana)
  }, [mesAtual.value, diaReuniaoFimDeSemana])

  const quintasDoMes = useMemo(() => {
    const [ano, mes] = mesAtual.value.split("-").map(Number)
    return gerarDiasDoMes(ano, mes - 1, 4)
  }, [mesAtual.value])

  if (loading) return <CenteredLoader />

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="text-center">
        <h1 className="text-2xl font-bold text-foreground">Reuniões Públicas</h1>
        <p className="text-muted-foreground">Gerencie as designações e assistência das reuniões</p>
      </div>

      {/* Navegação de meses */}
      <div className="flex items-center justify-center gap-8">
        <button
          onClick={irParaMesAnterior}
          disabled={mesAtualIndex === 0}
          className="flex h-10 w-10 items-center justify-center rounded-full border border-blue-200 bg-blue-50 text-blue-600 transition-all hover:bg-blue-100 disabled:opacity-30 dark:border-blue-800 dark:bg-blue-950 dark:text-blue-400"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div className="text-center">
          <h2 className="text-xl font-bold text-foreground">{mesAtual.label}</h2>
        </div>
        <button
          onClick={irParaProximoMes}
          disabled={mesAtualIndex === mesesDisponiveis.length - 1}
          className="flex h-10 w-10 items-center justify-center rounded-full border border-blue-200 bg-blue-50 text-blue-600 transition-all hover:bg-blue-100 disabled:opacity-30 dark:border-blue-800 dark:bg-blue-950 dark:text-blue-400"
        >
          <ArrowRight className="h-5 w-5" />
        </button>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-3 bg-zinc-800/50">
          <TabsTrigger value="designacoes" className="text-xs sm:text-sm">Presidente/Leitor</TabsTrigger>
          <TabsTrigger value="discursos" className="text-xs sm:text-sm">Discursos</TabsTrigger>
          <TabsTrigger value="assistencia" className="text-xs sm:text-sm">Assistência</TabsTrigger>
        </TabsList>

        {/* PRESIDENTE E LEITOR DE SENTINELA */}
        <TabsContent value="designacoes" className="mt-6">
          <Card className="border-0 bg-card/50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5 text-blue-500" />
                Presidente de Conferência / Leitor de A Sentinela
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {/* Cabeçalho */}
                <div className="hidden sm:grid grid-cols-3 gap-4 pb-2 border-b border-zinc-700">
                  <div className="text-sm font-medium text-muted-foreground">Data</div>
                  <div className="text-sm font-medium text-muted-foreground">Presidente de Conferência</div>
                  <div className="text-sm font-medium text-muted-foreground">Leitor de A Sentinela</div>
                </div>
                
                {diasReuniaoFimDeSemana.map((data) => {
                  const registro = designacoes.find(d => d.data === data)
                  return (
                    <div key={data} className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 rounded-lg bg-zinc-800/30">
                      <div className="flex items-center gap-2">
                        <Calendar className="h-4 w-4 text-muted-foreground sm:hidden" />
                        <span className="font-medium text-foreground">{formatarData(data)}</span>
                        <span className="text-xs text-muted-foreground">{diaReuniaoFimDeSemana === 6 ? "Sábado" : "Domingo"}</span>
                      </div>
                      <div>
                        <label className="text-xs text-muted-foreground sm:hidden mb-1 block">Presidente</label>
                        <SeletorPublicador
                          value={registro?.presidente_id || undefined}
                          onSelect={(p) => salvarDesignacao(data, "presidente", p)}
                          filtro="irmaos"
                          placeholder="Selecionar presidente..."
                          className="w-full"
                        />
                      </div>
                      <div>
                        <label className="text-xs text-muted-foreground sm:hidden mb-1 block">Leitor</label>
                        <SeletorPublicador
                          value={registro?.leitor_sentinela_id || undefined}
                          onSelect={(p) => salvarDesignacao(data, "leitor_sentinela", p)}
                          filtro="irmaos"
                          placeholder="Selecionar leitor..."
                          className="w-full"
                        />
                      </div>
                      <div className="sm:col-span-3 space-y-2 border-t border-zinc-700/70 pt-3">
                        <label className="flex items-center gap-2 text-sm text-foreground">
                          <input
                            type="checkbox"
                            checked={registro?.sem_reuniao ?? false}
                            onChange={(event) => salvarStatusReuniao(data, event.target.checked, registro?.motivo_sem_reuniao || "")}
                            className="h-4 w-4 accent-red-600"
                          />
                          Não haverá reunião neste dia
                        </label>
                        {registro?.sem_reuniao && (
                          <Input
                            value={registro.motivo_sem_reuniao || ""}
                            onChange={(event) => setDesignacoes((prev) => prev.map((d) => d.data === data ? { ...d, motivo_sem_reuniao: event.target.value } : d))}
                            onBlur={(event) => salvarStatusReuniao(data, true, event.target.value)}
                            placeholder="Descreva o motivo..."
                            className="bg-zinc-800/50 border-zinc-700"
                          />
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ARRANJO DE DISCURSOS */}
        <TabsContent value="discursos" className="mt-6">
          <Card className="border-0 bg-card/50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Mic className="h-5 w-5 text-amber-500" />
                Arranjo de Discursos Públicos
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
  {diasReuniaoFimDeSemana.map((data) => {
  const registro = discursos.find(d => d.data === data)
  const statusReuniao = designacoes.find(d => d.data === data)
  return (
                    <div key={data} className="p-4 rounded-lg bg-zinc-800/30 space-y-3">
  <div className="flex items-center gap-2">
  <Calendar className="h-4 w-4 text-muted-foreground" />
  <span className="font-medium text-foreground">{formatarData(data)}</span>
  <span className="text-xs text-muted-foreground">{diaReuniaoFimDeSemana === 6 ? "Sábado" : "Domingo"}</span>
  </div>
  <div className="space-y-2 rounded-md border border-zinc-700/70 bg-zinc-900/20 p-3">
  <label className="flex items-center gap-2 text-sm text-foreground">
  <input
  type="checkbox"
  checked={statusReuniao?.sem_reuniao ?? false}
  onChange={(event) => salvarStatusReuniao(data, event.target.checked, statusReuniao?.motivo_sem_reuniao || "")}
  className="h-4 w-4 accent-red-600"
  />
  Não haverá reunião neste dia
  </label>
  {statusReuniao?.sem_reuniao && (
  <Input
  value={statusReuniao.motivo_sem_reuniao || ""}
  onChange={(event) => setDesignacoes((prev) => prev.map((d) => d.data === data ? { ...d, motivo_sem_reuniao: event.target.value } : d))}
  onBlur={(event) => salvarStatusReuniao(data, true, event.target.value)}
  placeholder="Descreva o motivo..."
  className="bg-zinc-800/50 border-zinc-700"
  />
  )}
  </div>
  {!statusReuniao?.sem_reuniao && <>
  <div className="space-y-1">
                        <label className="text-xs text-muted-foreground">Tema do Discurso</label>
                        <Input
                          value={registro?.tema || ""}
                          onChange={(e) => setDiscursos(prev => {
                            const existe = prev.find(d => d.data === data)
                            if (existe) {
                              return prev.map(d => d.data === data ? { ...d, tema: e.target.value } : d)
                            }
                            return [...prev, { data, tema: e.target.value } as DiscursoPublico]
                          })}
                          onBlur={(e) => salvarDiscurso(data, "tema", e.target.value)}
                          placeholder="Digite o tema do discurso..."
                          className="bg-zinc-800/50 border-zinc-700"
                        />
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        <div className="space-y-1">
                          <label className="text-xs text-muted-foreground">Nome do Orador</label>
                          <Input
                            value={registro?.orador_nome || ""}
                            onChange={(e) => setDiscursos(prev => {
                              const existe = prev.find(d => d.data === data)
                              if (existe) {
                                return prev.map(d => d.data === data ? { ...d, orador_nome: e.target.value } : d)
                              }
                              return [...prev, { data, orador_nome: e.target.value, tema: "" } as DiscursoPublico]
                            })}
                            onBlur={(e) => salvarDiscurso(data, "orador_nome", e.target.value)}
                            placeholder="Nome do orador..."
                            className="bg-zinc-800/50 border-zinc-700"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-xs text-muted-foreground">Congregação</label>
                          <Input
                            value={registro?.orador_congregacao || ""}
                            onChange={(e) => setDiscursos(prev => {
                              const existe = prev.find(d => d.data === data)
                              if (existe) {
                                return prev.map(d => d.data === data ? { ...d, orador_congregacao: e.target.value } : d)
                              }
                              return [...prev, { data, orador_congregacao: e.target.value, tema: "" } as DiscursoPublico]
                            })}
                            onBlur={(e) => salvarDiscurso(data, "orador_congregacao", e.target.value)}
                            placeholder="Congregação..."
                            className="bg-zinc-800/50 border-zinc-700"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-xs text-muted-foreground">Salão</label>
                          <Input
                            value={registro?.orador_salao || ""}
                            onChange={(e) => setDiscursos(prev => {
                              const existe = prev.find(d => d.data === data)
                              if (existe) {
                                return prev.map(d => d.data === data ? { ...d, orador_salao: e.target.value } : d)
                              }
                              return [...prev, { data, orador_salao: e.target.value, tema: "" } as DiscursoPublico]
                            })}
                            onBlur={(e) => salvarDiscurso(data, "orador_salao", e.target.value)}
                            placeholder="Ex: Salão do Reino, Salão Central..."
                            className="bg-zinc-800/50 border-zinc-700"
                          />
                        </div>
                      </div>
  </>}
                    </div>
                  )
                })}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ASSISTÊNCIA ÀS REUNIÕES */}
        <TabsContent value="assistencia" className="mt-6">
          <div className="space-y-6">
            {/* Quinta-feira */}
            <Card className="border-0 bg-card/50">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="h-5 w-5 text-green-500" />
                  Assistência às Reuniões - Quinta-feira
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-zinc-700">
                        <th className="text-left py-2 px-2 text-sm text-muted-foreground">Tipo</th>
                        {quintasDoMes.map(data => (
                          <th key={data} className="text-center py-2 px-2 text-sm text-muted-foreground">
                            {formatarDataCurta(data)}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      <tr className="border-b border-zinc-800">
                        <td className="py-3 px-2 text-sm font-medium">Presencial</td>
                        {quintasDoMes.map(data => {
                          const registro = assistencia.find(a => a.data === data && a.dia_semana === "quinta")
                          return (
                            <td key={data} className="py-2 px-1">
                              <Input
                                type="number"
                                min="0"
                                value={registro?.presencial || ""}
                                onChange={(e) => setAssistencia(prev => {
                                  const existe = prev.find(a => a.data === data && a.dia_semana === "quinta")
                                  if (existe) {
                                    return prev.map(a => a.data === data && a.dia_semana === "quinta" 
                                      ? { ...a, presencial: parseInt(e.target.value) || 0 } : a)
                                  }
                                  return [...prev, { data, mes: mesAtual.value, dia_semana: "quinta", presencial: parseInt(e.target.value) || 0, zoom: 0 } as AssistenciaReuniao]
                                })}
                                onBlur={(e) => salvarAssistencia(data, "quinta", "presencial", parseInt(e.target.value) || 0)}
                                className="w-16 text-center bg-zinc-800/50 border-zinc-700"
                              />
                            </td>
                          )
                        })}
                      </tr>
                      <tr>
                        <td className="py-3 px-2 text-sm font-medium">Zoom</td>
                        {quintasDoMes.map(data => {
                          const registro = assistencia.find(a => a.data === data && a.dia_semana === "quinta")
                          return (
                            <td key={data} className="py-2 px-1">
                              <Input
                                type="number"
                                min="0"
                                value={registro?.zoom || ""}
                                onChange={(e) => setAssistencia(prev => {
                                  const existe = prev.find(a => a.data === data && a.dia_semana === "quinta")
                                  if (existe) {
                                    return prev.map(a => a.data === data && a.dia_semana === "quinta" 
                                      ? { ...a, zoom: parseInt(e.target.value) || 0 } : a)
                                  }
                                  return [...prev, { data, mes: mesAtual.value, dia_semana: "quinta", presencial: 0, zoom: parseInt(e.target.value) || 0 } as AssistenciaReuniao]
                                })}
                                onBlur={(e) => salvarAssistencia(data, "quinta", "zoom", parseInt(e.target.value) || 0)}
                                className="w-16 text-center bg-zinc-800/50 border-zinc-700"
                              />
                            </td>
                          )
                        })}
                      </tr>
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>

            {/* Reunião de fim de semana */}
            <Card className="border-0 bg-card/50">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="h-5 w-5 text-blue-500" />
                  Assistência às Reuniões - {diaReuniaoFimDeSemana === 6 ? "Sábado" : "Domingo"}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-zinc-700">
                        <th className="text-left py-2 px-2 text-sm text-muted-foreground">Tipo</th>
                        {diasReuniaoFimDeSemana.map(data => (
                          <th key={data} className="text-center py-2 px-2 text-sm text-muted-foreground">
                            {formatarDataCurta(data)}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      <tr className="border-b border-zinc-800">
                        <td className="py-3 px-2 text-sm font-medium">Presencial</td>
                        {diasReuniaoFimDeSemana.map(data => {
                          const registro = assistencia.find(a => a.data === data && a.dia_semana === diaSemanaFimDeSemana)
                          return (
                            <td key={data} className="py-2 px-1">
                              <Input
                                type="number"
                                min="0"
                                value={registro?.presencial || ""}
                                onChange={(e) => setAssistencia(prev => {
                                  const existe = prev.find(a => a.data === data && a.dia_semana === diaSemanaFimDeSemana)
                                  if (existe) {
                                    return prev.map(a => a.data === data && a.dia_semana === diaSemanaFimDeSemana
                                      ? { ...a, presencial: parseInt(e.target.value) || 0 } : a)
                                  }
                                  return [...prev, { data, mes: mesAtual.value, dia_semana: diaSemanaFimDeSemana, presencial: parseInt(e.target.value) || 0, zoom: 0 } as AssistenciaReuniao]
                                })}
                                onBlur={(e) => salvarAssistencia(data, diaSemanaFimDeSemana, "presencial", parseInt(e.target.value) || 0)}
                                className="w-16 text-center bg-zinc-800/50 border-zinc-700"
                              />
                            </td>
                          )
                        })}
                      </tr>
                      <tr>
                        <td className="py-3 px-2 text-sm font-medium">Zoom</td>
                        {diasReuniaoFimDeSemana.map(data => {
                          const registro = assistencia.find(a => a.data === data && a.dia_semana === diaSemanaFimDeSemana)
                          return (
                            <td key={data} className="py-2 px-1">
                              <Input
                                type="number"
                                min="0"
                                value={registro?.zoom || ""}
                                onChange={(e) => setAssistencia(prev => {
                                  const existe = prev.find(a => a.data === data && a.dia_semana === diaSemanaFimDeSemana)
                                  if (existe) {
                                    return prev.map(a => a.data === data && a.dia_semana === diaSemanaFimDeSemana
                                      ? { ...a, zoom: parseInt(e.target.value) || 0 } : a)
                                  }
                                  return [...prev, { data, mes: mesAtual.value, dia_semana: diaSemanaFimDeSemana, presencial: 0, zoom: parseInt(e.target.value) || 0 } as AssistenciaReuniao]
                                })}
                                onBlur={(e) => salvarAssistencia(data, diaSemanaFimDeSemana, "zoom", parseInt(e.target.value) || 0)}
                                className="w-16 text-center bg-zinc-800/50 border-zinc-700"
                              />
                            </td>
                          )
                        })}
                      </tr>
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}
