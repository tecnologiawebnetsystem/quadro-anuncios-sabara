import { createClient } from "@/lib/supabase/server"
import { NextResponse } from "next/server"

// GET /api/impressao/assistencia
export async function GET() {
  try {
    const supabase = await createClient()

    const [{ data: assistencia, error: erroAssistencia }, { data: zoom, error: erroZoom }] = await Promise.all([
      supabase.from("assistencia_reunioes").select("*").order("data", { ascending: true }),
      supabase.from("assistencia_zoom_publicadores").select("publicador_nome").order("publicador_nome"),
    ])

    const erro = erroAssistencia || erroZoom
    if (erro) {
      return NextResponse.json({ error: erro.message }, { status: 500 })
    }

    const contagem: Record<string, number> = {}
    ;(zoom ?? []).forEach((registro) => {
      contagem[registro.publicador_nome] = (contagem[registro.publicador_nome] || 0) + 1
    })

    const rankingZoom = Object.entries(contagem)
      .map(([publicador_nome, total]) => ({ publicador_nome, total }))
      .sort((a, b) => b.total - a.total)

    return NextResponse.json({ dados: assistencia ?? [], rankingZoom })
  } catch (error) {
    console.error("Erro na rota de impressão da assistência:", error)
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 })
  }
}
