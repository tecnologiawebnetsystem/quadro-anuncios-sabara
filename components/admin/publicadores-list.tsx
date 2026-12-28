"use client"

import { useState, useEffect, useTransition } from "react"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Search, MoreHorizontal, Edit, Trash2, Power, Plus, Loader2, Link2, Key } from "lucide-react"
import { EnviarLinkSenha } from "./enviar-link-senha"
import { 
  getPublicadores, 
  createPublicador, 
  updatePublicador as updatePublicadorAction, 
  deletePublicador as deletePublicadorAction,
  type PublicadorGrupo 
} from "@/lib/actions/grupos"
import { normalizar } from "@/lib/utils"
import { PublicadorModal } from "./publicador-modal"
import { toast } from "sonner"

// Interface estendida para compatibilidade com o modal existente
export interface Publicador extends PublicadorGrupo {
  anciao: boolean
  servoMinisterial: boolean
  pioneiroRegular: boolean
  telefone?: string
  email?: string
  observacoes?: string
}

interface PublicadoresListProps {
  filtro?: "anciaos" | "servos" | "pioneiros-regulares"
  titulo: string
}

export function PublicadoresList({ filtro, titulo }: PublicadoresListProps) {
  const [publicadores, setPublicadores] = useState<Publicador[]>([])
  const [loading, setLoading] = useState(true)
  const [isPending, startTransition] = useTransition()
  const [busca, setBusca] = useState("")
  const [mostrarInativos, setMostrarInativos] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [editingPublicador, setEditingPublicador] = useState<Publicador | null>(null)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [publicadorToDelete, setPublicadorToDelete] = useState<Publicador | null>(null)
  const [linkSenhaOpen, setLinkSenhaOpen] = useState(false)
  const [publicadorParaLink, setPublicadorParaLink] = useState<Publicador | null>(null)

  // Carregar publicadores do Supabase
  async function carregarPublicadores() {
    setLoading(true)
    try {
      const data = await getPublicadores()
      // Converter para o formato estendido
      // IMPORTANTE: anciao/servo_ministerial são cargos na CONGREGAÇÃO (independentes)
      // is_lider/is_auxiliar são funções no GRUPO DE ESTUDO (independentes)
      // NÃO usar fallback entre eles - são campos completamente diferentes
      const publicadoresConvertidos: Publicador[] = data.map(p => ({
        ...p,
        anciao: p.anciao ?? false,
        servoMinisterial: p.servo_ministerial ?? false,
        pioneiroRegular: p.pioneiro_regular ?? false,
        telefone: p.telefone,
        email: p.email,
        observacoes: p.observacoes,
      }))
      // Ordenar em ordem alfabética
      publicadoresConvertidos.sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
      setPublicadores(publicadoresConvertidos)
    } catch (error) {
      console.error("Erro ao carregar publicadores:", error)
      toast.error("Erro ao carregar publicadores")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    carregarPublicadores()
  }, [])

  // Filtrar publicadores
  let filteredPublicadores = publicadores

  // Esconder inativos se a opção estiver desligada
  if (!mostrarInativos) {
    filteredPublicadores = filteredPublicadores.filter((p) => p.ativo !== false)
  }

  if (filtro === "anciaos") {
    filteredPublicadores = filteredPublicadores.filter((p) => p.anciao)
  } else if (filtro === "servos") {
    filteredPublicadores = filteredPublicadores.filter((p) => p.servoMinisterial)
  } else if (filtro === "pioneiros-regulares") {
    filteredPublicadores = filteredPublicadores.filter((p) => p.pioneiroRegular)
  }

  // Busca por nome (sem acento)
  if (busca) {
    const buscaNormalizada = normalizar(busca)
    filteredPublicadores = filteredPublicadores.filter((p) =>
      normalizar(p.nome).includes(buscaNormalizada)
    )
  }

  const totalInativos = publicadores.filter((p) => p.ativo === false).length

  const handleSave = async (data: Omit<Publicador, "id" | "criado_em" | "atualizado_em">) => {
    startTransition(async () => {
      if (editingPublicador) {
        const result = await updatePublicadorAction(editingPublicador.id, {
          nome: data.nome,
          anciao: data.anciao,
          servo_ministerial: data.servoMinisterial,
          pioneiro_regular: data.pioneiroRegular,
          telefone: data.telefone,
          email: data.email,
          observacoes: data.observacoes,
          ativo: data.ativo,
          grupo_id: data.grupo_id || null,
        })
        if (result.success) {
          toast.success("Publicador atualizado com sucesso!")
          carregarPublicadores()
        } else {
          toast.error(result.error || "Erro ao atualizar publicador")
        }
      } else {
        const result = await createPublicador({
          nome: data.nome,
          anciao: data.anciao,
          servo_ministerial: data.servoMinisterial,
          pioneiro_regular: data.pioneiroRegular,
          telefone: data.telefone,
          email: data.email,
          observacoes: data.observacoes,
          grupo_id: data.grupo_id || null,
        })
        if (result.success) {
          toast.success("Publicador adicionado com sucesso!")
          carregarPublicadores()
        } else {
          toast.error(result.error || "Erro ao adicionar publicador")
        }
      }
      setEditingPublicador(null)
    })
  }

  const handleEdit = (publicador: Publicador) => {
    setEditingPublicador(publicador)
    setModalOpen(true)
  }

  const handleDelete = (publicador: Publicador) => {
    setPublicadorToDelete(publicador)
    setDeleteDialogOpen(true)
  }

  const confirmDelete = async () => {
    if (publicadorToDelete) {
      startTransition(async () => {
        const result = await deletePublicadorAction(publicadorToDelete.id)
        if (result.success) {
          toast.success("Publicador excluído com sucesso!")
          carregarPublicadores()
        } else {
          toast.error(result.error || "Erro ao excluir publicador")
        }
        setPublicadorToDelete(null)
        setDeleteDialogOpen(false)
      })
    }
  }

  const handleToggleAtivo = async (publicador: Publicador) => {
    startTransition(async () => {
      const result = await updatePublicadorAction(publicador.id, {
        ativo: !publicador.ativo,
      })
      if (result.success) {
        toast.success(publicador.ativo ? "Publicador desativado" : "Publicador ativado")
        carregarPublicadores()
      } else {
        toast.error(result.error || "Erro ao alterar status")
      }
    })
  }

  const handleNewPublicador = () => {
    setEditingPublicador(null)
    setModalOpen(true)
  }

  const handleEnviarLinkSenha = (publicador: Publicador) => {
    setPublicadorParaLink(publicador)
    setLinkSenhaOpen(true)
  }

  if (loading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            {titulo}
          </h1>
          <p className="text-muted-foreground">
            {filteredPublicadores.length} publicador(es) encontrado(s)
          </p>
        </div>
        <Button onClick={handleNewPublicador} className="gap-2">
          <Plus className="h-4 w-4" />
          Adicionar
        </Button>
      </div>

      {/* Search + filtro ativo */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative max-w-sm flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Buscar por nome..."
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            className="pl-9 bg-background"
          />
        </div>
        {totalInativos > 0 && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => setMostrarInativos((v) => !v)}
            className={mostrarInativos
              ? "border-red-500/40 text-red-400 hover:bg-red-500/10"
              : "border-border text-muted-foreground"
            }
          >
            <Power className="mr-2 h-3.5 w-3.5" />
            {mostrarInativos
              ? `Ocultar inativos (${totalInativos})`
              : `Mostrar inativos (${totalInativos})`}
          </Button>
        )}
      </div>

      {/* Table */}
      <div className="rounded-lg border border-border bg-card">
        <Table>
          <TableHeader>
            <TableRow className="border-border hover:bg-transparent">
              <TableHead className="text-muted-foreground">Nome</TableHead>
              <TableHead className="text-muted-foreground hidden sm:table-cell">Designações</TableHead>
              <TableHead className="text-muted-foreground hidden md:table-cell">Status</TableHead>
              <TableHead className="text-muted-foreground text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredPublicadores.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} className="h-24 text-center text-muted-foreground">
                  Nenhum publicador encontrado.
                </TableCell>
              </TableRow>
            ) : (
              filteredPublicadores.map((publicador) => (
                <TableRow
                  key={publicador.id}
                  className={`border-border transition-opacity ${publicador.ativo === false ? "opacity-50" : ""}`}
                >
                  <TableCell className="font-medium text-foreground">
                    <div className="flex items-center gap-2">
                      {publicador.ativo === false && (
                        <span className="inline-flex h-2 w-2 rounded-full bg-red-500 flex-shrink-0" title="Inativo" />
                      )}
                      {publicador.nome}
                    </div>
                    {/* Mobile badges */}
                    <div className="flex flex-wrap gap-1 mt-1 sm:hidden">
                      {publicador.anciao && (
                        <Badge variant="outline" className="text-xs bg-badge-anciao/15 text-badge-anciao border-badge-anciao/40">
                          Ancião
                        </Badge>
                      )}
                      {publicador.servoMinisterial && (
                        <Badge variant="outline" className="text-xs bg-badge-servo/15 text-badge-servo border-badge-servo/40">
                          Servo
                        </Badge>
                      )}
                      {publicador.pioneiroRegular && (
                        <Badge variant="outline" className="text-xs">PR</Badge>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="hidden sm:table-cell">
                    <div className="flex flex-wrap gap-1">
                      {publicador.anciao && (
                        <Badge variant="outline" className="bg-badge-anciao/15 text-badge-anciao border-badge-anciao/40">
                          Ancião
                        </Badge>
                      )}
                      {publicador.servoMinisterial && (
                        <Badge variant="outline" className="bg-badge-servo/15 text-badge-servo border-badge-servo/40">
                          Servo Ministerial
                        </Badge>
                      )}
                      {publicador.pioneiroRegular && (
                        <Badge variant="outline">Pioneiro Regular</Badge>
                      )}
                      {!publicador.anciao && !publicador.servoMinisterial && !publicador.pioneiroRegular && (
                        <Badge variant="secondary">Publicador</Badge>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="hidden md:table-cell">
                    <Badge
                      variant={publicador.ativo ? "default" : "secondary"}
                      className={publicador.ativo ? "bg-green-500/20 text-green-500" : "bg-red-500/20 text-red-500"}
                    >
                      {publicador.ativo ? "Ativo" : "Inativo"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8">
                          <MoreHorizontal className="h-4 w-4" />
                          <span className="sr-only">Menu de ações</span>
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="bg-card border-border">
                        <DropdownMenuItem onClick={() => handleEdit(publicador)} className="cursor-pointer">
                          <Edit className="mr-2 h-4 w-4" />
                          Editar
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleEnviarLinkSenha(publicador)} className="cursor-pointer">
                          <Key className="mr-2 h-4 w-4" />
                          Enviar Link de Senha
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleToggleAtivo(publicador)} className="cursor-pointer">
                          <Power className="mr-2 h-4 w-4" />
                          {publicador.ativo ? "Desativar" : "Ativar"}
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => handleDelete(publicador)}
                          className="cursor-pointer text-red-500 focus:text-red-500"
                        >
                          <Trash2 className="mr-2 h-4 w-4" />
                          Excluir
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Modal */}
      <PublicadorModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        publicador={editingPublicador}
        onSave={handleSave}
      />

      {/* Delete Confirmation */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent className="bg-card border-border">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-foreground">Confirmar Exclusão</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja excluir o publicador{" "}
              <strong>{publicadorToDelete?.nome}</strong>? Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              className="bg-red-500 hover:bg-red-600"
            >
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Modal Enviar Link de Senha */}
      {publicadorParaLink && (
        <EnviarLinkSenha
          publicador={{
            id: publicadorParaLink.id,
            nome: publicadorParaLink.nome,
            senha_cadastrada: false // será verificado dentro do componente
          }}
          open={linkSenhaOpen}
          onOpenChange={setLinkSenhaOpen}
        />
      )}
    </div>
  )
}
