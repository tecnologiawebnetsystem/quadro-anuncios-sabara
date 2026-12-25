import { createClient } from "@/lib/supabase/server"
import { NextResponse } from "next/server"

// GET /api/impressao/grupos-estudo
export async function GET() {
  try {
    const supabase = await createClient()

    const [publicadoresResult, gruposResult] = await Promise.all([
      supabase
        .from("publicadores")
        .select("id, nome, grupo_id, is_lider, is_auxiliar, ativo, anciao, servo_ministerial, pioneiro_regular")
        .order("nome"),
      supabase.from("grupos").select("id, numero, nome, local, ativo").order("numero"),
    ])

    const erro = publicadoresResult.error || gruposResult.error
    if (erro) {
      return NextResponse.json({ error: erro.message }, { status: 500 })
    }

    return NextResponse.json({
      publicadores: publicadoresResult.data ?? [],
      grupos: gruposResult.data ?? [],
    })
  } catch (error) {
    console.error("Erro na rota dos grupos de estudo:", error)
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 })
  }
}
