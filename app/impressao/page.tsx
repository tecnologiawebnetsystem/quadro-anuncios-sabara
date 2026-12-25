"use client"

import { useState, useRef, useCallback, useEffect } from "react"
import { useReactToPrint } from "react-to-print"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { 
  ChevronLeft, 
  ChevronRight,
  Gem,
  BookMarked,
  Mic,
  Wrench,
  Users,
  Sparkles,
  MapPin,
  FileText,
  Printer
} from "lucide-react"

import Link from "next/link"
import {
  PrintVidaMinisterio,
  PrintSentinela,
  PrintReunioesPublicas,
  PrintEquipeTecnica,
  PrintGruposEstudo,
  PrintLimpezaSalao,
  PrintServicoCampo,
  PrintVisitasSupServico
} from "@/components/impressao/print-layouts"
import { PrintActionButtons } from "@/components/impressao/print-action-buttons"
import "./print-styles.css"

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

const tiposImpressao = [
  { id: "vida-ministerio", nome: "Vida e Ministério", icon: Gem, cor: "bg-blue-600" },
  { id: "sentinela", nome: "Estudo Sentinela", icon: BookMarked, cor: "bg-purple-600" },
  { id: "reunioes-publicas", nome: "Reuniões Públicas", icon: Mic, cor: "bg-amber-600" },
  { id: "equipe-tecnica", nome: "Equipe Técnica", icon: Wrench, cor: "bg-orange-600" },
  { id: "grupos-estudo", nome: "Grupos de Estudo", icon: Users, cor: "bg-emerald-600" },
  { id: "limpeza-salao", nome: "Limpeza do Salão", icon: Sparkles, cor: "bg-cyan-600" },
  { id: "servico-campo", nome: "Serviço de Campo", icon: MapPin, cor: "bg-green-600" },
  { id: "visitas-sup-servico", nome: "Visita Sup. Serviço", icon: Users, cor: "bg-amber-600" },
]

export default function ImpressaoPage() {
  const [mesAtual, setMesAtual] = useState(new Date().getMonth() + 1)
  const [anoAtual, setAnoAtual] = useState(new Date().getFullYear())
  const [tipoSelecionado, setTipoSelecionado] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [previewVisible, setPreviewVisible] = useState(false)
  const [semanaSentinelaId, setSemanaSentinelaId] = useState("todas")

  // Refs para impressão
  const printRef = useRef<HTMLDivElement>(null)

  // Dados para impressão
  const [semanas, setSemanas] = useState<any[]>([])
  const [partes, setPartes] = useState<any[]>([])
  const [estudos, setEstudos] = useState<any[]>([])
  const [paragrafosSentinela, setParagrafosSentinela] = useState<any[]>([])
  const [reunioesPublicas, setReunioesPublicas] = useState<any[]>([])
  const [equipeTecnica, setEquipeTecnica] = useState<any[]>([])
  const [limpezaSalao, setLimpezaSalao] = useState<any[]>([])
  const [limpezaSalao4Meses, setLimpezaSalao4Meses] = useState<any[]>([])
  const [servicoCampo, setServicoCampo] = useState<any[]>([])
  const [visitasSupServico, setVisitasSupServico] = useState<any[]>([])
  const [publicadores, setPublicadores] = useState<any[]>([])
  const [grupos, setGrupos] = useState<any[]>([])

  const getDirigente = (grupoId: number) =>
    publicadores.find((p) => p.grupo_id === grupoId && p.is_lider && p.ativo)
  const getAuxiliar = (grupoId: number) =>
    publicadores.find((p) => p.grupo_id === grupoId && p.is_auxiliar && p.ativo)

  // Carregar dados baseado no tipo selecionado
  const carregarDados = useCallback(async (tipo: string) => {
    setLoading(true)
    try {
      const mesStr = `${anoAtual}-${String(mesAtual).padStart(2, "0")}`

      switch (tipo) {
        case "vida-ministerio": {
          const response = await fetch(`/api/impressao/roteiro-presidente?mes=${mesStr}`)
          if (response.ok) {
            const data = await response.json()
            setSemanas(data.semanas ?? [])
            setPartes(data.partes ?? [])
          }
          break
        }

        case "sentinela": {
          const response = await fetch(`/api/impressao/sentinela?mes=${mesAtual}&ano=${anoAtual}`)
          if (response.ok) {
            const data = await response.json()
            setEstudos(data.estudos ?? [])
            setParagrafosSentinela(data.paragrafos ?? [])
          }
          break
        }

        case "reunioes-publicas": {
          const response = await fetch(`/api/impressao/reunioes-publicas?mes=${mesStr}`)
          if (response.ok) setReunioesPublicas(await response.json())
          break
        }

        case "equipe-tecnica": {
          const response = await fetch(`/api/equipe-tecnica?mes=${mesStr}`)
          if (response.ok) setEquipeTecnica(await response.json())
          break
        }

        case "grupos-estudo": {
          const response = await fetch("/api/impressao/grupos-estudo")
          if (response.ok) {
            const data = await response.json()
            setPublicadores(data.publicadores ?? [])
            setGrupos(data.grupos ?? [])
          }
          break
        }

        case "limpeza-salao": {
          const response = await fetch(`/api/limpeza-salao/impressao?mesInicio=${mesStr}`)
          if (response.ok) setLimpezaSalao4Meses(await response.json())
          break
        }

        case "visitas-sup-servico": {
          const response = await fetch(`/api/impressao/visitas-sup-servico?mes=${mesStr}`)
          if (response.ok) setVisitasSupServico(await response.json())
          break
        }

        case "servico-campo": {
          const response = await fetch(`/api/impressao/servico-campo?mes=${mesStr}`)
          if (response.ok) setServicoCampo(await response.json())
          break
        }
      }
    } catch (error) {
      console.error("Erro ao carregar dados:", error)
    } finally {
      setLoading(false)
      setPreviewVisible(true)
    }
  }, [mesAtual, anoAtual])

  // Função de impressão
  const handlePrint = useReactToPrint({
    contentRef: printRef,
    documentTitle: `${tipoSelecionado}-${mesAtual}-${anoAtual}`,
  })

  const handleSelecionarTipo = (tipo: string) => {
    setTipoSelecionado(tipo)
    carregarDados(tipo)
  }

  const mesAnterior = () => {
    if (mesAtual === 1) {
      setMesAtual(12)
      setAnoAtual(anoAtual - 1)
    } else {
      setMesAtual(mesAtual - 1)
    }
    setPreviewVisible(false)
    setTipoSelecionado(null)
    setSemanaSentinelaId("todas")
  }

  const mesProximo = () => {
    if (mesAtual === 12) {
      setMesAtual(1)
      setAnoAtual(anoAtual + 1)
    } else {
      setMesAtual(mesAtual + 1)
    }
    setPreviewVisible(false)
    setTipoSelecionado(null)
    setSemanaSentinelaId("todas")
  }

  const mesLabel = `${meses[mesAtual - 1].nome} ${anoAtual}`

  // Renderizar preview baseado no tipo
  const renderPreview = () => {
    if (!tipoSelecionado) return null

    switch (tipoSelecionado) {
      case "vida-ministerio":
        return (
          <PrintVidaMinisterio
            ref={printRef}
            mes={mesAtual}
            ano={anoAtual}
            semanas={semanas}
            partes={partes}
          />
        )
      case "sentinela":
        return (
          <PrintSentinela
            ref={printRef}
            mes={mesAtual}
            ano={anoAtual}
            estudos={estudos}
            paragrafos={paragrafosSentinela}
            estudoSelecionadoId={semanaSentinelaId}
          />
        )
      case "reunioes-publicas":
        return (
          <PrintReunioesPublicas
            ref={printRef}
            mes={mesAtual}
            ano={anoAtual}
            reunioes={reunioesPublicas}
          />
        )
      case "equipe-tecnica":
        return (
          <PrintEquipeTecnica
            ref={printRef}
            mes={`${anoAtual}-${String(mesAtual).padStart(2, "0")}`}
            mesLabel={mesLabel}
            designacoes={equipeTecnica}
          />
        )
      case "grupos-estudo":
        return (
          <PrintGruposEstudo
            ref={printRef}
            grupos={grupos}
            publicadores={publicadores}
            getDirigente={getDirigente}
            getAuxiliar={getAuxiliar}
          />
        )
      case "limpeza-salao":
        return (
          <PrintLimpezaSalao
            ref={printRef}
            mes={mesAtual}
            ano={anoAtual}
            escalas={limpezaSalao}
            meses={limpezaSalao4Meses}
          />
        )
      case "servico-campo":
        return (
          <PrintServicoCampo
            ref={printRef}
            mes={mesAtual}
            ano={anoAtual}
            escalas={servicoCampo}
          />
        )
      case "visitas-sup-servico":
        return (
          <PrintVisitasSupServico
            ref={printRef}
            mes={mesAtual}
            ano={anoAtual}
            visitas={visitasSupServico}
          />
        )
      default:
        return null
    }
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link href="/consulta">
          <Button variant="ghost" size="icon" className="text-zinc-400 hover:text-white">
            <ChevronLeft className="h-5 w-5" />
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-3">
            <Printer className="h-6 w-6 text-blue-500" />
            Central de Impressão
          </h1>
          <p className="text-zinc-400 text-sm">Gere e imprima escalas e programações mensais</p>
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
              <h2 className="text-xl font-bold text-white">{mesLabel}</h2>
              <p className="text-xs text-zinc-500">
                {tipoSelecionado === "limpeza-salao"
                  ? (() => {
                      const total = (mesAtual - 1) + 3
                      const mesFinal = (total % 12) + 1
                      const anoFinal = anoAtual + Math.floor(total / 12)
                      return `Imprimindo 4 meses: ${mesLabel} até ${meses[mesFinal - 1].nome} ${anoFinal}`
                    })()
                  : "Selecione o que deseja imprimir"}
              </p>
              {tipoSelecionado === "sentinela" && estudos.length > 0 && (
                <label className="mt-3 flex items-center justify-center gap-2 text-xs text-zinc-400">
                  <span>Semana:</span>
                  <select
                    value={semanaSentinelaId}
                    onChange={(event) => setSemanaSentinelaId(event.target.value)}
                    className="rounded-md border border-blue-900 bg-blue-950 px-3 py-1.5 text-xs text-white outline-none focus:border-blue-400"
                  >
                    <option value="todas">Todas as semanas</option>
                    {estudos.map((estudo) => (
                      <option key={estudo.id} value={estudo.id}>
                        {estudo.data_inicio} a {estudo.data_fim} — {estudo.titulo}
                      </option>
                    ))}
                  </select>
                </label>
              )}
            </div>
            <Button variant="ghost" size="icon" onClick={mesProximo}>
              <ChevronRight className="w-5 h-5" />
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Tipos de Impressão */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
        {tiposImpressao.map((tipo) => {
          const Icon = tipo.icon
          const isSelected = tipoSelecionado === tipo.id

          return (
            <button
              key={tipo.id}
              onClick={() => handleSelecionarTipo(tipo.id)}
              className={`group flex flex-col items-center gap-3 p-4 rounded-xl border transition-all duration-200 ${
                isSelected
                  ? "bg-zinc-800 border-blue-500"
                  : "bg-zinc-900/50 border-zinc-800 hover:bg-zinc-800/50 hover:border-zinc-700"
              }`}
            >
              <div className={`rounded-lg p-3 ${tipo.cor}`}>
                <Icon className="h-5 w-5 text-white" />
              </div>
              <span className={`text-sm font-medium ${isSelected ? "text-blue-400" : "text-white"}`}>
                {tipo.nome}
              </span>
            </button>
          )
        })}
      </div>

      {/* Preview e Botão de Impressão */}
      {tipoSelecionado && (
        <Card className="bg-zinc-900/50 border-zinc-800">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base flex items-center gap-2">
              <FileText className="h-4 w-4 text-blue-500" />
              Pré-visualização
            </CardTitle>
            <PrintActionButtons 
              printRef={printRef}
              documentTitle={
                tipoSelecionado === "limpeza-salao" && limpezaSalao4Meses.length === 4
                  ? (() => {
                      const total = (mesAtual - 1) + 3
                      const mesFinal = (total % 12) + 1
                      const anoFinal = anoAtual + Math.floor(total / 12)
                      return `Escala de Limpeza - ${meses[mesAtual - 1].nome} a ${meses[mesFinal - 1].nome} ${anoFinal}`
                    })()
                  : `${tiposImpressao.find(t => t.id === tipoSelecionado)?.nome || 'Documento'} - ${meses[mesAtual - 1].nome} ${anoAtual}`
              }
              colorScheme="blue"
            />
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500" />
              </div>
            ) : previewVisible ? (
              <div className="bg-zinc-950 rounded-lg p-4 overflow-auto max-h-[600px] modal-scrollbar scrollbar-blue">
                {renderPreview()}
              </div>
            ) : null}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
