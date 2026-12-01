"use client"

import { useState, useEffect, useCallback, useMemo } from "react"
import { CenteredLoader } from "@/components/ui/page-loader"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { ChevronLeft, ChevronRight, Calendar, Clock, Mail, Sun, MapPin, Users } from "lucide-react"
import { useSync } from "@/lib/contexts/sync-context"
import { createClient } from "@/lib/supabase/client"

interface CampoSemana {
  id: string
  data: string
  mes: string
  dia_semana: string
  dirigente_nome: string
  periodo: string
  horario: string
  local_tipo: "salao" | "outro" | null
  local: string | null
}

interface CampoCartas {
  id: string
  data: string
  mes: string
  dia_semana: string
  descricao: string
  responsavel_nome: string
  periodo: string
  horario: string
}

interface CampoSabado {
  id: string
  data: string
  mes: string
  periodo: string
  horario: string
  local_tipo: "salao" | "outro" | null
  local: string | null
  dirigente_nome: string
}

interface CampoDomingo {
  id: string
  data: string
  mes: string
  horario: string
  dirigente_nome: string | null
  motivo: string | null
  tipo: "individual" | "grupo" | "salao" | "nao_tera"
}

const meses = [
  { valor: "2026-01", label: "Janeiro 2026" },
  { valor: "2026-02", label: "Fevereiro 2026" },
  { valor: "2026-03", label: "Março 2026" },
  { valor: "2026-04", label: "Abril 2026" },
  { valor: "2026-05", label: "Maio 2026" },
  { valor: "2026-06", label: "Junho 2026" },
  { valor: "2026-07", label: "Julho 2026" },
  { valor: "2026-08", label: "Agosto 2026" },
  { valor: "2026-09", label: "Setembro 2026" },
  { valor: "2026-10", label: "Outubro 2026" },
  { valor: "2026-11", label: "Novembro 2026" },
  { valor: "2026-12", label: "Dezembro 2026" },
]

// Calcular índice do mês atual baseado na data do sistema
function calcularIndiceMesAtual(): number {
  const agora = new Date()
  const mesAtual = `${agora.getFullYear()}-${String(agora.getMonth() + 1).padStart(2, "0")}`
  const indice = meses.findIndex(m => m.valor === mesAtual)
  return indice >= 0 ? indice : 0
}

const diasSemanaLabel: Record<string, string> = {
  segunda: "Segunda",
  terca: "Terça",
  quarta: "Quarta",
  quinta: "Quinta",
  sexta: "Sexta",
}

export default function ConsultaServicoCampoPage() {
  const [mesAtual, setMesAtual] = useState(() => calcularIndiceMesAtual())
  const [campoSemana, setCampoSemana] = useState<CampoSemana[]>([])
  const [campoCartas, setCampoCartas] = useState<CampoCartas[]>([])
  const [campoSabado, setCampoSabado] = useState<CampoSabado[]>([])
  const [campoDomingo, setCampoDomingo] = useState<CampoDomingo[]>([])
  const [loading, setLoading] = useState(true)
  const { syncTrigger } = useSync()
  
  const supabase = createClient()
  const mes = meses[mesAtual]

  // Carregar dados fixos (nenhum, pois agora tudo é mensal)
  const carregarDadosFixos = useCallback(async () => {
    // Não há mais dados fixos - tudo é mensal agora
  }, [])

  // Carregar dados mensais (semana, cartas, sábados e domingos)
  const carregarDadosMes = useCallback(async () => {
    setLoading(true)
    try {
      // Carregar Durante a Semana do mês
      const { data: semanaData } = await supabase
        .from("servico_campo_semana")
        .select("*")
        .eq("mes", mes.valor)
        .eq("ativo", true)
        .not("dia_semana", "is", null)
        .neq("dia_semana", "")
        .order("dia_semana")
      
      if (semanaData) setCampoSemana(semanaData)
      
      const { data: sabadoData } = await supabase
        .from("servico_campo_sabado")
        .select("*")
        .eq("mes", mes.valor)
        .order("data")
      
      if (sabadoData) setCampoSabado(sabadoData)
      
      const { data: domingoData } = await supabase
        .from("servico_campo_domingo")
        .select("*")
        .eq("mes", mes.valor)
        .order("data")
      
      if (domingoData) setCampoDomingo(domingoData)
      
      // Carregar cartas do mês
      const { data: cartasData } = await supabase
        .from("servico_campo_cartas")
        .select("*")
        .eq("mes", mes.valor)
        .eq("ativo", true)
        .order("data")
      
      if (cartasData) setCampoCartas(cartasData)
    } catch (error) {
      console.error("Erro ao carregar dados:", error)
    } finally {
      setLoading(false)
    }
  }, [mes.valor])

  useEffect(() => {
    carregarDadosFixos()
  }, [carregarDadosFixos, syncTrigger])

  useEffect(() => {
    carregarDadosMes()
  }, [carregarDadosMes, syncTrigger])

  const navegarMes = (direcao: "anterior" | "proximo") => {
    if (direcao === "anterior" && mesAtual > 0) {
      setMesAtual(mesAtual - 1)
    } else if (direcao === "proximo" && mesAtual < meses.length - 1) {
      setMesAtual(mesAtual + 1)
    }
  }

  const formatarData = (data: string) => {
    // Extrai dia/mês direto da string para evitar offset UTC
    const [, m, d] = data.split("-")
    return `${d}/${m}`
  }

  // Agrupar sábados por período
  const sabadosManha = campoSabado.filter(s => s.periodo === "manha")
  const sabadosTarde = campoSabado.filter(s => s.periodo === "tarde")

  // Ordenar dias da semana
  const ordemDias = ["segunda", "terca", "quarta", "quinta", "sexta"]
  const campoSemanaOrdenado = [...campoSemana]
  .filter((item) => ordemDias.includes(item.dia_semana))
  .sort((a, b) => ordemDias.indexOf(a.dia_semana) - ordemDias.indexOf(b.dia_semana))

  if (loading) return <CenteredLoader />
  
  return (
    <div className="max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-3">
            <MapPin className="h-6 w-6 text-green-500" />
            Serviço de Campo
          </h1>
          <p className="text-zinc-400 text-sm">Dirigentes e programação do ministério</p>
        </div>
      </div>

      <div className="space-y-6">
        {/* PROGRAMA DURANTE A SEMANA */}
        <Card className="bg-zinc-900/50 border-zinc-800">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-medium text-white flex items-center gap-2">
              <Calendar className="h-5 w-5 text-blue-500" />
              Programa de Ministério de Campo Durante a Semana
            </CardTitle>
          </CardHeader>
          <CardContent>
            {campoSemanaOrdenado.length === 0 ? (
              <p className="text-zinc-500 text-sm text-center py-4">Nenhum programa cadastrado</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-zinc-800">
                      <th className="text-left py-2 px-3 text-zinc-400 font-medium">Dias</th>
                      <th className="text-left py-2 px-3 text-zinc-400 font-medium">Dirigentes</th>
                      <th className="text-center py-2 px-3 text-zinc-400 font-medium">Horários</th>
                    </tr>
                  </thead>
                  <tbody>
                    {campoSemanaOrdenado.map((item) => (
                      <tr key={item.id} className="border-b border-zinc-800/50">
                        <td className="py-3 px-3 font-medium text-white">{diasSemanaLabel[item.dia_semana]}</td>
                        <td className="py-3 px-3 text-white">{item.dirigente_nome || "-"}</td>
                        <td className="py-3 px-3 text-center">
                          <span className={`inline-flex items-center gap-1 px-2 py-1 rounded text-xs ${
                            item.periodo === "manha" 
                              ? "bg-amber-600/20 text-amber-400" 
                              : "bg-purple-600/20 text-purple-400"
                          }`}>
                            {item.periodo === "manha" ? "Manhã" : "Tarde"} {item.horario}
                          </span>
                          {item.periodo === "tarde" && (item.local_tipo || item.local) && (
                            <div className="mt-1 text-xs text-zinc-400">
                              {item.local_tipo === "salao" ? "Salão do Reino" : item.local || "Local não informado"}
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* ARRANJO DE CARTAS */}
        {campoCartas.length > 0 && (
          <Card className="bg-zinc-900/50 border-zinc-800">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-medium text-white flex items-center gap-2">
                <Mail className="h-5 w-5 text-amber-500" />
                Arranjo de Cartas - Segundas-feiras
                {campoCartas.length > 0 && (
                  <span className="text-sm font-normal text-zinc-400">({campoCartas[0]?.horario || "17:00"}h)</span>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {campoCartas.map((carta) => (
                  <div key={carta.id} className="p-3 rounded-lg bg-zinc-800/50 text-center">
                    <div className="text-xs text-zinc-400 mb-1">{formatarData(carta.data)} - {carta.horario}</div>
                    <div className="text-sm font-medium text-white">{carta.responsavel_nome || "-"}</div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Navegação de Mês */}
        <Card className="bg-zinc-900/50 border-zinc-800">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <Button 
                variant="ghost" 
                size="icon"
                onClick={() => navegarMes("anterior")}
                disabled={mesAtual === 0}
                className="text-zinc-400 hover:text-white disabled:opacity-30"
              >
                <ChevronLeft className="h-5 w-5" />
              </Button>
              <div className="flex items-center gap-2">
                <Calendar className="h-5 w-5 text-green-500" />
                <span className="text-lg font-semibold text-white">{mes.label}</span>
              </div>
              <Button 
                variant="ghost" 
                size="icon"
                onClick={() => navegarMes("proximo")}
                disabled={mesAtual === meses.length - 1}
                className="text-zinc-400 hover:text-white disabled:opacity-30"
              >
                <ChevronRight className="h-5 w-5" />
              </Button>
            </div>
          </CardContent>
        </Card>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-500" />
          </div>
        ) : (
          <>
            {/* DIRIGENTES DE SÁBADO - MANHÃ */}
            <Card className="bg-zinc-900/50 border-zinc-800">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-medium text-white flex items-center gap-2">
                  <Sun className="h-5 w-5 text-orange-500" />
                  Dirigentes de Campo aos Sábados - Manhã
                  {sabadosManha.length > 0 && (
                    <span className="text-sm font-normal text-zinc-400">({sabadosManha[0]?.horario || "8:45"}h)</span>
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent>
                {sabadosManha.length === 0 ? (
                  <p className="text-zinc-500 text-sm text-center py-4">Nenhum dirigente cadastrado</p>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {sabadosManha.map((item) => (
                      <div key={item.id} className="p-3 rounded-lg bg-zinc-800/50 text-center">
                        <div className="text-xs text-zinc-400 mb-1">{formatarData(item.data)} - {item.horario}</div>
                        <div className="text-sm font-medium text-white">{item.dirigente_nome}</div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* DIRIGENTES DE SÁBADO - TARDE */}
            <Card className="bg-zinc-900/50 border-zinc-800">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-medium text-white flex items-center gap-2">
                  <Sun className="h-5 w-5 text-purple-500" />
                  Dirigentes de Campo aos Sábados - Tarde
                  {sabadosTarde.length > 0 && (
                    <span className="text-sm font-normal text-zinc-400">({sabadosTarde[0]?.horario || "16:45"}h)</span>
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent>
                {sabadosTarde.length === 0 ? (
                  <p className="text-zinc-500 text-sm text-center py-4">Nenhum dirigente cadastrado</p>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {sabadosTarde.map((item) => (
                      <div key={item.id} className="p-3 rounded-lg bg-zinc-800/50 text-center">
                        <div className="text-xs text-zinc-400 mb-1">{formatarData(item.data)} - {item.horario}</div>
                        <div className="text-sm font-medium text-white">{item.dirigente_nome}</div>
                        {(item.local_tipo || item.local) && (
                          <div className="mt-1 text-xs text-zinc-400">
                            {item.local_tipo === "salao" ? "Salão do Reino" : item.local}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* DIRIGENTES DE DOMINGO */}
            <Card className="bg-zinc-900/50 border-zinc-800">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-medium text-white flex items-center gap-2">
                  <MapPin className="h-5 w-5 text-green-500" />
                  Dirigentes de Campo aos Domingos
                  {campoDomingo.length > 0 && (
                    <span className="text-sm font-normal text-zinc-400">({campoDomingo[0]?.horario || "8:45"}h)</span>
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent>
                {campoDomingo.length === 0 ? (
                  <p className="text-zinc-500 text-sm text-center py-4">Nenhum dirigente cadastrado</p>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {campoDomingo.map((item) => (
                      <div key={item.id} className="p-3 rounded-lg bg-zinc-800/50 text-center">
                        <div className="text-xs text-zinc-400 mb-1">{formatarData(item.data)} - {item.horario}</div>
  {item.tipo === "nao_tera" ? (
  <div>
  <div className="text-sm font-medium text-red-400">Não terá</div>
  {item.motivo && <div className="text-xs text-zinc-400 mt-1">{item.motivo}</div>}
  </div>
  ) : item.tipo === "grupo" ? (
  <div className="text-sm font-medium text-green-400 flex items-center justify-center gap-1">
                            <Users className="h-3 w-3" />
                            GRUPO
                          </div>
                        ) : item.tipo === "salao" ? (
                          <div>
                            <div className="text-xs text-blue-400 font-semibold uppercase mb-0.5">No Salão</div>
                            <div className="text-sm font-medium text-white">{item.dirigente_nome || "-"}</div>
                          </div>
                        ) : (
                          <div className="text-sm font-medium text-white">{item.dirigente_nome || "-"}</div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </div>
  )
}
