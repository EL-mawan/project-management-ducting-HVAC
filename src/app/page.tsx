'use client'

import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Calendar } from '@/components/ui/calendar'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { cn } from '@/lib/utils'
import { format } from 'date-fns'
import { motion } from 'framer-motion'
import { getProjects, createProject, deleteProject, getDucting, createDucting, deleteDucting, getNCRs, createNCR, getWeldingRecords, createWeldingRecord, getInspections, createInspection } from '@/app/actions/hvac-actions'
import { useTransition, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { Permission } from '@/lib/permissions'
import { UserRole } from '.prisma/client'

// Icons
import { Building2, ClipboardCheck, AlertTriangle, Wrench, FileText, Search, Filter, Plus, Download, Upload, Calendar as CalendarIcon, CheckCircle2, XCircle, Clock, Trash2, Menu, X, LayoutDashboard, LogOut as LogOutIcon } from 'lucide-react'

// Types
type ProjectStatus = 'PLANNING' | 'ONGOING' | 'COMPLETED' | 'ON_HOLD'
// UserRole is imported from prisma client

interface Project {
  id: string
  name: string
  clientName: string
  location: string
  startDate: Date
  deadline: Date
  status: ProjectStatus
  description?: string
}

interface Ducting {
  id: string
  tagNumber: string
  width: number
  height: number
  length: number
  area: string
  materialType: string
  insulationType?: string
  fabricationDate?: Date
  installationDate?: Date
  status: string
  notes?: string
}

interface WeldingRecord {
  id: string
  numberOfJoints: number
  weldingType: string
  welderName: string
  inspectionStatus: string
  inspectionDate?: Date
  inspectorName?: string
  notes?: string
}

interface Inspection {
  id: string
  inspectionType: string
  inspectionDate: Date
  result: 'PASS' | 'FAIL' | 'CONDITIONAL_PASS'
  inspectorName: string
  remarks?: string
}

interface NCR {
  id: string
  ncrNumber: string
  description: string
  rootCause: string
  correctiveAction: string
  responsiblePerson: string
  status: 'OPEN' | 'UNDER_REVIEW' | 'IN_PROGRESS' | 'CLOSED'
  priority: string
  raisedDate: Date
  notes?: string
}

export default function HVACProjectManagement() {
  const { user, role, logout, hasPermission } = useAuth()
  const [activeTab, setActiveTab] = useState('dashboard')
  const [selectedProject, setSelectedProject] = useState<string>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [isProjectDialogOpen, setIsProjectDialogOpen] = useState(false)
  const [isDuctingDialogOpen, setIsDuctingDialogOpen] = useState(false)
  const [isNCRDialogOpen, setIsNCRDialogOpen] = useState(false)
  const [isWeldingDialogOpen, setIsWeldingDialogOpen] = useState(false)
  const [isInspectionDialogOpen, setIsInspectionDialogOpen] = useState(false)
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)
  const [isPending, startTransition] = useTransition()

  // Permission Management
  const permissions = {
    isAdmin: role === 'ADMIN',
    isQC: hasPermission(Permission.INSPECTION_PERFORM),
    isEngineer: hasPermission(Permission.DUCTING_CREATE) || hasPermission(Permission.WELDING_CREATE),
    isClient: role === 'VIEWER',
    canEdit: role !== 'VIEWER',
    canDelete: hasPermission(Permission.PROJECT_DELETE),
    canManageUsers: hasPermission(Permission.USER_MANAGE),
    canInputQC: hasPermission(Permission.INSPECTION_CREATE),
    canCreateNCR: hasPermission(Permission.NCR_CREATE),
    canInputProgress: hasPermission(Permission.DUCTING_CREATE) || hasPermission(Permission.DUCTING_EDIT),
    canUploadWelding: hasPermission(Permission.WELDING_CREATE),
    canExport: hasPermission(Permission.REPORTS_GENERATE),
  }

  // Real data state
  const [projects, setProjects] = useState<any[]>([])
  const [ductingData, setDuctingData] = useState<any[]>([])
  const [weldingRecords, setWeldingRecords] = useState<any[]>([])
  const [inspections, setInspections] = useState<any[]>([])
  const [ncrs, setNcrs] = useState<any[]>([])

  // Load data
  const loadData = async () => {
    const [p, d, n, w, i] = await Promise.all([
      getProjects(),
      getDucting(),
      getNCRs(),
      getWeldingRecords(),
      getInspections()
    ])
    setProjects(p)
    setDuctingData(d)
    setNcrs(n)
    setWeldingRecords(w)
    setInspections(i)
  }

  useEffect(() => {
    loadData()
  }, [])

  // Form states
  const [newProject, setNewProject] = useState({ name: '', clientName: '', location: '', startDate: '', deadline: '', status: 'PLANNING', description: '' })
  const [newDuct, setNewDuct] = useState({ tagNumber: '', width: '', height: '', length: '', area: '', materialType: 'GI', insulationType: '', projectId: '' })
  const [newNCR, setNewNCR] = useState({ ncrNumber: '', description: '', rootCause: '', correctiveAction: '', responsiblePerson: '', status: 'OPEN', priority: 'Medium', projectId: '' })
  const [newWelding, setNewWelding] = useState({ numberOfJoints: '', weldingType: 'MIG', welderName: '', ductingId: '', projectId: '' })
  const [newInspection, setNewInspection] = useState({ inspectionType: 'VISUAL', result: 'PASS', inspectorName: '', remarks: '', projectId: '', ductingId: '' })

  const handleCreateWelding = async () => {
    startTransition(async () => {
      const res = await createWeldingRecord(newWelding)
      if (res.success) {
        setIsWeldingDialogOpen(false)
        loadData()
        setNewWelding({ numberOfJoints: '', weldingType: 'MIG', welderName: '', ductingId: '', projectId: '' })
      }
    })
  }

  const handleCreateInspection = async () => {
    startTransition(async () => {
      const res = await createInspection(newInspection)
      if (res.success) {
        setIsInspectionDialogOpen(false)
        loadData()
        setNewInspection({ inspectionType: 'VISUAL', result: 'PASS', inspectorName: '', remarks: '', projectId: '', ductingId: '' })
      }
    })
  }

  const handleCreateProject = async () => {
    startTransition(async () => {
      const res = await createProject(newProject)
      if (res.success) {
        setIsProjectDialogOpen(false)
        loadData()
        setNewProject({ name: '', clientName: '', location: '', startDate: '', deadline: '', status: 'PLANNING', description: '' })
      }
    })
  }

  const handleDeleteProject = async (id: string) => {
    if (confirm('Are you sure you want to delete this project?')) {
      const res = await deleteProject(id)
      if (res.success) loadData()
    }
  }

  const handleCreateDuct = async () => {
    startTransition(async () => {
      const res = await createDucting(newDuct)
      if (res.success) {
        setIsDuctingDialogOpen(false)
        loadData()
        setNewDuct({ tagNumber: '', width: '', height: '', length: '', area: '', materialType: 'GI', insulationType: '', projectId: '' })
      }
    })
  }

  const handleDeleteDuct = async (id: string) => {
    if (confirm('Are you sure you want to delete this duct?')) {
      const res = await deleteDucting(id)
      if (res.success) loadData()
    }
  }

  const handleCreateNCR = async () => {
    startTransition(async () => {
      const res = await createNCR(newNCR)
      if (res.success) {
        setIsNCRDialogOpen(false)
        loadData()
        setNewNCR({ ncrNumber: '', description: '', rootCause: '', correctiveAction: '', responsiblePerson: '', status: 'OPEN', priority: 'Medium', projectId: '' })
      }
    })
  }

  // Fallback to mock data if empty (for UI demo purposes if DB is empty)
  // But we want it to be functional, so we'll just keep it empty if DB is empty.

  // No mock data needed here anymore as we use state initialized to [] and loaded via useEffect

  // Calculate dashboard stats
  const totalDucts = ductingData.length
  const installedDucts = ductingData.filter(d => d.status === 'Installed').length
  const completedInspections = inspections.filter(i => i.result === 'PASS').length
  const openNCRs = ncrs.filter(n => n.status === 'OPEN').length
  const pendingInspections = weldingRecords.filter(w => w.inspectionStatus === 'PENDING').length
  const installationProgress = totalDucts > 0 ? (installedDucts / totalDucts) * 100 : 0

  // Status badge helpers
  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      'PLANNING': 'bg-sky-100 text-sky-700 border-sky-200',
      'ONGOING': 'bg-blue-100 text-blue-700 border-blue-200',
      'COMPLETED': 'bg-emerald-100 text-emerald-700 border-emerald-200',
      'ON_HOLD': 'bg-slate-100 text-slate-700 border-slate-200',
      'Installed': 'bg-emerald-100 text-emerald-700 border-emerald-200',
      'Fabricated': 'bg-indigo-100 text-indigo-700 border-indigo-200',
      'Pending': 'bg-slate-100 text-slate-600 border-slate-200',
      'PASSED': 'bg-emerald-100 text-emerald-700 border-emerald-200',
      'FAILED': 'bg-rose-100 text-rose-700 border-rose-200',
      'PENDING': 'bg-slate-100 text-slate-600 border-slate-200',
      'REWORK_REQUIRED': 'bg-amber-100 text-amber-700 border-amber-200',
      'OPEN': 'bg-rose-100 text-rose-700 border-rose-200',
      'UNDER_REVIEW': 'bg-indigo-100 text-indigo-700 border-indigo-200',
      'IN_PROGRESS': 'bg-sky-100 text-sky-700 border-sky-200',
      'CLOSED': 'bg-emerald-100 text-emerald-700 border-emerald-200',
      'PASS': 'bg-emerald-100 text-emerald-700 border-emerald-200',
      'FAIL': 'bg-rose-100 text-rose-700 border-rose-200',
      'CONDITIONAL_PASS': 'bg-blue-100 text-blue-700 border-blue-200',
      'Low': 'bg-blue-50 text-blue-600 border-blue-100',
      'Medium': 'bg-indigo-50 text-indigo-600 border-indigo-100',
      'High': 'bg-indigo-50 text-indigo-600 border-indigo-100',
      'Critical': 'bg-rose-50 text-rose-600 border-rose-100',
    }
    return colors[status] || 'bg-slate-400'
  }

  const getStatusText = (status: string) => {
    return status.replace(/_/g, ' ')
  }

  return (
    <div className="min-h-screen bg-[#f8faff] flex flex-col lg:flex-row font-sans">
      {/* Mobile Header */}
      <div className="lg:hidden bg-primary text-white p-4 flex justify-between items-center sticky top-0 z-50 shadow-xl border-b border-white/5 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-white/20 rounded-2xl shadow-inner">
            <Building2 className="h-5 w-5 text-white" />
          </div>
          <span className="text-lg font-black tracking-tighter uppercase">CMT</span>
          <span className="text-[10px] font-bold text-white/50 hidden sm:inline">PT CATUR MITRA TEKNOLOGI</span>
        </div>
        <Button variant="ghost" size="icon" onClick={() => setIsSidebarOpen(!isSidebarOpen)} className="text-white hover:bg-white/10 rounded-xl">
          {isSidebarOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </Button>
      </div>

      {/* Sidebar Navigation */}
      <aside 
        className={cn(
          "w-72 bg-primary text-white transition-transform duration-500 ease-in-out z-40 fixed inset-y-0 left-0",
          "flex flex-col shadow-2xl border-r border-white/5",
          isSidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        )}
      >
        <div className="p-8 pb-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-white/20 rounded-2xl backdrop-blur-md shadow-inner border border-white/10 group-hover:scale-110 transition-transform">
              <Building2 className="h-6 w-6 text-white" />
            </div>
            <div>
              <span className="text-2xl font-black tracking-tighter block leading-none">CMT</span>
              <span className="text-[10px] font-black text-white/30 uppercase tracking-[0.1em] block mt-1">PT CATUR MITRA TEKNOLOGI</span>
            </div>
          </div>
          <Button variant="ghost" size="icon" className="lg:hidden text-white/50 hover:bg-white/10 rounded-xl" onClick={() => setIsSidebarOpen(false)}>
             <X className="h-5 w-5" />
          </Button>
        </div>

        <ScrollArea className="flex-1 px-4">
          <div className="space-y-8 py-6">
            <div className="space-y-4">
              <p className="px-4 text-[9px] font-black text-white/20 uppercase tracking-[0.4em] font-sans">Core Operations</p>
              <div className="space-y-1">
                {[
                  { id: 'dashboard', icon: ClipboardCheck, label: 'Analytics' },
                  { id: 'projects', icon: Building2, label: 'Contracts' },
                  { id: 'ducting', icon: Wrench, label: 'Components' },
                ].map(({ id, icon: Icon, label }) => (
                  <button key={id} onClick={() => { setActiveTab(id); setIsSidebarOpen(false); }}
                    className={cn(
                      "w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-[13px] font-bold transition-all duration-300 group relative",
                      activeTab === id ? "bg-white text-primary shadow-xl shadow-blue-900/40" : "text-white/50 hover:bg-white/5 hover:text-white"
                    )}
                  >
                    <Icon className={cn("h-4 w-4 transition-all duration-300 group-hover:rotate-6", activeTab === id ? "text-primary scale-110" : "text-white/30")} />
                    <span>{label}</span>
                    {activeTab === id && <motion.span layoutId="activeTabSide" className="absolute right-4 w-1 h-4 rounded-full bg-primary" />}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-4">
              <p className="px-4 text-[9px] font-black text-white/20 uppercase tracking-[0.4em] font-sans">Verification</p>
              <div className="space-y-1">
                {[
                  { id: 'welding', icon: FileText, label: 'Welding' },
                  { id: 'inspections', icon: CheckCircle2, label: 'Inspection' },
                  { id: 'ncr', icon: AlertTriangle, label: 'NCR Log' },
                ].map(({ id, icon: Icon, label }) => (
                  <button key={id} onClick={() => { setActiveTab(id); setIsSidebarOpen(false); }}
                    className={cn(
                      "w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-[13px] font-bold transition-all duration-300 group relative",
                      activeTab === id ? "bg-white text-primary shadow-xl shadow-blue-900/40" : "text-white/50 hover:bg-white/5 hover:text-white"
                    )}
                  >
                    <Icon className={cn("h-4 w-4 transition-all duration-300 group-hover:rotate-6", activeTab === id ? "text-primary scale-110" : "text-white/30")} />
                    <span>{label}</span>
                    {activeTab === id && <motion.span layoutId="activeTabSide" className="absolute right-4 w-1 h-4 rounded-full bg-primary" />}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-4">
              <p className="px-4 text-[9px] font-black text-white/20 uppercase tracking-[0.4em] font-sans">Management</p>
              <div className="space-y-1">
                {[
                  { id: 'documents', icon: FileText, label: 'Archives', visible: true },
                  { id: 'progress', icon: Clock, label: 'Real-time', visible: true },
                  { id: 'reports', icon: Download, label: 'Intelligence', visible: true },
                  { id: 'settings', icon: LayoutDashboard, label: 'Settings', visible: permissions.isAdmin },
                ].filter(t => t.visible).map(({ id, icon: Icon, label }) => (
                  <button key={id} onClick={() => { setActiveTab(id); setIsSidebarOpen(false); }}
                    className={cn(
                      "w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-[13px] font-bold transition-all duration-300 group relative",
                      activeTab === id ? "bg-white text-primary shadow-xl shadow-blue-900/40" : "text-white/50 hover:bg-white/5 hover:text-white"
                    )}
                  >
                    <Icon className={cn("h-4 w-4 transition-all duration-300 group-hover:rotate-6", activeTab === id ? "text-primary scale-110" : "text-white/30")} />
                    <span>{label}</span>
                    {activeTab === id && <motion.span layoutId="activeTabSide" className="absolute right-4 w-1 h-4 rounded-full bg-primary" />}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </ScrollArea>

        <div className="p-4 mt-auto border-t border-white/5 space-y-4">
          <div className="flex flex-col gap-3 p-3 bg-white/5 rounded-2xl border border-white/5 group hover:bg-white/10 transition-all duration-500">
            <div className="flex items-center gap-3">
              <div className="relative">
                <div className="h-10 w-10 bg-primary ring-2 ring-white/10 rounded-xl flex items-center justify-center font-black text-xs text-white shadow-lg uppercase transition-transform group-hover:scale-110">
                   {user?.name?.substring(0, 2) || 'US'}
                </div>
                <div className="absolute -bottom-1 -right-1 h-3.5 w-3.5 bg-emerald-500 border-2 border-primary rounded-full group-hover:animate-ping" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold truncate leading-none mb-1 text-white group-hover:text-primary transition-colors">{user?.name || 'User'}</p>
                <div className="flex items-center gap-1.5">
                   <div className="h-1 w-1 rounded-full bg-white/30" />
                   <p className="text-[9px] text-white/30 font-black uppercase tracking-widest">{role || 'GUEST'}</p>
                </div>
              </div>
            </div>
            <Button 
               onClick={() => logout()} 
               variant="ghost" 
               className="w-full h-10 bg-rose-500/10 hover:bg-rose-500 text-rose-500 hover:text-white border border-rose-500/20 rounded-xl text-[10px] font-black uppercase tracking-[0.2em] transition-all group"
            >
               <LogOutIcon className="h-4 w-4 mr-2" />
               Sign Out
            </Button>
          </div>
        </div>
      </aside>

      {/* Overlay for mobile sidebar */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-30 lg:hidden" 
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Master Content Area */}
      <div className="flex-1 flex flex-col min-h-screen overflow-x-hidden lg:pl-72">
        <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 p-4 lg:p-8 lg:pb-0">
          <div className="relative w-full md:w-96 group">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 group-focus-within:text-primary transition-colors" />
            <Input 
              placeholder="Universal search..." 
              className="pl-10 h-11 bg-white border-0 shadow-sm rounded-xl focus-visible:ring-1 focus-visible:ring-primary/20"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
            />
          </div>
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" className="text-slate-400 hover:text-slate-600 hover:bg-white/50 rounded-2xl transition-all h-11 w-11 border border-transparent hover:border-slate-100">
              <Clock className="h-5 w-5" />
            </Button>
            
            <div className="flex items-center gap-4 bg-white/60 backdrop-blur-md px-5 py-2.5 rounded-[22px] shadow-sm border border-white/50">
              <div className="text-right hidden sm:block">
                <p className="text-[13px] font-black text-slate-800 leading-none mb-1">{user?.name || 'Authorized User'}</p>
                <p className="text-[10px] text-primary/60 font-black uppercase tracking-widest">{role || 'GUEST'}</p>
              </div>
              <div className="h-10 w-10 bg-primary ring-4 ring-white shadow-xl rounded-2xl flex items-center justify-center text-xs font-black text-white uppercase">
                 {user?.name?.substring(0, 2) || 'AR'}
              </div>
              <div className="w-[1px] h-8 bg-slate-100 mx-1 hidden sm:block" />
              <button 
                onClick={() => logout()}
                className="p-2 text-slate-300 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-all group"
                title="Secure Sign Out"
              >
                <LogOutIcon className="h-4 w-4" />
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-8 w-full max-w-[1600px] mx-auto">


          {activeTab === 'dashboard' && (
            <div className="space-y-8 animate-in fade-in duration-500">
              <div className="flex justify-between items-end">
                <div>
                  <h2 className="text-2xl font-bold text-slate-800 tracking-tight mb-1">Growing At Superhuman Rate</h2>
                  <p className="text-slate-400 text-sm">Real-time overview of your HVAC projects and inspections</p>
                </div>
                <div className="bg-white rounded-xl shadow-sm border px-4 py-2 flex items-center gap-2 text-xs font-semibold text-slate-600 cursor-pointer hover:bg-slate-50">
                  <Clock className="h-4 w-4 text-primary" />
                  INSIGHT
                  <Filter className="h-3 w-3 ml-1" />
                </div>
              </div>

              {/* Enhanced Stats Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {[
                  { title: 'Total Projects', value: projects.length, change: '+27%', icon: Building2, color: 'text-blue-500', bg: 'bg-blue-100' },
                  { title: 'Total Ducts', value: totalDucts, change: '+47%', icon: Wrench, color: 'text-indigo-500', bg: 'bg-indigo-100' },
                  { title: 'Pass Rate', value: completedInspections, change: '+57%', icon: CheckCircle2, color: 'text-emerald-500', bg: 'bg-emerald-100' },
                  { title: 'Open NCRs', value: openNCRs, change: '+12%', icon: AlertTriangle, color: 'text-amber-500', bg: 'bg-amber-100' },
                ].map((stat, i) => (
                  <Card key={i} className="border-0 shadow-sm rounded-3xl overflow-hidden group hover:shadow-md transition-all">
                    <CardContent className="p-6">
                      <div className={cn("p-3 rounded-2xl w-fit mb-4 transition-transform group-hover:scale-110", stat.bg)}>
                        <stat.icon className={cn("h-6 w-6", stat.color)} />
                      </div>
                      <p className="text-slate-400 text-sm font-medium mb-1">{stat.title}</p>
                      <div className="flex items-end gap-2">
                        <span className="text-2xl font-bold text-slate-800">{stat.value.toLocaleString()}</span>
                        <span className="text-[10px] font-bold text-emerald-500 mb-1">{stat.change}</span>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 space-y-8">
                  <Card className="border-0 shadow-sm rounded-3xl p-8 bg-white overflow-hidden relative">
                    <div className="relative z-10 flex justify-between items-start mb-8">
                      <div>
                        <p className="text-slate-400 text-sm font-medium">Project Performance</p>
                        <h3 className="text-3xl font-bold text-slate-800 mt-1">84% Success Rate</h3>
                        <p className="text-emerald-500 text-xs font-bold mt-1">↑ 12.4% from last period</p>
                      </div>
                      <Select defaultValue="year">
                        <SelectTrigger className="w-28 bg-slate-50 border-0 rounded-xl text-xs font-bold h-9">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="year">LAST YEAR</SelectItem>
                          <SelectItem value="month">LAST MONTH</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    
                    <div className="h-[250px] w-full relative flex items-end justify-between px-2">
                      <svg viewBox="0 0 800 200" className="w-full h-full text-primary opacity-50 overflow-visible">
                        <path 
                          d="M0,150 C50,140 100,180 150,160 C200,140 250,80 300,100 C350,120 400,160 450,140 C500,120 550,40 600,60 C650,80 700,120 750,100 C800,80 850,90 900,100" 
                          fill="none" 
                          stroke="currentColor" 
                          strokeWidth="3"
                          strokeLinecap="round"
                        />
                      </svg>
                    </div>
                  </Card>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-1 gap-6">
                    <Card className="border-0 shadow-sm rounded-3xl p-6 bg-white hover:shadow-md transition-shadow">
                      <div className="flex justify-between items-start mb-6">
                        <div className="p-3 bg-blue-50 rounded-2xl">
                          <Wrench className="h-6 w-6 text-blue-500" />
                        </div>
                        <Badge className="bg-blue-50 text-blue-600 border-0 font-bold">INVENTORY</Badge>
                      </div>
                      <h3 className="text-slate-400 text-xs font-bold uppercase tracking-widest mb-1">Installed Ducts</h3>
                      <div className="flex items-baseline gap-2">
                        <span className="text-3xl font-bold text-slate-800">{installedDucts}</span>
                        <span className="text-slate-400 text-sm font-medium">/ {totalDucts} pieces</span>
                      </div>
                    </Card>

                    <Card className="border-0 shadow-sm rounded-3xl p-6 bg-white hover:shadow-md transition-shadow">
                      <div className="flex justify-between items-start mb-6">
                        <div className="p-3 bg-emerald-50 rounded-2xl">
                          <CheckCircle2 className="h-6 w-6 text-emerald-500" />
                        </div>
                        <Badge className="bg-emerald-50 text-emerald-600 border-0 font-bold">QUALITY</Badge>
                      </div>
                      <h3 className="text-slate-400 text-xs font-bold uppercase tracking-widest mb-1">Pass Rate</h3>
                      <div className="flex items-baseline gap-2">
                        <span className="text-3xl font-bold text-slate-800">{completedInspections}</span>
                        <span className="text-slate-400 text-sm font-medium">approved</span>
                      </div>
                    </Card>
                  </div>
                </div>

                <Card className="border-0 shadow-sm rounded-3xl p-6 bg-white overflow-hidden flex flex-col">
                  <div className="flex justify-between items-center mb-6">
                    <h3 className="text-lg font-bold text-slate-800">Critical Issues</h3>
                    <Button variant="ghost" size="icon" className="h-8 w-8 rounded-xl"><Filter className="h-4 w-4" /></Button>
                  </div>
                  <div className="space-y-4 flex-1">
                    {openNCRs > 0 ? (
                      ncrs.filter(n => n.status === 'OPEN').slice(0, 4).map(n => (
                        <div key={n.id} className="p-4 bg-rose-50/50 rounded-2xl border border-rose-100/50">
                          <div className="flex justify-between mb-1">
                            <span className="text-xs font-bold text-rose-600">{n.ncrNumber}</span>
                          </div>
                          <p className="text-sm font-medium text-slate-800 line-clamp-2">{n.description}</p>
                        </div>
                      ))
                    ) : (
                      <div className="h-full flex flex-col items-center justify-center text-center p-8 opacity-40">
                        <CheckCircle2 className="h-12 w-12 text-slate-300 mb-2" />
                        <p className="text-sm font-bold text-slate-400">Zero Critical NCRs</p>
                      </div>
                    )}
                  </div>
                  <Button variant="ghost" className="w-full mt-4 text-xs font-bold text-primary bg-primary/5 rounded-xl">View All Discrepancies</Button>
                </Card>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 pb-8">
                <Card className="border-0 shadow-sm rounded-3xl p-6 bg-white">
                  <div className="flex justify-between items-center mb-6">
                    <h3 className="text-lg font-bold text-slate-800">Activity Timeline</h3>
                    <Badge className="bg-slate-50 text-slate-500 border-0">LIVE UPDATE</Badge>
                  </div>
                  <div className="space-y-6">
                    {([...inspections, ...ncrs] as any[]).slice(0, 5).map((activity: any, idx) => (
                      <div key={idx} className="flex gap-4 group">
                        <div className="relative">
                          <div className={cn("h-10 w-10 rounded-xl flex items-center justify-center shadow-sm", activity.ncrNumber ? "bg-rose-50 text-rose-500" : "bg-blue-50 text-blue-500")}>
                            {activity.ncrNumber ? <AlertTriangle className="h-5 w-5" /> : <ClipboardCheck className="h-5 w-5" />}
                          </div>
                          {idx !== 4 && <div className="absolute top-10 left-5 w-px h-6 bg-slate-100" />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-bold text-slate-800 truncate">{activity.ncrNumber || activity.inspectionType + ' Inspection'}</p>
                          <p className="text-xs text-slate-400 font-medium">Updated by system</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </Card>

                <Card className="border-0 shadow-sm rounded-3xl p-6 bg-white">
                  <h3 className="text-lg font-bold text-slate-800 mb-6">Progress by Sector</h3>
                  <div className="space-y-6">
                    {[
                      { name: 'Level 1 - AHU Area', items: '45/60', percent: '75%', color: 'bg-primary' },
                      { name: 'Level 2 - Office Space', items: '28/85', percent: '33%', color: 'bg-indigo-400' },
                      { name: 'Basement - Technical', items: '12/40', percent: '30%', color: 'bg-sky-400' },
                      { name: 'Roof - Cooling Tower', items: '0/15', percent: '0%', color: 'bg-slate-200' },
                    ].map((area, i) => (
                      <div key={i}>
                        <div className="flex justify-between items-center mb-2">
                          <span className="text-xs font-bold text-slate-600">{area.name}</span>
                          <span className="text-[10px] font-bold text-slate-400 uppercase">{area.items} • {area.percent}</span>
                        </div>
                        <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                          <div className={cn("h-full rounded-full transition-all duration-1000", area.color)} style={{ width: area.percent }}></div>
                        </div>
                      </div>
                    ))}
                  </div>
                </Card>
              </div>
            </div>
          )}

          {/* Projects Tab */}
          {activeTab === 'projects' && (
            <div className="space-y-8 animate-in fade-in duration-500">
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                  <h2 className="text-2xl font-bold text-slate-800 tracking-tight">Project Portfolio</h2>
                  <p className="text-slate-400 text-sm">Manage and track your active HVAC contracts</p>
                </div>
                <div className="flex gap-3">
                  <div className="relative group">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 group-focus-within:text-primary transition-colors" />
                    <Input
                      placeholder="Search projects..."
                      className="pl-10 w-64 bg-white border-0 shadow-sm rounded-xl h-11"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                  </div>
                  <Select value={selectedProject} onValueChange={setSelectedProject}>
                    <SelectTrigger className="w-44 bg-white border-0 shadow-sm rounded-xl h-11 text-xs font-bold">
                      <SelectValue placeholder="Status" />
                    </SelectTrigger>
                    <SelectContent className="rounded-xl border-0 shadow-xl">
                      <SelectItem value="all">ALL PROJECTS</SelectItem>
                      <SelectItem value="PLANNING">PLANNING</SelectItem>
                      <SelectItem value="ONGOING">ONGOING</SelectItem>
                      <SelectItem value="COMPLETED">COMPLETED</SelectItem>
                      <SelectItem value="ON_HOLD">ON HOLD</SelectItem>
                    </SelectContent>
                  </Select>
                  {permissions.isAdmin && (
                    <Dialog open={isProjectDialogOpen} onOpenChange={setIsProjectDialogOpen}>
                      <DialogTrigger asChild>
                        <Button className="bg-primary text-white shadow-lg shadow-primary/25 rounded-xl px-6 h-11 font-bold">
                          <Plus className="mr-2 h-4 w-4" />
                          Create New
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="max-w-2xl rounded-3xl border-0 shadow-2xl">
                      <DialogHeader>
                        <DialogTitle className="text-2xl font-bold text-slate-800">New Project Charter</DialogTitle>
                        <DialogDescription className="text-slate-400">
                          Initialize a new project lifecycle and define key stakeholders.
                        </DialogDescription>
                      </DialogHeader>
                      <div className="grid gap-6 py-6 border-y border-slate-50 my-2">
                        <div className="grid grid-cols-2 gap-6">
                        <div className="space-y-2">
                          <Label htmlFor="name">Project Name *</Label>
                          <Input id="name" placeholder="Enter project name" value={newProject.name} onChange={e => setNewProject({...newProject, name: e.target.value})} />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="client">Client Name *</Label>
                          <Input id="client" placeholder="Enter client name" value={newProject.clientName} onChange={e => setNewProject({...newProject, clientName: e.target.value})} />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="location">Location</Label>
                        <Input id="location" placeholder="Site location" value={newProject.location} onChange={e => setNewProject({...newProject, location: e.target.value})} />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label>Start Date *</Label>
                          <Input type="date" value={newProject.startDate} onChange={e => setNewProject({...newProject, startDate: e.target.value})} />
                        </div>
                        <div className="space-y-2">
                          <Label>Deadline *</Label>
                          <Input type="date" value={newProject.deadline} onChange={e => setNewProject({...newProject, deadline: e.target.value})} />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="status">Status</Label>
                        <Select value={newProject.status} onValueChange={val => setNewProject({...newProject, status: val})}>
                          <SelectTrigger id="status">
                            <SelectValue placeholder="Select status" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="PLANNING">Planning</SelectItem>
                            <SelectItem value="ONGOING">Ongoing</SelectItem>
                            <SelectItem value="COMPLETED">Completed</SelectItem>
                            <SelectItem value="ON_HOLD">On Hold</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label className="text-xs font-bold text-slate-500 uppercase tracking-wider ml-1">Description</Label>
                        <Textarea id="description" placeholder="Project overview and specialized requirements..." rows={3} className="bg-slate-50 border-slate-100 rounded-xl focus:bg-white transition-all" value={newProject.description} onChange={e => setNewProject({...newProject, description: e.target.value})} />
                      </div>
                    </div>
                    <DialogFooter className="gap-2">
                      <Button variant="ghost" onClick={() => setIsProjectDialogOpen(false)} className="rounded-xl font-bold">Cancel</Button>
                      <Button onClick={handleCreateProject} disabled={isPending} className="bg-primary hover:bg-primary/90 text-white shadow-lg shadow-primary/25 rounded-xl px-8 font-bold">
                        {isPending ? 'Processing...' : 'Deploy Project'}
                      </Button>
                    </DialogFooter>
                    </DialogContent>
                  </Dialog>
                  )}
                </div>
              </div>

              <Card className="border-0 shadow-sm rounded-3xl overflow-hidden p-0 bg-white">
                <CardContent className="p-0">
                  <Table>
                    <TableHeader className="bg-slate-50/50">
                      <TableRow className="border-slate-50 hover:bg-transparent">
                        <TableHead className="font-bold text-slate-500 uppercase text-[10px] tracking-widest pl-8 py-5">Project Identity</TableHead>
                        <TableHead className="font-bold text-slate-500 uppercase text-[10px] tracking-widest py-5">Client</TableHead>
                        <TableHead className="font-bold text-slate-500 uppercase text-[10px] tracking-widest py-5">Location</TableHead>
                        <TableHead className="font-bold text-slate-500 uppercase text-[10px] tracking-widest py-5">Schedule</TableHead>
                        <TableHead className="font-bold text-slate-500 uppercase text-[10px] tracking-widest py-5">Status</TableHead>
                        <TableHead className="font-bold text-slate-500 uppercase text-[10px] tracking-widest pr-8 py-5 text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {projects.map((project) => (
                        <TableRow key={project.id} className="border-slate-50 group hover:bg-slate-50/30 transition-colors">
                          <TableCell className="font-bold text-slate-800 pl-8 py-6">{project.name}</TableCell>
                          <TableCell className="text-slate-600 font-medium">{project.clientName}</TableCell>
                          <TableCell className="text-slate-500 text-sm">{project.location}</TableCell>
                          <TableCell className="text-slate-500 text-xs font-semibold">
                            <div className="flex flex-col">
                              <span>S: {format(project.startDate, 'MMM dd, yyyy')}</span>
                              <span className="text-rose-400">E: {format(project.deadline, 'MMM dd, yyyy')}</span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge className={cn("rounded-full border shadow-none px-3 py-1 font-bold text-[10px] uppercase", getStatusColor(project.status))}>
                              {getStatusText(project.status)}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right pr-8 py-6">
                            <div className="flex gap-2 justify-end">
                              <Button variant="ghost" size="icon" className="h-9 w-9 text-slate-400 hover:text-primary hover:bg-primary/10 rounded-xl">
                                <Search className="h-4 w-4" />
                              </Button>
                              {permissions.isAdmin && (
                                <Button variant="ghost" size="icon" className="h-9 w-9 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-xl" onClick={() => handleDeleteProject(project.id)}>
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </div>
          )}

          {/* Ducting Data Tab */}
          {activeTab === 'ducting' && (
            <div className="space-y-8 animate-in fade-in duration-500">
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                  <h2 className="text-2xl font-bold text-slate-800 tracking-tight">Ducting Inventory</h2>
                  <p className="text-slate-400 text-sm">Monitor fabrication and site installation metrics</p>
                </div>
                <div className="flex gap-3">
                  <div className="relative group">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 group-focus-within:text-primary transition-colors" />
                    <Input
                      placeholder="Search tag numbers..."
                      className="pl-10 w-64 bg-white border-0 shadow-sm rounded-xl h-11"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                  </div>
                  <Select>
                    <SelectTrigger className="w-44 bg-white border-0 shadow-sm rounded-xl h-11 text-xs font-bold">
                      <SelectValue placeholder="All Areas" />
                    </SelectTrigger>
                    <SelectContent className="rounded-xl border-0 shadow-xl">
                      <SelectItem value="all">ALL AREAS</SelectItem>
                      <SelectItem value="AHU Room">AHU ROOM</SelectItem>
                      <SelectItem value="Battery Room">BATTERY ROOM</SelectItem>
                      <SelectItem value="Switchgear Room">SWITCHGEAR ROOM</SelectItem>
                    </SelectContent>
                  </Select>
                  {permissions.canInputProgress && (
                    <Dialog open={isDuctingDialogOpen} onOpenChange={setIsDuctingDialogOpen}>
                      <DialogTrigger asChild>
                        <Button className="bg-primary text-white shadow-lg shadow-primary/25 rounded-xl px-6 h-11 font-bold">
                          <Plus className="mr-2 h-4 w-4" />
                          Add Component
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="max-w-2xl rounded-3xl border-0 shadow-2xl">
                      <DialogHeader>
                        <DialogTitle className="text-2xl font-bold text-slate-800">Duct Specification</DialogTitle>
                        <DialogDescription className="text-slate-400">
                          Register a new ducting component and its dimensional parameters.
                        </DialogDescription>
                      </DialogHeader>
                      <div className="grid gap-6 py-6 border-y border-slate-50 my-2">
                        <div className="grid grid-cols-2 gap-6">
                        <div className="space-y-2">
                          <Label htmlFor="tagNumber">Tag Number *</Label>
                          <Input id="tagNumber" placeholder="e.g., DUC-001" value={newDuct.tagNumber} onChange={e => setNewDuct({...newDuct, tagNumber: e.target.value})} />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="project">Project *</Label>
                          <Select value={newDuct.projectId} onValueChange={val => setNewDuct({...newDuct, projectId: val})}>
                            <SelectTrigger id="project">
                              <SelectValue placeholder="Select project" />
                            </SelectTrigger>
                            <SelectContent>
                              {projects.map(p => (
                                <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                      <div className="grid grid-cols-3 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="width">Width (mm)</Label>
                          <Input id="width" type="number" value={newDuct.width} onChange={e => setNewDuct({...newDuct, width: e.target.value})} />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="height">Height (mm)</Label>
                          <Input id="height" type="number" value={newDuct.height} onChange={e => setNewDuct({...newDuct, height: e.target.value})} />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="length">Length (mm)</Label>
                          <Input id="length" type="number" value={newDuct.length} onChange={e => setNewDuct({...newDuct, length: e.target.value})} />
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="area">Area</Label>
                          <Input id="area" placeholder="e.g., AHU Room" value={newDuct.area} onChange={e => setNewDuct({...newDuct, area: e.target.value})} />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="material">Material</Label>
                          <Select value={newDuct.materialType} onValueChange={val => setNewDuct({...newDuct, materialType: val})}>
                            <SelectTrigger id="material">
                              <SelectValue placeholder="Select material" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="GI">GI</SelectItem>
                              <SelectItem value="STAINLESS_STEEL">Stainless Steel</SelectItem>
                              <SelectItem value="ALUMINUM">Aluminum</SelectItem>
                              <SelectItem value="PRE_INSULATED">Pre-insulated</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="insulation">Insulation Type</Label>
                        <Input id="insulation" placeholder="e.g., 50mm Glass Wool" value={newDuct.insulationType} onChange={e => setNewDuct({...newDuct, insulationType: e.target.value})} />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label>Fabrication Date</Label>
                          <Popover>
                            <PopoverTrigger asChild>
                              <Button variant="outline" className="w-full justify-start text-left font-normal">
                                <CalendarIcon className="mr-2 h-4 w-4" />
                                <span>Pick a date</span>
                              </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0" align="start">
                              <Calendar mode="single" initialFocus />
                            </PopoverContent>
                          </Popover>
                        </div>
                        <div className="space-y-2">
                          <Label>Installation Date</Label>
                          <Popover>
                            <PopoverTrigger asChild>
                              <Button variant="outline" className="w-full justify-start text-left font-normal">
                                <CalendarIcon className="mr-2 h-4 w-4" />
                                <span>Pick a date</span>
                              </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0" align="start">
                              <Calendar mode="single" initialFocus />
                            </PopoverContent>
                          </Popover>
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label className="text-xs font-bold text-slate-500 uppercase tracking-wider ml-1">Notes</Label>
                        <Textarea id="notes" placeholder="Additional fabrication details..." rows={2} className="bg-slate-50 border-slate-100 rounded-xl focus:bg-white transition-all" />
                      </div>
                    </div>
                    <DialogFooter className="gap-2">
                      <Button variant="ghost" onClick={() => setIsDuctingDialogOpen(false)} className="rounded-xl font-bold">Cancel</Button>
                      <Button onClick={() => setIsDuctingDialogOpen(false)} className="bg-primary hover:bg-primary/90 text-white shadow-lg shadow-primary/25 rounded-xl px-8 font-bold">
                        Save Component
                      </Button>
                    </DialogFooter>
                    </DialogContent>
                  </Dialog>
                  )}
                </div>
              </div>

              <Card className="border-0 shadow-sm rounded-3xl overflow-hidden p-0 bg-white">
                <CardContent className="p-0">
                  <ScrollArea className="h-[600px]">
                    <Table>
                      <TableHeader className="bg-slate-50/50">
                        <TableRow className="border-slate-50 hover:bg-transparent">
                          <TableHead className="font-bold text-slate-500 uppercase text-[10px] tracking-widest pl-8 py-5">Tag Detail</TableHead>
                          <TableHead className="font-bold text-slate-500 uppercase text-[10px] tracking-widest py-5">Area</TableHead>
                          <TableHead className="font-bold text-slate-500 uppercase text-[10px] tracking-widest py-5">Dimensions (mm)</TableHead>
                          <TableHead className="font-bold text-slate-500 uppercase text-[10px] tracking-widest py-5">Material/Ins.</TableHead>
                          <TableHead className="font-bold text-slate-500 uppercase text-[10px] tracking-widest py-5">Logistics</TableHead>
                          <TableHead className="font-bold text-slate-500 uppercase text-[10px] tracking-widest py-5">Status</TableHead>
                          <TableHead className="font-bold text-slate-500 uppercase text-[10px] tracking-widest pr-8 py-5 text-right">Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {ductingData.map((duct) => (
                          <TableRow key={duct.id} className="border-slate-50 group hover:bg-slate-50/30 transition-colors">
                            <TableCell className="font-bold text-slate-800 pl-8 py-6">{duct.tagNumber}</TableCell>
                            <TableCell className="text-slate-600 font-medium">
                              <div className="flex items-center gap-2">
                                <span className="h-1.5 w-1.5 rounded-full bg-primary/40"></span>
                                {duct.area}
                              </div>
                            </TableCell>
                            <TableCell className="text-slate-500 text-xs">
                              <span className="bg-slate-100 px-2 py-1 rounded-md font-mono">{duct.width} × {duct.height} × {duct.length}</span>
                            </TableCell>
                            <TableCell className="text-slate-600 text-xs">
                              <p className="font-bold">{duct.materialType}</p>
                              <p className="text-slate-400 text-[10px]">{duct.insulationType || 'Uninsulated'}</p>
                            </TableCell>
                            <TableCell className="text-slate-500 text-[10px] font-semibold">
                              <div className="flex flex-col">
                                <span>FAB: {duct.fabricationDate ? format(duct.fabricationDate, 'MMM dd') : '-'}</span>
                                <span className="text-primary">INST: {duct.installationDate ? format(duct.installationDate, 'MMM dd') : '-'}</span>
                              </div>
                            </TableCell>
                            <TableCell>
                              <Badge className={cn("rounded-full border shadow-none px-3 py-1 font-bold text-[10px] uppercase", getStatusColor(duct.status))}>
                                {duct.status}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-right pr-8 py-6">
                              <div className="flex gap-2 justify-end">
                                <Button variant="ghost" size="icon" className="h-9 w-9 text-slate-400 hover:text-primary hover:bg-primary/10 rounded-xl">
                                  <Wrench className="h-4 w-4" />
                                </Button>
                                {permissions.canDelete && (
                                  <Button variant="ghost" size="icon" className="h-9 w-9 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-xl" onClick={() => handleDeleteDuct(duct.id)}>
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                )}
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </ScrollArea>
                </CardContent>
              </Card>
            </div>
          )}

          {/* Welding Records Tab */}
          {activeTab === 'welding' && (
            <div className="space-y-8 animate-in fade-in duration-500">
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                  <h2 className="text-2xl font-bold text-slate-800 tracking-tight">Welding Records</h2>
                  <p className="text-slate-400 text-sm">Detailed logs of all welding operations and QC status</p>
                </div>
                <div className="flex gap-3">
                  <div className="relative group">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 group-focus-within:text-primary transition-colors" />
                    <Input
                      placeholder="Search records..."
                      className="pl-10 w-64 bg-white border-0 shadow-sm rounded-xl h-11"
                    />
                  </div>
                  {permissions.canUploadWelding && (
                    <Dialog open={isWeldingDialogOpen} onOpenChange={setIsWeldingDialogOpen}>
                      <DialogTrigger asChild>
                        <Button className="bg-primary text-white shadow-lg shadow-primary/25 rounded-xl px-6 h-11 font-bold">
                          <Plus className="mr-2 h-4 w-4" />
                          Add Record
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="max-w-2xl rounded-3xl border-0 shadow-2xl">
                      <DialogHeader>
                        <DialogTitle className="text-2xl font-bold text-slate-800">New Welding Log</DialogTitle>
                        <DialogDescription className="text-slate-400">Record a new welding session and associate it with a project component.</DialogDescription>
                      </DialogHeader>
                      <div className="grid gap-6 py-6 border-y border-slate-50 my-2">
                        <div className="grid grid-cols-2 gap-6">
                        <div className="space-y-2">
                          <Label htmlFor="welderName" className="text-xs font-bold text-slate-500 uppercase ml-1">Welder Name *</Label>
                          <Input id="welderName" placeholder="Enter welder name" className="rounded-xl bg-slate-50/50" value={newWelding.welderName} onChange={e => setNewWelding({...newWelding, welderName: e.target.value})} />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="wType" className="text-xs font-bold text-slate-500 uppercase ml-1">Welding Type</Label>
                          <Select value={newWelding.weldingType} onValueChange={val => setNewWelding({...newWelding, weldingType: val})}>
                            <SelectTrigger id="wType" className="rounded-xl bg-slate-50/50">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent className="rounded-xl border-0 shadow-xl">
                              <SelectItem value="MIG">MIG</SelectItem>
                              <SelectItem value="TIG">TIG</SelectItem>
                              <SelectItem value="STICK">Stick</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="joints" className="text-xs font-bold text-slate-500 uppercase ml-1">Number of Joints *</Label>
                        <Input id="joints" type="number" className="rounded-xl bg-slate-50/50" value={newWelding.numberOfJoints} onChange={e => setNewWelding({...newWelding, numberOfJoints: e.target.value})} />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="wProject" className="text-xs font-bold text-slate-500 uppercase ml-1">Project *</Label>
                          <Select value={newWelding.projectId} onValueChange={val => setNewWelding({...newWelding, projectId: val})}>
                            <SelectTrigger id="wProject" className="rounded-xl bg-slate-50/50">
                              <SelectValue placeholder="Select project" />
                            </SelectTrigger>
                            <SelectContent className="rounded-xl border-0 shadow-xl">
                              {projects.map(p => (
                                <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="wDuct" className="text-xs font-bold text-slate-500 uppercase ml-1">Duct Tag *</Label>
                          <Select value={newWelding.ductingId} onValueChange={val => setNewWelding({...newWelding, ductingId: val})}>
                            <SelectTrigger id="wDuct" className="rounded-xl bg-slate-50/50">
                              <SelectValue placeholder="Select duct" />
                            </SelectTrigger>
                            <SelectContent className="rounded-xl border-0 shadow-xl">
                              {ductingData.map(d => (
                                <SelectItem key={d.id} value={d.id}>{d.tagNumber}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                      </div>
                      <DialogFooter>
                        <Button variant="ghost" onClick={() => setIsWeldingDialogOpen(false)} className="rounded-xl font-bold">Cancel</Button>
                        <Button onClick={handleCreateWelding} disabled={isPending} className="bg-primary text-white rounded-xl px-8 font-bold">Save Record</Button>
                      </DialogFooter>
                      </DialogContent>
                    </Dialog>
                  )}
                </div>
              </div>

              <Card className="border-0 shadow-sm rounded-3xl overflow-hidden p-0 bg-white">
                <CardContent className="p-0">
                  <Table>
                    <TableHeader className="bg-slate-50/50">
                      <TableRow className="border-slate-50 hover:bg-transparent">
                        <TableHead className="font-bold text-slate-500 uppercase text-[10px] tracking-widest pl-8 py-5">Welder Identity</TableHead>
                        <TableHead className="font-bold text-slate-500 uppercase text-[10px] tracking-widest py-5">Method</TableHead>
                        <TableHead className="font-bold text-slate-500 uppercase text-[10px] tracking-widest py-5">Joints</TableHead>
                        <TableHead className="font-bold text-slate-500 uppercase text-[10px] tracking-widest py-5">QC Status</TableHead>
                        <TableHead className="font-bold text-slate-500 uppercase text-[10px] tracking-widest py-5">Inspection Date</TableHead>
                        <TableHead className="font-bold text-slate-500 uppercase text-[10px] tracking-widest py-5">Inspector</TableHead>
                        <TableHead className="font-bold text-slate-500 uppercase text-[10px] tracking-widest pr-8 py-5 text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {weldingRecords.map((record) => (
                        <TableRow key={record.id} className="border-slate-50 group hover:bg-slate-50/30 transition-colors">
                          <TableCell className="font-bold text-slate-800 pl-8 py-6">{record.welderName}</TableCell>
                          <TableCell className="text-slate-600 font-medium">
                            <Badge className="bg-slate-100 text-slate-600 border-0 font-bold text-[10px]">{record.weldingType}</Badge>
                          </TableCell>
                          <TableCell className="text-slate-800 font-bold">{record.numberOfJoints}</TableCell>
                          <TableCell>
                            <Badge className={cn("rounded-full border shadow-none px-3 py-1 font-bold text-[10px] uppercase", getStatusColor(record.inspectionStatus))}>
                              {getStatusText(record.inspectionStatus)}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-slate-500 text-xs font-medium">
                            {record.inspectionDate ? format(record.inspectionDate, 'MMM dd, yyyy') : '-'}
                          </TableCell>
                          <TableCell className="text-slate-600 font-medium text-xs">{record.inspectorName || '-'}</TableCell>
                          <TableCell className="text-right pr-8 py-6">
                            <Button variant="ghost" size="icon" className="h-9 w-9 text-slate-400 hover:text-primary hover:bg-primary/10 rounded-xl">
                              <Search className="h-4 w-4" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </div>
          )}


          {/* Inspections Tab */}
          {activeTab === 'inspections' && (
            <div className="space-y-8 animate-in fade-in duration-500">
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                  <h2 className="text-2xl font-bold text-slate-800 tracking-tight">Quality Inspections</h2>
                  <p className="text-slate-400 text-sm">Monitor quality assurance results and technician feedback</p>
                </div>
                <div className="flex gap-3">
                  <div className="relative group">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 group-focus-within:text-primary transition-colors" />
                    <Input
                      placeholder="Search inspections..."
                      className="pl-10 w-64 bg-white border-0 shadow-sm rounded-xl h-11"
                    />
                  </div>
                  {permissions.canInputQC && (
                    <Dialog open={isInspectionDialogOpen} onOpenChange={setIsInspectionDialogOpen}>
                      <DialogTrigger asChild>
                        <Button className="bg-primary text-white shadow-lg shadow-primary/25 rounded-xl px-6 h-11 font-bold">
                          <Plus className="mr-2 h-4 w-4" />
                          New Form
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="max-w-2xl rounded-3xl border-0 shadow-2xl">
                      <DialogHeader>
                        <DialogTitle className="text-2xl font-bold text-slate-800">Quality Assurance Entry</DialogTitle>
                        <DialogDescription className="text-slate-400">Log an official inspection report for project tracking.</DialogDescription>
                      </DialogHeader>
                      <div className="grid gap-6 py-6 border-y border-slate-50 my-2">
                        <div className="grid grid-cols-2 gap-6">
                        <div className="space-y-2">
                          <Label className="text-xs font-bold text-slate-500 uppercase ml-1">Inspection Type</Label>
                          <Select value={newInspection.inspectionType} onValueChange={val => setNewInspection({...newInspection, inspectionType: val})}>
                            <SelectTrigger className="rounded-xl bg-slate-50/50">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent className="rounded-xl border-0 shadow-xl">
                              <SelectItem value="VISUAL">Visual</SelectItem>
                              <SelectItem value="DIMENSIONAL">Dimensional</SelectItem>
                              <SelectItem value="LEAKAGE">Leakage</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-2">
                          <Label className="text-xs font-bold text-slate-500 uppercase ml-1">Result</Label>
                          <Select value={newInspection.result} onValueChange={val => setNewInspection({...newInspection, result: val})}>
                            <SelectTrigger className="rounded-xl bg-slate-50/50">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent className="rounded-xl border-0 shadow-xl">
                              <SelectItem value="PASS">Pass</SelectItem>
                              <SelectItem value="FAIL">Fail</SelectItem>
                              <SelectItem value="CONDITIONAL_PASS">Conditional Pass</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label className="text-xs font-bold text-slate-500 uppercase ml-1">Inspector Name *</Label>
                        <Input className="rounded-xl bg-slate-50/50" value={newInspection.inspectorName} onChange={e => setNewInspection({...newInspection, inspectorName: e.target.value})} />
                      </div>
                      <div className="space-y-2">
                        <Label className="text-xs font-bold text-slate-500 uppercase ml-1">Remarks</Label>
                        <Textarea rows={3} className="rounded-xl bg-slate-50/50" value={newInspection.remarks} onChange={e => setNewInspection({...newInspection, remarks: e.target.value})} />
                      </div>
                      </div>
                      <DialogFooter>
                        <Button variant="ghost" onClick={() => setIsInspectionDialogOpen(false)} className="rounded-xl font-bold">Cancel</Button>
                        <Button onClick={handleCreateInspection} disabled={isPending} className="bg-primary text-white rounded-xl px-8 font-bold">Submit Form</Button>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {inspections.map((inspection) => (
                  <Card key={inspection.id} className="border-0 shadow-sm rounded-3xl p-6 bg-white hover:shadow-md transition-shadow relative overflow-hidden group">
                    <div className="flex justify-between items-start mb-4">
                      <div className="p-3 bg-slate-50 rounded-2xl group-hover:bg-blue-50 transition-colors">
                        <ClipboardCheck className="h-6 w-6 text-slate-400 group-hover:text-primary" />
                      </div>
                      <Badge className={cn("rounded-full border-0 px-3 py-1 font-bold text-[10px] uppercase shadow-none", getStatusColor(inspection.result))}>
                        {inspection.result}
                      </Badge>
                    </div>
                    <h3 className="text-lg font-bold text-slate-800 mb-1">{inspection.inspectionType} Inspection</h3>
                    <p className="text-slate-400 text-xs font-medium mb-4">By {inspection.inspectorName} on {format(inspection.inspectionDate, 'MMM dd, yyyy')}</p>
                    {inspection.remarks && (
                      <p className="text-sm text-slate-600 line-clamp-3 italic mb-6">"{inspection.remarks}"</p>
                    )}
                    <div className="flex gap-2">
                      <Button variant="ghost" className="bg-slate-50 hover:bg-slate-100 text-slate-600 font-bold text-[11px] h-9 rounded-xl flex-1">Details</Button>
                      <Button variant="ghost" className="items-center bg-slate-50 hover:bg-slate-100 text-slate-600 font-bold text-[11px] h-9 rounded-xl px-3"><Download className="h-3 w-3" /></Button>
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          )}


          {/* NCR Management Tab */}
          {activeTab === 'ncr' && (
            <div className="space-y-8 animate-in fade-in duration-500">
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                  <h2 className="text-2xl font-bold text-slate-800 tracking-tight">Non-Conformance Reports</h2>
                  <p className="text-slate-400 text-sm">Track and manage project quality discrepancies and corrective actions</p>
                </div>
                {permissions.canCreateNCR && (
                  <Button className="bg-rose-500 hover:bg-rose-600 text-white rounded-xl shadow-lg shadow-rose-200 font-bold h-11 px-6" onClick={() => setIsNCRDialogOpen(true)}>
                    <AlertTriangle className="mr-2 h-4 w-4" /> Raise NCR
                  </Button>
                )}
              </div>

              <div className="space-y-4">
                {ncrs.map((ncr) => (
                  <Card key={ncr.id} className="border-0 shadow-sm rounded-3xl p-6 bg-white group hover:shadow-md transition-shadow relative overflow-hidden flex flex-col md:flex-row gap-6">
                    <div className={cn("absolute left-0 top-0 bottom-0 w-2", ncr.priority === 'Critical' || ncr.priority === 'High' ? "bg-rose-500" : "bg-amber-400")} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-3 mb-2">
                        <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest">{ncr.ncrNumber}</span>
                        <Badge className={cn("rounded-full border-0 px-2.5 py-0.5 font-bold text-[9px] uppercase shadow-none", getStatusColor(ncr.status))}>
                          {ncr.status}
                        </Badge>
                      </div>
                      <h3 className="font-bold text-slate-800 text-lg mb-4">{ncr.description}</h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4 text-xs font-medium text-slate-600">
                        <div className="space-y-1">
                          <p className="text-slate-400 font-bold uppercase text-[9px]">Root Cause</p>
                          <p className="line-clamp-2 italic">"{ncr.rootCause}"</p>
                        </div>
                        <div className="space-y-1">
                          <p className="text-slate-400 font-bold uppercase text-[9px]">Corrective Action</p>
                          <p className="line-clamp-2">{ncr.correctiveAction}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-6 mt-6 pt-4 border-t border-slate-50">
                        <div className="flex items-center gap-2">
                          <div className="h-6 w-6 bg-slate-100 rounded-full flex items-center justify-center text-[10px] font-bold text-slate-500">{ncr.responsiblePerson.substring(0, 2).toUpperCase()}</div>
                          <span className="text-[10px] font-bold text-slate-500">{ncr.responsiblePerson}</span>
                        </div>
                        <span className="text-[10px] font-bold text-slate-300 uppercase">{format(ncr.raisedDate, 'MMM dd, yyyy')}</span>
                      </div>
                    </div>
                    <div className="flex flex-col gap-2 justify-center shrink-0">
                      <Button className="bg-primary text-white rounded-xl font-bold text-xs h-10 px-8">Process Issue</Button>
                      <Button variant="ghost" className="text-slate-400 hover:text-slate-600 font-bold text-xs h-10 rounded-xl">View Details</Button>
                    </div>
                  </Card>
                ))}
              </div>

              <Dialog open={isNCRDialogOpen} onOpenChange={setIsNCRDialogOpen}>
                <DialogContent className="max-w-2xl rounded-3xl border-0 shadow-2xl">
                  <DialogHeader>
                    <DialogTitle className="text-2xl font-bold text-slate-800">New Discrepancy Report</DialogTitle>
                    <DialogDescription className="text-slate-400">Identify a quality failure and assign accountability for rectification.</DialogDescription>
                  </DialogHeader>
                  <div className="grid gap-6 py-6 border-y border-slate-50 my-2">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="ncrNumber" className="text-xs font-bold text-slate-500 uppercase ml-1">NCR Number *</Label>
                        <Input id="ncrNumber" className="rounded-xl bg-slate-50/50" value={newNCR.ncrNumber} onChange={e => setNewNCR({...newNCR, ncrNumber: e.target.value})} />
                      </div>
                      <div className="space-y-2">
                        <Label className="text-xs font-bold text-slate-500 uppercase ml-1">Priority</Label>
                        <Select value={newNCR.priority} onValueChange={val => setNewNCR({...newNCR, priority: val})}>
                          <SelectTrigger className="rounded-xl bg-slate-50/50">
                            <SelectValue placeholder="Select priority" />
                          </SelectTrigger>
                          <SelectContent className="rounded-xl border-0 shadow-xl">
                            <SelectItem value="Low">Low</SelectItem>
                            <SelectItem value="Medium">Medium</SelectItem>
                            <SelectItem value="High">High</SelectItem>
                            <SelectItem value="Critical">Critical</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="description" className="text-xs font-bold text-slate-500 uppercase ml-1">Description *</Label>
                      <Textarea id="description" rows={3} className="rounded-xl bg-slate-50/50" value={newNCR.description} onChange={e => setNewNCR({...newNCR, description: e.target.value})} />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="rootCause" className="text-xs font-bold text-slate-500 uppercase ml-1">Root Cause *</Label>
                        <Input id="rootCause" className="rounded-xl bg-slate-50/50" value={newNCR.rootCause} onChange={e => setNewNCR({...newNCR, rootCause: e.target.value})} />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="responsiblePerson" className="text-xs font-bold text-slate-500 uppercase ml-1">Responsible Person *</Label>
                        <Input id="responsiblePerson" className="rounded-xl bg-slate-50/50" value={newNCR.responsiblePerson} onChange={e => setNewNCR({...newNCR, responsiblePerson: e.target.value})} />
                      </div>
                    </div>
                  </div>
                  <DialogFooter>
                    <Button variant="ghost" onClick={() => setIsNCRDialogOpen(false)} className="rounded-xl font-bold">Cancel</Button>
                    <Button onClick={handleCreateNCR} disabled={isPending} className="bg-rose-500 hover:bg-rose-600 text-white rounded-xl px-8 font-bold">File Report</Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </div>
          )}


          {/* Documents Tab */}
          {activeTab === 'documents' && (
            <div className="space-y-8 animate-in fade-in duration-500">
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                  <h2 className="text-2xl font-bold text-slate-800 tracking-tight">Technical Data</h2>
                  <p className="text-slate-400 text-sm">Centralized repository for drawings, reports, and methodology</p>
                </div>
                <div className="flex gap-3">
                  <div className="relative group">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 group-focus-within:text-primary transition-colors" />
                    <Input
                      placeholder="Search vault..."
                      className="pl-10 w-64 bg-white border-0 shadow-sm rounded-xl h-11"
                    />
                  </div>
                  {permissions.isAdmin && (
                    <Button className="bg-primary text-white shadow-lg shadow-primary/25 rounded-xl px-6 h-11 font-bold">
                      <Upload className="mr-2 h-4 w-4" />
                      Upload File
                    </Button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[
                  { name: 'HVAC Ducting Layout.dwg', type: 'Drawing', size: '2.4 MB', date: '2024-02-10' },
                  { name: 'Welding Procedure.pdf', type: 'Method Statement', size: '1.2 MB', date: '2024-02-08' },
                  { name: 'Inspection Test Plan.xlsx', type: 'ITP', size: '856 KB', date: '2024-02-05' },
                  { name: 'Weekly Progress Report - Week 6.pdf', type: 'Report', size: '3.1 MB', date: '2024-02-12' },
                  { name: 'Welding Map - Floor 3.pdf', type: 'Welding Map', size: '1.8 MB', date: '2024-02-11' },
                ].map((doc, index) => (
                  <Card key={index} className="border-0 shadow-sm rounded-3xl p-6 bg-white hover:shadow-md transition-all group relative overflow-hidden">
                    <div className="flex items-start gap-4 mb-6">
                      <div className="p-4 bg-blue-50 rounded-2xl group-hover:bg-primary/5 transition-colors">
                        <FileText className="h-8 w-8 text-blue-500 group-hover:text-primary" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-bold text-slate-800 text-sm truncate mb-1">{doc.name}</p>
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{doc.type}</p>
                      </div>
                    </div>
                    <div className="flex items-center justify-between text-[10px] font-bold text-slate-400 mb-6">
                      <span>SIZE: {doc.size}</span>
                      <span>UPDATED: {doc.date}</span>
                    </div>
                    <Button variant="ghost" className="w-full bg-slate-50 hover:bg-slate-100 text-slate-600 font-bold text-xs h-10 rounded-xl">
                      <Download className="h-4 w-4 mr-2" />
                      Retrieve Document
                    </Button>
                  </Card>
                ))}
              </div>
            </div>
          )}


          {/* Progress Tracking Tab */}
          {activeTab === 'progress' && (
            <div className="space-y-8 animate-in fade-in duration-500">
               <div>
                <h2 className="text-2xl font-bold text-slate-800 tracking-tight">Lifecycle Analytics</h2>
                <p className="text-slate-400 text-sm">Real-time visualization of engineering and site fabrication progress</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                {[
                  { label: 'Overall Completion', value: '67%', icon: LayoutDashboard, color: 'text-blue-500', bg: 'bg-blue-50' },
                  { label: 'Ducts Installed', value: '91', icon: Wrench, color: 'text-emerald-500', bg: 'bg-emerald-50' },
                  { label: 'QC Inspections', value: '111', icon: CheckCircle2, color: 'text-indigo-500', bg: 'bg-indigo-50' },
                  { label: 'Pending NCRs', value: '2', icon: AlertTriangle, color: 'text-rose-500', bg: 'bg-rose-50' },
                ].map((stat, i) => (
                  <Card key={i} className="border-0 shadow-sm rounded-3xl p-6 bg-white flex flex-col items-center justify-center text-center">
                    <div className={cn("p-4 rounded-2xl mb-4", stat.bg)}>
                      <stat.icon className={cn("h-8 w-8", stat.color)} />
                    </div>
                    <p className="text-3xl font-extrabold text-slate-800 mb-1">{stat.value}</p>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{stat.label}</p>
                  </Card>
                ))}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <Card className="border-0 shadow-sm rounded-3xl p-8 bg-white">
                  <h3 className="text-lg font-bold text-slate-800 mb-8">Installation Density by Area</h3>
                  <div className="space-y-8">
                    {Object.entries(
                      ductingData.reduce((acc: any, d) => {
                        if (!acc[d.area]) acc[d.area] = { total: 0, installed: 0 }
                        acc[d.area].total++
                        if (d.status === 'Installed') acc[d.area].installed++
                        return acc
                      }, {})
                    ).map(([area, stats]: [string, any]) => (
                      <div key={area}>
                        <div className="flex justify-between items-center mb-3">
                          <span className="text-sm font-bold text-slate-600">{area}</span>
                          <span className="text-xs font-bold text-primary">
                            {stats.installed}/{stats.total} PIECES • {Math.round((stats.installed / stats.total) * 100)}%
                          </span>
                        </div>
                        <Progress value={(stats.installed / stats.total) * 100} className="h-2.5 rounded-full bg-slate-50" />
                      </div>
                    ))}
                    {ductingData.length === 0 && (
                      <div className="h-48 flex items-center justify-center border-2 border-dashed border-slate-50 rounded-3xl">
                        <p className="text-xs font-bold text-slate-300 uppercase tracking-widest">Awaiting area data...</p>
                      </div>
                    )}
                  </div>
                </Card>

                <Card className="border-0 shadow-sm rounded-3xl p-8 bg-white">
                  <div className="flex justify-between items-center mb-8">
                    <h3 className="text-lg font-bold text-slate-800">Weekly Performance Delta</h3>
                    <Badge className="bg-blue-50 text-blue-600 border-0">SYSTEM LOG</Badge>
                  </div>
                  <div className="space-y-4">
                    {[
                      { week: 'CURRENT WEEK', ducts: 15, inspections: 12, trend: 'up' },
                      { week: 'PREVIOUS WEEK', ducts: 22, inspections: 18, trend: 'up' },
                      { week: 'WEEK 04', ducts: 18, inspections: 20, trend: 'down' },
                      { week: 'WEEK 03', ducts: 25, inspections: 22, trend: 'up' },
                    ].map((item, idx) => (
                      <div key={idx} className="flex items-center justify-between p-5 bg-slate-50/50 rounded-2xl group hover:bg-white hover:shadow-sm transition-all border border-transparent hover:border-slate-50">
                        <div className="flex items-center gap-4">
                          <div className={cn("h-2 w-2 rounded-full", idx === 0 ? "bg-primary animate-pulse" : "bg-slate-200")} />
                          <div>
                            <p className="text-[10px] font-extrabold text-slate-400 tracking-widest">{item.week}</p>
                            <p className="text-sm font-bold text-slate-800">
                              {item.ducts} Units Installed
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-bold text-emerald-500">+{item.inspections}</p>
                          <p className="text-[9px] font-bold text-slate-300 uppercase">QA Passes</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </Card>
              </div>
            </div>
          )}


          {/* Reports Tab */}
          {activeTab === 'reports' && (
            <div className="space-y-8 animate-in fade-in duration-500">
              <div>
                <h2 className="text-2xl font-bold text-slate-800 tracking-tight">Intelligence Output</h2>
                <p className="text-slate-400 text-sm">Generate verifiable project documentation and performance exports</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[
                  { name: 'Duct Installation Report', icon: Wrench, description: 'Complete list of installed ducts with details' },
                  { name: 'Inspection Report', icon: CheckCircle2, description: 'Summary of all inspection results' },
                  { name: 'Welding Report', icon: FileText, description: 'Welding records and inspection status' },
                  { name: 'NCR Report', icon: AlertTriangle, description: 'All non-conformance reports' },
                  { name: 'Project Progress Report', icon: LayoutDashboard, description: 'Overall project status and progress' },
                  { name: 'Weekly Summary', icon: CalendarIcon, description: 'Weekly work summary and milestones' },
                ].map((report, index) => (
                  <Card key={index} className="border-0 shadow-sm rounded-3xl p-6 bg-white hover:shadow-md transition-all group cursor-pointer relative overflow-hidden">
                    <div className="flex justify-between items-start mb-6">
                      <div className="p-4 bg-slate-50 rounded-2xl group-hover:bg-blue-50 transition-colors">
                        <report.icon className="h-8 w-8 text-slate-400 group-hover:text-primary" />
                      </div>
                      <div className="h-10 w-10 flex items-center justify-center bg-slate-50 rounded-full group-hover:scale-110 transition-transform">
                        <Download className="h-4 w-4 text-slate-300 group-hover:text-primary" />
                      </div>
                    </div>
                    <h3 className="text-lg font-bold text-slate-800 mb-2">{report.name}</h3>
                    <p className="text-xs font-medium text-slate-400 mb-8 leading-relaxed">{report.description}</p>
                    <div className="flex gap-3">
                      <Button className="flex-1 bg-slate-50 hover:bg-slate-100 text-slate-600 font-bold text-[10px] h-10 rounded-xl transition-all">EXTRACT PDF</Button>
                      {permissions.canExport && <Button className="flex-1 bg-slate-50 hover:bg-slate-100 text-slate-600 font-bold text-[10px] h-10 rounded-xl transition-all">CSV DATA</Button>}
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'settings' && permissions.isAdmin && (
            <div className="space-y-8 animate-in fade-in duration-500 pb-12">
              <div>
                <h2 className="text-2xl font-bold text-slate-800 tracking-tight">System Administration</h2>
                <p className="text-slate-400 text-sm">Configure enterprise parameters and manage stakeholder access</p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <Card className="border-0 shadow-sm rounded-3xl p-8 bg-white">
                  <div className="flex items-center gap-4 mb-8">
                    <div className="p-3 bg-blue-50 rounded-2xl">
                      <Building2 className="h-6 w-6 text-primary" />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-slate-800">User Management</h3>
                      <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Stakeholder Control</p>
                    </div>
                  </div>
                  <div className="space-y-4">
                    {[
                      { name: 'Arwan', role: 'Super Admin', status: 'Active' },
                      { name: 'Hadi Suprapto', role: 'QC Inspector', status: 'Active' },
                      { name: 'Budi Santoso', role: 'Engineer', status: 'Away' },
                    ].map((user, i) => (
                      <div key={i} className="flex items-center justify-between p-4 bg-slate-50/50 rounded-2xl">
                        <div className="flex items-center gap-3">
                          <div className="h-10 w-10 bg-white rounded-xl shadow-sm flex items-center justify-center font-bold text-primary">{user.name[0]}</div>
                          <div>
                            <p className="text-sm font-bold text-slate-800">{user.name}</p>
                            <p className="text-[10px] font-bold text-slate-400 uppercase">{user.role}</p>
                          </div>
                        </div>
                        <Badge className={cn("rounded-full border-0 px-2 py-0.5 text-[9px] font-black uppercase shadow-none", user.status === 'Active' ? "bg-emerald-50 text-emerald-500" : "bg-slate-200 text-slate-500")}>{user.status}</Badge>
                      </div>
                    ))}
                    <Button variant="outline" className="w-full mt-4 border-dashed border-2 rounded-2xl h-12 text-slate-400 hover:text-primary transition-all font-bold">
                      <Plus className="h-4 w-4 mr-2" /> Add New Team Member
                    </Button>
                  </div>
                </Card>

                <div className="space-y-8">
                  <Card className="border-0 shadow-sm rounded-3xl p-8 bg-white">
                    <h3 className="text-lg font-bold text-slate-800 mb-6 font-sans">System Environment</h3>
                    <div className="space-y-6">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-bold text-slate-700">Auto-Backup</p>
                          <p className="text-xs text-slate-400">Sync database to cloud storage every 24h</p>
                        </div>
                        <div className="h-6 w-11 bg-primary rounded-full relative p-1 cursor-pointer">
                          <div className="h-4 w-4 bg-white rounded-full absolute right-1 shadow-sm" />
                        </div>
                      </div>
                      <div className="flex items-center justify-between">
                         <div>
                          <p className="text-sm font-bold text-slate-700">QC Enforcement</p>
                          <p className="text-xs text-slate-400">Block progress logic if QC is pending</p>
                        </div>
                        <div className="h-6 w-11 bg-slate-200 rounded-full relative p-1 cursor-pointer">
                          <div className="h-4 w-4 bg-white rounded-full absolute left-1 shadow-sm" />
                        </div>
                      </div>
                    </div>
                  </Card>

                   <Card className="border-0 shadow-sm rounded-3xl p-8 bg-gradient-to-br from-slate-900 to-primary text-white relative overflow-hidden">
                    <div className="relative z-10">
                      <div className="flex items-center gap-3 mb-4">
                        <Upload className="h-5 w-5 text-blue-400" />
                        <h3 className="text-lg font-bold">Data Maintenance</h3>
                      </div>
                      <p className="text-xs text-white/60 mb-8 leading-relaxed">Perform critical system operations including ledger audits and structural integrity checks.</p>
                      <div className="grid grid-cols-2 gap-3">
                         <Button className="bg-white/10 hover:bg-white/20 border-white/10 text-white rounded-xl font-bold text-[10px] h-10 tracking-widest uppercase transition-all">Audit Logs</Button>
                         <Button className="bg-white text-primary hover:bg-white/90 rounded-xl font-bold text-[10px] h-10 tracking-widest uppercase transition-all shadow-xl shadow-blue-900/40">Run Sync</Button>
                      </div>
                    </div>
                    <div className="absolute -bottom-12 -right-12 h-48 w-48 bg-white/5 rounded-full blur-3xl" />
                  </Card>
                </div>
              </div>
            </div>
          )}
        </main>

        {/* Footer */}
        <footer className="bg-white border-t border-slate-100 mt-auto w-full">
          <div className="w-full px-4 lg:px-8 py-6">
            <div className="flex flex-col md:flex-row justify-between items-center text-xs text-slate-400 gap-4">
              <div className="flex items-center gap-2">
                <span className="font-bold text-slate-800 tracking-tight">HVAC Ducting PM</span>
                <span className="text-slate-200">|</span>
                <p>© 2026 — <span className="font-semibold text-primary">Arwan</span></p>
              </div>
              <p className="font-medium">Built for high-performance mechanical contractors</p>
            </div>
          </div>
        </footer>
      </div>
    </div>
  )
}

