"use client"

import { useState, useRef, forwardRef } from "react"
import useSWR from "swr"
import { Button } from "@/components/ui/button"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { ChevronLeft, ChevronRight, ClipboardList, Loader2, TriangleAlert } from "lucide-react"
import { PrintActionButtons } from "@/components/impressao/print-action-buttons"

import "@/app/impressao/print-styles.css"

// ─── Tipos ────────────────────────────────────────────────────────────────────

interface DesignacaoTecnica {
  id: string
  data: string
  dia_semana: string
  indicador1_nome: string | null
  indicador2_nome: string | null
  microvolante1_nome: string | null
  microvolante2_nome: string | null
  som_nome: string | null
  microvolante_palco: 1 | 2 | null
  sem_reuniao?: boolean
  motivo_sem_reuniao?: string | null
}

interface DesignacaoReuniaoPublica {
  id: string
  data: string
  presidente_nome: string | null
  leitor_sentinela_nome: string | null
  sem_reuniao?: boolean
  motivo_sem_reuniao?: string | null
}

interface ArranjoDiscurso {
  id: string
  data: string
  tema: string | null
  orador_nome: string | null
  orador_congregacao: string | null
  orador_salao: string | null
  sem_reuniao?: boolean
  motivo_sem_reuniao?: string | null
}

interface AssistenciaReuniao {
  id: string
  mes: string
  data: string
  dia_semana: string
  presencial: number
  zoom: number
}

interface ProgramacaoMensal {
  tecnicas: DesignacaoTecnica[]
  designacoes: DesignacaoReuniaoPublica[]
  discursos: ArranjoDiscurso[]
  assistencia: AssistenciaReuniao[]
}

async function buscarJson<T>(url: string): Promise<T> {
  const response = await fetch(url)
  const result = await response.json()

  if (!response.ok) {
    throw new Error(typeof result?.error === "string" ? result.error : "Falha ao carregar os dados")
  }

  return result as T
}

async function buscarProgramacaoMensal(mes: string): Promise<ProgramacaoMensal> {
  const [tecnicas, reunioes] = await Promise.all([
    buscarJson<DesignacaoTecnica[]>(`/api/equipe-tecnica?mes=${mes}`),
    buscarJson<Omit<ProgramacaoMensal, "tecnicas">>(`/api/reunioes-publicas?mes=${mes}`),
  ])

  return { tecnicas, ...reunioes }
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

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

// ─── Componente principal ─────────────────────────────────────────────────────

export default function ProgramacaoCongregacaoPage() {
  const [mesAtual, setMesAtual] = useState(new Date().getMonth() + 1)
  const [anoAtual, setAnoAtual] = useState(new Date().getFullYear())
  const printRef = useRef<HTMLDivElement>(null)
  const mesNome = meses.find((m) => m.valor === mesAtual)?.nome || ""
  const mesChave = `${anoAtual}-${String(mesAtual).padStart(2, "0")}`
  const {
    data: programacao,
    error: erroCarregamento,
    isLoading: loading,
  } = useSWR<ProgramacaoMensal>(mesChave, buscarProgramacaoMensal)

  const formatarData = (data: string) => {
    const d = new Date(data + "T12:00:00")
    return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}`
  }

  // Reunião de meio de semana: quinta até 2026, quarta a partir de janeiro de 2027.
  // Reunião pública: domingo até 2026, sábado a partir de janeiro de 2027.
  const calendarioNovo = anoAtual >= 2027
  const diaMeioSemana = calendarioNovo ? "QUARTA" : "QUINTA"
  const diaFimSemana = calendarioNovo ? "SÁBADO" : "DOMINGO"

  const gerarDatasDoMes = () => {
    const datas: { data: string; dia_semana: string }[] = []
    const primeiroDia = new Date(anoAtual, mesAtual - 1, 1)
    const ultimoDia = new Date(anoAtual, mesAtual, 0)
    const diaSemanaMeio = calendarioNovo ? 3 : 4
    const diaSemanaFim = calendarioNovo ? 6 : 0
    for (let d = new Date(primeiroDia); d <= ultimoDia; d.setDate(d.getDate() + 1)) {
      const diaSemana = d.getDay()
      const data = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
      if (diaSemana === diaSemanaMeio) datas.push({ data, dia_semana: diaMeioSemana })
      else if (diaSemana === diaSemanaFim) datas.push({ data, dia_semana: diaFimSemana })
    }
    return datas
  }

  const datasDoMes = gerarDatasDoMes()
  const diasReuniaoPublica = datasDoMes.filter((data) => data.dia_semana === diaFimSemana)
  const tecnicas = programacao?.tecnicas ?? []
  const reuniaoPublica = programacao?.designacoes ?? []
  const discursos = programacao?.discursos ?? []
  const assist = programacao?.assistencia ?? []

  const designacoesTecnicas = datasDoMes.map(({ data, dia_semana }) =>
    tecnicas.find((tecnica) => tecnica.data === data) || {
      id: `temp-${data}`, data, dia_semana,
      indicador1_nome: null, indicador2_nome: null,
      microvolante1_nome: null, microvolante2_nome: null,
      som_nome: null, microvolante_palco: null,
    }
  )
  const designacoesReuniaoPublica = diasReuniaoPublica.map(({ data }) =>
    reuniaoPublica.find((designacao) => designacao.data === data) || {
      id: `temp-${data}`, data, presidente_nome: null, leitor_sentinela_nome: null,
    }
  )
  const arranjoDiscursos = diasReuniaoPublica.map(({ data }) => {
    const discurso = discursos.find((item) => item.data === data)
    const status = reuniaoPublica.find((item) => item.data === data)
    return {
      ...(discurso || {
        id: `temp-${data}`, data, tema: null, orador_nome: null,
        orador_congregacao: null, orador_salao: null,
      }),
      sem_reuniao: status?.sem_reuniao ?? false,
      motivo_sem_reuniao: status?.motivo_sem_reuniao ?? null,
    }
  })
  const assistencias = datasDoMes.map(({ data, dia_semana }) =>
    assist.find((item) => item.data === data) || {
      id: `temp-${data}`, mes: mesNome, data, dia_semana, presencial: 0, zoom: 0,
    }
  )

  const mesAnterior = () => {
    if (mesAtual === 1) { setMesAtual(12); setAnoAtual(anoAtual - 1) }
    else setMesAtual(mesAtual - 1)
  }
  const mesProximo = () => {
    if (mesAtual === 12) { setMesAtual(1); setAnoAtual(anoAtual + 1) }
    else setMesAtual(mesAtual + 1)
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Barra de controle — não imprime */}
      <div className="print:hidden sticky top-0 z-10 bg-background/95 backdrop-blur border-b border-border px-6 py-3 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/15 border border-amber-500/30">
              <ClipboardList className="h-4 w-4 text-amber-400" />
            </div>
            <div>
              <h1 className="text-base font-bold">Programação da Congregação</h1>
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
              {mesNome} {anoAtual}
            </span>
            <button
              onClick={mesProximo}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-border bg-card text-foreground transition hover:bg-accent"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
        {!loading && !erroCarregamento && (
          <PrintActionButtons
            printRef={printRef}
            documentTitle={`Programação da Congregação - ${mesNome} ${anoAtual}`}
            colorScheme="orange"
          />
        )}
      </div>

      {/* Área de conteúdo */}
      <div className="p-6 max-w-4xl mx-auto print:p-0 print:max-w-none">
        {loading ? (
          <div className="flex h-64 items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : erroCarregamento ? (
          <Alert variant="destructive" className="mx-auto mt-6 max-w-4xl">
            <TriangleAlert />
            <AlertTitle>Não foi possível carregar a programação</AlertTitle>
            <AlertDescription>
              Os traços podem indicar falha na consulta, e não ausência de cadastro. Tente atualizar a página ou mudar de mês e voltar.
            </AlertDescription>
          </Alert>
        ) : (
          <div className="rounded-xl border border-border bg-card p-6 print:border-0 print:bg-white print:p-0">
            <PrintProgramacao
              ref={printRef}
              mes={mesAtual}
              ano={anoAtual}
              designacoesTecnicas={designacoesTecnicas}
              designacoesReuniaoPublica={designacoesReuniaoPublica}
              arranjoDiscursos={arranjoDiscursos}
              assistencias={assistencias}
            />
          </div>
        )}
      </div>
    </div>
  )
}

// ─── Componente de Impressão ──────────────────────────────────────────────────

interface PrintProgramacaoProps {
  mes: number
  ano: number
  designacoesTecnicas: DesignacaoTecnica[]
  designacoesReuniaoPublica: DesignacaoReuniaoPublica[]
  arranjoDiscursos: ArranjoDiscurso[]
  assistencias: AssistenciaReuniao[]
}

const PrintProgramacao = forwardRef<HTMLDivElement, PrintProgramacaoProps>(
  ({ mes, ano, designacoesTecnicas, designacoesReuniaoPublica, arranjoDiscursos, assistencias }, ref) => {
    const mesNome = meses.find((m) => m.valor === mes)?.nome || ""

    const formatarData = (data: string) => {
      const d = new Date(data + "T12:00:00")
      return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}`
    }

    const normalizarDia = (dia: string) => dia.trim().toUpperCase()
    const assistenciasMeioSemana = assistencias.filter((a) => ["QUARTA", "QUINTA"].includes(normalizarDia(a.dia_semana)))
    const assistenciasFimSemana = assistencias.filter((a) => ["SÁBADO", "SABADO", "DOMINGO"].includes(normalizarDia(a.dia_semana)))
    const tituloMeioSemana = normalizarDia(assistenciasMeioSemana[0]?.dia_semana || (ano >= 2027 ? "QUARTA" : "QUINTA"))
    const tituloFimSemana = normalizarDia(assistenciasFimSemana[0]?.dia_semana || (ano >= 2027 ? "SÁBADO" : "DOMINGO"))

    const cell = (extra?: React.CSSProperties): React.CSSProperties => ({
      border: "1px solid #d1d5db",
      padding: "5px 9px",
      fontSize: "12px",
      color: "#111",
      ...extra,
    })

    const headerBar = (color: string): React.CSSProperties => ({
      backgroundColor: color,
      color: "white",
      padding: "7px 13px",
      fontWeight: "bold",
      fontSize: "12px",
      marginBottom: "1px",
      textTransform: "uppercase",
      borderRadius: "4px 4px 0 0",
    })

    return (
      <div
        ref={ref}
        style={{ backgroundColor: "white", padding: "12mm 10mm", color: "black", fontFamily: "Arial, sans-serif" }}
      >
        {/* Cabeçalho */}
        <div style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          borderBottom: "2px solid #374151",
          paddingBottom: "6px",
          marginBottom: "10px"
        }}>
          <div style={{ fontSize: "15px", fontWeight: "bold", color: "#111827" }}>Parque Sabará — Taubaté SP</div>
          <div style={{ fontSize: "15px", fontWeight: "bold", color: "#111827" }}>Programação da Congregação</div>
        </div>

        {/* Título */}
        <div style={{
          backgroundColor: "#1f2937",
          color: "white",
          padding: "8px 14px",
          marginBottom: "12px",
          borderRadius: "4px",
          textAlign: "center"
        }}>
          <div style={{ fontSize: "14px", fontWeight: "bold", textTransform: "uppercase" }}>
            {mesNome} {ano}
          </div>
        </div>

        {/* Designações Técnicas */}
        <div style={{ marginBottom: "12px" }}>
          <div style={headerBar("#2a6b77")}>Designações Técnicas</div>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr>
                <th style={cell({ backgroundColor: "#f3f4f6", fontWeight: "bold", fontSize: "11px" })}>Data</th>
                <th style={cell({ backgroundColor: "#f3f4f6", fontWeight: "bold", fontSize: "11px" })}>Indicadores</th>
                <th style={cell({ backgroundColor: "#f3f4f6", fontWeight: "bold", fontSize: "11px" })}>Mic. Volante</th>
                <th style={cell({ backgroundColor: "#f3f4f6", fontWeight: "bold", fontSize: "11px" })}>Áudio e Vídeo</th>
                <th style={cell({ backgroundColor: "#f3f4f6", fontWeight: "bold", fontSize: "11px" })}>Palco</th>
              </tr>
            </thead>
            <tbody>
              {designacoesTecnicas.map((d) => {
                const diaSem = new Date(d.data + "T12:00:00").getDay()
                const isMeioSemana = diaSem === 3 || diaSem === 4
                const isFimSemana = diaSem === 6 || diaSem === 0
                const siglaDia = diaSem === 3 ? "QUA" : diaSem === 4 ? "QUI" : diaSem === 6 ? "SÁB" : diaSem === 0 ? "DOM" : "—"
                return (
                <tr key={d.data} style={{ backgroundColor: isFimSemana ? "#f9fafb" : "white" }}>
                  <td style={cell({ fontWeight: "bold", whiteSpace: "nowrap" })}>
                    <span style={{
                      display: "inline-block",
                      backgroundColor: isMeioSemana ? "#2563eb" : isFimSemana ? "#16a34a" : "#6b7280",
                      color: "white",
                      borderRadius: "3px",
                      padding: "1px 4px",
                      fontSize: "8px",
                      fontWeight: "800",
                      marginRight: "5px",
                      verticalAlign: "middle",
                    }}>
                      {siglaDia}
                    </span>
                    {formatarData(d.data)}
                  </td>
                  {d.sem_reuniao ? (
                    <td colSpan={4} style={cell({ textAlign: "center", color: "#b91c1c", fontWeight: "bold" })}>
                      Não terá reunião{d.motivo_sem_reuniao ? ` — ${d.motivo_sem_reuniao}` : ""}
                    </td>
                  ) : (
                    <>
                      <td style={cell()}>{[d.indicador1_nome, d.indicador2_nome].filter(Boolean).join(" / ") || "—"}</td>
                      <td style={cell()}>{[d.microvolante1_nome, d.microvolante2_nome].filter(Boolean).join(" / ") || "—"}</td>
                      <td style={cell()}>{d.som_nome || "—"}</td>
                      <td style={cell()}>{d.microvolante1_nome || "—"}</td>
                    </>
                  )}
                </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        {/* Reunião Pública */}
        <div style={{ marginBottom: "12px" }}>
          <div style={headerBar("#c69214")}>Reunião Pública — Presidente e Leitor</div>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr>
                <th style={cell({ backgroundColor: "#f3f4f6", fontWeight: "bold", fontSize: "11px" })}>Data</th>
                <th style={cell({ backgroundColor: "#f3f4f6", fontWeight: "bold", fontSize: "11px" })}>Presidente de Conferência</th>
                <th style={cell({ backgroundColor: "#f3f4f6", fontWeight: "bold", fontSize: "11px" })}>Leitor de A Sentinela</th>
              </tr>
            </thead>
            <tbody>
              {designacoesReuniaoPublica.map((r) => (
<tr key={r.data}>
                      <td style={cell({ fontWeight: "bold" })}>{formatarData(r.data)}</td>
                      {r.sem_reuniao ? (
                        <td colSpan={2} style={cell({ textAlign: "center", color: "#b91c1c", fontWeight: "bold" })}>
                          Não terá reunião{r.motivo_sem_reuniao ? ` — ${r.motivo_sem_reuniao}` : ""}
                        </td>
                      ) : (
                        <>
                          <td style={cell()}>{r.presidente_nome || "—"}</td>
                          <td style={cell()}>{r.leitor_sentinela_nome || "—"}</td>
                        </>
                      )}
                    </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Arranjo de Discursos */}
        <div style={{ marginBottom: "12px" }}>
          <div style={headerBar("#8b2332")}>Arranjo de Discursos</div>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr>
                <th style={cell({ backgroundColor: "#f3f4f6", fontWeight: "bold", fontSize: "11px", width: "12%" })}>Data</th>
                <th style={cell({ backgroundColor: "#f3f4f6", fontWeight: "bold", fontSize: "11px", width: "42%" })}>Tema</th>
                <th style={cell({ backgroundColor: "#f3f4f6", fontWeight: "bold", fontSize: "11px", width: "23%" })}>Orador</th>
                <th style={cell({ backgroundColor: "#f3f4f6", fontWeight: "bold", fontSize: "11px", width: "23%" })}>Salão</th>
              </tr>
            </thead>
            <tbody>
              {arranjoDiscursos.map((d) => (
                <tr key={d.data}>
                  <td style={cell({ fontWeight: "bold" })}>{formatarData(d.data)}</td>
                  {d.sem_reuniao ? (
                    <td colSpan={3} style={cell({ textAlign: "center", color: "#b91c1c", fontWeight: "bold" })}>
                      Não terá reunião{d.motivo_sem_reuniao ? ` — ${d.motivo_sem_reuniao}` : ""}
                    </td>
                  ) : (
                    <>
                      <td style={cell()}>{d.tema || "—"}</td>
                      <td style={cell()}>{d.orador_nome || "—"}</td>
                      <td style={cell({ color: d.orador_congregacao ? "#1e3a5f" : "#9ca3af", fontStyle: d.orador_congregacao ? "normal" : "italic" })}>
                        {d.orador_congregacao || "—"}
                      </td>
                    </>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Assistência às Reuniões */}
        <div style={{ marginBottom: "12px" }}>
          <div style={headerBar("#374151")}>Assistência às Reuniões — {mesNome}</div>
          <div style={{ padding: "8px", backgroundColor: "#f9fafb", borderRadius: "0 0 4px 4px", border: "1px solid #d1d5db", borderTop: "none" }}>
            <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
              {/* Meio de semana */}
              <PrintTabelaAssistencia titulo={tituloMeioSemana} registros={assistenciasMeioSemana} formatarData={formatarData} />
              {/* Fim de semana */}
              <PrintTabelaAssistencia titulo={tituloFimSemana} registros={assistenciasFimSemana} formatarData={formatarData} />
            </div>
          </div>
        </div>

        {/* Rodapé */}
        <div style={{
          marginTop: "12px",
          paddingTop: "8px",
          borderTop: "1px solid #e5e7eb",
          textAlign: "center",
          fontSize: "10px",
          color: "#666"
        }}>
          Congregação Pq. Sabará - Programação da Congregação
        </div>
      </div>
    )
  }
)
PrintProgramacao.displayName = "PrintProgramacao"

// ─── Tabela Assistência para impressão ───────────────────────────────────────

function PrintTabelaAssistencia({
  titulo,
  registros,
  formatarData,
}: {
  titulo: string
  registros: AssistenciaReuniao[]
  formatarData: (d: string) => string
}) {
  if (registros.length === 0) return null

  const cell = (extra?: React.CSSProperties): React.CSSProperties => ({
    border: "1px solid #c9cdd1",
    padding: "5px 9px",
    fontSize: "11px",
    textAlign: "center",
    ...extra,
  })

  return (
    <div style={{ display: "flex", justifyContent: "center" }}>
      <table style={{ borderCollapse: "collapse" }}>
        <thead>
          <tr>
            <th style={cell({ fontWeight: "bold", whiteSpace: "nowrap", backgroundColor: "#e5e7eb", minWidth: "80px" })}>{titulo}</th>
            {registros.map((a) => (
              <th key={a.data} style={cell({ fontWeight: "600", whiteSpace: "nowrap", backgroundColor: "#f3f4f6", minWidth: "50px" })}>
                {formatarData(a.data)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          <tr>
            <td style={cell({ fontWeight: "600", whiteSpace: "nowrap", backgroundColor: "#fff" })}>PRESENCIAL</td>
            {registros.map((a) => (
              <td key={a.data} style={cell({ backgroundColor: "#fff" })}>
                {a.presencial > 0 ? a.presencial : ""}
              </td>
            ))}
          </tr>
          <tr>
            <td style={cell({ fontWeight: "600", whiteSpace: "nowrap", backgroundColor: "#fff" })}>ZOOM</td>
            {registros.map((a) => (
              <td key={a.data} style={cell({ backgroundColor: "#fff" })}>
                {a.zoom > 0 ? a.zoom : ""}
              </td>
            ))}
          </tr>
        </tbody>
      </table>
    </div>
  )
}
