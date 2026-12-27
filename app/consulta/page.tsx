"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { 
  Calendar, 
  Users, 
  ChevronRight,
  ChevronLeft,
  BookMarked,
  Gem,
  Wrench,
  Sparkles,
  MapPin,
  Mic,
  Mic2,
  Music,
  Megaphone,
  Info,
  CalendarDays,
  Mail,
  Search,
  ArrowUpRight,
  LayoutGrid,
} from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { usePublicadoresSupabase } from "@/lib/hooks/use-publicadores-supabase"
import { Shield, User } from "lucide-react"
import { addDays, format, parseISO, startOfWeek, endOfWeek, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, isToday, isSameDay, addMonths, subMonths, getDay } from "date-fns"
import { ptBR } from "date-fns/locale"
import { cn } from "@/lib/utils"
import { useSync } from "@/lib/contexts/sync-context"
import { Button } from "@/components/ui/button"
import { BuscaDesignacoes } from "@/components/consulta/busca-designacoes"
import { GerenciarNotificacoes } from "@/components/consulta/gerenciar-notificacoes"
import { LoginPublicador } from "@/components/consulta/login-publicador"
import { LogOut } from "lucide-react"
import ConsultaAssistenciaPage from "./assistencia/page"

interface EquipeTecnica {
  indicador1_nome: string | null
  indicador2_nome: string | null
  microvolante1_nome: string | null
  microvolante2_nome: string | null
  microvolante_palco: 1 | 2 | null
  som_nome: string | null
  data: string
  dia_semana: string
}

interface LimpezaSemana {
  grupo_nome: string | null
  data_inicio: string
  data_fim: string
}

interface DiscursoPublico {
  data: string
  tema: string
  orador_nome: string | null
}

interface CampoSemana {
  dia_semana: string
  dirigente_nome: string
  periodo: string
  horario: string
}

interface LeitorDestaque {
  data: string
  tipo: "A Sentinela" | "Estudo de Livro"
  nome: string
}

interface EventoCalendario {
  data: string
  tipo: "reuniao" | "discurso" | "campo" | "limpeza"
  titulo: string
}

interface CampoSemanaItem {
  dia_semana: string
  dirigente_nome: string
  periodo: string
  horario: string
}

interface VidaMinisterioSemana {
  data_inicio: string
  data_fim: string
  leitura_semanal: string
  livro_biblia: string | null
  sem_reuniao?: boolean
  motivo_sem_reuniao?: string
}

interface SentinelaSemana {
  data_inicio: string
  data_fim: string
  titulo: string
  sem_reuniao?: boolean
  motivo_sem_reuniao?: string
}

// Mapeia o número do dia da semana (0=Dom, 1=Seg...) para o valor do banco
const diaSemanaMap: Record<number, string> = {
  0: "domingo",
  1: "segunda",
  2: "terca",
  3: "quarta",
  4: "quinta",
  5: "sexta",
  6: "sabado",
}

// Menu de navegação rápida - organizado por categoria
const menuSections = [
  {
    title: "Reuniões",
    items: [
      { title: "Vida e Ministério", description: "Programação semanal", href: "/consulta/reunioes/vida-ministerio", icon: Gem, color: "bg-blue-600" },
      { title: "Estudo Sentinela", description: "Dirigentes e leitores", href: "/consulta/reunioes/sentinela", icon: BookMarked, color: "bg-purple-600" },
      { title: "Reuniões Públicas", description: "Discursos e assistência", href: "/consulta/reunioes-publicas", icon: Mic, color: "bg-amber-600" },
    ]
  },
  {
    title: "Escalas",
    items: [
      { title: "Serviço de Campo", description: "Dirigentes de campo", href: "/consulta/servico-campo", icon: MapPin, color: "bg-green-600" },
    ]
  },
  {
  title: "Referências",
  items: [
    { title: "Cânticos", description: "Números e nomes", href: "/consulta/canticos", icon: Music, color: "bg-amber-600" },
    { title: "Discursos", description: "Esboços S-99", href: "/consulta/discursos", icon: Mic2, color: "bg-sky-600" },
    { title: "Publicadores", description: "Lista da congregação", href: "/consulta/publicadores", icon: Users, color: "bg-emerald-600" },
  ]
  },
  ]

// Skeleton components
function SkeletonCard({ className }: { className?: string }) {
  return (
    <Card className={cn("border-zinc-800 bg-zinc-900/50", className)}>
      <CardContent className="p-4">
        <div className="animate-pulse space-y-3">
          <div className="flex items-center gap-2">
            <div className="h-4 w-4 bg-zinc-700 rounded" />
            <div className="h-4 w-24 bg-zinc-700 rounded" />
          </div>
          <div className="h-6 w-32 bg-zinc-700 rounded" />
          <div className="h-4 w-20 bg-zinc-700 rounded" />
        </div>
      </CardContent>
    </Card>
  )
}

function SkeletonQuickLink() {
  return (
    <Card className="border-zinc-800 bg-zinc-900/50">
      <CardContent className="p-4">
        <div className="animate-pulse flex items-center gap-3">
          <div className="h-9 w-9 bg-zinc-700 rounded-lg" />
          <div className="flex-1 space-y-2">
            <div className="h-4 w-24 bg-zinc-700 rounded" />
            <div className="h-3 w-16 bg-zinc-700 rounded" />
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

export default function ConsultaPage() {
  // Estado de autenticação do publicador
  const [publicadorLogado, setPublicadorLogado] = useState<{ id: string; nome: string } | null>(null)
  const [verificandoAuth, setVerificandoAuth] = useState(true)
  
  const [loading, setLoading] = useState(true)
  const [equipeSemana, setEquipeSemana] = useState<EquipeTecnica[]>([])
  const [limpezaSemana, setLimpezaSemana] = useState<LimpezaSemana | null>(null)
  const [proximoDiscurso, setProximoDiscurso] = useState<DiscursoPublico | null>(null)
  const [campoHoje, setCampoHoje] = useState<CampoSemana | null>(null)
  const [leitoresDestaque, setLeitoresDestaque] = useState<LeitorDestaque[]>([])
  const [presidenteConferencia, setPresidenteConferencia] = useState<{ nome: string; data: string } | null>(null)
  const [todosCampos, setTodosCampos] = useState<CampoSemanaItem[]>([])
  const [eventos, setEventos] = useState<EventoCalendario[]>([])
  const [mesSelecionado, setMesSelecionado] = useState(new Date())
  const [vidaMinisterioSemanas, setVidaMinisterioSemanas] = useState<VidaMinisterioSemana[]>([])
  const [sentinelaSemanas, setSentinelaSemanas] = useState<SentinelaSemana[]>([])
  const [busca, setBusca] = useState("")
  const [tooltip, setTooltip] = useState<{ 
    x: number; 
    y: number; 
    campo?: CampoSemanaItem; 
    isSegunda: boolean;
    vidaMinisterio?: VidaMinisterioSemana;
    sentinela?: SentinelaSemana;
    discurso?: DiscursoPublico;
  } | null>(null)
  const [tooltipFixo, setTooltipFixo] = useState(false)
  
  const { syncTrigger } = useSync()
  
  // Verificar sessão salva no localStorage
  useEffect(() => {
    const sessaoSalva = localStorage.getItem("publicador_logado")
    if (sessaoSalva) {
      try {
        const dados = JSON.parse(sessaoSalva)
        // Verificar se a sessão não expirou (7 dias)
        const logadoEm = new Date(dados.logado_em)
        const agora = new Date()
        const diasPassados = (agora.getTime() - logadoEm.getTime()) / (1000 * 60 * 60 * 24)
        
        if (diasPassados < 7) {
          setPublicadorLogado({ id: dados.id, nome: dados.nome })
        } else {
          localStorage.removeItem("publicador_logado")
        }
      } catch {
        localStorage.removeItem("publicador_logado")
      }
    }
    setVerificandoAuth(false)
  }, [])
  
  // Função de logout
  function handleLogout() {
    localStorage.removeItem("publicador_logado")
    setPublicadorLogado(null)
  }
  
  // Função de login bem-sucedido
  function handleLoginSuccess(publicador: { id: string; nome: string }) {
    setPublicadorLogado(publicador)
  }
  
  // Hook para grupos de estudo
  const { 
    publicadores, 
    grupos, 
    carregando: carregandoGrupos, 
    getPublicadoresPorGrupo,
    getDirigente,
    getAuxiliar 
  } = usePublicadoresSupabase()
  
  const [grupoSelecionado, setGrupoSelecionado] = useState<number | null>(null)
  const [modalGruposAberto, setModalGruposAberto] = useState(false)
  
  // Cores diferentes para cada grupo
  const coresGrupos = [
    { bg: "bg-blue-600/20", text: "text-blue-400", hover: "hover:bg-blue-600/30", border: "hover:border-blue-500/50", scrollbar: "modal-scrollbar scrollbar-blue" },
    { bg: "bg-emerald-600/20", text: "text-emerald-400", hover: "hover:bg-emerald-600/30", border: "hover:border-emerald-500/50", scrollbar: "modal-scrollbar scrollbar-emerald" },
    { bg: "bg-amber-600/20", text: "text-amber-400", hover: "hover:bg-amber-600/30", border: "hover:border-amber-500/50", scrollbar: "modal-scrollbar scrollbar-amber" },
    { bg: "bg-purple-600/20", text: "text-purple-400", hover: "hover:bg-purple-600/30", border: "hover:border-purple-500/50", scrollbar: "modal-scrollbar scrollbar-purple" },
    { bg: "bg-pink-600/20", text: "text-pink-400", hover: "hover:bg-pink-600/30", border: "hover:border-pink-500/50", scrollbar: "modal-scrollbar scrollbar-pink" },
    { bg: "bg-cyan-600/20", text: "text-cyan-400", hover: "hover:bg-cyan-600/30", border: "hover:border-cyan-500/50", scrollbar: "modal-scrollbar scrollbar-cyan" },
    { bg: "bg-orange-600/20", text: "text-orange-400", hover: "hover:bg-orange-600/30", border: "hover:border-orange-500/50", scrollbar: "modal-scrollbar scrollbar-orange" },
    { bg: "bg-rose-600/20", text: "text-rose-400", hover: "hover:bg-rose-600/30", border: "hover:border-rose-500/50", scrollbar: "modal-scrollbar scrollbar-rose" },
  ]
  
  const hoje = new Date()
  const inicioSemana = startOfWeek(hoje, { weekStartsOn: 1 })
  const fimSemana = endOfWeek(hoje, { weekStartsOn: 1 })
  const diaSemana = format(hoje, "EEEE", { locale: ptBR }).toLowerCase()

  // Calendario
  const inicioMes = startOfMonth(mesSelecionado)
  const fimMes = endOfMonth(mesSelecionado)
  const diasDoMes = eachDayOfInterval({ start: inicioMes, end: fimMes })
  const inicioCalendario = startOfWeek(inicioMes, { weekStartsOn: 0 })
  const fimCalendario = endOfWeek(fimMes, { weekStartsOn: 0 })
  const diasCalendario = eachDayOfInterval({ start: inicioCalendario, end: fimCalendario })

  useEffect(() => {
    async function carregarDados() {
      try {
        setLoading(true)
        const supabase = createClient()
        // Toda semana começa na segunda-feira e termina no domingo.
        const inicioSemana = startOfWeek(hoje, { weekStartsOn: 1 })
        const fimSemana = endOfWeek(hoje, { weekStartsOn: 1 })
        const inicioLeitores = format(inicioSemana, "yyyy-MM-dd")
        const fimLeitores = format(fimSemana, "yyyy-MM-dd")

        // A reunião pública acontece no domingo até 2026 e no sábado desde 2027.
        const diaReuniaoPublica = hoje >= new Date(2027, 0, 1) ? 5 : 6
        const dataReuniaoPublica = format(addDays(inicioSemana, diaReuniaoPublica), "yyyy-MM-dd")
        const presidenciaResult = await supabase
          .from("reuniao_publica_designacoes")
          .select("data, presidente_nome")
          .gte("data", `${dataReuniaoPublica}T00:00:00`)
          .lt("data", format(addDays(new Date(`${dataReuniaoPublica}T12:00:00`), 1), "yyyy-MM-dd"))
          .not("presidente_nome", "is", null)
          .order("data", { ascending: true })
          .limit(1)
        if (presidenciaResult.error) throw presidenciaResult.error
        const presidenteNome = presidenciaResult.data?.[0]?.presidente_nome ?? null
        setPresidenteConferencia(presidenteNome ? {
          nome: presidenteNome,
          data: dataReuniaoPublica,
        } : null)

        const eventosTemp: EventoCalendario[] = []
        
        // Buscar equipe tecnica da semana
        const { data: equipeData } = await supabase
          .from("equipe_tecnica")
          .select("*")
          .gte("data", format(inicioSemana, "yyyy-MM-dd"))
          .lte("data", format(fimSemana, "yyyy-MM-dd"))
          .order("data")
        if (equipeData) {
          setEquipeSemana(equipeData)
          equipeData.forEach(e => {
            eventosTemp.push({
              data: e.data,
              tipo: "reuniao",
              titulo: e.dia_semana === "quinta" ? "Reuniao Meio Semana" : "Reuniao Fim Semana"
            })
          })
        }
        
        // Buscar limpeza da semana
        const { data: limpezaData } = await supabase
          .from("limpeza_salao")
          .select("*")
          .lte("data_inicio", format(hoje, "yyyy-MM-dd"))
          .gte("data_fim", format(hoje, "yyyy-MM-dd"))
          .limit(1)
        if (limpezaData && limpezaData.length > 0) {
          setLimpezaSemana(limpezaData[0])
        }
        
        // Buscar proximo discurso publico
        const { data: discursoData } = await supabase
          .from("discursos_publicos")
          .select("*")
          .gte("data", format(hoje, "yyyy-MM-dd"))
          .order("data", { ascending: true })
          .limit(3)
        if (discursoData && discursoData.length > 0) {
          setProximoDiscurso(discursoData[0])
          discursoData.forEach(d => {
            eventosTemp.push({
              data: d.data,
              tipo: "discurso",
              titulo: d.tema || "Discurso Publico"
            })
          })
        }
        
        console.log("[v0] Consulta: iniciando busca de leitores", {
          inicioLeitores,
          fimLeitores,
        })
        const [sentinelaResult, semanasResult] = await Promise.all([
          supabase
            .from("reuniao_publica_designacoes")
            .select("data, leitor_sentinela_nome")
            .gte("data", `${inicioLeitores}T00:00:00`)
            .lt("data", format(addDays(fimSemana, 1), "yyyy-MM-dd"))
            .not("leitor_sentinela_nome", "is", null)
            .order("data"),
          supabase
            .from("vida_ministerio_semanas")
            .select("id, data_inicio")
            .gte("data_inicio", `${inicioLeitores}T00:00:00`)
            .lt("data_inicio", format(addDays(inicioSemana, 1), "yyyy-MM-dd"))
            .order("data_inicio", { ascending: true })
            .limit(1),
        ])

        console.log("[v0] Consulta: resultado das buscas de leitores", {
          sentinelaErro: sentinelaResult.error,
          sentinelaRegistros: sentinelaResult.data,
          semanasErro: semanasResult.error,
          semanasRegistros: semanasResult.data,
        })
        if (sentinelaResult.error) throw sentinelaResult.error
        if (semanasResult.error) throw semanasResult.error

        const semanaIds = semanasResult.data?.[0]?.id ? [semanasResult.data[0].id] : []
        const partesResult = semanaIds.length
          ? await supabase
              .from("vida_ministerio_partes")
              .select("semana_id, secao, titulo, leitor_nome")
              .in("semana_id", semanaIds)
              .not("leitor_nome", "is", null)
          : { data: [], error: null }
        if (partesResult.error) throw partesResult.error

        const leitores: LeitorDestaque[] = [ 
          ...(partesResult.data || [])
            .filter((parte) => /estudo.*(bíblico|livro)|livro.*estudo/i.test(parte.titulo || ""))
            .map((parte) => ({
              data: format(addDays(parseISO(inicioLeitores), 3), "yyyy-MM-dd"),
              tipo: "Estudo de Livro" as const,
              nome: parte.leitor_nome,
            })),
          ...(sentinelaResult.data || [])
            .filter((leitor) => parseISO(leitor.data).getDay() === 0)
            .map((leitor) => ({ data: leitor.data, tipo: "A Sentinela" as const, nome: leitor.leitor_sentinela_nome })),
        ]
          .filter((leitor) => leitor.nome && leitor.data)
          .sort((a, b) => a.data.localeCompare(b.data))
        console.log("[v0] Consulta: leitores prontos para exibição", {
          quantidade: leitores.length,
          leitores,
        })
        setLeitoresDestaque(leitores)

        // Buscar dirigente de campo de hoje
        const diasMap: Record<string, string> = {
          "segunda-feira": "segunda",
          "terca-feira": "terca",
          "quarta-feira": "quarta",
          "quinta-feira": "quinta",
          "sexta-feira": "sexta",
          "sabado": "sabado",
          "domingo": "domingo"
        }
        const diaDb = diasMap[diaSemana] || diaSemana
        
        const { data: campoData } = await supabase
          .from("servico_campo_semana")
          .select("*")
          .eq("dia_semana", diaDb)
          .eq("ativo", true)
          .limit(1)
        if (campoData && campoData.length > 0) {
          setCampoHoje(campoData[0])
        }

        // Buscar todos os campos ativos da semana para o tooltip do calendário
        const ordemDiasValidos = ["segunda", "terca", "quarta", "quinta", "sexta", "sabado", "domingo"]
        const { data: todosCamposData } = await supabase
          .from("servico_campo_semana")
          .select("dia_semana, dirigente_nome, periodo, horario")
          .eq("ativo", true)
          .in("dia_semana", ordemDiasValidos)
        if (todosCamposData) {
          setTodosCampos(todosCamposData)
        }

        // Buscar semanas do Vida e Ministério (quinta-feira)
        const { data: vidaMinisterioData } = await supabase
          .from("vida_ministerio_semanas")
          .select("data_inicio, data_fim, leitura_semanal, livro_biblia, sem_reuniao, motivo_sem_reuniao")
        if (vidaMinisterioData) {
          setVidaMinisterioSemanas(vidaMinisterioData)
        }

        // Buscar estudos da Sentinela (domingo)
        const { data: sentinelaData } = await supabase
          .from("sentinela_estudos")
          .select("data_inicio, data_fim, titulo, sem_reuniao, motivo_sem_reuniao")
        if (sentinelaData) {
          setSentinelaSemanas(sentinelaData)
        }
        
        setEventos(eventosTemp)
        
      } catch (error) {
        console.error("[v0] Consulta: erro fatal ao carregar dados", {
          erro: error,
          mensagem: error instanceof Error ? error.message : String(error),
        })
      } finally {
        setLoading(false)
      }
    }
    carregarDados()
  }, [syncTrigger])

  const temEvento = (data: Date) => {
    const dataStr = format(data, "yyyy-MM-dd")
    return eventos.find(e => e.data === dataStr)
  }

  const getCampoDia = (data: Date): CampoSemanaItem | undefined => {
    const diaSemanaNum = getDay(data) // 0=dom, 1=seg...
    const diaNome = diaSemanaMap[diaSemanaNum]
    return todosCampos.find(c => c.dia_semana === diaNome)
  }

  const getVidaMinisterioDia = (data: Date): VidaMinisterioSemana | undefined => {
    // A reunião acontece às quintas até 2026 e às quartas a partir de 2027.
    const diaReuniao = data >= new Date(2027, 0, 1) ? 3 : 4
    if (getDay(data) !== diaReuniao) return undefined
    const dataStr = format(data, "yyyy-MM-dd")
    return vidaMinisterioSemanas.find(vm => dataStr >= vm.data_inicio && dataStr <= vm.data_fim)
  }

  const getSentinelaDia = (data: Date): SentinelaSemana | undefined => {
    const diaReuniaoPublica = data >= new Date(2027, 0, 1) ? 6 : 0
    if (getDay(data) !== diaReuniaoPublica) return undefined
    const dataStr = format(data, "yyyy-MM-dd")
    return sentinelaSemanas.find(s => dataStr >= s.data_inicio && dataStr <= s.data_fim)
  }

  const getDiscursoDia = (data: Date): DiscursoPublico | undefined => {
    const dataStr = format(data, "yyyy-MM-dd")
    return eventos.find(e => e.data === dataStr && e.tipo === "discurso") 
      ? { data: dataStr, tema: eventos.find(e => e.data === dataStr && e.tipo === "discurso")?.titulo || "", orador_nome: null }
      : undefined
  }

  // Perfil de publicador ocultado — acesso direto ao conteúdo

  // Skeleton Loading
  if (loading) {
    return (
      <div className="max-w-5xl mx-auto space-y-8">
        {/* Header Skeleton */}
        <div className="text-center sm:text-left">
          <div className="h-9 w-48 bg-zinc-700 rounded animate-pulse mb-2" />
          <div className="h-5 w-64 bg-zinc-700 rounded animate-pulse" />
        </div>

        {/* Cards Skeleton */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard className="sm:col-span-2 lg:col-span-3" />
        </div>

        {/* Quick Links Skeleton */}
        <div>
          <div className="h-6 w-32 bg-zinc-700 rounded animate-pulse mb-4" />
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[...Array(8)].map((_, i) => (
              <SkeletonQuickLink key={i} />
            ))}
          </div>
        </div>
      </div>
    )
  }

  const periodoTooltip = tooltip?.campo?.periodo === "manha" ? "Manhã" : tooltip?.campo?.periodo === "tarde" ? "Tarde" : tooltip?.campo?.periodo
  const termoBusca = busca.trim().toLocaleLowerCase("pt-BR")
  const secoesFiltradas = menuSections.map((section) => ({
      ...section,
      items: section.items.filter((item) =>
        !termoBusca || `${item.title} ${item.description}`.toLocaleLowerCase("pt-BR").includes(termoBusca)
      ),
    }))
    .filter((section) => section.items.length > 0)

  // Fechar tooltip ao clicar fora
  const handleClickFora = () => {
    if (tooltipFixo) {
      setTooltip(null)
      setTooltipFixo(false)
    }
  }

  return (
    <>
    {/* Overlay para fechar tooltip em mobile */}
    {tooltipFixo && (
      <div 
        className="fixed inset-0 z-[9998]" 
        onClick={handleClickFora}
      />
    )}
    
    {/* Tooltip fixo do calendário — apenas em telas maiores (sm+) */}
    {tooltip && (
      <div
        className="hidden sm:block fixed z-[9999] pointer-events-none"
        style={{ left: tooltip.x, top: tooltip.y - 8, transform: "translate(-50%, -100%)" }}
      >
        <div
          className="rounded-lg border border-zinc-600 shadow-2xl px-3 py-2 text-left space-y-2 min-w-[180px] max-w-[250px]"
          style={{ backgroundColor: "#18181b" }}
        >
          {/* Vida e Ministério (Quinta) */}
          {tooltip.vidaMinisterio && (
            <div>
              <div className="flex items-center gap-1 mb-1">
                <Gem className="h-3 w-3 text-blue-400 flex-shrink-0" />
                <span className="text-[10px] font-semibold text-blue-400 uppercase tracking-wide">Vida e Ministério</span>
              </div>
              {tooltip.vidaMinisterio.sem_reuniao ? (
                <p className="text-[10px] text-amber-400">Sem reunião: {tooltip.vidaMinisterio.motivo_sem_reuniao || "Semana especial"}</p>
              ) : (
                <p className="text-[10px] text-zinc-300">{tooltip.vidaMinisterio.livro_biblia || tooltip.vidaMinisterio.leitura_semanal || "Reunião de meio de semana"}</p>
              )}
            </div>
          )}
          {/* Sentinela (Domingo) */}
          {tooltip.sentinela && (
            <div className={cn(tooltip.vidaMinisterio ? "border-t border-zinc-600 pt-2" : "")}>
              <div className="flex items-center gap-1 mb-1">
                <BookMarked className="h-3 w-3 text-red-400 flex-shrink-0" />
                <span className="text-[10px] font-semibold text-red-400 uppercase tracking-wide">Estudo Sentinela</span>
              </div>
              {tooltip.sentinela.sem_reuniao ? (
                <p className="text-[10px] text-amber-400">Sem reunião: {tooltip.sentinela.motivo_sem_reuniao || "Semana especial"}</p>
              ) : (
                <p className="text-[10px] text-zinc-300 line-clamp-2">{tooltip.sentinela.titulo || "Estudo de A Sentinela"}</p>
              )}
            </div>
          )}
          {/* Campo */}
          {tooltip.campo && (
            <div className={cn((tooltip.vidaMinisterio || tooltip.sentinela) ? "border-t border-zinc-600 pt-2" : "")}>
              <div className="flex items-center gap-1 mb-1">
                <MapPin className="h-3 w-3 text-green-400 flex-shrink-0" />
                <span className="text-[10px] font-semibold text-green-400 uppercase tracking-wide">Campo</span>
              </div>
              <p className="text-xs font-medium text-white leading-tight">{tooltip.campo.dirigente_nome}</p>
              <p className="text-[10px] text-zinc-300 mt-0.5">{periodoTooltip} {tooltip.campo.horario}</p>
            </div>
          )}
          {/* Segunda - Cartas */}
          {tooltip.isSegunda && (
            <div className={cn((tooltip.campo || tooltip.vidaMinisterio || tooltip.sentinela) ? "border-t border-zinc-600 pt-2" : "")}>
              <div className="flex items-center gap-1 mb-1">
                <Mail className="h-3 w-3 text-yellow-400 flex-shrink-0" />
                <span className="text-[10px] font-semibold text-yellow-400 uppercase tracking-wide">Arranjo de Cartas</span>
              </div>
              <p className="text-[10px] text-zinc-300">Toda segunda-feira</p>
            </div>
          )}
          {/* Seta */}
          <div className="absolute top-full left-1/2 -translate-x-1/2 w-0 h-0" style={{ borderLeft: "6px solid transparent", borderRight: "6px solid transparent", borderTop: "6px solid #3f3f46" }} />
        </div>
      </div>
    )}
    <div className="mx-auto max-w-6xl space-y-8 pb-10">
      {/* Cabeçalho editorial */}
      <div className="flex flex-col gap-4 pt-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.22em] text-amber-300 capitalize">
            {format(hoje, "EEEE, d 'de' MMMM 'de' yyyy", { locale: ptBR })}
          </p>
          <h1 className="text-3xl font-bold leading-tight tracking-tight text-white sm:text-4xl text-balance">
            Quadro de <span className="text-amber-300">Anúncios</span>
          </h1>
          <p className="mt-2 text-sm text-sky-100/65">Congregação Parque Sabará · área de consulta</p>
        </div>
      </div>

      {/* Hub de consulta */}
      <section className="relative overflow-hidden rounded-[1.75rem] border border-sky-200/20 bg-gradient-to-br from-sky-400/18 via-white/[0.06] to-transparent p-5 shadow-2xl shadow-[#071b38]/20 sm:p-8">
        <div className="absolute -right-16 -top-16 h-48 w-48 rounded-full bg-sky-400/10 blur-3xl" aria-hidden="true" />
        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="mb-3 flex items-center gap-2 text-sky-300">
              <LayoutGrid className="h-4 w-4" />
              <span className="text-[11px] font-bold uppercase tracking-[0.2em]">Área de consulta</span>
            </div>
            <h2 className="max-w-xl text-2xl font-bold leading-tight text-white sm:text-3xl text-balance">Encontre tudo o que precisa para esta semana.</h2>
            <p className="mt-3 max-w-xl text-sm leading-6 text-sky-100/70">Consulte a programação, as escalas e as informações da congregação com poucos toques.</p>
          </div>
          <div className="w-full lg:max-w-xs">
            <label htmlFor="busca-consulta" className="sr-only">Buscar informação</label>
            <div className="flex items-center gap-2 rounded-2xl border border-white/10 bg-black/20 px-3 py-2.5 transition-colors focus-within:border-sky-400/60 focus-within:bg-black/30">
              <Search className="h-4 w-4 text-sky-300/70" aria-hidden="true" />
              <input id="busca-consulta" value={busca} onChange={(event) => setBusca(event.target.value)} placeholder="Buscar uma informação..." className="min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-sky-100/40" />
            </div>
          </div>
        </div>
      </section>

      {/* Equipe técnica da semana — acima dos cards de destaque */}
      {equipeSemana.length > 0 && (
        <div className="rounded-2xl border border-purple-500/20 bg-purple-500/8 p-4">
          <div className="mb-3 flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-purple-500/20">
              <Wrench className="h-3.5 w-3.5 text-purple-400" />
            </div>
            <p className="text-sm font-semibold text-white">Equipe Técnica da Semana</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {equipeSemana.map((reuniao, i) => {
              const diaLabel = reuniao.dia_semana === "quinta" ? "Quinta-feira" : new Date(`${reuniao.data}T12:00:00`).getDay() === 6 ? "Sábado" : "Domingo"
              const [, mes, dia] = reuniao.data.split("-")
              return (
                <div key={i} className="space-y-2 rounded-xl bg-zinc-800/40 p-3">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-purple-400">{diaLabel} — {dia}/{mes}</p>
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-xs"><span className="rounded bg-orange-500/20 px-1.5 py-0.5 font-semibold text-orange-400">Indicadores</span><span className="truncate text-zinc-300">{[reuniao.indicador1_nome, reuniao.indicador2_nome].filter(Boolean).join(" / ") || "A definir"}</span></div>
                    <div className="flex items-center gap-2 text-xs"><span className="rounded bg-blue-500/20 px-1.5 py-0.5 font-semibold text-blue-400">Volantes</span><span className="truncate text-zinc-300">{[reuniao.microvolante1_nome, reuniao.microvolante2_nome].filter(Boolean).join(" / ") || "A definir"}</span></div>
                    <div className="flex items-center gap-2 text-xs"><span className="rounded bg-green-500/20 px-1.5 py-0.5 font-semibold text-green-400">Som</span><span className="text-zinc-300">{reuniao.som_nome || "A definir"}</span></div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Cards de Destaque do Dia */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {/* Leitores das próximas reuniões */}
        <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/8 p-4 sm:col-span-2">
          <div className="mb-3 flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15">
              <BookMarked className="h-5 w-5 text-emerald-400" />
            </div>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-emerald-300">Próximas designações</p>
              <p className="text-sm font-semibold text-white">Leitores</p>
            </div>
          </div>
          {leitoresDestaque.length ? (
            <div className="grid gap-2 sm:grid-cols-2">
              {leitoresDestaque.slice(0, 4).map((leitor) => (
                <div key={`${leitor.tipo}-${leitor.data}`} className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-black/10 px-3 py-2">
                  <div className="min-w-0">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-emerald-200">{leitor.tipo}</p>
                    <p className="truncate text-sm font-semibold text-white">{leitor.nome}</p>
                  </div>
                  <time className="shrink-0 text-xs font-bold text-emerald-300">{format(parseISO(leitor.data), "dd/MM/yyyy")}</time>
                </div>
              ))}
            </div>
          ) : <p className="text-sm text-zinc-500">Nenhum leitor designado.</p>}
        </div>

        {/* Presidência da conferência */}
        <div className="rounded-2xl border border-amber-500/25 bg-amber-500/8 p-4 flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/15">
            <Mic className="h-5 w-5 text-amber-400" />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-amber-300">Presidência da conferência</p>
            <p className="truncate text-sm font-semibold text-white">{presidenteConferencia?.nome || "Não definido"}</p>
            {presidenteConferencia && <p className="text-xs text-amber-200">{format(parseISO(presidenteConferencia.data), "dd/MM/yyyy")}</p>}
          </div>
        </div>

        {/* Limpeza da semana */}
        <div className={cn(
          "rounded-2xl border p-4 flex items-center gap-3",
          limpezaSemana
            ? "border-cyan-500/30 bg-cyan-500/8"
            : "border-zinc-700/40 bg-zinc-800/20"
        )}>
          <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0",
            limpezaSemana ? "bg-cyan-500/20" : "bg-zinc-700/40"
          )}>
            <Sparkles className={cn("h-5 w-5", limpezaSemana ? "text-cyan-400" : "text-zinc-600")} />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">Limpeza da Semana</p>
            {limpezaSemana ? (
              <p className="text-sm font-semibold text-white truncate">{limpezaSemana.grupo_nome}</p>
            ) : (
              <p className="text-sm text-zinc-500">Não definido</p>
            )}
          </div>
        </div>

        {/* Próximo discurso */}
        <div className={cn(
          "rounded-2xl border p-4 flex items-center gap-3",
          proximoDiscurso
            ? "border-amber-500/30 bg-amber-500/8"
            : "border-zinc-700/40 bg-zinc-800/20"
        )}>
          <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0",
            proximoDiscurso ? "bg-amber-500/20" : "bg-zinc-700/40"
          )}>
            <Mic className={cn("h-5 w-5", proximoDiscurso ? "text-amber-400" : "text-zinc-600")} />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">Próximo Discurso</p>
            {proximoDiscurso ? (
              <>
                <p className="text-sm font-semibold text-white line-clamp-1 leading-tight">{proximoDiscurso.tema || "Tema a definir"}</p>
                <p className="text-xs text-amber-400 mt-0.5">
                  {(() => {
                    const [y, m, d] = proximoDiscurso.data.split("-").map(Number)
                    return format(new Date(y, m - 1, d), "EEE, d/MM", { locale: ptBR })
                  })()}
                  {proximoDiscurso.orador_nome && ` · ${proximoDiscurso.orador_nome}`}
                </p>
              </>
            ) : (
              <p className="text-sm text-zinc-500">Não agendado</p>
            )}
          </div>
        </div>

        {/* Dirigente de campo — uma designação por dia */}
        <div className={cn(
          "rounded-2xl border p-4 flex items-center gap-3",
          campoHoje ? "border-sky-500/30 bg-sky-500/8" : "border-zinc-700/40 bg-zinc-800/20"
        )}>
          <div className={cn(
            "w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0",
            campoHoje ? "bg-sky-500/20" : "bg-zinc-700/40"
          )}>
            <MapPin className={cn("h-5 w-5", campoHoje ? "text-sky-400" : "text-zinc-600")} />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-sky-300">Dirigente de Campo</p>
            {campoHoje ? (
              <>
                <p className="truncate text-sm font-semibold text-white">{campoHoje.dirigente_nome || (campoHoje.dia_semana === "domingo" ? "No grupo" : "Não definido")}</p>
                <p className="text-xs capitalize text-sky-200">{({ segunda: "Segunda-feira", terca: "Terça-feira", quarta: "Quarta-feira", quinta: "Quinta-feira", sexta: "Sexta-feira", sabado: "Sábado", domingo: "Domingo" } as Record<string, string>)[campoHoje.dia_semana] || campoHoje.dia_semana}</p>
                <p className="text-xs text-sky-200">{campoHoje.horario}</p>
              </>
            ) : (
              <p className="text-sm text-zinc-500">Não definido</p>
            )}
          </div>
        </div>
      </div>

      <ConsultaAssistenciaPage />

      {/* Próximo Discurso Público — banner expandido (só se não tiver campo hoje nem equipe) */}
      {proximoDiscurso && !campoHoje && equipeSemana.length === 0 && (
        <div className="relative overflow-hidden rounded-2xl border border-amber-500/20 bg-gradient-to-r from-amber-600/15 via-amber-500/5 to-transparent p-6">
          <div className="absolute top-0 right-0 w-32 h-32 bg-amber-500/5 rounded-full -translate-y-1/2 translate-x-1/2" />
          <div className="flex items-start gap-4">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 flex items-center justify-center flex-shrink-0 mt-0.5">
              <Mic className="h-5 w-5 text-amber-400" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold uppercase tracking-widest text-amber-500 mb-1">Próximo Discurso Público</p>
              <p className="text-xl font-bold text-white leading-snug">{proximoDiscurso.tema || "Tema a definir"}</p>
              {proximoDiscurso.orador_nome && (
                <p className="text-sm text-zinc-400 mt-1">Orador: <span className="text-zinc-200">{proximoDiscurso.orador_nome}</span></p>
              )}
            </div>
            <span className="flex-shrink-0 rounded-lg bg-amber-500/20 border border-amber-500/30 px-3 py-1.5 text-sm font-semibold text-amber-400 capitalize">
              {(() => {
                const [y, m, d] = proximoDiscurso.data.split("-").map(Number)
                return format(new Date(y, m - 1, d), "EEE, d/MM", { locale: ptBR })
              })()}
            </span>
          </div>
        </div>
      )}

      {false && (
        <>
          {/* Grid: Calendario + Anuncios */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Calendário principal */}
        <Card className="border-white/10 bg-white/[0.045] lg:col-span-2 shadow-xl shadow-black/10">
          <CardHeader className="pb-5 border-b border-white/8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <CardTitle className="flex items-center gap-3 text-xl font-semibold tracking-tight">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/20 ring-1 ring-blue-400/20">
                  <CalendarDays className="h-5 w-5 text-blue-400" />
                </div>
                <span>Calendário</span>
              </CardTitle>
              <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-black/10 p-1">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-9 w-9 rounded-lg hover:bg-white/10"
                  onClick={() => setMesSelecionado(subMonths(mesSelecionado, 1))}
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7"
                  onClick={() => setMesSelecionado(addMonths(mesSelecionado, 1))}
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
            <div className="flex items-center gap-2 text-sm text-zinc-400 capitalize">
              <span>{format(mesSelecionado, "MMMM yyyy", { locale: ptBR })}</span>
              <button
                type="button"
                onClick={() => setMesSelecionado(new Date())}
                className="rounded-md px-2 py-1 text-xs font-medium text-blue-300 transition-colors hover:bg-blue-400/10 hover:text-blue-200"
              >Hoje</button>
            </div>
          </CardHeader>
          <CardContent className="p-4 sm:p-6">
            <div className="grid grid-cols-7 gap-1.5 text-center text-sm overflow-visible sm:gap-2">
              {["DOM", "SEG", "TER", "QUA", "QUI", "SEX", "SÁB"].map((dia, i) => (
                <div key={i} className="py-2 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">{dia}</div>
              ))}
              {diasCalendario.map((dia, i) => {
                const evento = temEvento(dia)
                const mesAtual = isSameMonth(dia, mesSelecionado)
                const campo = mesAtual ? getCampoDia(dia) : undefined
                const vidaMinisterio = mesAtual ? getVidaMinisterioDia(dia) : undefined
                const sentinela = mesAtual ? getSentinelaDia(dia) : undefined
                const isSegunda = getDay(dia) === 1 && mesAtual
                const isQuinta = getDay(dia) === 4 && mesAtual
                const diaReuniaoPublica = dia >= new Date(2027, 0, 1) ? 6 : 0
                const isDiaReuniaoPublica = getDay(dia) === diaReuniaoPublica && mesAtual
                const temTooltip = campo || isSegunda || vidaMinisterio || sentinela
                
                const handleInteracao = (e: React.MouseEvent | React.TouchEvent) => {
                  if (!temTooltip) return
                  const rect = (e.currentTarget as HTMLElement).getBoundingClientRect()
                  const novoTooltip = { 
                    x: rect.left + rect.width / 2, 
                    y: rect.top, 
                    campo, 
                    isSegunda, 
                    vidaMinisterio, 
                    sentinela 
                  }
                  setTooltip(novoTooltip)
                }
                
                const handleClick = (e: React.MouseEvent) => {
                  if (!temTooltip) return
                  e.stopPropagation()
                  const rect = (e.currentTarget as HTMLElement).getBoundingClientRect()
                  // Se já está mostrando este tooltip, fecha
                  if (tooltipFixo && tooltip?.x === rect.left + rect.width / 2) {
                    setTooltip(null)
                    setTooltipFixo(false)
                  } else {
                    setTooltip({ 
                      x: rect.left + rect.width / 2, 
                      y: rect.top, 
                      campo, 
                      isSegunda, 
                      vidaMinisterio, 
                      sentinela 
                    })
                    setTooltipFixo(true)
                  }
                }
                
                return (
                  <div
                    key={i}
                    className={cn(
                      "min-h-12 rounded-xl py-3 text-base relative transition-colors select-none sm:min-h-16 sm:py-4",
                      !mesAtual && "text-zinc-700",
                      mesAtual && "text-zinc-300",
                      isToday(dia) && "bg-blue-600 text-white font-bold",
                      temTooltip && "cursor-pointer hover:bg-zinc-700/50 active:bg-zinc-600/50"
                    )}
                    onMouseEnter={temTooltip ? handleInteracao : undefined}
                    onMouseLeave={temTooltip && !tooltipFixo ? () => setTooltip(null) : undefined}
                    onClick={handleClick}
                  >
                    {format(dia, "d")}
                    {(evento || (isQuinta && vidaMinisterio) || (isDiaReuniaoPublica && sentinela)) && (
                      <span className={cn(
                        "absolute bottom-0.5 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full",
                        evento?.tipo === "reuniao" && "bg-purple-500",
                        evento?.tipo === "discurso" && "bg-amber-500",
                        evento?.tipo === "campo" && "bg-green-500",
                        isQuinta && vidaMinisterio && !evento && "bg-blue-500",
                        isDiaReuniaoPublica && sentinela && !evento && "bg-red-500"
                      )} />
                    )}
                  </div>
                )
              })}
            </div>
            
            {/* Legenda */}
            <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2 border-t border-white/8 pt-4 text-xs">
              <span className="flex items-center gap-1 text-zinc-400">
                <span className="w-2 h-2 rounded-full bg-blue-500" /> Vida e Min.
              </span>
              <span className="flex items-center gap-1 text-zinc-400">
                <span className="w-2 h-2 rounded-full bg-red-500" /> Sentinela
              </span>
              <span className="flex items-center gap-1 text-zinc-400">
                <span className="w-2 h-2 rounded-full bg-amber-500" /> Discurso
              </span>
              <span className="flex items-center gap-1 text-zinc-400">
                <span className="w-2 h-2 rounded-full bg-blue-600" /> Hoje
              </span>
            </div>
            <p className="text-[9px] text-zinc-400 mt-2">Toque na data para ver detalhes</p>

            {/* Painel de detalhes — apenas mobile (oculto em sm+) */}
            {tooltipFixo && tooltip && (
              <div className="sm:hidden mt-3 rounded-lg border border-zinc-700 bg-zinc-800/80 px-3 py-3 space-y-2 animate-in fade-in slide-in-from-bottom-2 duration-150">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[10px] font-semibold text-zinc-400 uppercase tracking-wide">Detalhes do dia</span>
                  <button
                    onClick={() => { setTooltip(null); setTooltipFixo(false) }}
                    className="text-zinc-500 hover:text-zinc-300 transition-colors p-0.5"
                    aria-label="Fechar"
                  >
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
                {tooltip.vidaMinisterio && (
                  <div>
                    <div className="flex items-center gap-1 mb-0.5">
                      <Gem className="h-3 w-3 text-blue-400 flex-shrink-0" />
                      <span className="text-[10px] font-semibold text-blue-400 uppercase tracking-wide">Vida e Ministério</span>
                    </div>
                    {tooltip.vidaMinisterio.sem_reuniao ? (
                      <p className="text-xs text-amber-400">Sem reunião: {tooltip.vidaMinisterio.motivo_sem_reuniao || "Semana especial"}</p>
                    ) : (
                      <p className="text-xs text-zinc-300">{tooltip.vidaMinisterio.livro_biblia || tooltip.vidaMinisterio.leitura_semanal || "Reunião de meio de semana"}</p>
                    )}
                  </div>
                )}
                {tooltip.sentinela && (
                  <div className={cn(tooltip.vidaMinisterio ? "border-t border-zinc-700 pt-2" : "")}>
                    <div className="flex items-center gap-1 mb-0.5">
                      <BookMarked className="h-3 w-3 text-red-400 flex-shrink-0" />
                      <span className="text-[10px] font-semibold text-red-400 uppercase tracking-wide">Estudo Sentinela</span>
                    </div>
                    {tooltip.sentinela.sem_reuniao ? (
                      <p className="text-xs text-amber-400">Sem reunião: {tooltip.sentinela.motivo_sem_reuniao || "Semana especial"}</p>
                    ) : (
                      <p className="text-xs text-zinc-300">{tooltip.sentinela.titulo || "Estudo de A Sentinela"}</p>
                    )}
                  </div>
                )}
                {tooltip.campo && (
                  <div className={cn((tooltip.vidaMinisterio || tooltip.sentinela) ? "border-t border-zinc-700 pt-2" : "")}>
                    <div className="flex items-center gap-1 mb-0.5">
                      <MapPin className="h-3 w-3 text-green-400 flex-shrink-0" />
                      <span className="text-[10px] font-semibold text-green-400 uppercase tracking-wide">Campo</span>
                    </div>
                    <p className="text-xs font-medium text-white">{tooltip.campo.dirigente_nome}</p>
                    <p className="text-[10px] text-zinc-300 mt-0.5">{periodoTooltip} {tooltip.campo.horario}</p>
                  </div>
                )}
                {tooltip.isSegunda && (
                  <div className={cn((tooltip.campo || tooltip.vidaMinisterio || tooltip.sentinela) ? "border-t border-zinc-700 pt-2" : "")}>
                    <div className="flex items-center gap-1 mb-0.5">
                      <Mail className="h-3 w-3 text-yellow-400 flex-shrink-0" />
                      <span className="text-[10px] font-semibold text-yellow-400 uppercase tracking-wide">Arranjo de Cartas</span>
                    </div>
                    <p className="text-xs text-zinc-300">Toda segunda-feira</p>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>

      </div>
        </>
      )}

      {/* Diretório de consultas */}
      <div className="space-y-10" aria-label="Opções de consulta">
        {secoesFiltradas.map((section) => (
          <section key={section.title} aria-labelledby={`categoria-${section.title}`}>
            <div className="mb-4 flex items-end justify-between gap-3">
              <div>
                <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.2em] text-sky-300/60">Consulte por categoria</p>
                <h2 id={`categoria-${section.title}`} className="text-xl font-bold tracking-tight text-white">{section.title}</h2>
              </div>
              <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[11px] font-medium text-sky-100/60">
                {section.items.length} {section.items.length === 1 ? "opção" : "opções"}
              </span>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {section.items.map((item) => (
                <Link key={item.href} href={item.href} className="group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#102f5f]">
                  <div className="flex min-h-[92px] items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.055] p-4 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-sky-300/40 hover:bg-sky-400/[0.12] hover:shadow-lg hover:shadow-sky-950/20">
                    <div className={cn("flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl shadow-inner", item.color)}>
                      <item.icon className="h-5 w-5 text-white" aria-hidden="true" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="truncate text-[15px] font-bold text-white transition-colors group-hover:text-amber-200">
                        {item.title}
                      </h3>
                      <p className="mt-1 text-xs leading-5 text-sky-100/60">
                        {item.description}
                      </p>
                    </div>
                    <ChevronRight className="h-5 w-5 shrink-0 text-sky-100/30 transition-all group-hover:translate-x-1 group-hover:text-amber-300" aria-hidden="true" />
                  </div>
                </Link>
              ))}
            </div>
          </section>
        ))}
      </div>

      {secoesFiltradas.length === 0 && (
        <div className="rounded-2xl border border-dashed border-white/15 bg-white/[0.03] px-6 py-12 text-center">
          <Search className="mx-auto h-8 w-8 text-sky-300/50" />
          <h2 className="mt-3 text-base font-semibold text-white">Nenhuma informação encontrada</h2>
          <p className="mt-1 text-sm text-zinc-400">Tente outro termo ou selecione a categoria “Todas”.</p>
        </div>
      )}

      {/* Seção Grupos de Estudo - Destaque */}
      <Card className="border-emerald-500/20 bg-emerald-500/5">
        <CardHeader className="pb-4 border-b border-emerald-500/15">
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2.5 text-base font-semibold">
              <div className="w-7 h-7 rounded-lg bg-emerald-500/20 flex items-center justify-center">
                <Users className="h-3.5 w-3.5 text-emerald-400" />
              </div>
              Grupos de Estudo
            </CardTitle>
            <span className="text-xs text-zinc-500 font-medium">
              {carregandoGrupos ? "..." : `${grupos.length} grupos · ${publicadores.filter(p => p.ativo).length} ativos`}
            </span>
          </div>
        </CardHeader>
        <CardContent>
          {carregandoGrupos ? (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin rounded-full h-6 w-6 border-2 border-emerald-500 border-t-transparent"></div>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {grupos.map((grupo, index) => {
                const dirigente = getDirigente(grupo.id)
                const membros = getPublicadoresPorGrupo(grupo.id)
                const cor = coresGrupos[index % coresGrupos.length]
                
                return (
                  <Dialog key={grupo.id}>
                    <DialogTrigger asChild>
                      <button className={cn(
                        "group flex flex-col items-center gap-1.5 p-3 rounded-lg bg-zinc-800/50 border border-zinc-700 transition-all duration-200",
                        cor.hover,
                        cor.border
                      )}>
                        <div className={cn(
                          "w-9 h-9 rounded-lg flex items-center justify-center font-bold text-sm transition-colors",
                          cor.bg,
                          cor.text
                        )}>
                          {grupo.numero}
                        </div>
                        <div className="text-center">
                          <p className="text-xs font-medium text-white">Grupo {grupo.numero}</p>
                          <p className="text-[10px] text-zinc-500">{membros.length} membros</p>
                        </div>
                      </button>
                    </DialogTrigger>
<DialogContent className={cn(
  "bg-zinc-900 border-zinc-700 max-w-md max-h-[80vh] overflow-y-auto",
  cor.scrollbar
)}>
                      <DialogHeader>
                        <DialogTitle className="flex items-center gap-3">
                          <div className={cn(
                            "w-10 h-10 rounded-xl flex items-center justify-center font-bold",
                            cor.bg,
                            cor.text
                          )}>
                            {grupo.numero}
                          </div>
                          <div>
                            <span className="text-white">Grupo {grupo.numero}</span>
                            <p className="text-sm font-normal text-zinc-400">{membros.length} membros</p>
                          </div>
                        </DialogTitle>
                      </DialogHeader>
                      
                      <div className="mt-4 space-y-4">
                        {/* Dirigente e Auxiliar */}
                        {dirigente && (
                          <div className="flex items-center gap-2 text-sm">
                            <span className="text-zinc-500">Dirigente:</span>
                            <span className="text-emerald-400 font-medium">{dirigente.nome}</span>
                          </div>
                        )}
                        {(() => {
                          const auxiliar = getAuxiliar(grupo.id)
                          return auxiliar && (
                            <div className="flex items-center gap-2 text-sm">
                              <span className="text-zinc-500">Auxiliar:</span>
                              <span className="text-blue-400 font-medium">{auxiliar.nome}</span>
                            </div>
                          )
                        })()}

                        {/* Estatísticas */}
                        <div className="flex gap-2">
                          {membros.filter(m => m.anciao).length > 0 && (
                            <Badge className="bg-blue-600/20 text-blue-300 border-blue-600/30 text-xs">
                              {membros.filter(m => m.anciao).length} ancião{membros.filter(m => m.anciao).length > 1 ? 's' : ''}
                            </Badge>
                          )}
                          {membros.filter(m => m.servo_ministerial).length > 0 && (
                            <Badge className="bg-amber-600/20 text-amber-300 border-amber-600/30 text-xs">
                              {membros.filter(m => m.servo_ministerial).length} servo{membros.filter(m => m.servo_ministerial).length > 1 ? 's' : ''}
                            </Badge>
                          )}
                        </div>
                        
                        {/* Lista de Membros */}
                        <div className="space-y-2">
                          {membros.map((membro) => (
                            <div 
                              key={membro.id} 
                              className="flex items-center justify-between p-2 rounded-lg bg-zinc-800/50"
                            >
                              <div className="flex items-center gap-2">
                                <User className="w-4 h-4 text-zinc-500" />
                                <span className="text-sm text-zinc-300">{membro.nome}</span>
                              </div>
                              <div className="flex gap-1">
                                {membro.anciao && (
                                  <Badge className="bg-blue-600/20 text-blue-400 border-0 text-xs px-1.5">
                                    <Shield className="w-3 h-3" />
                                  </Badge>
                                )}
                                {membro.servo_ministerial && (
                                  <Badge className="bg-amber-600/20 text-amber-400 border-0 text-xs px-1.5">
                                    SM
                                  </Badge>
                                )}
                                {membro.pioneiro_regular && (
                                  <Badge className="bg-emerald-600/20 text-emerald-400 border-0 text-xs px-1.5">
                                    PR
                                  </Badge>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>

                        {/* Legenda */}
                        <div className="pt-3 border-t border-zinc-700">
                          <p className="text-xs text-zinc-500 text-center mb-2">LEGENDA</p>
                          <div className="flex flex-wrap justify-center gap-3">
                            <div className="flex items-center gap-1">
                              <Badge className="bg-blue-600/20 text-blue-400 border-0 text-xs">
                                <Shield className="w-3 h-3" />
                              </Badge>
                              <span className="text-xs text-zinc-400">Ancião</span>
                            </div>
                            <div className="flex items-center gap-1">
                              <Badge className="bg-amber-600/20 text-amber-400 border-0 text-xs">
                                SM
                              </Badge>
                              <span className="text-xs text-zinc-400">Servo</span>
                            </div>
                            <div className="flex items-center gap-1">
                              <Badge className="bg-emerald-600/20 text-emerald-400 border-0 text-xs">
                                PR
                              </Badge>
                              <span className="text-xs text-zinc-400">Pioneiro</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </DialogContent>
                  </Dialog>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
    </>
  )
}
