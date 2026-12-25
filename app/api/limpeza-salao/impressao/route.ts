import { createClient } from "@/lib/supabase/server"
import { NextRequest, NextResponse } from "next/server"

const MES_INICIO_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/

interface LimpezaRow {
  id: string
  semana: number
  data_inicio: string
  data_fim: string
  grupo_id: string | null
  grupo_nome: string | null
  limpeza_semanal_grupo_id: string | null
  limpeza_semanal_grupo_nome: string | null
  sem_reuniao: boolean
  motivo_sem_reuniao: string | null
}

function toDateStr(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
}

// GET /api/limpeza-salao/impressao?mesInicio=2027-01
// Retorna os 4 meses a partir de mesInicio, já filtrados pela regra de
// atribuição de semana ao mês (quarta/sábado a partir de 2027, quinta/domingo antes).
export async function GET(request: NextRequest) {
  try {
    const mesInicioParam = new URL(request.url).searchParams.get("mesInicio")
    if (!mesInicioParam || !MES_INICIO_PATTERN.test(mesInicioParam)) {
      return NextResponse.json({ error: "Parâmetro mesInicio inválido (use YYYY-MM)" }, { status: 400 })
    }

    const [anoStr, mesStr] = mesInicioParam.split("-")
    const anoInicio = parseInt(anoStr, 10)
    const mesInicio = parseInt(mesStr, 10)

    const supabase = await createClient()
    const resultado: { mes: number; ano: number; escalas: (LimpezaRow & { grupo_local: string | null; limpeza_semanal_grupo_local: string | null })[] }[] = []

    for (let i = 0; i < 4; i++) {
      const total = (mesInicio - 1) + i
      const mesLoop = (total % 12) + 1
      const anoLoop = anoInicio + Math.floor(total / 12)

      const ultimoDia = new Date(anoLoop, mesLoop, 0).getDate()
      const primeiroDiaDate = new Date(anoLoop, mesLoop - 1, 1)
      const ultimoDiaDate = new Date(anoLoop, mesLoop - 1, ultimoDia)

      // Recua 7 dias para capturar semanas que começam no mês anterior mas têm
      // a quarta/quinta ou o sábado/domingo dentro deste mês.
      const inicioRangeDate = new Date(primeiroDiaDate)
      inicioRangeDate.setDate(inicioRangeDate.getDate() - 7)

      const { data: rawData, error: erroEscalas } = await supabase
        .from("limpeza_salao")
        .select("id, semana, data_inicio, data_fim, grupo_id, grupo_nome, limpeza_semanal_grupo_id, limpeza_semanal_grupo_nome, sem_reuniao, motivo_sem_reuniao")
        .gte("data_inicio", toDateStr(inicioRangeDate))
        .lte("data_inicio", toDateStr(ultimoDiaDate))
        .order("data_inicio", { ascending: true })

      if (erroEscalas) {
        console.error("Erro ao buscar limpeza para impressão:", erroEscalas)
        return NextResponse.json({ error: erroEscalas.message }, { status: 500 })
      }

      const rows = (rawData || []) as LimpezaRow[]

      const idsGrupos = Array.from(new Set(
        rows.flatMap((item) => [item.grupo_id, item.limpeza_semanal_grupo_id])
          .filter((id): id is string => Boolean(id)),
      ))
      const { data: grupos } = idsGrupos.length > 0
        ? await supabase.from("grupos").select("id, local").in("id", idsGrupos)
        : { data: [] as { id: string; local: string | null }[] }
      const locaisPorGrupo = new Map((grupos || []).map((grupo) => [grupo.id, grupo.local]))

      // Até dezembro de 2026 a escala segue quinta/domingo; de janeiro de 2027
      // em diante, quarta/sábado. Semanas que cruzam o mês pertencem ao mês
      // do segundo dia da reunião.
      const data = rows.filter((item) => {
        const inicioSemana = new Date(item.data_inicio + "T12:00:00")
        const novoCalendario = inicioSemana >= new Date(2027, 0, 1)
        const primeiroDia = new Date(inicioSemana)
        primeiroDia.setDate(inicioSemana.getDate() + (novoCalendario ? 3 : 4))
        const segundoDia = new Date(inicioSemana)
        segundoDia.setDate(inicioSemana.getDate() + (novoCalendario ? 6 : 7))
        const cruzaMes = primeiroDia.getMonth() !== segundoDia.getMonth()
          || primeiroDia.getFullYear() !== segundoDia.getFullYear()
        const dataReferencia = cruzaMes ? segundoDia : primeiroDia
        return dataReferencia >= primeiroDiaDate && dataReferencia <= ultimoDiaDate
      })

      // Deduplicar por data_inicio: manter apenas um registro por semana,
      // preferindo o que tem grupo_nome preenchido
      const vistos = new Map<string, LimpezaRow>()
      for (const item of data) {
        const chave = item.data_inicio
        if (!vistos.has(chave)) {
          vistos.set(chave, item)
        } else {
          const existente = vistos.get(chave)!
          if ((!existente.sem_reuniao && item.sem_reuniao) || (!existente.grupo_nome && item.grupo_nome && !item.sem_reuniao)) {
            vistos.set(chave, item)
          }
        }
      }

      const escalas = Array.from(vistos.values())
        .sort((a, b) => a.data_inicio.localeCompare(b.data_inicio))
        .map((item) => ({
          ...item,
          grupo_local: item.grupo_id ? locaisPorGrupo.get(item.grupo_id) ?? null : null,
          limpeza_semanal_grupo_local: item.limpeza_semanal_grupo_id
            ? locaisPorGrupo.get(item.limpeza_semanal_grupo_id) ?? null
            : null,
        }))

      resultado.push({ mes: mesLoop, ano: anoLoop, escalas })
    }

    return NextResponse.json(resultado)
  } catch (error) {
    console.error("Erro ao montar impressão da limpeza:", error)
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 })
  }
}
