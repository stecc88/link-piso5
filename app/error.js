'use client'

import { useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { AlertCircle } from 'lucide-react'

export default function Error({ error, reset }) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <div className="flex flex-col items-center justify-center min-h-[50vh] p-6 text-center max-w-sm mx-auto">
      <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center mb-4">
        <AlertCircle size={32} />
      </div>
      <h2 className="text-xl font-bold text-gray-900 mb-2">¡Algo salió mal!</h2>
      <p className="text-gray-500 mb-6 text-sm">
        Ocurrió un error inesperado. Por favor, inténtalo de nuevo o verifica tu conexión.
      </p>
      <div className="flex gap-3 w-full">
        <Button onClick={() => window.location.reload()} variant="outline" fullWidth>
          Recargar Página
        </Button>
        <Button onClick={() => reset()} fullWidth>
          Reintentar
        </Button>
      </div>
    </div>
  )
}
