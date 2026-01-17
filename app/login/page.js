import { createClient } from '@/utils/supabase/server'
import { redirect } from 'next/navigation'
import { Button } from '@/components/ui/button'

export default async function Login({ searchParams }) {
  const params = await searchParams
  const loginDemo = async () => {
    'use server'
    const supabase = await createClient()
    const email = process.env.NEXT_PUBLIC_DEMO_EMAIL
    const password = process.env.NEXT_PUBLIC_DEMO_PASSWORD

    if (!email || !password) {
      return redirect('/login?message=Faltan NEXT_PUBLIC_DEMO_EMAIL o NEXT_PUBLIC_DEMO_PASSWORD')
    }

    const signInRes = await supabase.auth.signInWithPassword({
      email,
      password,
    })

    if (!signInRes.error) {
      return redirect('/')
    }

    const signUpRes = await supabase.auth.signUp({
      email,
      password,
    })

    if (signUpRes.error) {
      const msg = signUpRes.error.message || 'Error desconocido'
      if (msg.toLowerCase().includes('already') || msg.toLowerCase().includes('registered')) {
        return redirect('/login?message=El usuario demo existe pero las credenciales no coinciden. Revisar variables de entorno.')
      }
      return redirect(`/login?message=${encodeURIComponent(msg)}`)
    }

    let { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      const retry = await supabase.auth.signInWithPassword({ email, password })
      if (retry.error) {
        const msg = retry.error.message || 'Error desconocido'
        return redirect(`/login?message=${encodeURIComponent(msg)}`)
      }
      ;({ data: { user } } = await supabase.auth.getUser())
    }

    if (!user?.id) {
      return redirect('/login?message=No se pudo obtener sesión del usuario demo')
    }

    await supabase.from('profiles').upsert({
      id: user.id,
      email,
      full_name: 'Demo User',
    }, { onConflict: 'id' })

    await supabase.from('onboarding_data').upsert({
      user_id: user.id,
      bio: 'Cuenta demo para evaluación',
      location: 'Demo City',
      is_looking_for_room: true,
      has_room_to_offer: false,
      budget_min: 300,
      budget_max: 600,
    }, { onConflict: 'user_id' })

    return redirect('/')
  }

  const login = async (formData) => {
    'use server'
    const email = formData.get('email')
    const password = formData.get('password')
    const supabase = await createClient()

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    })

    if (error) {
      return redirect('/login?message=Could not authenticate user')
    }

    return redirect('/')
  }

  const signup = async (formData) => {
    'use server'
    const email = formData.get('email')
    const password = formData.get('password')
    const supabase = await createClient()

    const { error } = await supabase.auth.signUp({
      email,
      password,
    })

    if (error) {
      return redirect('/login?message=Could not authenticate user')
    }

    return redirect('/login?message=Check email to continue sign in process')
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-6">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-2">
          <h1 className="text-3xl font-extrabold">Bienvenido a PisoLink</h1>
          <p className="text-gray-600">Ingresa con tu cuenta o prueba la demo sin registrarte.</p>
          {params?.message && (
            <p className="text-sm text-red-600">{params.message}</p>
          )}
        </div>

        <form action={loginDemo} className="flex justify-center">
          <Button 
            type="submit"
            aria-label="Entrar con cuenta demo"
          >
            Entrar Demo
          </Button>
        </form>

        <form className="animate-in flex flex-col w-full gap-2 text-foreground bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
          <label className="text-md" htmlFor="email">
            Email
          </label>
          <input
            className="rounded-xl px-4 py-2 bg-inherit border mb-4"
            id="email"
            name="email"
            placeholder="you@example.com"
            required
          />
          <label className="text-md" htmlFor="password">
            Password
          </label>
          <input
            className="rounded-xl px-4 py-2 bg-inherit border mb-4"
            id="password"
            type="password"
            name="password"
            placeholder="••••••••"
            required
          />
          <Button
            formAction={login}
            className="mb-2"
            fullWidth
          >
            Sign In
          </Button>
          <Button
            formAction={signup}
            variant="outline"
            fullWidth
          >
            Sign Up
          </Button>
        </form>
      </div>
    </div>
  )
}
