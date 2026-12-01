"use client"

import { useState, useRef } from "react"
import useSWR from "swr"
import { ChevronLeft, ChevronRight, Gem, Loader2 } from "lucide-react"
import { PrintVidaMinisterio } from "@/components/impressao/print-layouts"
import { PrintActionButtons } from "@/components/impressao/print-action-buttons"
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
  textos: string[]
  licao: string | null
  descricao: string | null
  leitor_id: string | null
  leitor_nome: string | null
  oracao_final_id: string | null
  oracao_final_nome: string | null
}

interface Cantico {
  id: string
  numero: number
  descricao: string
}

interface DadosImpressao {
  semanas: Semana[]
  partes: Parte[]
  canticos: Cantico[]
}

async function buscarDadosImpressao(url: string): Promise<DadosImpressao> {
  const response = await fetch(url)
  const result = await response.json()
  if (!response.ok) throw new Error(result.error || "Não foi possível carregar os dados")
  return {
    semanas: result.semanas ?? [],
    partes: (result.partes ?? []).map((parte: Parte) => ({
      ...parte,
      textos: Array.isArray(parte.textos) ? parte.textos : [],
    })),
    canticos: result.canticos ?? [],
  }
}

export default function ImpressaoVidaMinisterioPage() {
  const [mesAtual, setMesAtual] = useState(new Date().getMonth() + 1)
  const [anoAtual, setAnoAtual] = useState(new Date().getFullYear())
  const printRef = useRef<HTMLDivElement>(null)
  const { data, error, isLoading } = useSWR<DadosImpressao>(
    `/api/vida-ministerio?mes=${mesAtual}&ano=${anoAtual}&somenteLeitura=true`,
    buscarDadosImpressao,
  )
  const semanas = data?.semanas ?? []
  const partes = data?.partes ?? []
  const canticos = data?.canticos ?? []

  const mesAnterior = () => {
    if (mesAtual === 1) { setMesAtual(12); setAnoAtual(anoAtual - 1) }
    else setMesAtual(mesAtual - 1)
  }
  const mesProximo = () => {
    if (mesAtual === 12) { setMesAtual(1); setAnoAtual(anoAtual + 1) }
    else setMesAtual(mesAtual + 1)
  }

  const nomesMes = meses.find((m) => m.valor === mesAtual)?.nome

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Barra de controle — não imprime */}
      <div className="print:hidden sticky top-0 z-10 bg-background/95 backdrop-blur border-b border-border px-6 py-3 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-500/15 border border-blue-500/30">
              <Gem className="h-4 w-4 text-blue-400" />
            </div>
            <div>
              <h1 className="text-base font-bold">Vida e Ministério</h1>
              <p className="text-xs text-muted-foreground">Visualização para impressão</p>
            </div>
          </div>
          <div className="flex items-center gap-2 ml-4">
            <button
              onClick={mesAnterior}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-border bg-card text-foreground transition hover:bg-accent"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="text-sm font-semibold min-w-[130px] text-center">
              {nomesMes} {anoAtual}
            </span>
            <button
              onClick={mesProximo}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-border bg-card text-foreground transition hover:bg-accent"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
        <PrintActionButtons 
          printRef={printRef}
          documentTitle={`Vida e Ministério - ${nomesMes} ${anoAtual}`}
          colorScheme="blue"
        />
      </div>

      {/* Área de conteúdo */}
      <div className="p-6 max-w-4xl mx-auto print:p-0 print:max-w-none">
        {isLoading ? (
          <div className="flex h-64 items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : error ? (
          <div role="alert" className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border py-20 text-muted-foreground gap-3">
            <Gem className="h-12 w-12 opacity-30" />
            <p className="text-sm">Não foi possível carregar as semanas: {error.message}</p>
          </div>
        ) : semanas.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border py-20 text-muted-foreground gap-3">
            <Gem className="h-12 w-12 opacity-30" />
            <p className="text-sm">Nenhuma semana cadastrada para {nomesMes} {anoAtual}.</p>
          </div>
        ) : (
          <>
            {/* Preview na tela */}
            <div className="print:hidden rounded-xl border border-border bg-card p-6">
              <PrintVidaMinisterio
                ref={printRef}
                mes={mesAtual}
                ano={anoAtual}
                semanas={semanas}
                partes={partes}
                canticos={canticos}
              />
            </div>

            {/* Conteúdo oculto para impressão */}
            <div className="hidden print:block">
              <PrintVidaMinisterio
                ref={printRef}
                mes={mesAtual}
                ano={anoAtual}
                semanas={semanas}
                partes={partes}
                canticos={canticos}
              />
            </div>
          </>
        )}
      </div>
    </div>
  )
}
