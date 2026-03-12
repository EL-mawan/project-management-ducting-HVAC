'use client'

import { useState } from 'react'
import { signIn } from 'next-auth/react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Building2, AlertCircle, Eye, EyeOff, Loader2, ShieldCheck } from 'lucide-react'
import { toast } from 'sonner'
import { motion, AnimatePresence } from 'framer-motion'

export default function SignInPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const callbackUrl = searchParams.get('callbackUrl') || '/'
  
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setIsLoading(true)

    try {
      const result = await signIn('credentials', {
        email,
        password,
        redirect: false,
        callbackUrl,
      })

      if (result?.error) {
        setError('Invalid email or password')
        toast.error('Authentication Failed', {
          description: 'Please check your credentials and try again.'
        })
      } else {
        toast.success('Access Granted', {
          description: 'Welcome back to CMT Dashboard.'
        })
        router.push(callbackUrl)
        router.refresh()
      }
    } catch (error) {
      setError('An error occurred. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  const handleQuickLogin = (testEmail: string) => {
    setEmail(testEmail)
    setPassword('demo123')
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#f0f4f8] p-4 font-sans relative overflow-hidden">
      {/* Dynamic Background Decoration */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden z-0">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-primary/5 rounded-full blur-[120px]" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-blue-500/5 rounded-full blur-[120px]" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
        className="w-full max-w-md z-10"
      >
        <Card className="border-0 shadow-[0_32px_64px_-16px_rgba(0,0,0,0.1)] rounded-[40px] overflow-hidden bg-white/80 backdrop-blur-xl border-white/20">
          <CardHeader className="space-y-1 text-center pb-8 pt-10 border-b border-slate-50/50">
            <div className="flex justify-center mb-6">
              <motion.div 
                whileHover={{ scale: 1.05, rotate: 5 }}
                whileTap={{ scale: 0.95 }}
                className="p-5 bg-primary rounded-3xl shadow-2xl shadow-primary/30 relative group"
              >
                <Building2 className="h-10 w-10 text-white" />
                <div className="absolute -top-1 -right-1 h-4 w-4 bg-emerald-400 border-2 border-white rounded-full animate-pulse" />
              </motion.div>
            </div>
            <CardTitle className="text-2xl font-black text-slate-800 leading-tight tracking-tight">
              PT CATUR MITRA TEKNOLOGI
            </CardTitle>
            <CardDescription className="text-slate-400 font-medium mt-2">
              HVAC Ducting Management System
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-8 px-10 pb-10 space-y-8">
            <form onSubmit={handleSubmit} className="space-y-6">
              <AnimatePresence>
                {error && (
                  <motion.div 
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="flex items-center gap-3 p-4 bg-rose-50 border border-rose-100 rounded-2xl overflow-hidden"
                  >
                    <AlertCircle className="h-5 w-5 text-rose-600 shrink-0" />
                    <p className="text-sm text-rose-600 font-bold">{error}</p>
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="space-y-2">
                <Label htmlFor="email" className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-1">Work Email</Label>
                <div className="relative group">
                  <Input
                    id="email"
                    type="email"
                    placeholder="name@cmteknologi.co.id"
                    value={ email }
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    disabled={isLoading}
                    className="h-14 pl-5 border-slate-100 bg-slate-50/50 focus:bg-white rounded-2xl focus:ring-2 focus:ring-primary/10 transition-all font-medium text-slate-700"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between items-center px-1">
                  <Label htmlFor="password" className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Secret Key</Label>
                </div>
                <div className="relative group">
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    disabled={isLoading}
                    className="h-14 pl-5 pr-12 border-slate-100 bg-slate-50/50 focus:bg-white rounded-2xl focus:ring-2 focus:ring-primary/10 transition-all font-medium text-slate-700"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 p-2 text-slate-400 hover:text-primary transition-colors rounded-xl hover:bg-slate-100"
                  >
                    {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                  </button>
                </div>
              </div>

              <Button
                type="submit"
                className="w-full h-14 bg-primary hover:bg-primary/90 text-white font-black text-sm uppercase tracking-widest rounded-2xl shadow-2xl shadow-primary/20 transition-all active:scale-[0.98] disabled:opacity-70"
                disabled={isLoading}
              >
                {isLoading ? (
                  <div className="flex items-center gap-2">
                    <Loader2 className="h-5 w-5 animate-spin" />
                    <span>Verifying Identity...</span>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="h-5 w-5" />
                    <span>Enter Dashboard</span>
                  </div>
                )}
              </Button>
            </form>

            <div className="pt-8 border-t border-slate-50 relative">
              <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-white px-4 text-[9px] font-black text-slate-300 uppercase tracking-[0.3em]">
                Quick Authority
              </div>
              <div className="grid grid-cols-2 gap-3 mt-4">
                {[
                  { label: 'Administrator', email: 'admin@hvac.com' },
                  { label: 'Project Manager', email: 'manager@hvac.com' },
                  { label: 'QC Inspector', email: 'inspector@hvac.com' },
                  { label: 'Fabricator', email: 'fabricator@hvac.com' },
                  { label: 'Installer', email: 'installer@hvac.com' },
                  { label: 'Client Viewer', email: 'client@hvac.com' },
                ].map((account) => (
                  <Button
                    key={account.email}
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => handleQuickLogin(account.email)}
                    className="text-[9px] font-black h-10 bg-slate-50/50 text-slate-500 border border-transparent hover:border-primary/20 hover:bg-primary/5 hover:text-primary rounded-xl px-3 transition-all truncate"
                  >
                    {account.label}
                  </Button>
                ))}
              </div>
              <p className="text-[10px] text-slate-400 mt-6 text-center italic font-medium">
                Standard Demo Credential: <span className="text-primary font-bold not-italic ml-1">demo123</span>
              </p>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  )
}
